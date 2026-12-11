const ALF_KEY = 'mh_assistant_life_friend_v1';
const ALF_SETTINGS_KEY = 'mh_assistant_life_friend_settings_v1';
const ALF_KNOWN_KEY = 'mh_assistant_life_friend_known_v1';
const ALF_INTRO_KEY = 'mh_assistant_life_friend_intro_v1';
const ALF_TABLE_SWITCH = 'assistant_life_friend_switch';
const ALF_TABLE_HOUSES = 'assistant_life_friend_houses';
const ALF_TABLE_VISITS = 'assistant_life_friend_visits';
const ALF_IDS = typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'];
const ALF_LIMITS = Object.freeze({
  on: Object.freeze({
    go: 3,
    come: 2,
    look: 999,
    readMs: 30 * 60000,
    sendMs: 10 * 60000
  }),
  thin: Object.freeze({
    go: 1,
    come: 0,
    look: 999,
    readMs: 30 * 60000,
    sendMs: 60 * 60000
  })
});
const ALF_BEAT_P = Object.freeze({
  go: 100,
  look: 50,
  dayMax: 300
});
const ALF_FRESH_DAYS = Object.freeze({
  go: 14,
  look: 14,
  come: 7
});
const ALF_HOUSE_MAX_CHARS = 2000;
const ALF_WORDS = 12;
const ALF_THANKS = 6;
const alfEnabled = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeFriend === true && typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
const alfValidId = id => typeof id === 'string' && ALF_IDS.includes(id);
const alfSafeOther = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(v) ? v : null;
const alfInt = (v, lo, hi, d = 0) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const alfStr = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const alfDay = (now = Date.now()) => typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey(now) : new Date(Number(now) + 5 * 3600000).toISOString().slice(0, 10);
const alfDayShift = (day, n) => {
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t + n * 86400000).toISOString().slice(0, 10) : day;
};
const alfDefaultState = () => ({
  day: null,
  go: 0,
  come: 0,
  look: 0,
  went: {},
  looked: {},
  beatP: 0,
  seen: [],
  sentAt: 0,
  sentSig: '',
  out: null,
  back: null,
  came: [],
  photos: [],
  lastHosts: [],
  api: null
});
const alfNormalizeOut = o => {
  if (!o || typeof o !== 'object') return null;
  const ids = Array.isArray(o.ids) ? [...new Set(o.ids.filter(alfValidId))].slice(0, 2) : [];
  const host = alfSafeOther(o.host);
  if (!ids.length || !host || !Number.isFinite(o.abs)) return null;
  const theirs = Array.isArray(o.theirs) ? [...new Set(o.theirs.filter(alfValidId))].slice(0, 3) : [];
  return {
    abs: Math.floor(o.abs),
    ids,
    host,
    name: alfStr(o.name, 20) || 'フレンド',
    theirs,
    word: alfInt(o.word, 0, ALF_WORDS - 1),
    day: typeof o.day === 'string' ? o.day.slice(0, 10) : null,
    seen: o.seen === true,
    rewarded: o.rewarded === true
  };
};
const alfNormalizeApi = o => {
  if (!o || typeof o !== 'object' || typeof o.day !== 'string') return null;
  const okLine = l => l && (l.side === 'a' || l.side === 'b') && typeof l.t === 'string' && l.t.length >= 2 && l.t.length <= 60 && !/[{}]/.test(l.t.replace(/\{f\}|\{h\}|\{name\}/g, ''));
  const list = Array.isArray(o.list) ? o.list.map(x => x && (x.kind === 'go' || x.kind === 'come') && alfValidId(x.a) && alfValidId(x.b) && Array.isArray(x.lines) && x.lines.length >= 2 && x.lines.every(okLine) ? {
    kind: x.kind,
    a: x.a,
    b: x.b,
    lines: x.lines.slice(0, 4).map(l => ({
      side: l.side,
      e: typeof l.e === 'string' ? l.e.slice(0, 12) : 'normal',
      t: l.t
    }))
  } : null).filter(Boolean).slice(0, 6) : [];
  return {
    day: o.day.slice(0, 10),
    asked: alfInt(o.asked, 0, 9),
    list,
    used: Array.isArray(o.used) ? o.used.filter(k => typeof k === 'string').slice(-12) : []
  };
};
const normalizeAssistantLifeFriend = v => {
  const d = alfDefaultState();
  if (!v || typeof v !== 'object') return d;
  const flags = x => {
    const o = {};
    if (x && typeof x === 'object') for (const [k, val] of Object.entries(x)) if (alfSafeOther(k) && val) o[k] = 1;
    return o;
  };
  const came = Array.isArray(v.came) ? v.came.map(c => c && alfSafeOther(c.host) && alfValidId(c.aid) ? {
    host: c.host,
    name: alfStr(c.name, 20) || 'フレンド',
    aid: c.aid,
    mine: alfValidId(c.mine) ? c.mine : null,
    seen: c.seen === true
  } : null).filter(Boolean).slice(0, 2) : [];
  const photos = Array.isArray(v.photos) ? v.photos.map(p => p && alfSafeOther(p.host) && typeof p.day === 'string' ? {
    host: p.host,
    name: alfStr(p.name, 20) || 'フレンド',
    day: p.day.slice(0, 10),
    ids: Array.isArray(p.ids) ? p.ids.filter(alfValidId).slice(0, 2) : [],
    theirs: Array.isArray(p.theirs) ? p.theirs.filter(alfValidId).slice(0, 3) : []
  } : null).filter(Boolean).slice(-60) : [];
  return {
    day: typeof v.day === 'string' ? v.day.slice(0, 10) : null,
    go: alfInt(v.go, 0, 99),
    come: alfInt(v.come, 0, 99),
    look: alfInt(v.look, 0, 99),
    went: flags(v.went),
    looked: flags(v.looked),
    beatP: alfInt(v.beatP, 0, ALF_BEAT_P.dayMax),
    seen: Array.isArray(v.seen) ? v.seen.filter(n => Number.isFinite(n)).slice(-200) : [],
    sentAt: Number.isFinite(v.sentAt) ? v.sentAt : 0,
    sentSig: alfStr(v.sentSig, 64),
    out: alfNormalizeOut(v.out),
    back: alfNormalizeOut(v.back),
    came,
    photos,
    lastHosts: Array.isArray(v.lastHosts) ? v.lastHosts.filter(alfSafeOther).slice(0, 10) : [],
    api: alfNormalizeApi(v.api)
  };
};
const normalizeAssistantLifeFriendSettings = v => {
  const o = v && typeof v === 'object' ? v : {};
  return {
    open: o.open !== false,
    show: o.show !== false,
    come: o.come !== false,
    muted: Array.isArray(o.muted) ? [...new Set(o.muted.filter(alfSafeOther))].slice(0, 100) : [],
    noteShow: o.noteShow !== false,
    noteOff: Array.isArray(o.noteOff) ? [...new Set(o.noteOff.filter(alfSafeOther))].slice(0, 100) : [],
    act: o.act !== false,
    ms: o.ms !== false
  };
};
const normalizeAssistantLifeFriendKnown = v => {
  const o = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const [k, n] of Object.entries(v).slice(-300)) {
      const p = k.split('|');
      if (p.length === 3 && alfValidId(p[0]) && alfSafeOther(p[1]) && alfValidId(p[2]) && Number.isFinite(n) && n > 0) o[k] = Math.min(9999, Math.floor(n));
    }
  }
  return o;
};
const alfRollDay = (st, day) => {
  if (st.day === day) return st;
  return {
    ...st,
    day,
    go: 0,
    come: 0,
    look: 0,
    went: {},
    looked: {},
    beatP: 0,
    came: [],
    api: null,
    lastHosts: Object.keys(st.went || {}).slice(0, 10)
  };
};
const alfBuildHouse = (life, metIds) => {
  const ids = [...new Set((metIds || []).filter(alfValidId))].slice(0, 12);
  const r = {};
  for (const id of ids) {
    const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
    if (!w) continue;
    const m = life && life.moods ? life.moods[id] : null;
    r[id] = {
      at: w.place === 'home' ? 'home' : 'out',
      d: ASSISTANT_LIFE_DOINGS[w.doing] ? w.doing : 'idle',
      m: ASSISTANT_LIFE_MOODS[m] ? m : 'happy'
    };
    if (w.place !== 'home' && typeof ASSISTANT_LIFE_PLACES !== 'undefined' && ASSISTANT_LIFE_PLACES[w.place]) r[id].p = w.place;
    try {
      const put = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(id).put : null;
      const fu = {};
      for (const [k, s] of [['c', 'ceil'], ['w', 'wall'], ['f', 'floor']]) if (put && typeof put[s] === 'string') fu[k] = put[s];
      if (Object.keys(fu).length) r[id].fu = fu;
    } catch {}
  }
  const ac1 = _alfActCache && _alfActCache[0] && ALF_STORE.state.settings.act ? {
    k: _alfActCache[0].k,
    x: _alfActCache[0].x,
    at: _alfActCache[0].at
  } : null;
  return {
    v: 1,
    ids,
    r,
    ...(ac1 ? {
      ac1
    } : {})
  };
};
let _alfActCache = null;
const ALF_TABLE_MORE = 'assistant_life_friend_house_more';
const alfNormalizeAc = v => (Array.isArray(v) ? v : []).slice(0, 6).map(a => a && ['beat', 'card', 'masmon', 'furn'].includes(a.k) && typeof a.x === 'string' && Number.isFinite(a.at) ? {
  k: a.k,
  x: a.x.replace(/[{}<>]/g, '').slice(0, 40),
  at: a.at
} : null).filter(Boolean);
const ALF_MORE_MAX_CHARS = 6000;
const alfDiaryShare = n => {
  try {
    const d = typeof ASSISTANT_LIFE_DIARY !== 'undefined' ? ASSISTANT_LIFE_DIARY.state : null;
    return (d && Array.isArray(d.items) ? d.items : []).filter(x => x && x.kind !== 'friend' && !/さんの|さんち/.test(x.text)).slice(-n).reverse().map(x => ({
      t: alfStr(x.t, 5),
      x: alfStr(x.text, 40)
    }));
  } catch {
    return [];
  }
};
const ALF_BOND_TIER_NAMES = Object.freeze(['初めのころ', 'なかよし', 'ずっと仲良し']);
const alfBondTierOfLv = lv => !Number.isFinite(lv) || lv < 3 ? 0 : lv < 6 ? 1 : 2;
const alfBondTiers = ids => {
  const out = {};
  if (typeof assistantLifeProfileBond !== 'function') return out;
  for (const id of (ids || []).filter(alfValidId)) {
    try {
      const b = assistantLifeProfileBond(id);
      if (b && Number.isFinite(b.lv)) out[id] = alfBondTierOfLv(b.lv);
    } catch {}
  }
  return out;
};
const alfBuildMore = ids => {
  const fu = {};
  for (const id of (ids || []).filter(alfValidId)) {
    try {
      const room = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(id) : null;
      if (!room) continue;
      const p = {};
      for (const [k, sl] of [['c', 'ceil'], ['w', 'wall'], ['f', 'floor']]) if (typeof room.put[sl] === 'string') p[k] = room.put[sl];
      const k = (room.kept || []).filter(x => typeof x === 'string').slice(0, 12);
      const l = typeof assistantLifeLayoutPack === 'function' ? assistantLifeLayoutPack(id) : null;
      if (Object.keys(p).length || k.length || l) fu[id] = {
        p,
        k,
        ...(l ? {
          l
        } : {})
      };
    } catch {}
  }
  const dy = alfDiaryShare(8);
  const bd = alfBondTiers(ids);
  return {
    v: 1,
    fu,
    dy,
    ...(Object.keys(bd).length ? {
      bd
    } : {})
  };
};
const ALF_MORE_FIT = 5600;
const ALF_COLOR_RE = /^([a-z][a-z0-9_]{0,20}|custom:\d{1,3}:\d{1,3}:\d{1,3})(@(100|[1-9][0-9]))?$/;
const alfMasmonShare = ids => {
  const out = {};
  for (const id of (ids || []).filter(alfValidId)) {
    try {
      const team = typeof assistantLifeMasmonTeamOf === 'function' ? assistantLifeMasmonTeamOf(id) : [];
      const one = (Array.isArray(team) ? team : []).filter(t => t && typeof t.monster === 'string').slice(0, 8).map(t => ({
        mo: t.monster.slice(0, 40),
        n: alfStr(t.nick, 16),
        c: (Array.isArray(t.colors) ? t.colors : []).slice(0, 5).map(x => x == null ? null : ALF_COLOR_RE.test(String(x)) ? String(x) : null),
        ...(t.lead ? {
          l: 1
        } : {})
      }));
      if (one.length) out[id] = one;
    } catch {}
  }
  return out;
};
const alfMoreChars = o => {
  const t = JSON.stringify(o);
  return t.length + (t.match(/[:,]/g) || []).length;
};
const alfTrimLayout = (more, floor = 0) => {
  const fu = {};
  for (const [id, x] of Object.entries(more.fu || {})) fu[id] = x;
  const total = () => alfMoreChars({
    ...more,
    fu
  });
  for (let guard = 0; guard < 200; guard++) {
    if (total() <= ALF_MORE_FIT) break;
    let best = null;
    for (const [id, x] of Object.entries(fu)) if (Array.isArray(x.l) && x.l.length && x.l.length > floor && (!best || x.l.length > fu[best].l.length)) best = id;
    if (!best) break;
    const l = fu[best].l;
    let lo = 0;
    for (let i = 1; i < l.length; i++) if ((l[i][10] || 0) < (l[lo][10] || 0)) lo = i;
    const rest = l.filter((_, i) => i !== lo);
    const {
      l: _drop,
      ...keep
    } = fu[best];
    fu[best] = rest.length ? {
      ...keep,
      l: rest
    } : keep;
  }
  return {
    ...more,
    fu
  };
};
const alfFitMasmon = (more, ms) => {
  const withMs = (base, n, allColor) => {
    if (!ms || !Object.keys(ms).length) return base;
    const cut = {};
    const mn = {};
    for (const [id, list] of Object.entries(ms)) {
      cut[id] = list.slice(0, n).map(t => allColor || t.l ? t : {
        ...t,
        c: []
      });
      if (list.length > n) mn[id] = list.length;
    }
    return {
      ...base,
      ms: cut,
      ...(Object.keys(mn).length ? {
        mn
      } : {})
    };
  };
  const dyOf = n => ({
    ...more,
    dy: (more.dy || []).slice(0, n)
  });
  const ok = o => alfMoreChars(o) <= ALF_MORE_FIT;
  let next = withMs(more, 8, true);
  if (ok(next)) return next;
  next = withMs(more, 8, false);
  if (ok(next)) return next;
  for (const n of [4, 0]) {
    next = withMs(dyOf(n), 8, false);
    if (ok(next)) return next;
  }
  for (const n of [8, 4, 2, 1]) {
    next = alfTrimLayout(withMs(dyOf(0), n, false), 8);
    if (ok(next)) return next;
  }
  return alfTrimLayout(withMs(dyOf(0), 1, false));
};
const ALF_ACT_KEY = 'mh_assistant_life_friend_activity_v1';
const ALF_ACT_MAX = 6;
const ALF_ACT_KINDS = Object.freeze({
  beat: 'モンヒロビート',
  card: 'MFバトルカード',
  masmon: 'マスモン',
  furn: 'お部屋'
});
const ALF_ACT_ICON = Object.freeze({
  beat: '🎵',
  card: '🃏',
  masmon: '🐾',
  furn: '🪑'
});
const normalizeAlfActivity = v => (Array.isArray(v) ? v : []).filter(x => x && x.k === 'beat' && typeof x.x === 'string' && x.x && Number.isFinite(x.at)).map(x => ({
  k: 'beat',
  x: alfStr(x.x, 30),
  at: x.at
})).slice(0, ALF_ACT_MAX);
const assistantLifeFriendNoteActivity = async (k, x) => {
  if (k !== 'beat' || typeof x !== 'string' || !x.trim() || typeof storeGet !== 'function') return;
  try {
    const cur = normalizeAlfActivity(await storeGet(ALF_ACT_KEY, []));
    const t = alfStr(x.trim(), 30);
    storeSet(ALF_ACT_KEY, [{
      k,
      x: t,
      at: Date.now()
    }, ...cur.filter(y => y.x !== t)].slice(0, ALF_ACT_MAX), false);
  } catch {}
};
const alfCollectActivity = async (now = Date.now()) => {
  const out = [];
  const week = 7 * 86400000;
  const get = async (key, def) => {
    try {
      return typeof storeGet === 'function' ? await storeGet(key, def) : def;
    } catch {
      return def;
    }
  };
  for (const a of normalizeAlfActivity(await get(ALF_ACT_KEY, []))) out.push({
    k: 'beat',
    x: `「${a.x}」を遊んだ`,
    at: a.at
  });
  const rec = await get('mh_card_record_v1', null);
  for (const r of (rec && Array.isArray(rec.recent) ? rec.recent : []).filter(r => r && r.outcome === 'win' && Number.isFinite(r.at)).slice(0, 2)) out.push({
    k: 'card',
    x: alfValidId(r.who) ? `${assistantLifeName(r.who)}に対戦で勝った` : '対戦で勝った',
    at: r.at
  });
  const hist = await get('mh_card_pvp_history_v1', []);
  const w = (Array.isArray(hist) ? hist : []).find(m => m && m.outcome === 'win' && Number.isFinite(m.at));
  if (w) out.push({
    k: 'card',
    x: 'マルチ対戦で勝った',
    at: w.at
  });
  const ms = await get('mh_masu_mons', []);
  const m = (Array.isArray(ms) ? ms : []).filter(x => x && Number.isFinite(x.createdAt)).sort((a, b) => b.createdAt - a.createdAt)[0];
  const mon = m && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[m.baseId] : null;
  if (mon && mon.name) out.push({
    k: 'masmon',
    x: `新しいマスモン「${alfStr(mon.name, 16)}」を迎えた`,
    at: m.createdAt
  });
  for (const id of ALF_IDS) {
    try {
      const room = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(id) : null;
      for (const key of Object.values(room && room.put || {}).filter(Boolean)) {
        const day = room.got && room.got[key];
        const f = typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(key) : null;
        const at = typeof day === 'string' ? Date.parse(`${day}T12:00:00+09:00`) : NaN;
        if (f && f.name && Number.isFinite(at)) out.push({
          k: 'furn',
          x: `${assistantLifeName(id)}の部屋に「${f.name}」を置いた`,
          at
        });
      }
    } catch {}
  }
  return out.filter(a => now - a.at <= week && a.at <= now + 60000).sort((a, b) => b.at - a.at).slice(0, ALF_ACT_MAX).map(a => ({
    k: a.k,
    x: alfStr(a.x, 40),
    at: a.at
  }));
};
const assistantLifeFriendNormalizeMore = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  try {
    if (JSON.stringify(raw).length > ALF_MORE_MAX_CHARS) return null;
  } catch {
    return null;
  }
  const furn = typeof ASSISTANT_LIFE_FURNITURE !== 'undefined' && Array.isArray(ASSISTANT_LIFE_FURNITURE) ? ASSISTANT_LIFE_FURNITURE : [];
  const fu = {};
  for (const id of ALF_IDS) {
    const x = raw.fu && typeof raw.fu === 'object' ? raw.fu[id] : null;
    if (!x || typeof x !== 'object') continue;
    const p = {};
    for (const [k, sl] of [['c', 'ceil'], ['w', 'wall'], ['f', 'floor']]) {
      const f = x.p && furn.find(y => y.key === x.p[k]);
      if (f && f.slot === sl) p[k] = f.key;
    }
    const k = [...new Set((Array.isArray(x.k) ? x.k : []).filter(key => furn.some(y => y.key === key)))].slice(0, 12);
    const l = (Array.isArray(x.l) ? x.l : []).slice(0, 20).filter(a => Array.isArray(a) && a.length === 11 && furn.some(y => y.key === a[0]) && a.slice(1).every(v => Number.isFinite(v)));
    fu[id] = l.length ? {
      p,
      k,
      l
    } : {
      p,
      k
    };
  }
  const dy = (Array.isArray(raw.dy) ? raw.dy : []).slice(0, 8).map(d => d && typeof d.x === 'string' ? {
    t: /^\d{1,2}:\d{2}$/.test(d.t) ? d.t : '',
    x: d.x.replace(/[{}<>]/g, '').slice(0, 40)
  } : null).filter(d => d && d.x);
  const ms = {};
  const mn = {};
  for (const id of ALF_IDS) {
    const list = raw.ms && typeof raw.ms === 'object' && Array.isArray(raw.ms[id]) ? raw.ms[id] : null;
    if (!list) continue;
    const one = list.slice(0, 8).map(t => {
      if (!t || typeof t.mo !== 'string' || typeof ALL_PLAYER_MONSTERS === 'undefined' || !ALL_PLAYER_MONSTERS[t.mo]) return null;
      const n = typeof t.n === 'string' ? alfNoteShow(t.n.slice(0, 16)) : '';
      const c = (Array.isArray(t.c) ? t.c : []).slice(0, 5).map(x => typeof x === 'string' && ALF_COLOR_RE.test(x) ? x : null);
      return {
        mo: t.mo,
        n,
        c,
        l: t.l === 1 ? 1 : 0
      };
    }).filter(Boolean);
    if (!one.length) continue;
    ms[id] = one;
    const k = raw.mn && typeof raw.mn === 'object' ? Number(raw.mn[id]) : NaN;
    if (Number.isInteger(k) && k > one.length && k <= 8) mn[id] = k;
  }
  const fv = typeof albNormalizeFavShare === 'function' ? albNormalizeFavShare(raw.fv) : null;
  const bd = {};
  if (raw.bd && typeof raw.bd === 'object' && !Array.isArray(raw.bd)) for (const id of ALF_IDS) {
    const t = raw.bd[id];
    if (t === 0 || t === 1 || t === 2) bd[id] = t;
  }
  return {
    v: 1,
    fu,
    dy,
    ac: alfNormalizeAc(raw.ac),
    ms,
    mn,
    ...(fv ? {
      fv
    } : {}),
    ...(Object.keys(bd).length ? {
      bd
    } : {})
  };
};
const assistantLifeFriendNormalizeHouse = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  try {
    if (JSON.stringify(raw).length > ALF_HOUSE_MAX_CHARS) return null;
  } catch {
    return null;
  }
  const ids = Array.isArray(raw.ids) ? [...new Set(raw.ids.filter(alfValidId))].slice(0, 12) : [];
  const r = {};
  for (const id of ids) {
    const x = raw.r && typeof raw.r === 'object' ? raw.r[id] : null;
    if (!x || typeof x !== 'object') continue;
    r[id] = {
      at: x.at === 'out' ? 'out' : 'home',
      d: typeof x.d === 'string' && ASSISTANT_LIFE_DOINGS[x.d] ? x.d : 'idle',
      m: typeof x.m === 'string' && ASSISTANT_LIFE_MOODS[x.m] ? x.m : 'happy'
    };
    if (r[id].at === 'out' && typeof x.p === 'string' && x.p !== 'home' && typeof ASSISTANT_LIFE_PLACES !== 'undefined' && ASSISTANT_LIFE_PLACES[x.p]) r[id].p = x.p;
    const furn = typeof ASSISTANT_LIFE_FURNITURE !== 'undefined' && Array.isArray(ASSISTANT_LIFE_FURNITURE) ? ASSISTANT_LIFE_FURNITURE : [];
    if (x.fu && typeof x.fu === 'object') {
      const fu = {};
      for (const [k, slot] of [['c', 'ceil'], ['w', 'wall'], ['f', 'floor']]) {
        const f = furn.find(y => y.key === x.fu[k]);
        if (f && f.slot === slot) fu[k] = f.key;
      }
      if (Object.keys(fu).length) r[id].fu = fu;
    }
  }
  const dy = (Array.isArray(raw.dy) ? raw.dy : []).slice(0, 3).map(d => d && typeof d.x === 'string' ? {
    t: /^\d{1,2}:\d{2}$/.test(d.t) ? d.t : '',
    x: d.x.replace(/[{}<>]/g, '').slice(0, 40)
  } : null).filter(d => d && d.x);
  const ac1 = alfNormalizeAc(raw.ac1 ? [raw.ac1] : [])[0] || null;
  return {
    v: 1,
    ids,
    r,
    ...(dy.length ? {
      dy
    } : {}),
    ...(ac1 ? {
      ac1
    } : {})
  };
};
const alfHomeIds = house => house ? house.ids.filter(id => house.r[id] && house.r[id].at === 'home') : [];
const ALF_STORE = {
  state: {
    loaded: false,
    st: alfDefaultState(),
    settings: normalizeAssistantLifeFriendSettings(null),
    known: {},
    intro: false,
    mode: null,
    ready: true,
    selfId: null,
    roster: [],
    houses: {},
    more: {},
    visits: [],
    busy: false,
    scene: null
  },
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {}
    }
  },
  set(patch) {
    this.state = {
      ...this.state,
      ...patch
    };
    this.emit();
  },
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const [a, b, c, d] = await Promise.all([ALF_KEY, ALF_SETTINGS_KEY, ALF_KNOWN_KEY, ALF_INTRO_KEY].map(k => storeGet(k, null, false).catch(() => null)));
      this.set({
        loaded: true,
        st: alfRollDay(normalizeAssistantLifeFriend(a), alfDay()),
        settings: normalizeAssistantLifeFriendSettings(b),
        known: normalizeAssistantLifeFriendKnown(c),
        intro: d === true
      });
      return this.state;
    })();
    return this.loading;
  }
};
const alfSaveSt = st => {
  ALF_STORE.set({
    st
  });
  try {
    storeSet(ALF_KEY, st, false);
  } catch {}
};
const alfSaveSettings = settings => {
  ALF_STORE.set({
    settings
  });
  try {
    storeSet(ALF_SETTINGS_KEY, settings, false);
  } catch {}
};
const alfSaveKnown = known => {
  ALF_STORE.set({
    known
  });
  try {
    storeSet(ALF_KNOWN_KEY, known, false);
  } catch {}
};
const alfToday = () => {
  const day = alfDay();
  const cur = ALF_STORE.state.st;
  const st = alfRollDay(cur, day);
  if (st !== cur) alfSaveSt(st);
  return st;
};
const useAssistantLifeFriendState = () => {
  const [s, setS] = React.useState(ALF_STORE.state);
  React.useEffect(() => {
    const fn = x => setS(x);
    ALF_STORE.listeners.add(fn);
    void ALF_STORE.load();
    setS(ALF_STORE.state);
    return () => {
      ALF_STORE.listeners.delete(fn);
    };
  }, []);
  return s;
};
let _alfUnavailable = false;
const alfRequest = async (path, {
  method = 'GET',
  body = null,
  prefer = null,
  soft = false
} = {}) => {
  if (_alfUnavailable) {
    const e = new Error('assistant life friend tables are not ready');
    e.notReady = true;
    throw e;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), typeof FRIENDS_TIMEOUT_MS !== 'undefined' ? FRIENDS_TIMEOUT_MS : 8000);
  try {
    const headers = prefer ? {
      ...SB_HEADERS,
      'Content-Type': 'application/json',
      'Prefer': prefer
    } : {
      ...SB_HEADERS,
      'Content-Type': 'application/json'
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers,
      cache: 'no-store',
      signal: controller.signal,
      body: body === null ? undefined : JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      if (soft && _isMissingTableError(res.status, text)) {
        const e = new Error('alf soft table missing');
        e.missing = true;
        throw e;
      }
      if (_isMissingTableError(res.status, text)) {
        _alfUnavailable = true;
        ALF_STORE.set({
          ready: false
        });
        const e = new Error('assistant life friend tables are not ready');
        e.notReady = true;
        throw e;
      }
      const e = new Error(`alf ${method} ${path.split('?')[0]} ${res.status}`);
      e.status = res.status;
      e.body = text;
      throw e;
    }
    return text ? JSON.parse(text) : [];
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error('alf request timed out');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
const alfQuoteIn = ids => ids.map(id => `"${id}"`).join(',');
let _alfModeLoading = null;
const alfLoadMode = () => {
  if (ALF_STORE.state.mode) return Promise.resolve(ALF_STORE.state.mode);
  if (_alfModeLoading) return _alfModeLoading;
  _alfModeLoading = (async () => {
    let mode = 'thin';
    try {
      const rows = await alfRequest(`${ALF_TABLE_SWITCH}?select=mode&id=eq.1`);
      const m = Array.isArray(rows) && rows[0] ? rows[0].mode : null;
      mode = ['on', 'thin', 'off'].includes(m) ? m : 'thin';
    } catch (e) {
      mode = e && e.notReady ? 'off' : 'thin';
    }
    ALF_STORE.set({
      mode
    });
    return mode;
  })();
  return _alfModeLoading;
};
const alfLimits = () => ALF_LIMITS[ALF_STORE.state.mode === 'on' ? 'on' : 'thin'];
const alfSelf = async () => {
  if (ALF_STORE.state.selfId) return ALF_STORE.state.selfId;
  const id = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
  const safe = alfSafeOther(id);
  if (safe) ALF_STORE.set({
    selfId: safe
  });
  return safe;
};
let _alfRosterAt = 0;
const alfRoster = async (force = false) => {
  const self = await alfSelf();
  if (!self || typeof sbFetchFriendRoster !== 'function') return [];
  if (!force && Date.now() - _alfRosterAt < alfLimits().readMs) return ALF_STORE.state.roster;
  try {
    const list = await sbFetchFriendRoster(self);
    const roster = (Array.isArray(list) ? list : []).map(f => alfSafeOther(f.otherId) ? {
      id: f.otherId,
      name: alfStr(f.userName, 20) || '名無しのブリーダー'
    } : null).filter(Boolean).slice(0, 60);
    _alfRosterAt = Date.now();
    ALF_STORE.set({
      roster
    });
    return roster;
  } catch {
    return ALF_STORE.state.roster;
  }
};
let _alfHousesAt = 0;
let _alfHousesDay = null;
let _alfHousesMax = null;
const alfFetchHouses = async (force = false) => {
  if (_alfUnavailable) return ALF_STORE.state.houses;
  const mode = await alfLoadMode();
  if (mode === 'off') return {};
  const roster = await alfRoster();
  const muted = new Set(ALF_STORE.state.settings.muted);
  const ids = roster.map(f => f.id).filter(id => !muted.has(id));
  if (!ids.length) {
    ALF_STORE.set({
      houses: {}
    });
    return {};
  }
  const day = alfDay();
  if (!force && Date.now() - _alfHousesAt < alfLimits().readMs) return ALF_STORE.state.houses;
  if (!force && mode === 'thin' && _alfHousesDay === day) return ALF_STORE.state.houses;
  try {
    const since = _alfHousesMax ? `&updated_at=gt.${encodeURIComponent(_alfHousesMax)}` : '';
    const rows = await alfRequest(`${ALF_TABLE_HOUSES}?select=breeder_id,open,house,updated_at&breeder_id=in.(${alfQuoteIn(ids)})${since}`);
    const houses = {
      ...ALF_STORE.state.houses
    };
    for (const row of Array.isArray(rows) ? rows : []) {
      const id = alfSafeOther(row && row.breeder_id);
      if (!id) continue;
      const at = Date.parse(row.updated_at);
      houses[id] = {
        open: row.open !== false,
        house: assistantLifeFriendNormalizeHouse(row.house),
        at: Number.isFinite(at) ? at : 0
      };
      if (typeof row.updated_at === 'string' && (!_alfHousesMax || row.updated_at > _alfHousesMax)) _alfHousesMax = row.updated_at;
    }
    for (const id of Object.keys(houses)) if (!ids.includes(id)) delete houses[id];
    _alfHousesAt = Date.now();
    _alfHousesDay = day;
    ALF_STORE.set({
      houses
    });
    return houses;
  } catch {
    return ALF_STORE.state.houses;
  }
};
const alfOpenHouses = (kind = 'go', now = Date.now()) => {
  const s = ALF_STORE.state;
  const muted = new Set(s.settings.muted);
  const fresh = ALF_FRESH_DAYS[kind] * 86400000;
  return s.roster.map(f => ({
    ...f,
    ...(s.houses[f.id] || {})
  })).filter(f => f.open && f.house && f.house.ids.length && !muted.has(f.id) && now - (f.at || 0) <= fresh).sort((a, b) => (b.at || 0) - (a.at || 0));
};
let _alfVisitsAt = 0;
const alfFetchVisits = async (force = false) => {
  if (_alfUnavailable) return ALF_STORE.state.visits;
  const mode = await alfLoadMode();
  if (mode === 'off') return [];
  const self = await alfSelf();
  if (!self) return [];
  if (!force && Date.now() - _alfVisitsAt < alfLimits().readMs) return ALF_STORE.state.visits;
  try {
    const from = alfDayShift(alfDay(), -7);
    const rows = await alfRequest(`${ALF_TABLE_VISITS}?select=id,kind,visitor_id,host_id,day,assistants,word,thanks,note,note_to,created_at&or=(host_id.eq.${self},visitor_id.eq.${self})&day=gte.${from}&order=created_at.desc&limit=60`);
    const visits = (Array.isArray(rows) ? rows : []).map(r => r && Number.isFinite(r.id) && ['go', 'come', 'player'].includes(r.kind) && alfSafeOther(r.visitor_id) && alfSafeOther(r.host_id) ? {
      id: r.id,
      kind: r.kind,
      visitor: r.visitor_id,
      host: r.host_id,
      day: String(r.day || '').slice(0, 10),
      ids: Array.isArray(r.assistants) ? r.assistants.filter(alfValidId).slice(0, 2) : [],
      word: r.word === 12 ? 12 : alfInt(r.word, 0, ALF_WORDS - 1),
      thanks: r.thanks == null ? null : alfInt(r.thanks, 0, ALF_THANKS - 1),
      at: Date.parse(r.created_at) || 0,
      note: typeof r.note === 'string' ? alfNoteShow(r.note) : '',
      noteTo: alfValidId(r.note_to) ? r.note_to : null
    } : null).filter(Boolean);
    _alfVisitsAt = Date.now();
    ALF_STORE.set({
      visits
    });
    return visits;
  } catch {
    return ALF_STORE.state.visits;
  }
};
const alfRefusalText = e => {
  const b = String(e && (e.body || e.message) || '');
  if (e && e.notReady) return 'フレンドの家との行き来は、いま準備中です';
  if (/フレンドではありません/.test(b)) return 'フレンドではなくなったため、置き手紙を残せませんでした';
  if (/切にしています/.test(b)) return 'あなたか相手が行き来を「切」にしているため、置き手紙を残せませんでした';
  if (/今日はもう/.test(b)) return '今日はもう訪ねられません(朝4時に戻ります)';
  if (/止めています/.test(b)) return 'フレンドの家との行き来は、いまお休み中です';
  if (/日付/.test(b)) return '端末の日付と時刻がずれているようです。合わせてからもう1度';
  if (/連絡先/.test(b) || /alf_visits_note/.test(b)) return '連絡先のような文は置けません。ひとことを書き直してください';
  if (e && e.status === 409 || /23505|duplicate/.test(b)) return '今日はこの家にもう置き手紙を残しました';
  return '通信がうまくいきませんでした(時間をおいてもう1度)';
};
const alfPostVisitR = async ({
  kind,
  visitor,
  host,
  ids = [],
  word = 0,
  note = '',
  noteTo = null
}) => {
  try {
    const extra = {
      ...(note ? {
        note
      } : {}),
      ...(noteTo && alfValidId(noteTo) ? {
        note_to: noteTo
      } : {})
    };
    await alfRequest(ALF_TABLE_VISITS, {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        kind,
        visitor_id: visitor,
        host_id: host,
        day: alfDay(),
        assistants: ids,
        word,
        ...extra
      }
    });
    return {
      ok: true,
      reason: ''
    };
  } catch (e) {
    return {
      ok: false,
      reason: alfRefusalText(e)
    };
  }
};
const alfPostVisit = async args => (await alfPostVisitR(args)).ok;
const alfSig = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};
const alfPublish = async (life, metIds, now = Date.now(), {
  force = false
} = {}) => {
  if (_alfUnavailable) return false;
  const mode = await alfLoadMode();
  if (mode === 'off') return false;
  const self = await alfSelf();
  if (!self) return false;
  const st = alfToday();
  const settings = ALF_STORE.state.settings;
  try {
    _alfActCache = settings.act ? await alfCollectActivity(now) : [];
  } catch {
    _alfActCache = [];
  }
  const house = settings.show ? alfBuildHouse(life, metIds) : {};
  const sig = alfSig(`${alfDay(now)}|${settings.open ? 1 : 0}|${JSON.stringify(house)}`);
  if (!force && st.sentAt) {
    if (sig === st.sentSig) return false;
    if (now - st.sentAt < alfLimits().sendMs) return false;
  }
  try {
    await alfRequest(`${ALF_TABLE_HOUSES}?on_conflict=breeder_id`, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        breeder_id: self,
        open: settings.open,
        house
      }
    });
    alfSaveSt({
      ...alfToday(),
      sentAt: now,
      sentSig: sig
    });
    if (typeof alfMsPublish === 'function') void alfMsPublish(self, Array.isArray(house.ids) ? house.ids : Array.isArray(metIds) ? metIds : [], settings.show && settings.ms, now, {
      force
    });
    void alfPublishMore(self, settings.show ? alfFitMasmon({
      ...alfBuildMore(house.ids),
      ...(settings.act ? {
        ac: _alfActCache || []
      } : {}),
      ...(() => {
        const fv = typeof albFavShare === 'function' ? albFavShare(house.ids) : null;
        return fv ? {
          fv
        } : {};
      })()
    }, alfMasmonShare(house.ids)) : {});
    return true;
  } catch {
    return false;
  }
};
let _alfMoreMissing = false;
let _alfMoreSig = '';
const alfPublishMore = async (self, more) => {
  if (_alfMoreMissing || !self) return false;
  const sig = alfSig(JSON.stringify(more));
  if (sig === _alfMoreSig) return false;
  try {
    await alfRequest(`${ALF_TABLE_MORE}?on_conflict=breeder_id`, {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        breeder_id: self,
        more
      },
      soft: true
    });
    _alfMoreSig = sig;
    return true;
  } catch (e) {
    if (e && e.missing) _alfMoreMissing = true;
    return false;
  }
};
const alfFetchMore = async hostId => {
  if (_alfMoreMissing || !alfSafeOther(hostId)) return null;
  try {
    const rows = await alfRequest(`${ALF_TABLE_MORE}?select=more,updated_at&breeder_id=eq.${encodeURIComponent(hostId)}&limit=1`, {
      soft: true
    });
    const m = Array.isArray(rows) && rows[0] ? assistantLifeFriendNormalizeMore(rows[0].more) : null;
    ALF_STORE.set({
      more: {
        ...ALF_STORE.state.more,
        [hostId]: m
      }
    });
    return m;
  } catch (e) {
    if (e && e.missing) _alfMoreMissing = true;
    return null;
  }
};
const alfEnsureHouse = async ({
  force = false
} = {}) => {
  if (typeof ASSISTANT_LIFE_STORE === 'undefined') return false;
  try {
    await ASSISTANT_LIFE_STORE.load();
  } catch {
    return false;
  }
  const life = ASSISTANT_LIFE_STORE.state.life;
  const st = alfToday();
  const sentToday = st.sentAt && alfDay(st.sentAt) === st.day;
  if (sentToday && !force) return true;
  const metIds = [...new Set([...(life && life.groups || []).flatMap(g => g.ids), ...Object.keys(life && life.solo || {})])];
  return alfPublish(life, metIds, Date.now(), {
    force: true
  });
};
const ALF_SLOT12_CHANCE = 0.5;
const assistantLifeFriendPickOuting = ({
  life,
  ids,
  houses,
  st,
  settings,
  mode,
  pendingIds = [],
  abs,
  salt = ''
}) => {
  if (!life || mode === 'off' || !settings || !settings.open) return null;
  const lim = ALF_LIMITS[mode === 'on' ? 'on' : 'thin'];
  if ((st.go || 0) >= lim.go) return null;
  if (life.slot === 'late') return null;
  const busy = new Set(pendingIds || []);
  const cand = (ids || []).filter(id => {
    const s = life.solo && life.solo[id];
    return alfValidId(id) && s && s.place === 'home' && s.doing !== 'sleep' && s.reason !== 'distance' && !busy.has(id);
  }).sort();
  if (!cand.length) return null;
  const rand = assistantLifeRng(`${salt}|friend|${abs}|${cand.join(',')}`);
  const social = cand.reduce((t, id) => t + (ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].social || 0.5), 0) / cand.length;
  const chance = Math.min(0.6, 0.15 + 0.3 * social) * (life.slot === 'night' ? 0.7 : 1) * ALF_SLOT12_CHANCE;
  if (rand() >= chance) return null;
  const muted = new Set(settings.muted || []);
  const went = st.went || {};
  const last = new Set(st.lastHosts || []);
  const w = {};
  for (const h of houses || []) {
    if (!h || !alfSafeOther(h.id) || went[h.id] || muted.has(h.id) || !h.house || !alfHomeIds(h.house).length) continue;
    w[h.id] = (last.has(h.id) ? 0.3 : 1) * (1 + Math.min(1, (h.known || 0) / 10));
  }
  const host = assistantLifePickWeighted(w, rand);
  if (!host) return null;
  const order = [...cand];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const two = order.length >= 2 && rand() < 0.35;
  const h = houses.find(x => x.id === host);
  return {
    host,
    name: h.name,
    ids: order.slice(0, two ? 2 : 1).sort(),
    theirs: alfHomeIds(h.house).slice(0, 2),
    word: Math.floor(rand() * ALF_WORDS)
  };
};
const assistantLifeFriendPickCome = ({
  houses,
  st,
  settings,
  mode,
  myHome = [],
  seed = ''
}) => {
  if (mode !== 'on' || !settings || !settings.open || !settings.come) return null;
  if ((st.come || 0) >= ALF_LIMITS.on.come) return null;
  const done = new Set((st.came || []).map(c => c.host));
  const muted = new Set(settings.muted || []);
  const list = (houses || []).filter(h => h && alfSafeOther(h.id) && !done.has(h.id) && !muted.has(h.id) && alfHomeIds(h.house).length);
  if (!list.length) return null;
  const rand = assistantLifeRng(`${seed}|come|${st.day}|${st.come}`);
  if (rand() >= 0.5) return null;
  const h = list[Math.floor(rand() * list.length)];
  const theirs = alfHomeIds(h.house);
  const aid = theirs[Math.floor(rand() * theirs.length)];
  const mine = myHome.length ? myHome[Math.floor(rand() * myHome.length)] : null;
  return {
    host: h.id,
    name: h.name,
    aid,
    mine
  };
};
let _alfGiftSender = null;
const assistantLifeFriendSetGiftSender = fn => {
  _alfGiftSender = typeof fn === 'function' ? fn : null;
};
const alfGiveBeatP = async (kind, giftId, st) => {
  const want = ALF_BEAT_P[kind] || 0;
  const amount = kind === 'look' ? want : Math.max(0, Math.min(want, ALF_BEAT_P.dayMax - (st.beatP || 0)));
  if (!amount || !_alfGiftSender) return 0;
  let ok = false;
  try {
    ok = await _alfGiftSender({
      id: giftId,
      title: kind === 'look' ? 'フレンドの家へ遊びに行ったおみやげ' : '助手のフレンドの家のおみやげ',
      source: 'assistantLifeFriend',
      rewards: [{
        type: 'beatPoint',
        amount
      }]
    });
  } catch {
    ok = false;
  }
  return ok ? amount : 0;
};
const alfAddKnown = pairs => {
  const known = {
    ...ALF_STORE.state.known
  };
  for (const k of pairs) known[k] = (known[k] || 0) + 1;
  alfSaveKnown(normalizeAssistantLifeFriendKnown(known));
};
const alfBond = (ids, action) => {
  if (typeof assistantPeerAddPlayerBond === 'function') {
    try {
      assistantPeerAddPlayerBond(ids, action);
    } catch {}
  }
};
const assistantLifeFriendSeeOuting = async (which = 'out') => {
  await ALF_STORE.load();
  let st = alfToday();
  const o = st[which];
  if (!o || o.rewarded) {
    if (o && !o.seen) alfSaveSt({
      ...st,
      [which]: {
        ...o,
        seen: true
      }
    });
    return null;
  }
  const sameDay = o.day === st.day;
  if (sameDay) {
    alfBond(o.ids, 'friendGo');
    if (o.ids.length === 2 && typeof assistantPeerGain === 'function') {
      try {
        await assistantPeerGain(o.ids[0], o.ids[1], 'friend');
      } catch {}
    }
  }
  st = alfToday();
  const got = await alfGiveBeatP('go', `alf_go_${o.day || st.day}_${o.host.slice(0, 12)}`, st);
  const firstHere = !st.photos.some(p => p.host === o.host);
  const photos = firstHere ? [...st.photos, {
    host: o.host,
    name: o.name,
    day: o.day || st.day,
    ids: o.ids,
    theirs: o.theirs
  }].slice(-60) : st.photos;
  alfSaveSt({
    ...st,
    beatP: st.beatP + got,
    photos,
    [which]: {
      ...o,
      seen: true,
      rewarded: true
    }
  });
  alfAddKnown(o.ids.flatMap(a => o.theirs.map(b => `${a}|${o.host}|${b}`)));
  return {
    beatP: got,
    photo: firstHere,
    bond: sameDay
  };
};
const assistantLifeFriendSeeCome = async i => {
  await ALF_STORE.load();
  const st = alfToday();
  const c = st.came[i];
  if (!c || c.seen) return null;
  if (c.mine) alfBond([c.mine], 'friendWelcome');
  if (typeof albIncoming === 'function' && typeof albLoad === 'function') {
    try {
      await albLoad();
      albIncoming([[c.host, st.day || alfDay()]]);
    } catch {}
  }
  const came = st.came.map((x, j) => j === i ? {
    ...x,
    seen: true
  } : x);
  alfSaveSt({
    ...st,
    came
  });
  if (c.mine) alfAddKnown([`${c.mine}|${c.host}|${c.aid}`]);
  return {
    mine: c.mine
  };
};
const assistantLifeFriendOnSlot = async (life, slot, now = Date.now()) => {
  if (!alfEnabled() || !life) return;
  await ALF_STORE.load();
  let st = alfToday();
  if (st.out && st.out.abs !== slot.abs) {
    st = {
      ...st,
      back: st.out,
      out: null
    };
    alfSaveSt(st);
  }
  const metIds = [...new Set([...(life.groups || []).flatMap(g => g.ids), ...Object.keys(life.solo || {})])];
  void alfPublish(life, metIds, now);
  if (st.out) return;
  const mode = await alfLoadMode();
  if (mode === 'off' || _alfUnavailable) return;
  const self = await alfSelf();
  if (!self) return;
  await alfFetchHouses();
  const known = ALF_STORE.state.known;
  const houses = alfOpenHouses('go', now).map(h => ({
    ...h,
    known: Object.entries(known).filter(([k]) => k.split('|')[1] === h.id).reduce((t, [, n]) => t + n, 0)
  }));
  const pending = typeof assistantLifeRelPending === 'function' ? (assistantLifeRelPending() || {}).ids || [] : [];
  const pick = assistantLifeFriendPickOuting({
    life,
    ids: metIds,
    houses,
    st: alfToday(),
    settings: ALF_STORE.state.settings,
    mode,
    pendingIds: pending,
    abs: slot.abs,
    salt: life.salt || ''
  });
  if (!pick) return;
  if (!(await alfEnsureHouse())) return;
  const ok = await alfPostVisit({
    kind: 'go',
    visitor: self,
    host: pick.host,
    ids: pick.ids,
    word: pick.word
  });
  if (!ok) return;
  const cur = alfToday();
  alfSaveSt({
    ...cur,
    go: cur.go + 1,
    went: {
      ...cur.went,
      [pick.host]: 1
    },
    out: {
      abs: slot.abs,
      day: cur.day,
      ...pick,
      seen: false,
      rewarded: false
    }
  });
  if (typeof assistantLifeDiaryAdd === 'function') {
    try {
      void assistantLifeDiaryAdd(`🏘 ${pick.ids.map(assistantLifeName).join('・')} ${pick.name}さんの家へ`, pick.ids, {
        kind: 'friend',
        now
      });
    } catch {}
  }
};
const assistantLifeFriendOnOpen = async (life, now = Date.now()) => {
  if (!alfEnabled()) return;
  await ALF_STORE.load();
  const mode = await alfLoadMode();
  if (mode === 'off' || _alfUnavailable) return;
  const self = await alfSelf();
  if (!self) return;
  await alfEnsureHouse();
  await alfFetchHouses();
  void alfFetchVisits();
  void assistantLifeFriendRequestScenes(life);
  const st = alfToday();
  const myHome = life ? Object.entries(life.solo || {}).filter(([id, s]) => alfValidId(id) && s.place === 'home' && s.doing !== 'sleep').map(([id]) => id).filter(id => !(st.out && st.out.ids.includes(id))) : [];
  const pick = assistantLifeFriendPickCome({
    houses: alfOpenHouses('come', now),
    st,
    settings: ALF_STORE.state.settings,
    mode,
    myHome,
    seed: `${self}|${life && life.abs}`
  });
  if (!pick) return;
  const ok = await alfPostVisit({
    kind: 'come',
    visitor: pick.host,
    host: self,
    ids: [pick.aid]
  });
  if (!ok) return;
  const cur = alfToday();
  alfSaveSt({
    ...cur,
    come: cur.come + 1,
    came: [...cur.came, {
      ...pick,
      seen: false
    }].slice(0, 2)
  });
  if (typeof assistantLifeDiaryAdd === 'function') {
    try {
      void assistantLifeDiaryAdd(`🏘 ${pick.name}さんの${assistantLifeName(pick.aid)}が来た`, pick.mine ? [pick.mine] : [], {
        kind: 'friend',
        now
      });
    } catch {}
  }
};
const assistantLifeFriendCanLook = hostId => {
  const st = ALF_STORE.state.st;
  const lim = alfLimits();
  if (ALF_STORE.state.mode === 'off' || !ALF_STORE.state.settings.open) return 'off';
  if (st.looked && st.looked[hostId]) return 'done';
  if ((st.look || 0) >= lim.look) return 'max';
  return 'ok';
};
const assistantLifeFriendLeaveNote = async (hostId, {
  word = 0,
  talked = [],
  name = '',
  note = '',
  noteTo = null
} = {}) => {
  await ALF_STORE.load();
  alfToday();
  const can = assistantLifeFriendCanLook(hostId);
  if (can !== 'ok') return {
    ok: false,
    reason: can === 'done' ? '今日はこの家にもう置き手紙を残しました' : can === 'max' ? '今日はもう訪ねられません(朝4時に戻ります)' : 'フレンドの家との行き来が「切」になっています'
  };
  const self = await alfSelf();
  if (!self) return {
    ok: false,
    reason: 'この端末では、まだフレンドの機能が使えません'
  };
  if (!(await alfEnsureHouse())) return {
    ok: false,
    reason: 'あなたの家の様子をまだ届けられていません。電波のよい所でもう1度'
  };
  const ids = [...new Set((talked || []).filter(alfValidId))].slice(0, 2);
  const nc = alfNoteCheck(note);
  if (!nc.ok) return {
    ok: false,
    reason: nc.reason
  };
  if (word === ALF_WORD_FREE && !nc.text) return {
    ok: false,
    reason: '言葉を書くか、下の一言を選んでください'
  };
  const r = await alfPostVisitR({
    kind: 'player',
    visitor: self,
    host: hostId,
    ids,
    word: word === ALF_WORD_FREE ? ALF_WORD_FREE : alfInt(word, 0, ALF_WORDS - 1),
    note: nc.text,
    noteTo: alfValidId(noteTo) ? noteTo : null
  });
  if (!r.ok) return {
    ok: false,
    reason: r.reason
  };
  if (typeof alfSentRecord === 'function') void alfSentRecord({
    host: hostId,
    name,
    to: alfValidId(noteTo) ? noteTo : null,
    word: word === ALF_WORD_FREE ? ALF_WORD_FREE : alfInt(word, 0, ALF_WORDS - 1),
    note: nc.text
  });
  if (typeof missionNotify === 'function') {
    missionNotify('friendVisit');
    missionNotify('assistantTouch');
  }
  const cur = alfToday();
  const firstHere = !cur.photos.some(p => p.host === hostId);
  const photos = firstHere ? [...cur.photos, {
    host: hostId,
    name: alfStr(name, 20) || 'フレンド',
    day: cur.day,
    ids: [],
    theirs: ids
  }].slice(-60) : cur.photos;
  const marked = {
    ...cur,
    look: cur.look + 1,
    looked: {
      ...cur.looked,
      [hostId]: 1
    },
    photos
  };
  alfSaveSt(marked);
  const got = await alfGiveBeatP('look', `alf_player_${cur.day}_${hostId.slice(0, 12)}`, marked);
  return {
    ok: true,
    beatP: got,
    photo: firstHere
  };
};
const ALF_NOTE_MAX = 40;
const ALF_NOTE_PERSONAL = /〒|丁目|番地|住所|本名|学校|中学|高校|小学/;
const alfNoteClean = raw => typeof cardChatClean === 'function' ? cardChatClean(raw, ALF_NOTE_MAX) : [...String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, ALF_NOTE_MAX).join('');
const alfNoteCheck = raw => {
  const text = alfNoteClean(raw);
  if (!text) return {
    ok: true,
    text: ''
  };
  if (typeof cardChatContact === 'function' && cardChatContact(text) || /https?:|www\.|@[a-z0-9_]{3,}/i.test(text) || /[0-9０-９]{7,}/.test(text.replace(/[\s\-ー－]/g, ''))) return {
    ok: false,
    text,
    reason: '連絡先(ID・URL・電話番号など)は書けません'
  };
  if (ALF_NOTE_PERSONAL.test(text)) return {
    ok: false,
    text,
    reason: '住所・本名・学校など、自分のことが分かる言葉は書けません'
  };
  return {
    ok: true,
    text: typeof cardChatMask === 'function' ? cardChatMask(text) : text
  };
};
const alfNoteShow = raw => {
  const c = alfNoteCheck(raw);
  return c.ok ? c.text : '';
};
const assistantLifeFriendNotes = (s = ALF_STORE.state) => {
  const self = s.selfId;
  const names = Object.fromEntries((s.roster || []).map(f => [f.id, f.name]));
  const muted = new Set(s.settings.muted);
  return (s.visits || []).map(v => {
    if (v.host === self && (v.kind === 'go' || v.kind === 'player') && names[v.visitor] && !muted.has(v.visitor)) return {
      ...v,
      who: v.visitor,
      name: names[v.visitor],
      dir: 'in'
    };
    if (v.visitor === self && v.kind === 'come' && names[v.host]) return {
      ...v,
      who: v.host,
      name: names[v.host],
      dir: 'away'
    };
    return null;
  }).filter(Boolean);
};
const assistantLifeFriendUnseen = (s = ALF_STORE.state) => {
  const seen = new Set(s.st.seen);
  const notes = assistantLifeFriendNotes(s).filter(n => !seen.has(n.id)).length;
  return notes + s.st.came.filter(c => !c.seen).length + (s.st.back && !s.st.back.seen ? 1 : 0);
};
const assistantLifeFriendMarkSeen = () => {
  const st = alfToday();
  const ids = assistantLifeFriendNotes().map(n => n.id);
  const seen = [...new Set([...st.seen, ...ids])].slice(-200);
  if (seen.length !== st.seen.length) alfSaveSt({
    ...st,
    seen
  });
};
const assistantLifeFriendThanks = async (visitId, k) => {
  const n = alfInt(k, 0, ALF_THANKS - 1);
  try {
    await alfRequest(`${ALF_TABLE_VISITS}?id=eq.${Math.floor(visitId)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        thanks: n
      }
    });
    ALF_STORE.set({
      visits: ALF_STORE.state.visits.map(v => v.id === visitId ? {
        ...v,
        thanks: n
      } : v)
    });
    return true;
  } catch {
    return false;
  }
};
const assistantLifeFriendSetSettings = patch => {
  const settings = normalizeAssistantLifeFriendSettings({
    ...ALF_STORE.state.settings,
    ...patch
  });
  alfSaveSettings(settings);
  const st = ALF_STORE.state.st;
  alfSaveSt({
    ...st,
    sentSig: '',
    sentAt: 0
  });
  if (ALF_STORE.state.loaded && typeof ASSISTANT_LIFE_STORE !== 'undefined') {
    const life = ASSISTANT_LIFE_STORE.state.life;
    void alfPublish(life, [...new Set([...(life.groups || []).flatMap(g => g.ids), ...Object.keys(life.solo || {})])]);
  }
};
const assistantLifeFriendMute = (hostId, on) => {
  const muted = ALF_STORE.state.settings.muted.filter(x => x !== hostId);
  assistantLifeFriendSetSettings({
    muted: on ? [...muted, hostId] : muted
  });
};
const assistantLifeFriendAwayOf = id => {
  if (!alfEnabled()) return null;
  const o = ALF_STORE.state.st.out;
  if (!o || !o.ids.includes(id)) return null;
  const cur = typeof assistantLifeCurrent === 'function' ? assistantLifeCurrent() : null;
  return cur && cur.abs === o.abs ? o : null;
};
const ALF_GO_LINES = Object.freeze({
  mua: ['おじゃましまーす♪ {f}、遊びに来ちゃった！', '{h}さんの家、まぢかわいいぢゃん！'],
  kiki: ['おじゃまします。{f}さん、今日はよろしくお願いしまつ♪', '{h}さんのお家、落ち着きますね。'],
  momosuke: ['ももが遊びに来てあげたよ！！{f}、うれしいでしょw', '{h}さんの家、なかなかセンスいいじゃん♡'],
  dra: ['よっ、{f}。遊びに来たからな、えへへ', '{h}さんの家、いい匂いするな。おやつあるか？'],
  atsu: ['とりあえず来てみた笑 {f}、元気？', '{h}さんの家、居心地いいな笑'],
  kyuko: ['ほい！{f}、遊びに来たよ〜', '{h}さんの家、片づいてて動きやすいねぇ。'],
  sorashido: ['{f}、来ましたよー！ おじゃまします笑', '{h}さんの家、でーじいい感じですね笑'],
  erubin: ['こんにちは、{f}。おじゃまするね', '{h}さんの家、あったかい感じがするね。']
});
const ALF_REPLY_LINES = Object.freeze({
  mua: ['{v}ぢゃん！いらっしゃーい♪', 'ゆっくりしてってね！'],
  kiki: ['{v}さん、いらっしゃいませ♪', 'お茶をいれますね。'],
  momosuke: ['{v}！ももの家へようこそ！！', 'しかたないから遊んであげる♡'],
  dra: ['おっ、{v}か。上がってけよな', 'おやつ、半分こしような'],
  atsu: ['{v}じゃん、いらっしゃい笑', 'てか座って座って笑'],
  kyuko: ['おけ〜、{v}いらっしゃい！', 'ちょうどひと息つくとこだったんだぁ。'],
  sorashido: ['{v}！ よく来てくれましたねー！', 'なんくるないさ〜、くつろいでいってください笑'],
  erubin: ['{v}、来てくれたんだね', '寒くなかった？ゆっくりしてね']
});
const ALF_SAME_LINES = Object.freeze({
  mua: 'もうひとりのあたし！？まぢ！？',
  kiki: '私がもうひとり…ふしぎな気分でつ。',
  momosuke: 'ももが2人！？かわいさも2倍じゃん！！',
  dra: 'おでがもうひとりいるな…えへへ',
  atsu: '俺がいる笑 なんか照れるな笑',
  kyuko: 'え、俺？ぐぬぬぬ、どっちが本物だぁ',
  sorashido: 'うぉぉぉ！ 自分がもうひとりいます・・・！',
  erubin: '自分と会うって、なんだかくすぐったいね'
});
const ALF_BACK_LINES = Object.freeze({
  mua: 'ただいま〜！{h}さんの家、楽しかったぢゃん♪',
  kiki: 'ただいま戻りました。{h}さんのお家、素敵でしたよ。',
  momosuke: 'ただいま！！{name}、おみやげあるよ♡',
  dra: 'ただいまだな。{h}さんの家、また行きたいな',
  atsu: 'ただいま笑 {h}さんの家、よかったよ笑',
  kyuko: 'ただいまぁ。{h}さんの家で、いい話できたよ〜',
  sorashido: 'ただいまです！ {h}さんの家、でーじ楽しかったです笑',
  erubin: 'ただいま。{h}さんの家の話、聞いてくれる？'
});
const ALF_GUEST_LINES = Object.freeze({
  mua: '{h}さんちから遊びに来たよ♪',
  kiki: '{h}さんのところから参りました。おじゃまします。',
  momosuke: '{h}さんちのももだよ！！遊びに来た！',
  dra: '{h}さんちから来たからな。おじゃまするぞ',
  atsu: '{h}さんちから来た笑 おじゃまします笑',
  kyuko: 'ほい！{h}さんちから来たよ〜',
  sorashido: '{h}さんの家から来ました！ おじゃまします笑',
  erubin: '{h}さんの家から来たよ。おじゃまするね'
});
const ALF_WELCOME_LINES = Object.freeze({
  mua: 'いらっしゃーい♪ ゆっくりしてってね！',
  kiki: 'ようこそ。お茶をどうぞ♪',
  momosuke: 'いらっしゃい！！ももの家、すごいでしょ♡',
  dra: 'よく来たな。おやつあるぞ',
  atsu: 'いらっしゃい笑 座って座って笑',
  kyuko: 'いらっしゃ〜い！ちょうどお茶いれたとこ〜',
  sorashido: 'いらっしゃいませー！ 来てくれてうれしいです笑',
  erubin: 'いらっしゃい。来てくれてうれしいな'
});
const ALF_TALK_LINES = Object.freeze({
  mua: ['あ、{h}さんのお友だちぢゃん！いらっしゃーい♪', 'あたしのこと、{h}さんから聞いてる？', 'また遊びに来てよ♪'],
  kiki: ['いらっしゃいませ。{h}さんのお友だちですね。', 'ゆっくりしていってくださいね♪', 'またお会いできるとうれしいでつ。'],
  momosuke: ['お客さん！？ももに会いに来たんでしょw', 'ももの家、かわいいでしょ♡', 'また来てもいいよ！！'],
  dra: ['おっ、お客さんだな。いらっしゃい', 'おやつ食べてくか？えへへ', 'また来いよな'],
  atsu: ['お、いらっしゃい笑', '{h}さんの友だちなら大歓迎笑', 'また来てね笑'],
  kyuko: ['ほい！いらっしゃ〜い', '{h}さんの友だちかぁ、ありがとん笑', 'またねぇ〜'],
  sorashido: ['お客さんですねー！ いらっしゃい笑', 'ちばりよー！ 応援してます笑', 'また来てくださいね笑'],
  erubin: ['いらっしゃい。来てくれてありがとう', '{h}さんの家、居心地いいでしょ', '気をつけて帰ってね']
});
const ALF_VISIT_LINES = Object.freeze({
  "mua": {
    "greet": ["はじめましてー！ {h}さんのお友だち？", "わ、お客さんだ！ ゆっくりしてってよー✨", "{name}って言うの？ よろしくね♪"],
    "doing": {
      "snack": "いま、おやつ食べてたとこー！ いっしょにどう？",
      "practice": "ちょうど練習してたの！ 見てってよー♪",
      "training": "モッチーのお世話中だったの！ かわいいでしょ？",
      "cards": "カード並べてたとこ！ どれがかわいいと思う？",
      "read": "雑誌見てたの！ コーデ決めてたとこ♪",
      "idle": "ちょうどヒマしてたの！ ナイスタイミングぢゃん👍"
    },
    "reply": ["ありがとー！ 来てくれて、まぢうれしい♪", "うんうん(●ﾟｪﾟ))ｺｸｺｸ 楽しんでってね！", "そう言ってもらえると、照れるぢゃんｗ"],
    "sleep": ["…むにゃ…このリボン…かわいー…", "…すぅ…いらっしゃーい…むにゃ…"]
  },
  "kiki": {
    "greet": ["まあ、お客さまでつね。ようこそいらっしゃいました", "はじめまして。{h}さんのところの、ききでつ", "{name}、どうぞお入りくださいな♪"],
    "doing": {
      "snack": "ちょうど、お茶菓子をいただいていたところでつ。おひとついかが？",
      "practice": "モンヒロビートの練習中でした。ちから全開でいきまつよ♪",
      "training": "ゴーレムさんのお世話をしていました。立派でしょう？",
      "cards": "カードを並べていたところでつ。攻撃のカードばかりですね♪",
      "read": "本を読んでいました。静かな時間は、いいものでつね",
      "idle": "ぼんやりお茶を飲んでいたところでした。ゆっくりしていってくださいね"
    },
    "reply": ["ありがとうございます。くつろいでくださいね♪", "そう言っていただけると、うれしいでつ", "どうぞ、お茶でもいれましょうか"],
    "sleep": ["…すぅ…お茶が…さめてしまいまつ…", "…むにゃ…火力は…こちらに…"]
  },
  "momosuke": {
    "greet": ["わ、お客さん！！ ももの部屋へようこそ♡", "はじめまして！！ {h}さんちの、ももだよ！！", "{name}、来てくれたの！？ うれしい！！"],
    "doing": {
      "snack": "おやつタイム中！！ ひと口あげるw",
      "practice": "いま練習中！！ ももの音、聞いてって♡",
      "training": "メタルナーみがいてたとこ！！ ぴかぴかでしょ？",
      "cards": "カード並べてた！！ かわいいのばっかでしょw",
      "read": "楽譜見てたの！！ 次の曲、どれにしよっかな",
      "idle": "ちょうどヒマだったの！！ 遊ぼ遊ぼ！！"
    },
    "reply": ["でしょ！？ ももの自慢の部屋だもん♡", "ありがと！！ ゆっくりしてってねw", "えっへん！！ もっとほめていいよw"],
    "sleep": ["…すぅ…ライブ…まだ終わらない…", "…むにゃ…ぴかぴか…w"]
  },
  "dra": {
    "greet": ["お、お客さんか。よく来たな", "はじめましてだな。{h}さんのところのドラだ", "{name}か。ゆっくりしていけよ"],
    "doing": {
      "snack": "ちょうどおやつ中だ。ひとつ食うか？",
      "practice": "モンビーの練習してたとこだ。リズムきざむぞ",
      "training": "グジラの世話してたんだ。でっかいだろ",
      "cards": "山札を確かめてたとこだ。見ていくか？",
      "read": "説明書きを読んでたんだ。わかりやすく書いてあるな",
      "idle": "ぼーっとしてたとこだ。ちょうどよかったな、えへへ"
    },
    "reply": ["そうか、ありがとな。くつろいでいけ", "おでの部屋、気に入ったか？", "まあ、座ってくれ。おやつもあるぞ"],
    "sleep": ["…ぐぅ…グジラ…まだ食べるのか…", "…すぅ…いらっしゃい…むにゃ…"]
  },
  "atsu": {
    "greet": ["お、いらっしゃい！ {h}さんの友だちだよね笑", "{name}、来てくれたんだ！ ゆっくりしてって笑", "おっ、お客さん笑 遠慮しないで入って！"],
    "doing": {
      "snack": "ちょうどおやつ食べてた笑 1個どう？",
      "practice": "いま1曲叩いてたとこ笑 {name}も聞いてく？",
      "training": "ドラゴンの世話してた笑 ちょっと待ってて！",
      "cards": "デッキ組み直してたとこ笑 見ていく？",
      "read": "本読んでたら、ちょっと寝そうだった笑 来てくれて助かる！",
      "idle": "ぼーっとしてた笑 ちょうど話し相手ほしかった！"
    },
    "reply": ["ありがと笑 くつろいでって！", "そう言ってもらえると、うれしい笑", "いいって笑 {h}さんにも伝えとく！"],
    "sleep": ["……次の1曲、いける……", "……ドラゴン、えらいぞ……( *'ω'*)ノ"]
  },
  "kyuko": {
    "greet": ["ほい、いらっしゃ〜い。{name}、ようこそだよぉ", "あ、お客さんだぁ。{h}さんの友だちかな？", "ちょうどひと休みしたかったんだぁ。どうぞどうぞ"],
    "doing": {
      "snack": "おやつ食べてたとこ〜。一緒にどう？",
      "practice": "いま練習してたんだぁ。ちょっと聞いてってよぉ",
      "training": "ニャーの世話してたとこ〜。かわいいでしょ笑",
      "cards": "新しい組み方、考えてたんだぁ。見る？",
      "read": "本読んでたとこ〜。いいところで来たねぇ笑",
      "idle": "ぼーっと音楽聞いてたんだぁ。座っていいよぉ"
    },
    "reply": ["ありがとん笑 ゆっくりしてってねぇ", "そう言ってもらえると、うれしいなぁ", "ほい、どういたしまして〜。{h}さんも喜ぶよぉ"],
    "sleep": ["……むにゃ……あと一ページ……", "……ニャー、そこはだめだよぉ……"]
  },
  "sorashido": {
    "greet": ["お客さんですねー！ よく来てくれました笑", "{name}、いらっしゃい！ くつろいでいってください笑", "{h}さんのお友だちですか。ゆっくりしていってくださいね"],
    "doing": {
      "snack": "ちょうどちんすこうを食べてたんです。一緒にどうですか？",
      "practice": "いま練習してたんですよ！ 聞いていきますか？",
      "training": "育成の記録をつけてたところです。ちょっと待っててくださいね",
      "cards": "新しい表を作ってたんです・・・！ 見ていきますか？",
      "read": "本を読んでたんです。いいところで来ましたね笑",
      "idle": "考えごとをしてたんです。話し相手ができてうれしいです"
    },
    "reply": ["ありがとうございます！ でーじうれしいです笑", "そう言ってもらえると、表を作ったかいがありますねー", "気をつかわなくて大丈夫ですよ。ゆっくりしてください"],
    "sleep": ["・・・うぉぉ・・・むにゃ・・・表が・・・", "・・・なんくるないさ〜・・・すぅ・・・"]
  },
  "erubin": {
    "greet": ["いらっしゃい。{name}、来てくれてありがとう", "はじめまして、かな。{h}さんのお友だちだね", "ようこそ。ゆっくりしていってね☺️"],
    "doing": {
      "snack": "ちょうどお茶とおやつの時間だったんだ。一緒にどうかな？",
      "practice": "いま練習してたところだよ。少し聞いていく？",
      "training": "デュラハンのお世話をしてたんだ。おとなしいでしょ",
      "cards": "カードの組み方を考えてたんだ。見ていく？",
      "read": "本を読んでたんだ。静かでいい時間だね",
      "idle": "窓の外をながめてたんだ。ちょうどよかったよ"
    },
    "reply": ["ありがとう。そう言ってもらえるとうれしいな", "どういたしまして。気をつかわなくていいからね", "うん、{h}さんにも伝えておくね"],
    "sleep": ["……みんな、元気かな……", "……デュラハン、そこで守って……"]
  }
});
const ALF_GO_MORE = Object.freeze({
  "mua": ["{h}さんの家、おしゃれすぎぢゃない！？", "{f}の部屋、見せてもらってもいい？"],
  "kiki": ["{h}さんのお家、落ち着いたすてきなお部屋でつね", "{f}、おじゃましまつ。お茶をお持ちしました♪"],
  "momosuke": ["{h}さんちの部屋、かわいいじゃん！！", "{f}、遊びに来たよ！！ 練習見せて♡"],
  "dra": ["{h}さんの家か。いい部屋だな", "{f}、おじゃまするぞ。おやつ持ってきた"],
  "atsu": ["{f}、遊びに来た笑 なんかして遊ぼ！", "{h}さんの部屋、いい感じじゃん！ また来たいな笑"],
  "kyuko": ["{f}、遊びに来たよぉ。何してたの？", "{h}さんの部屋、本がありそうで落ち着くねぇ"],
  "sorashido": ["{f}、遊びに来ました！ 今日はなにをしますか？", "{h}さんの部屋、でーじ落ち着きますね笑"],
  "erubin": ["{f}、遊びに来たよ。元気だったかな？", "{h}さんの部屋、やさしい感じがするね"]
});
const ALF_WELCOME_MORE = Object.freeze({
  "mua": ["{f}だ！ 来てくれたの、まぢうれしい♪", "あたしの部屋、こっちだよー！ ゆっくりしてってね✨"],
  "kiki": ["{f}、ようこそ。お茶をおいれしまつね", "遠いところ、ありがとうございまつ。ゆっくりしていってくださいな"],
  "momosuke": ["{f}だ！！ ももの部屋、案内するね♡", "いらっしゃい！！ おやつ用意してあるよw"],
  "dra": ["{f}か、よく来たな。ゆっくりしていけ", "おでの部屋はこっちだ。散らかってるけどな"],
  "atsu": ["いらっしゃい！ 来てくれたの、まじでうれしい笑", "{f}、よく来たじゃん笑 ゆっくりしてって！"],
  "kyuko": ["いらっしゃ〜い。{f}、待ってたよぉ", "ほい、上がって上がって〜。お茶いれるねぇ"],
  "sorashido": ["よく来てくれましたね！ {f}、待ってましたよ", "いらっしゃい！ ゆっくりしていってください笑"],
  "erubin": ["いらっしゃい、{f}。ゆっくりしていってね", "来てくれてうれしいよ。お茶をいれるね"]
});
const ALF_WORD_FREE = 12;
const alfWordQuote = w => w === ALF_WORD_FREE ? '' : `「${ALF_WORD_TEXTS[w] || ''}」`;
const ALF_WORD_TEXTS = Object.freeze(['楽しかった！', 'また来るね', 'おじゃましました', 'おやつおいしかった', 'いい部屋だったよ', 'また遊ぼうね', 'ゆっくりできた', 'ありがとう', 'お話しできてうれしかった', 'みんな元気そうだった', 'また会いたいな', 'お留守のあいだにおじゃましました']);
const ALF_THANKS_TEXTS = Object.freeze(['来てくれてありがとう！', 'またいつでも来てね', 'うれしかったよ', '今度はこっちから行くね', 'みんな喜んでたよ', 'おつかれさま！']);
const ALF_DOING_ROOM = Object.freeze({
  snack: 'おやつ中',
  practice: '練習中',
  training: '育成中',
  cards: 'カード研究中',
  walk: '散歩中',
  idle: 'のんびり中',
  sleep: 'おやすみ中',
  read: '読書中',
  battle: 'バトル中'
});
const alfFill = (text, {
  f = '',
  h = '',
  v = '',
  who = null,
  name = null
} = {}) => String(text || '').replace(/\{f\}/g, f).replace(/\{h\}/g, h).replace(/\{v\}/g, v).replace(/\{name\}/g, () => name != null ? name : typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(who) : 'あなた');
const alfPickOne = arr => Array.isArray(arr) && arr.length ? arr[Math.floor(Math.random() * arr.length)] : '';
const alfTheirLabel = (hostName, aid) => `${hostName}さんの${assistantLifeName(aid)}`;
const assistantLifeFriendGoScene = (o, n = 0) => {
  if (!o) return null;
  const viaApi = o.theirs.length ? alfApiSceneFor('go', o.ids[0], o.theirs.includes(o.ids[0]) ? o.ids[0] : o.theirs[0], o.name) : null;
  if (viaApi) return {
    kind: 'go',
    title: `🏘 ${o.name}さんの家`,
    lines: viaApi,
    host: o.name
  };
  const mine = o.ids;
  const theirs = o.theirs.length ? o.theirs : [];
  const lines = [];
  const t0 = theirs[0];
  const pick = arr => arr[(n + mine.length) % arr.length];
  lines.push({
    who: mine[0],
    text: alfFill(pick([...(ALF_GO_LINES[mine[0]] || ['おじゃまします']), ...(ALF_GO_MORE[mine[0]] || [])]), {
      f: t0 ? alfTheirLabel(o.name, t0) : `${o.name}さん`,
      h: o.name,
      who: mine[0]
    })
  });
  if (t0) lines.push({
    who: t0,
    guest: true,
    text: alfFill(pick(ALF_REPLY_LINES[t0] || ['いらっしゃい']), {
      v: mine.map(assistantLifeName).join('と'),
      who: t0
    })
  });
  const same = mine.find(id => theirs.includes(id));
  if (same) lines.push({
    who: same,
    text: alfFill(ALF_SAME_LINES[same] || '', {
      who: same
    })
  });
  if (mine[1]) lines.push({
    who: mine[1],
    text: alfFill((ALF_GO_LINES[mine[1]] || ['', ''])[1] || 'おじゃまします', {
      h: o.name,
      who: mine[1]
    })
  });
  return {
    kind: 'go',
    title: `🏘 ${o.name}さんの家`,
    lines: lines.filter(l => l.text).slice(0, 4),
    host: o.name
  };
};
const assistantLifeFriendBackScene = o => o ? {
  kind: 'back',
  title: 'おかえり！',
  host: o.name,
  lines: o.ids.map(id => ({
    who: id,
    text: alfFill(ALF_BACK_LINES[id] || 'ただいま', {
      h: o.name,
      who: id
    })
  }))
} : null;
const assistantLifeFriendComeScene = c => {
  const viaApi = c && c.mine ? alfApiSceneFor('come', c.mine, c.aid, c.name) : null;
  if (viaApi) return {
    kind: 'come',
    title: `🏘 ${c.name}さんの${assistantLifeName(c.aid)}が来た`,
    host: c.name,
    lines: viaApi
  };
  return alfComeSceneScript(c);
};
const alfComeSceneScript = c => c ? {
  kind: 'come',
  title: `🏘 ${c.name}さんの${assistantLifeName(c.aid)}が来た`,
  host: c.name,
  lines: [{
    who: c.aid,
    guest: true,
    text: alfFill(ALF_GUEST_LINES[c.aid] || 'おじゃまします', {
      h: c.name,
      who: c.aid
    })
  }, ...(c.mine ? [{
    who: c.mine,
    text: alfFill(c.mine === c.aid ? ALF_SAME_LINES[c.mine] : alfPickOne([ALF_WELCOME_LINES[c.mine], ...(ALF_WELCOME_MORE[c.mine] || [])].filter(Boolean)), {
      f: alfTheirLabel(c.name, c.aid),
      who: c.mine
    })
  }] : [])]
} : null;
const ALF_API_ASK_MAX = 2;
let _alfApiBusy = false;
const alfApiEnabled = () => alfEnabled() && RELEASE_FLAGS.assistantLifeFriendApi === true && typeof ASSISTANT_CHAT_URL === 'string';
const alfApiPairs = (life, houses) => {
  const mine = Object.entries(life && life.solo || {}).filter(([id, s]) => alfValidId(id) && s.place === 'home' && s.doing !== 'sleep').map(([id]) => id).sort();
  const pairs = [];
  const seen = new Set();
  const add = (kind, a, b) => {
    const k = `${kind}|${a}|${b}`;
    if (!seen.has(k) && pairs.length < 6) {
      seen.add(k);
      pairs.push({
        kind,
        a,
        b
      });
    }
  };
  for (const h of (houses || []).slice(0, 4)) {
    const theirs = alfHomeIds(h.house);
    if (!theirs.length || !mine.length) continue;
    const same = mine.find(id => theirs.includes(id));
    add('go', mine[pairs.length % mine.length], same || theirs[0]);
    add('come', mine[(pairs.length + 1) % mine.length], theirs[theirs.length - 1]);
  }
  return pairs;
};
const assistantLifeFriendRequestScenes = async life => {
  if (!alfApiEnabled() || _alfApiBusy || ALF_STORE.state.mode !== 'on') return 'skip';
  const st = alfToday();
  const api = st.api && st.api.day === st.day ? st.api : {
    day: st.day,
    asked: 0,
    list: [],
    used: []
  };
  if (api.list.some(x => !api.used.includes(`${x.kind}|${x.a}|${x.b}`))) return 'cached';
  if (api.asked >= ALF_API_ASK_MAX) return 'skip';
  const pairs = alfApiPairs(life, alfOpenHouses('go'));
  if (!pairs.length) return 'skip';
  const self = await alfSelf();
  if (!self) return 'skip';
  _alfApiBusy = true;
  alfSaveSt({
    ...alfToday(),
    api: {
      ...api,
      asked: api.asked + 1
    }
  });
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let res = null;
    try {
      const r = await fetch(ASSISTANT_CHAT_URL, {
        method: 'POST',
        headers: SB_HEADERS,
        signal: controller.signal,
        body: JSON.stringify({
          kind: 'friend_scenes',
          breederId: self,
          pairs
        })
      });
      res = r.ok ? await r.json() : null;
    } finally {
      clearTimeout(timer);
    }
    if (!res || res.ok !== true || !Array.isArray(res.scenes)) return 'failed';
    const cur = alfToday();
    const base = cur.api && cur.api.day === cur.day ? cur.api : {
      day: cur.day,
      asked: 1,
      list: [],
      used: []
    };
    const next = alfNormalizeApi({
      ...base,
      list: [...base.list, ...res.scenes]
    });
    alfSaveSt({
      ...cur,
      api: next
    });
    return next && next.list.length ? 'ok' : 'failed';
  } catch {
    return 'failed';
  } finally {
    _alfApiBusy = false;
  }
};
const ALF_API_BODY_WORDS = /膝|ひざ|抱き|だっこ|キス|ちゅー|添い寝|くっつ|手をつな|お風呂|ベッド|恋|デート|付き合|好きだよ|大好き/;
const alfApiLineOk = (who, t) => {
  let x = String(t || '');
  if (who === 'mua') x = x.replace(/じゃん/g, 'ぢゃん').replace(/まじ/g, 'まぢ').replace(/マジ/g, 'マヂ');
  if (ALF_API_BODY_WORDS.test(x) || /(この|あの|その)子|子たち/.test(x)) return null;
  if (who === 'atsu') {
    x = x.trim().replace(/。$/, '！');
    if (!/(笑|[！？!?…♪w]|[)）][ノﾉｼ]?|[\u3000-\u303f]?[\uff08(][^)）]*[)）]|\p{Extended_Pictographic}\uFE0F?)$/u.test(x)) return null;
  }
  if (who === 'dra' && /ほんま|やで|っとる|っとん|とんだ|やろ(?!う)|あかん|へん[。、！]|ええ(な|で|やん|わ)|(草|くさ)[。！!w]*$/.test(x)) return null;
  if (who === 'kiki' && /(だよ|だね|してよ|じゃん)([。！!？?♪]|$)/.test(x)) return null;
  if (who !== 'mua' && /ぢゃん|まぢ/.test(x)) return null;
  return x;
};
const alfApiSceneFor = (kind, a, b, hostName) => {
  if (!alfApiEnabled()) return null;
  const st = ALF_STORE.state.st;
  const api = st.api && st.api.day === st.day ? st.api : null;
  if (!api) return null;
  const key = `${kind}|${a}|${b}`;
  const sc = api.list.find(x => `${x.kind}|${x.a}|${x.b}` === key && !api.used.includes(key));
  if (!sc) return null;
  const lines = sc.lines.map(l => {
    const who = l.side === 'a' ? a : b;
    const t = String(l.t).replace(/\{f\}/g, l.side === 'a' ? alfTheirLabel(hostName, b) : assistantLifeName(a)).replace(/\{h\}/g, hostName).replace(/\{name\}/g, () => l.side === 'a' && typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(a) : 'あなた');
    const ok = alfApiLineOk(who, t);
    return !ok || /[{}]/.test(ok) || ok.length > 80 ? null : {
      who,
      guest: l.side === 'b',
      text: ok
    };
  });
  if (lines.some(x => !x)) return null;
  alfSaveSt({
    ...st,
    api: {
      ...api,
      used: [...api.used, key].slice(-12)
    }
  });
  return lines;
};
const alfAgoText = (at, now = Date.now()) => {
  if (!at) return '';
  const d = new Date(at + 9 * 3600000);
  const hm = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  const days = Math.round((Date.parse(`${alfDay(now)}T00:00:00Z`) - Date.parse(`${alfDay(at)}T00:00:00Z`)) / 86400000);
  return days <= 0 ? `今日 ${hm}` : days === 1 ? `きのう ${hm}` : `${days}日前`;
};
const alfLayer = node => {
  const host = typeof document !== 'undefined' ? document.querySelector('[data-assistant-life-screen]') : null;
  return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, host) : node;
};
function AlfFace({
  id,
  size = 30
}) {
  const who = typeof assistantById === 'function' ? assistantById(id) : null;
  return who ? React.createElement("span", {
    className: "inline-flex shrink-0",
    "data-alf-face": id
  }, React.createElement(AssistantFace, {
    who: who,
    size: size,
    accent: who.accent
  })) : null;
}
function AlfSceneSheet({
  scene,
  onClose
}) {
  if (!scene) return null;
  return alfLayer(React.createElement("div", {
    className: "absolute inset-0 flex items-end justify-center bg-black/55 sm:items-center",
    style: {
      zIndex: 45
    },
    "data-alf-scene": scene.kind,
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-[420px] rounded-t-3xl border border-amber-300/40 bg-slate-950/95 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:rounded-3xl",
    onClick: e => e.stopPropagation()
  }, React.createElement("p", {
    className: "text-[13px] font-black text-amber-200",
    "data-alf-scene-title": true
  }, scene.title), React.createElement("div", {
    className: "mt-2 space-y-2"
  }, scene.lines.map((l, i) => React.createElement("div", {
    key: i,
    className: `flex items-end gap-2 ${l.guest ? 'flex-row-reverse' : ''}`,
    "data-alf-scene-line": true
  }, React.createElement(AlfFace, {
    id: l.who,
    size: 36
  }), React.createElement("div", {
    className: `min-w-0 rounded-2xl border px-2.5 py-1.5 text-[12px] leading-snug ${l.guest ? 'border-sky-300/40 bg-sky-950/70 text-sky-50' : 'border-pink-300/40 bg-pink-950/60 text-pink-50'}`
  }, React.createElement("p", {
    className: "text-[9.5px] font-black opacity-80"
  }, "［助手］", assistantLifeName(l.who), l.guest ? `（［プレイヤー］${scene.host}さんの助手）` : ''), React.createElement("p", null, l.text))))), scene.reward && React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-amber-200",
    "data-alf-scene-reward": true
  }, scene.reward), React.createElement("button", {
    type: "button",
    className: "mt-3 w-full rounded-2xl bg-amber-300 py-2 text-[13px] font-black text-slate-950",
    "data-alf-scene-close": true,
    "data-mhl-sheet-close": true,
    onClick: onClose
  }, "閉じる"))));
}
const ALF_PLAYER_REPLIES = Object.freeze(['こんにちは！', 'おじゃましてます', 'すてきな部屋だね']);
const alfNoBreak = text => {
  const parts = String(text || '').split('。').filter(Boolean);
  return parts.map((x, i) => React.createElement("span", {
    key: i,
    className: "whitespace-nowrap"
  }, x, i < parts.length - 1 || /。$/.test(text) ? '。' : ''));
};
const alfRoomsOf = house => {
  const rooms = {};
  for (const id of ALF_IDS) {
    const r = house && house.r[id];
    if (!r) {
      rooms[id] = null;
      continue;
    }
    const doing = (ASSISTANT_LIFE_DOINGS[r.d] || {}).label || 'のんびり';
    if (r.at !== 'home') rooms[id] = r.p && typeof assistantLifePlaceShow === 'function' ? {
      tag: [`${typeof ASSISTANT_LIFE_PLACE_ICON !== 'undefined' && ASSISTANT_LIFE_PLACE_ICON[r.p] || '🚶'} ${assistantLifePlaceShow(r.p)}へ`, doing]
    } : {
      tag: ['🚶 おでかけ中', 'いまは家にいない']
    };else if (r.d === 'sleep') rooms[id] = {
      in: [id],
      sleep: true,
      bub: ['💤 おやすみ中']
    };else rooms[id] = {
      in: [id],
      bub: ['部屋で', doing]
    };
  }
  return rooms;
};
const alfFurnPutOf = house => {
  const o = {};
  for (const id of house ? house.ids : []) {
    const fu = house.r[id] && house.r[id].fu;
    if (fu) o[id] = {
      put: {
        ceil: fu.c || null,
        wall: fu.w || null,
        floor: fu.f || null
      }
    };
  }
  return o;
};
function AlfFriendHouseView({
  friend,
  onClose
}) {
  const fs = useAssistantLifeFriendState();
  React.useEffect(() => {
    if (typeof friendsSetLifeVisit !== 'function') return undefined;
    friendsSetLifeVisit(true);
    return () => friendsSetLifeVisit(false);
  }, []);
  const [roomId, setRoomId] = React.useState(null);
  const rvScrollRef = React.useRef(null);
  const rvSheetRef = React.useRef(null);
  const [noteText, setNoteText] = React.useState('');
  const [talk, setTalk] = React.useState(null);
  const [talked, setTalked] = React.useState([]);
  const [leaving, setLeaving] = React.useState(null);
  const [done, setDone] = React.useState(null);
  const [noteWarn, setNoteWarn] = React.useState('');
  const [confirm, setConfirm] = React.useState(null);
  const [boardOpen, setBoardOpen] = React.useState(false);
  const [vtab, setVtab] = React.useState('house');
  const [bondOpen, setBondOpen] = React.useState(false);
  const bondMark = task => {
    if (typeof albMark === 'function') void albMark(friend.id, task);
  };
  const [selfName, setSelfName] = React.useState('');
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const n = typeof storeGet === 'function' ? await storeGet('mh_breeder_name', '') : '';
        if (alive && typeof n === 'string' && n && n !== '名無しのブリーダー') setSelfName(n.slice(0, 10));
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const {
    w: vw,
    h: vh
  } = typeof useAssistantLifeViewSize === 'function' ? useAssistantLifeViewSize() : {
    w: 390,
    h: 844
  };
  React.useEffect(() => {
    if (friend && friend.id) void alfFetchMore(friend.id);
  }, [friend && friend.id]);
  const [now, setNow] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    if (friend && friend.id && typeof friendsPresenceFor === 'function') void friendsPresenceFor([friend.id]).then(p => {
      if (alive) setNow((p || {})[friend.id] || null);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [friend && friend.id]);
  if (!friend || !friend.house) return null;
  const more = (fs.more || {})[friend.id] || null;
  const h = friend.house;
  const can = assistantLifeFriendCanLook(friend.id);
  const land = vw > vh;
  const look = typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'day';
  const rooms = alfRoomsOf(h);
  const metSet = new Set(h.ids);
  const home = alfHomeIds(h).filter(id => h.r[id].d !== 'sleep');
  const pad = 12;
  const houseW = land ? Math.min(560, Math.round(vw * 0.64) - pad * 2) : Math.min(380, vw - pad * 2);
  const lines = aid => ALF_TALK_LINES[aid] || ['いらっしゃい', 'ありがとう', 'またね'];
  const visitor = `${selfName || 'お客'}さん`;
  const vl = aid => ALF_VISIT_LINES[aid] || {
    greet: [],
    doing: {},
    reply: [],
    sleep: []
  };
  const greet = aid => {
    const d = h.r[aid] && h.r[aid].d;
    const byDoing = vl(aid).doing[d];
    const text = byDoing && Math.random() < 0.6 ? byDoing : alfPickOne([lines(aid)[0], ...vl(aid).greet]);
    setRoomId(aid);
    setTalk({
      aid,
      step: 0,
      text: alfFill(text, {
        h: friend.name,
        who: aid,
        name: visitor
      })
    });
  };
  const reply = i => {
    if (!talk) return;
    bondMark('talk');
    setTalked(t => [...new Set([...t, talk.aid])]);
    setTalk({
      ...talk,
      step: 1,
      mine: ALF_PLAYER_REPLIES[i],
      text: alfFill(alfPickOne([lines(talk.aid)[1 + i % 2], ...vl(talk.aid).reply]), {
        h: friend.name,
        who: talk.aid,
        name: visitor
      })
    });
  };
  const leave = async word => {
    const to = leaving || null;
    if (confirm) setConfirm(c => c && {
      ...c,
      busy: true
    });
    const r = await assistantLifeFriendLeaveNote(friend.id, {
      word,
      talked,
      name: friend.name,
      note: noteText,
      noteTo: to
    });
    if (!(r && r.ok) && r && /書けません|書き直/.test(r.reason || '')) {
      setDone(null);
      setNoteWarn(r.reason);
      setConfirm(c => c && {
        ...c,
        busy: false,
        warn: r.reason
      });
      return;
    }
    setConfirm(null);
    setLeaving(null);
    setRoomId(null);
    setTalk(null);
    setNoteText('');
    if (r && r.ok) bondMark('note');
    setDone(r && r.ok ? `✉️ 置き手紙${alfWordQuote(word)}を残しました${r.photo ? '・📷 写真1枚' : ''}${r.beatP ? `・🎁 ビートP ${r.beatP}(ギフトに届きます)` : ''}` : `⚠️ ${r && r.reason || '置き手紙を残せませんでした(時間をおいてもう1度)'}`);
  };
  const ask = word => {
    const c = alfNoteCheck(noteText);
    if (c.ok && c.text) {
      setNoteWarn('');
      setConfirm({
        word,
        warn: '',
        busy: false
      });
    } else void leave(word);
  };
  const noteLine = done ? done : can === 'ok' ? `✉️ 置き手紙を残すと、${friend.name}さんに「あなたが訪ねてくれた」と一言が届きます(ビートP 50)` : can === 'done' ? `✉️ この家には今日もう置き手紙を残しました。見て回るのは自由です` : `✉️ 今日はもう置き手紙を残せません(朝4時に戻ります)。見て回るのは自由です`;
  const r0 = roomId ? h.r[roomId] : null;
  const roomState = !r0 ? null : r0.at !== 'home' ? 'out' : r0.d === 'sleep' ? 'sleep' : 'home';
  const putOf = id => more && more.fu[id] ? more.fu[id].p : h.r[id] && h.r[id].fu || null;
  const fname = k => {
    const f = typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(k) : null;
    return f ? `${f.emoji} ${f.name}` : null;
  };
  const layoutOf = id => {
    const l = more && more.fu[id] && Array.isArray(more.fu[id].l) && typeof assistantLifeLayoutUnpack === 'function' ? assistantLifeLayoutUnpack(more.fu[id].l) : null;
    return l && l.length ? l : null;
  };
  const furnNames = id => {
    const lay = layoutOf(id);
    if (lay && lay.length) return [...new Set(lay.map(it => fname(it.k)).filter(Boolean))];
    const fu = putOf(id);
    return fu ? ['c', 'w', 'f'].map(k => fu[k] && fname(fu[k])).filter(Boolean) : [];
  };
  const keptNames = id => more && more.fu[id] ? more.fu[id].k.map(fname).filter(Boolean) : [];
  const masmonOf = id => (more && more.ms && Array.isArray(more.ms[id]) ? more.ms[id] : []).map(t => {
    const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.mo) : null;
    return m ? {
      monster: t.mo,
      nick: t.n || m.name,
      name: m.name,
      lead: !!t.l,
      dye: {
        colors: t.c
      }
    } : null;
  }).filter(Boolean);
  const masmonMore = id => more && more.mn && more.mn[id] ? Math.max(0, more.mn[id] - masmonOf(id).length) : 0;
  const otherPut = (() => {
    const o = alfFurnPutOf(h);
    if (more) for (const id of Object.keys(more.fu)) o[id] = {
      put: {
        ceil: more.fu[id].p.c || null,
        wall: more.fu[id].p.w || null,
        floor: more.fu[id].p.f || null
      },
      layout: layoutOf(id)
    };
    return o;
  })();
  const actItems = more && more.ac ? more.ac.map(a => ({
    t: alfAgoText(a.at).replace(/^今日 /, ''),
    x: `${ALF_ACT_ICON[a.k] || '✨'} ${a.x}`,
    act: a.k
  })) : [];
  const diaryItems = [...actItems, ...(more && more.dy.length ? more.dy : h.dy || [])].slice(0, 10);
  const vtabs = [['house', '🏡', '家'], ...(typeof AssistantLifeTownMap === 'function' && typeof assistantLifeMapReadHome === 'function' ? [['where', '🗺', '町']] : []), ...(typeof AlfBondView === 'function' && typeof albEnabled === 'function' && albEnabled() ? [['bond', '🤝', 'きずな']] : []), ...(typeof AssistantLifeProfilePage === 'function' && typeof assistantLifeProfileOn === 'function' && assistantLifeProfileOn() ? [['profile', '📖', '紹介']] : [])];
  const goTab = k => {
    setRoomId(null);
    setTalk(null);
    setLeaving(null);
    setBondOpen(false);
    setBoardOpen(false);
    setVtab(k);
  };
  const vIcons = flat => vtabs.length > 1 && land && !flat ? React.createElement("div", {
    className: "flex min-w-0 flex-1 gap-1",
    role: "tablist",
    "data-alf-vtabs": true
  }, vtabs.map(([k, ic, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": vtab === k,
    "data-alf-vtab": k,
    className: `min-h-[30px] flex-1 whitespace-nowrap rounded-xl border px-1 text-[11px] font-black ${vtab === k ? 'border-pink-300 bg-pink-900/50 text-white' : 'border-white/20 bg-slate-800/80 text-slate-200'}`,
    "aria-label": label,
    onClick: () => goTab(k)
  }, ic, vw >= 800 ? ` ${label}` : ''))) : vtabs.length > 1 ? React.createElement("div", {
    className: "mhl-icons",
    role: "tablist",
    "data-alf-vtabs": true,
    style: flat ? undefined : {
      flexBasis: '100%'
    }
  }, vtabs.map(([k, ic, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": vtab === k,
    "data-alf-vtab": k,
    className: vtab === k ? 'on' : '',
    onClick: () => goTab(k)
  }, React.createElement("i", null, ic), label))) : null;
  const fWhereOf = id => {
    const r = h.r[id];
    if (!r) return null;
    const place = r.at === 'home' ? 'home' : r.p || null;
    return place ? {
      id,
      place,
      doing: r.d,
      with: [],
      group: null,
      reason: null
    } : null;
  };
  const metIds = h.ids.filter(id => ALF_IDS.includes(id));
  const vView = vtab !== 'house' && vtabs.some(t => t[0] === vtab) ? React.createElement("div", {
    className: "absolute inset-0 flex flex-col",
    style: {
      zIndex: 20,
      background: '#0b1020'
    },
    "data-alf-vview": vtab
  }, vtab === 'where' ? React.createElement(AssistantLifeTownMap, {
    life: null,
    ids: metIds,
    land: land,
    onBack: () => goTab('house'),
    onPick: () => {},
    friendView: {
      whereOf: fWhereOf,
      name: friend.name
    },
    nav: React.createElement("div", {
      className: "flex items-center gap-1"
    }, React.createElement("button", {
      type: "button",
      "aria-label": "戻る",
      "data-alf-vview-back": true,
      className: "min-h-[36px] shrink-0 whitespace-nowrap px-1 text-[13px] font-black text-slate-100",
      onClick: () => goTab('house')
    }, "← 戻る"), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, vIcons(true)))
  }) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhl-hdr flex flex-wrap items-start gap-2",
    style: {
      paddingTop: land ? 6 : 'calc(8px + env(safe-area-inset-top))'
    }
  }, React.createElement("button", {
    type: "button",
    "aria-label": "戻る",
    "data-alf-vview-back": true,
    className: "min-h-[36px] shrink-0 whitespace-nowrap px-1 text-[13px] font-black text-slate-100",
    onClick: () => goTab('house')
  }, "← 戻る"), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-[17px] font-black text-amber-100"
  }, "🏘 ［プレイヤー］", friend.name, "さんの助手ライフ"), React.createElement("p", {
    className: "text-[10px] font-bold text-slate-200"
  }, "👀 見る専用です")), vIcons(false)), React.createElement("div", {
    className: "relative min-h-0 flex-1 overflow-y-auto",
    "data-alf-vview-body": true
  }, vtab === 'bond' && React.createElement(AlfBondView, {
    friend: friend,
    more: more,
    land: land
  }), vtab === 'profile' && React.createElement(AssistantLifeProfilePage, {
    metIds: metIds,
    viewOnly: true,
    land: land,
    ownerName: friend.name,
    tierOf: id => {
      const t = more && more.bd ? more.bd[id] : undefined;
      return t === 0 || t === 1 || t === 2 ? ALF_BOND_TIER_NAMES[t] : null;
    }
  })))) : null;
  const header = React.createElement("div", {
    className: `mhl-hdr flex items-start gap-2${land ? '' : ' flex-wrap'}`,
    style: {
      paddingTop: land ? 6 : 'calc(8px + env(safe-area-inset-top))'
    }
  }, React.createElement("button", {
    type: "button",
    className: "min-h-[36px] shrink-0 whitespace-nowrap px-1 text-[13px] font-black text-slate-100",
    "aria-label": "戻る",
    "data-alf-visit-close": true,
    onClick: onClose
  }, "← 戻る"), React.createElement("div", {
    className: "min-w-0",
    style: {
      maxWidth: land ? '100%' : '48%'
    }
  }, land ? null : React.createElement("p", {
    className: "mhl-en whitespace-nowrap"
  }, "VISIT · FRIEND HOUSE"), React.createElement("p", {
    className: "truncate text-[17px] font-black text-amber-100",
    "data-alf-visit-title": true
  }, "🏘 ［プレイヤー］", friend.name, "さんの家"), React.createElement("p", {
    className: "text-[10px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "📷 ", alfAgoText(friend.at), " の様子"), "・", React.createElement("span", {
    className: "whitespace-nowrap"
  }, friend.name, "さんが最後に開いたとき")), now && now.online && React.createElement("p", {
    className: `mt-0.5 inline-block max-w-full truncate rounded-full px-2 py-0.5 text-[10.5px] font-black ${now.auto ? 'bg-amber-950/80 text-amber-200' : 'bg-emerald-950/70 text-emerald-200'}`,
    "data-alf-visit-now": true
  }, "いま ", land ? now.long || now.text : now.text)), land ? null : vIcons(false));
  const tiles = React.createElement("div", {
    "data-alf-visit-acts": true
  }, typeof AlfBondBar === 'function' && React.createElement(AlfBondBar, {
    friend: friend,
    more: more,
    compact: land,
    onOpen: () => {
      setRoomId(null);
      setTalk(null);
      setLeaving(null);
      setBondOpen(true);
    }
  }), !(land && typeof albEnabled === 'function' && albEnabled()) && React.createElement("p", {
    className: "mb-1 text-[10px] font-black text-slate-200"
  }, "この家でできること"), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-call",
    disabled: !home.length,
    "data-alf-visit-act": "talk",
    onClick: () => home[0] && greet(home[0])
  }, React.createElement("i", null, "💬"), React.createElement("b", null, "話す"), React.createElement("small", null, home.length ? `家にいる ${home.length}人` : 'いまはだれも')), React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-watch",
    "data-alf-visit-act": "peek",
    onClick: () => {
      setRoomId(h.ids[0] || null);
      if (h.ids[0]) bondMark('find');
    }
  }, React.createElement("i", null, "👀"), React.createElement("b", null, "部屋を見る"), React.createElement("small", null, "部屋を押す")), React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-give",
    disabled: can !== 'ok' || !!done,
    "data-alf-visit-leave": true,
    onClick: () => {
      setRoomId(null);
      setNoteWarn('');
      setLeaving('');
    }
  }, React.createElement("i", null, "✉️"), React.createElement("b", null, "置き手紙"), React.createElement("small", null, done ? '残した' : can === 'ok' ? '1人に1日1通' : '今日は残した'))), React.createElement("p", {
    className: "mt-1.5 rounded-xl bg-slate-950/85 px-2 py-1 text-[10.5px] font-bold leading-snug text-amber-100",
    "data-alf-visit-note": done ? 'done' : can
  }, noteLine), typeof AlfSentHere === 'function' && React.createElement(AlfSentHere, {
    friendId: friend.id
  }), React.createElement("p", {
    className: "mt-1 text-[9.5px] leading-snug text-slate-300"
  }, friend.name, "さんのセーブや、", friend.name, "さんの助手の仲良し度は変わりません。"));
  const board = diaryItems.length ? React.createElement("div", {
    className: "mt-1 rounded-xl bg-amber-50/90 px-2 py-1 text-amber-950",
    "data-alf-visit-diary": true
  }, React.createElement("p", {
    className: "text-[10px] font-black"
  }, "📌 ", friend.name, "さんの家の最近"), diaryItems.slice(0, land ? 5 : 3).map((d, i) => React.createElement("p", {
    key: i,
    className: "text-[10px] font-bold leading-snug"
  }, React.createElement("b", {
    className: "mr-1"
  }, d.t), d.x))) : null;
  const houseView = React.createElement("div", {
    className: "relative pt-1",
    style: {
      paddingInline: pad
    },
    "data-alf-visit-house": true
  }, React.createElement(AssistantLifeHouseArt, {
    width: houseW,
    land: land,
    look: look,
    rooms: rooms,
    metSet: metSet,
    onOpen: id => {
      setTalk(null);
      setLeaving(null);
      setRoomId(id);
      bondMark('find');
    },
    diary: {
      items: [...diaryItems].reverse().map(d => ({
        t: d.t,
        text: d.x
      }))
    },
    pop: false,
    onBoard: () => setBoardOpen(true),
    hname: `🏡 ［プレイヤー］${friend.name}さんの家`,
    other: otherPut
  }));
  const rvOk = typeof AssistantLifeRoomScene === 'function';
  const rvToSheet = () => {
    try {
      const box = rvScrollRef.current,
        el = rvSheetRef.current;
      if (box && el) box.scrollTo({
        top: el.offsetTop - 8,
        behavior: 'smooth'
      });
    } catch (_) {}
  };
  const rvPlace = r0 && r0.p && typeof assistantLifePlaceShow === 'function' ? `${typeof ASSISTANT_LIFE_PLACE_ICON !== 'undefined' && ASSISTANT_LIFE_PLACE_ICON[r0.p] || '🚶'} ${assistantLifePlaceShow(r0.p)}へ` : '🚶 おでかけ中';
  const rvFurn = !roomId ? [] : (() => {
    const fu = putOf(roomId) || {};
    return [['c', 'ceil'], ['w', 'wall'], ['f', 'floor']].map(([k, slot]) => {
      const f = fu[k] && typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(fu[k]) : null;
      return f ? {
        slot,
        key: fu[k],
        emoji: f.emoji,
        name: f.name
      } : null;
    }).filter(Boolean);
  })();
  const rvTeam = !roomId ? [] : masmonOf(roomId).map(t => ({
    monster: t.monster,
    nick: t.nick,
    colors: t.dye.colors,
    lead: t.lead
  }));
  const rvAct = (k, label, cls, fn, dis = false) => React.createElement("button", {
    key: k,
    type: "button",
    "data-alf-visit-roomview-act": k,
    disabled: dis,
    onClick: fn,
    className: `rounded-xl px-1 py-2 text-[12px] font-black text-white shadow active:scale-95 disabled:opacity-40 ${cls}`
  }, label);
  const rvDock = land || !roomId ? null : React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5",
    "data-alf-visit-roomview-dock": true
  }, rvAct('talk', roomState === 'sleep' ? '💤 おやすみ中' : '💬 話しかける', 'bg-gradient-to-br from-sky-400 to-indigo-500', () => {
    greet(roomId);
    setTimeout(rvToSheet, 60);
  }, roomState !== 'home'), rvAct('sheet', '👀 詳しく', 'bg-gradient-to-br from-rose-400 to-amber-500', rvToSheet), rvAct('note', '✉️ 一言', 'bg-amber-500', () => {
    setRoomId(null);
    setNoteWarn('');
    setLeaving(roomId);
  }, can !== 'ok' || !!done));
  const rvScene = rvOk && roomId && r0 ? React.createElement(AssistantLifeRoomScene, {
    id: roomId,
    look: look,
    land: land,
    people: roomState === 'out' ? [] : [roomId],
    sleepIds: roomState === 'sleep' ? [roomId] : [],
    away: roomState === 'out' ? {
      title: rvPlace,
      sub: 'いまは家にいない'
    } : null,
    team: rvTeam,
    furn: rvFurn,
    layoutItems: layoutOf(roomId),
    bubble: talk && talk.aid === roomId ? talk.text : '',
    title: `［助手］${assistantLifeName(roomId)}の部屋`,
    sub: `🏘 ［プレイヤー］${friend.name}さんの家`,
    onPerson: roomState === 'home' ? () => {
      greet(roomId);
      setTimeout(rvToSheet, 60);
    } : () => rvToSheet(),
    dock: rvDock,
    padLeft: 78
  }) : null;
  const rvSheetW = land && vw < 760 ? '50%' : '42%';
  const closeRoom = () => {
    setRoomId(null);
    setTalk(null);
  };
  const sheet = roomId && r0 ? React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 30
    },
    "data-alf-visit-sheet": roomId
  }, !rvScene && React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/55",
    onClick: closeRoom
  }), rvScene && React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    "data-alf-visit-roomview-close": true,
    onClick: closeRoom,
    className: "absolute z-[40] rounded-xl border border-amber-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-amber-100 active:scale-95",
    style: {
      left: 'calc(10px + env(safe-area-inset-left))',
      top: land ? 6 : 'calc(8px + env(safe-area-inset-top))'
    }
  }, "← 家へ"), rvScene && land && React.createElement("div", {
    className: "absolute inset-y-0 left-0 bg-[#0b1020]",
    style: {
      width: rvSheetW === '42%' ? '58%' : '50%'
    },
    "data-alf-visit-roomview": true
  }, rvScene), React.createElement("div", {
    ref: rvScrollRef,
    className: rvScene && !land ? 'absolute inset-0 overflow-y-auto overflow-x-hidden bg-[#0b1020]' : 'contents',
    "data-alf-visit-roomview-scroll": true
  }, rvScene && !land && React.createElement("div", {
    style: {
      height: 'calc(100% - 52px)',
      minHeight: 420
    },
    "data-alf-visit-roomview": true
  }, rvScene), React.createElement("div", {
    ref: rvSheetRef,
    className: "mhl-sheet",
    style: rvScene ? land ? {
      left: 'auto',
      width: rvSheetW,
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px',
      borderTop: 0,
      borderLeft: '2px solid #fcd34d',
      paddingTop: 10
    } : {
      position: 'relative',
      maxHeight: 'none',
      zIndex: 1
    } : land ? {
      left: 'auto',
      width: '44%',
      top: 0,
      maxHeight: '100%',
      paddingTop: 92,
      borderRadius: '22px 0 0 22px'
    } : {
      maxHeight: 'calc(100% - 96px)'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(AlfFace, {
    id: roomId,
    size: 46
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "［助手］", assistantLifeName(roomId), "の部屋"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-200",
    "data-alf-visit-room-state": roomState
  }, alfNoBreak(roomState === 'out' ? r0.p && typeof assistantLifePlaceShow === 'function' ? `${typeof ASSISTANT_LIFE_PLACE_ICON !== 'undefined' && ASSISTANT_LIFE_PLACE_ICON[r0.p] || '🚶'} ${assistantLifePlaceShow(r0.p)}へおでかけ中。部屋は見られます` : '🚶 いまはおでかけ中。部屋は見られます' : roomState === 'sleep' ? '💤 すやすや…起こさないように、そっと見るだけ' : `🏠 部屋で${(ASSISTANT_LIFE_DOINGS[r0.d] || {}).label || 'のんびり'}`))), React.createElement("button", {
    type: "button",
    "data-mhl-sheet-close": true,
    className: "shrink-0 rounded-xl border border-slate-500 px-3 py-1.5 text-[12px] font-black text-slate-100",
    onClick: closeRoom
  }, "閉じる")), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-200",
    "data-alf-visit-furn": true
  }, "🪑 贈られた家具: ", furnNames(roomId).length ? furnNames(roomId).join('・') : 'まだありません'), keptNames(roomId).length > 0 && React.createElement("p", {
    className: "mt-0.5 text-[10.5px] text-slate-300",
    "data-alf-visit-kept": true
  }, "📦 押し入れ: ", keptNames(roomId).join('・')), masmonOf(roomId).length > 0 && React.createElement("div", {
    className: "mt-1.5",
    "data-alf-visit-masmon": true
  }, React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, "🐾 ", alfTheirLabel(friend.name, roomId), "のマスモン", masmonMore(roomId) ? React.createElement("span", {
    className: "ml-1 text-slate-400",
    "data-alf-visit-masmon-more": true
  }, "ほか", masmonMore(roomId), "体") : null), React.createElement("div", {
    className: "mt-0.5 grid grid-cols-4 gap-1"
  }, masmonOf(roomId).map((t, i) => React.createElement("div", {
    key: i,
    className: `relative flex min-w-0 flex-col items-center rounded-xl px-0.5 py-1 ${t.lead ? 'bg-amber-400/15 ring-1 ring-amber-300/60' : 'bg-white/5'}`,
    "data-alf-visit-masmon-one": t.monster
  }, typeof AssistantMasmonPic === 'function' ? React.createElement(AssistantMasmonPic, {
    t: t,
    size: 40
  }) : null, React.createElement("span", {
    className: "mt-0.5 max-w-full truncate text-[10px] font-black text-white"
  }, t.lead ? '⭐' : '', t.nick), React.createElement("span", {
    className: "max-w-full truncate text-[8.5px] text-slate-400"
  }, t.name))), masmonMore(roomId) > 0 && React.createElement("div", {
    className: "flex items-center justify-center rounded-xl border border-dashed border-white/25 text-[13px] font-black text-slate-300",
    "data-alf-visit-masmon-plus": true
  }, "+", masmonMore(roomId)))), talk && talk.aid === roomId ? React.createElement("div", {
    className: "mt-2",
    "data-alf-visit-talk": true
  }, talk.mine && React.createElement("p", {
    className: "mb-1 text-right text-[12.5px] text-pink-100",
    "data-alf-visit-mine": true
  }, "あなた「", talk.mine, "」"), React.createElement("div", {
    className: "flex items-end gap-2"
  }, React.createElement(AlfFace, {
    id: talk.aid,
    size: 40
  }), React.createElement("p", {
    className: "min-w-0 rounded-2xl border border-sky-300/40 bg-sky-950/70 px-3 py-2 text-[14px] leading-snug text-sky-50"
  }, talk.text)), talk.step === 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2 text-[10px] font-bold text-slate-300"
  }, "返事を押すと、", assistantLifeName(roomId), "が答えてくれます"), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5",
    "data-alf-visit-replies": true
  }, ALF_PLAYER_REPLIES.map((t, i) => React.createElement("button", {
    key: i,
    type: "button",
    className: "rounded-xl border border-pink-200/50 bg-pink-950/50 px-1 py-2.5 text-[12px] font-black text-pink-50",
    "data-alf-reply": i,
    onClick: () => reply(i)
  }, t))))) : roomState === 'home' ? React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-sky-600",
    "data-alf-visit-room": roomId,
    onClick: () => greet(roomId)
  }, "💬 ", assistantLifeName(roomId), "に話しかける") : React.createElement(React.Fragment, null, roomState === 'sleep' && vl(roomId).sleep.length > 0 && React.createElement("p", {
    className: "mt-2 rounded-2xl border border-indigo-300/30 bg-indigo-950/60 px-3 py-1.5 text-[12.5px] italic text-indigo-100",
    "data-alf-visit-sleep": true
  }, "💤 ", alfFill(vl(roomId).sleep[(roomId.length + (friend.id || '').length) % vl(roomId).sleep.length], {
    h: friend.name,
    who: roomId,
    name: visitor
  })), React.createElement("p", {
    className: "mt-2 text-[11px] text-slate-300"
  }, roomState === 'out' ? '帰ってきたら話せます。' : '起きているときに話せます。')), typeof AlfMsRoomLink === 'function' && React.createElement(AlfMsRoomLink, {
    friend: friend,
    aid: roomId,
    land: land
  }), typeof AlfMsBattleLink === 'function' && React.createElement(AlfMsBattleLink, {
    friend: friend,
    aid: roomId
  }), can === 'ok' && !done && React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-amber-500 text-slate-950",
    "data-alf-visit-room-note": roomId,
    onClick: () => {
      setRoomId(null);
      setNoteWarn('');
      setLeaving(roomId);
    }
  }, "✉️ ", roomState === 'home' ? '置き手紙を残して帰る' : `${assistantLifeName(roomId)}に一言残して帰る`)))) : null;
  const words = leaving != null ? React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 31
    },
    "data-alf-visit-words": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/55",
    onClick: () => setLeaving(null)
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
  }, "✉️ 置き手紙を残す", leaving ? React.createElement("span", {
    className: "ml-1 text-[11px] text-slate-200"
  }, "(あて先: ", assistantLifeName(leaving), h.r[leaving] && (h.r[leaving].at !== 'home' || h.r[leaving].d === 'sleep') ? '・留守' : '', ")") : null), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-200"
  }, "一言を選ぶか、自由に書いて送ると、", friend.name, "さんに届いて、この家から帰ります(ビートP 50)"), React.createElement("label", {
    className: "mt-2 block text-[10.5px] font-bold text-slate-200",
    htmlFor: "alf-note-free"
  }, "✏️ ひとこと(自由・", ALF_NOTE_MAX, "字まで・なくてもよい)"), React.createElement("div", {
    className: "mt-1 flex items-center gap-1.5"
  }, React.createElement("input", {
    id: "alf-note-free",
    type: "text",
    "data-alf-note-free": true,
    value: noteText,
    maxLength: ALF_NOTE_MAX,
    autoComplete: "off",
    spellCheck: false,
    onChange: e => {
      setNoteText(e.target.value);
      setNoteWarn('');
    },
    placeholder: "例: ソファ、ふかふかでよかった！",
    className: "min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/20 bg-black/40 px-2.5 text-[13px] font-bold text-white placeholder:text-slate-500"
  }), React.createElement("span", {
    className: "shrink-0 text-[10px] text-slate-400"
  }, [...noteText].length, "/", ALF_NOTE_MAX)), (() => {
    const c = alfNoteCheck(noteText);
    const warn = noteWarn || (!c.ok ? c.reason : '');
    return warn ? React.createElement("p", {
      className: "mt-1 text-[10.5px] font-bold text-rose-300",
      "data-alf-note-warn": true
    }, "⚠️ ", warn) : React.createElement("p", {
      className: "mt-1 text-[10px] text-slate-400"
    }, "連絡先・住所・本名などは書けません。悪い言葉は●になります。", friend.name, "さんは自由文を見ないようにもできます。");
  })(), React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-amber-500 disabled:opacity-40",
    "data-alf-note-send": true,
    disabled: !noteText.trim() || !alfNoteCheck(noteText).ok,
    onClick: () => ask(ALF_WORD_FREE)
  }, "✉️ この言葉で送る"), React.createElement("p", {
    className: "mt-2.5 text-[10.5px] font-bold text-slate-200",
    "data-alf-word-hint": true
  }, noteText.trim() ? '💬 下の一言を押すと、「一言+書いた言葉」で届きます(送る前に確かめられます)' : '💬 決まった一言で送る(押すと届きます)'), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, ALF_WORD_TEXTS.map((t, i) => React.createElement("button", {
    key: i,
    type: "button",
    className: "rounded-xl border border-amber-200/50 bg-slate-800 px-2 py-1.5 text-[12px] font-bold text-amber-50 disabled:opacity-40",
    "data-alf-word": i,
    disabled: !alfNoteCheck(noteText).ok,
    onClick: () => ask(i)
  }, t))), React.createElement("button", {
    type: "button",
    "data-mhl-sheet-close": true,
    className: "mhl-btn mt-3 w-full bg-slate-700",
    onClick: () => {
      setLeaving(null);
      setNoteWarn('');
    }
  }, "キャンセル"))) : null;
  const diarySheet = boardOpen ? React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 31
    },
    "data-alf-visit-diary-all": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/55",
    onClick: () => setBoardOpen(false)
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
    className: "text-[16px] font-black text-amber-100"
  }, "📌 ", friend.name, "さんの家の最近"), diaryItems.length ? diaryItems.map((d, i) => React.createElement(React.Fragment, {
    key: i
  }, !d.act && (i === 0 || diaryItems[i - 1].act) && React.createElement("p", {
    className: "mt-2.5 border-t border-slate-600/60 pt-1.5 text-[11px] font-black text-sky-200",
    "data-alf-visit-diary-sep": true
  }, "🏠 助手たちの今日"), React.createElement("p", {
    className: "mt-1.5 text-[12px] font-bold leading-snug text-slate-100"
  }, React.createElement("b", {
    className: "mr-1.5 text-amber-200"
  }, d.t), d.x))) : React.createElement("p", {
    className: "mt-1.5 text-[12px] text-slate-300"
  }, "まだ何もありません"), React.createElement("button", {
    type: "button",
    "data-mhl-sheet-close": true,
    className: "mhl-btn mt-3 w-full bg-slate-700",
    onClick: () => setBoardOpen(false)
  }, "閉じる"))) : null;
  return alfLayer(React.createElement("div", {
    className: "mhl-root",
    style: {
      zIndex: 44,
      position: 'absolute'
    },
    "data-alf-visit": true,
    "data-assistant-life-look": look
  }, typeof AssistantLifeHouseStyle === 'function' && React.createElement(AssistantLifeHouseStyle, null), React.createElement("div", {
    className: "mhl-page",
    style: {
      maxWidth: land ? 'none' : 480
    }
  }, React.createElement("div", {
    className: `mhl-sky t-${look}`
  }), React.createElement("div", {
    className: "mhl-wood",
    style: {
      backgroundImage: `url(${ASSISTANT_LIFE_VIEW[look][1]})`
    }
  }), land ? React.createElement("div", {
    className: "relative z-[2] flex h-full min-h-0",
    style: {
      paddingLeft: 'env(safe-area-inset-left)',
      paddingRight: 'env(safe-area-inset-right)'
    }
  }, React.createElement("div", {
    className: "mhl-body",
    style: {
      flex: '0 0 64%'
    }
  }, houseView), React.createElement("div", {
    className: "relative flex min-w-0 flex-1 flex-col gap-1.5 overflow-y-auto bg-gradient-to-b from-[#1a0f2e] to-[#0b1020] px-2.5 pb-2",
    style: {
      paddingTop: 88
    },
    "data-alf-visit-side": true
  }, React.createElement("div", {
    className: "absolute z-[3] flex",
    style: {
      left: 10,
      right: 10,
      top: 6
    }
  }, vIcons(false)), header, board, tiles)) : React.createElement(React.Fragment, null, header, React.createElement("div", {
    className: "mhl-body"
  }, houseView), React.createElement("div", {
    className: "relative z-[3] bg-gradient-to-t from-[#0b1020] via-[#0b1020ee] to-transparent px-3 pt-1.5",
    style: {
      paddingBottom: 'calc(10px + env(safe-area-inset-bottom))'
    }
  }, tiles)), sheet, words, vView, confirm && leaving != null && typeof AlfNoteConfirm === 'function' && React.createElement(AlfNoteConfirm, {
    friend: friend,
    to: leaving || null,
    word: confirm.word,
    note: alfNoteCheck(noteText).text,
    selfName: selfName,
    warn: confirm.warn,
    busy: confirm.busy,
    land: land,
    onFix: () => {
      if (!confirm.busy) setConfirm(null);
    },
    onSend: () => {
      if (!confirm.busy) void leave(confirm.word);
    },
    onCancel: () => {
      if (!confirm.busy) {
        setConfirm(null);
        setLeaving(null);
        setNoteWarn('');
      }
    }
  }), diarySheet, bondOpen && typeof AlfBondSheet === 'function' && React.createElement(AlfBondSheet, {
    friend: friend,
    more: more,
    land: land,
    onClose: () => setBondOpen(false),
    onRoom: id => {
      setBondOpen(false);
      setRoomId(id);
      bondMark('find');
    }
  }))));
}
const alfVisitBlockedText = (friendId, name, s = ALF_STORE.state) => {
  if (s.mode === 'off') return 'フレンドの家との行き来は、いまお休み中です。';
  if (!s.settings.open) return '「🏘 フレンド」の設定で、行き来を切にしています。';
  if (s.settings.muted.includes(friendId)) return 'この家は「来ないようにする」にしています。';
  if (!alfOpenHouses('look').some(f => f.id === friendId)) return `${name || 'このフレンド'}さんが助手ライフを開くと遊びに行けます。`;
  return null;
};
function AssistantLifeFriendProfileVisit({
  friendId,
  friendName
}) {
  const s = useAssistantLifeFriendState();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (alfEnabled() && alfSafeOther(friendId)) void (async () => {
      await ALF_STORE.load();
      await alfFetchHouses();
    })();
  }, [friendId]);
  if (!alfEnabled() || !alfSafeOther(friendId)) return null;
  const blocked = s.ready ? alfVisitBlockedText(friendId, friendName, s) : '読み込んでいます…';
  const house = blocked ? null : alfOpenHouses('look').find(f => f.id === friendId);
  return React.createElement("div", {
    className: "mt-2",
    "data-alf-profile-visit": blocked ? 'blocked' : 'ok'
  }, React.createElement("button", {
    type: "button",
    disabled: !house,
    className: "min-h-[44px] w-full rounded-xl border-2 border-amber-300/70 bg-amber-300 px-3 text-[13px] font-black text-slate-950 active:scale-95 disabled:border-slate-600 disabled:bg-slate-800 disabled:text-slate-400",
    "data-alf-profile-visit-go": true,
    onClick: () => house && setOpen(true)
  }, "🏘 家へ遊びに行く"), blocked && React.createElement("p", {
    className: "mt-1 text-center text-[10.5px] font-bold leading-snug text-slate-400",
    "data-alf-profile-visit-why": true
  }, blocked), open && house && (typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined' ? ReactDOM.createPortal(React.createElement("div", {
    className: "fixed inset-0",
    style: {
      zIndex: 70
    },
    "data-alf-profile-layer": true
  }, React.createElement(AlfFriendHouseView, {
    friend: house,
    onClose: () => setOpen(false)
  })), document.body) : React.createElement("div", {
    className: "fixed inset-0",
    style: {
      zIndex: 70
    },
    "data-alf-profile-layer": true
  }, React.createElement(AlfFriendHouseView, {
    friend: house,
    onClose: () => setOpen(false)
  }))));
}
function AlfNotesBody({
  s,
  notes
}) {
  return React.createElement(React.Fragment, null, notes.length ? notes.slice(0, 12).map(n => React.createElement("div", {
    key: n.id,
    className: "border-b border-slate-700/60 py-1 last:border-0",
    "data-alf-note": n.kind
  }, React.createElement("p", {
    className: "text-[11px] leading-snug text-slate-100"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-slate-400"
  }, alfAgoText(n.at)), ' ', n.dir === 'away' ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "break-words"
  }, "［助手］", n.ids.map(assistantLifeName).join('・')), "が", React.createElement("span", {
    className: "break-words"
  }, "［プレイヤー］", n.name, "さんの家へ"), "遊びに行っていた") : n.kind === 'player' ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "break-words"
  }, "［プレイヤー］", n.name, "さん"), "が", n.noteTo ? React.createElement("span", {
    className: "break-words"
  }, "［助手］", assistantLifeName(n.noteTo), "あてに") : '訪ねてくれた', alfWordQuote(n.word), n.ids.length ? React.createElement("span", {
    className: "break-words"
  }, "・［助手］", n.ids.map(assistantLifeName).join('・'), "と話した") : null) : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "break-words"
  }, "［プレイヤー］", n.name, "さんの［助手］", n.ids.map(assistantLifeName).join('・')), "が来た", alfWordQuote(n.word))), n.dir === 'in' && n.note ? s.settings.noteShow && !s.settings.noteOff.includes(n.who) ? React.createElement("p", {
    className: "mt-0.5 rounded border-l-2 border-pink-300 bg-pink-950/30 px-1.5 py-0.5 text-[11px] text-pink-50",
    "data-alf-note-text": true
  }, "✏️ ", n.note) : React.createElement("p", {
    className: "mt-0.5 text-[10px] text-slate-400",
    "data-alf-note-hidden": true
  }, "✏️ (自由文を見ないようにしています)") : null, n.dir === 'in' && n.note && s.settings.noteShow && React.createElement("button", {
    type: "button",
    className: "mt-0.5 text-[10px] text-rose-200 underline",
    "data-alf-note-off": n.who,
    onClick: () => {
      const off = s.settings.noteOff.includes(n.who);
      assistantLifeFriendSetSettings({
        noteOff: off ? s.settings.noteOff.filter(x => x !== n.who) : [...s.settings.noteOff, n.who]
      });
    }
  }, s.settings.noteOff.includes(n.who) ? `${n.name}さんの自由文を見る` : `${n.name}さんの自由文を見ない`), n.dir === 'in' && (n.thanks == null ? React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1"
  }, ALF_THANKS_TEXTS.slice(0, 3).map((t, k) => React.createElement("button", {
    key: k,
    type: "button",
    className: "rounded-lg border border-amber-200/40 px-1.5 py-0.5 text-[10px] text-amber-100",
    "data-alf-thanks": k,
    onClick: () => assistantLifeFriendThanks(n.id, k)
  }, t))) : React.createElement("p", {
    className: "text-[10px] text-slate-400"
  }, "お礼「", ALF_THANKS_TEXTS[n.thanks], "」を返しました")))) : React.createElement("p", {
    className: "text-[11px] text-slate-400"
  }, "まだ置き手紙はありません。"));
}
function AlfSettingsBody({
  s
}) {
  return React.createElement(React.Fragment, null, [['open', 'フレンドの家と行き来する'], ['show', '家の様子をフレンドに見せる'], ['come', 'フレンドの助手が遊びに来る'], ['act', '最近の遊びをフレンドに見せる'], ...(typeof alfMsSendOn === 'function' && alfMsSendOn() ? [['ms', '助手のマスモンのくわしい中身をフレンドに見せる']] : []), ['noteShow', '置き手紙の自由文を見る']].map(([k, label]) => React.createElement("label", {
    key: k,
    className: "flex min-h-[44px] items-center justify-between gap-2 py-1 text-[12px] text-slate-100",
    "data-alf-setting": k
  }, React.createElement("span", null, label), React.createElement("input", {
    type: "checkbox",
    style: {
      width: 22,
      height: 22
    },
    checked: !!s.settings[k],
    onChange: e => assistantLifeFriendSetSettings({
      [k]: e.target.checked
    })
  }))), s.settings.muted.length > 0 && React.createElement("button", {
    type: "button",
    className: "mt-1 text-[10.5px] text-amber-200 underline",
    "data-alf-unmute": true,
    onClick: () => assistantLifeFriendSetSettings({
      muted: []
    })
  }, "来ないようにした家(", s.settings.muted.length, "軒)を戻す"));
}
function AssistantLifeFriendPage({
  life
}) {
  const s = useAssistantLifeFriendState();
  const [scene, setScene] = React.useState(null);
  const [visit, setVisit] = React.useState(null);
  const [menu, setMenu] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      await ALF_STORE.load();
      await assistantLifeFriendOnOpen(life);
      await alfFetchVisits();
      if (alive) assistantLifeFriendMarkSeen();
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!alfEnabled()) return null;
  const st = s.st;
  const lim = ALF_LIMITS[s.mode === 'on' ? 'on' : 'thin'];
  if (!s.ready || s.mode === 'off') return React.createElement("div", {
    className: "px-3 py-6 text-center text-[12px] text-slate-300",
    "data-alf-page": "off"
  }, "🏘 フレンドの家との行き来は、いまお休み中です。");
  const houses = alfOpenHouses('look');
  const waiting = s.roster.filter(f => !houses.some(h => h.id === f.id) && !s.settings.muted.includes(f.id)).slice(0, 30);
  const notes = assistantLifeFriendNotes(s);
  const openScene = async (kind, i) => {
    if (kind === 'out') {
      setScene(assistantLifeFriendGoScene(st.out));
      const r = await assistantLifeFriendSeeOuting('out');
      if (r && r.beatP) setScene(x => x && {
        ...x,
        reward: `🎁 おみやげ ビートP ${r.beatP}${r.photo ? '・写真1枚' : ''}`
      });
    }
    if (kind === 'back') {
      setScene(assistantLifeFriendBackScene(st.back));
      const r = await assistantLifeFriendSeeOuting('back');
      if (r && r.beatP) setScene(x => x && {
        ...x,
        reward: `🎁 おみやげ ビートP ${r.beatP}${r.photo ? '・写真1枚' : ''}`
      });
    }
    if (kind === 'come') {
      setScene(assistantLifeFriendComeScene(st.came[i]));
      void assistantLifeFriendSeeCome(i);
    }
  };
  const sec = 'mt-3 inline-block rounded-full bg-slate-950/85 px-2.5 py-0.5 text-[12px] font-black text-amber-200 shadow';
  const card = 'mt-1.5 rounded-2xl border border-amber-300/25 bg-slate-900/85 p-2';
  const alfEmpty = !houses.length && !waiting.length && !st.out && !(st.back && !st.back.seen) && !st.came.length && !notes.length;
  const hideIfEmpty = alfEmpty ? {
    display: 'none'
  } : undefined;
  const nowFirst = !!(st.back && !st.back.seen || st.came.some(c => !c.seen));
  const housesBlock = React.createElement(React.Fragment, null, React.createElement("p", {
    className: sec,
    style: hideIfEmpty
  }, "🏠 フレンドの家"), houses.length > 0 && typeof albEnabled === 'function' && albEnabled() && React.createElement("p", {
    className: "mt-1 rounded-xl bg-slate-950/85 px-2 py-1 text-[11.5px] font-bold leading-snug text-slate-100",
    style: JA_WRAP_STYLE,
    "data-alf-bond-note": true
  }, jaWrap('🏠 おなじみ度は、その人との行き来の記録です。訪ねた家で「話す・部屋を見る・置き手紙」をそろえると、スタンプが1個たまります')), React.createElement("div", {
    "data-alf-houses": true,
    style: hideIfEmpty
  }, houses.length ? houses.map(f => {
    const can = assistantLifeFriendCanLook(f.id);
    const been = st.photos.some(p => p.host === f.id);
    return React.createElement("div", {
      key: f.id,
      className: `${card} flex items-center gap-2`,
      "data-alf-house": f.id
    }, React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("p", {
      className: "break-words text-[12px] font-black leading-snug text-slate-100"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "［プレイヤー］"), React.createElement("wbr", null), React.createElement("span", {
      className: "whitespace-nowrap"
    }, f.name, "さんの家"), been ? ' 📷' : '', typeof AlfBondChip === 'function' && React.createElement(AlfBondChip, {
      id: f.id
    })), React.createElement("p", {
      className: "text-[10px] text-slate-300",
      "data-alf-house-sum": true
    }, (() => {
      const hs = f.house;
      const at = k => hs.ids.filter(id => hs.r[id] && (k === 'sleep' ? hs.r[id].at === 'home' && hs.r[id].d === 'sleep' : k === 'home' ? hs.r[id].at === 'home' && hs.r[id].d !== 'sleep' : hs.r[id].at !== 'home')).length;
      const fu = hs.ids.reduce((n, id) => n + Object.keys(hs.r[id] && hs.r[id].fu || {}).length, 0);
      return React.createElement(React.Fragment, null, React.createElement("span", {
        className: "whitespace-nowrap"
      }, "🏠 家に", at('home'), "人"), at('out') ? React.createElement(React.Fragment, null, React.createElement("wbr", null), React.createElement("span", {
        className: "whitespace-nowrap"
      }, "・🚶 おでかけ", at('out'), "人")) : null, at('sleep') ? React.createElement(React.Fragment, null, React.createElement("wbr", null), React.createElement("span", {
        className: "whitespace-nowrap"
      }, "・💤 ", at('sleep'), "人")) : null, fu ? React.createElement(React.Fragment, null, React.createElement("wbr", null), React.createElement("span", {
        className: "whitespace-nowrap"
      }, "・🪑 家具", fu)) : null, React.createElement("wbr", null), React.createElement("span", {
        className: "whitespace-nowrap text-slate-400"
      }, "・", alfAgoText(f.at)));
    })()), f.house.ac1 && React.createElement("p", {
      className: "truncate text-[10.5px] font-bold text-amber-200",
      "data-alf-house-act": true
    }, ALF_ACT_ICON[f.house.ac1.k] || '✨', " ", f.house.ac1.x), React.createElement("div", {
      className: "mt-0.5 flex gap-0.5"
    }, alfHomeIds(f.house).slice(0, 6).map(id => React.createElement(AlfFace, {
      key: id,
      id: id,
      size: 22
    })))), React.createElement("button", {
      type: "button",
      disabled: can === 'off',
      className: "min-h-[48px] min-w-[120px] shrink-0 rounded-xl bg-amber-300 px-4 py-2 text-[15px] font-black text-slate-950 shadow-lg disabled:opacity-40",
      "data-alf-act": "look",
      onClick: () => setVisit(f)
    }, "🚪 訪ねる"), React.createElement("button", {
      type: "button",
      className: "shrink-0 rounded-xl border border-slate-500 px-2 py-1.5 text-[11px] text-slate-200",
      "aria-label": "その他",
      "data-alf-act": "menu",
      onClick: () => setMenu(menu === f.id ? null : f.id)
    }, "⋯"), menu === f.id && React.createElement("button", {
      type: "button",
      className: "shrink-0 rounded-xl border border-rose-300/60 px-2 py-1.5 text-[10px] text-rose-100",
      "data-alf-act": "mute",
      onClick: () => {
        assistantLifeFriendMute(f.id, true);
        setMenu(null);
      }
    }, "来ないようにする"));
  }) : !waiting.length && React.createElement("p", {
    className: `${card} text-[11px] text-slate-400`
  }, "遊びに行けるフレンドの家はまだありません(フレンドが助手ライフを開くと、ここに並びます)。"), waiting.map(f => React.createElement("div", {
    key: f.id,
    className: `${card} flex items-center gap-2 border-dashed border-slate-500/60`,
    "data-alf-house-waiting": f.id
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-[12px] font-black text-slate-300"
  }, "［プレイヤー］", f.name, "さんの家"), React.createElement("p", {
    className: "text-[10px] leading-snug text-slate-300"
  }, f.name, "さんが助手ライフを開くと遊びに行けます")), React.createElement("span", {
    className: "shrink-0 rounded-xl border border-slate-500 bg-slate-800 px-2.5 py-1.5 text-[11px] font-black text-slate-300"
  }, "🚪 まだ")))));
  return React.createElement("div", {
    className: "px-3 pb-3 pt-1",
    "data-alf-page": "on"
  }, alfEmpty && React.createElement("div", {
    className: card,
    "data-alf-empty-guide": true
  }, React.createElement("p", {
    className: "text-[13px] font-black text-amber-200"
  }, "🏘 フレンドができると、ここがにぎやかになります"), React.createElement("p", {
    className: "mt-1 text-[12px] font-bold leading-relaxed text-slate-200"
  }, "・🚪 フレンドの家を訪ねて、助手や家具を見られます", React.createElement("br", null), "・助手どうしが行き来して、✉️ 置き手紙やおみやげが届きます"), React.createElement("p", {
    className: "mt-1 text-[11px] leading-snug text-slate-300"
  }, "フレンドが助手ライフを開くと、その人の家がここに並びます。")), !nowFirst && housesBlock, !s.intro && !alfEmpty && React.createElement("div", {
    className: card,
    "data-alf-intro": true
  }, React.createElement("p", {
    className: "text-[11px] leading-snug text-slate-200",
    "data-alf-intro-text": true
  }, ['助手たちは、', 'ときどき自分で', 'フレンドの家へ', '遊びに行きます。', 'フレンドの助手が', '遊びに来ることも', 'あります。', 'あなたも', '「🚪 訪ねる」で', 'フレンドの家を', '見て回れます。'].map((t, i) => React.createElement("span", {
    key: i,
    className: "whitespace-nowrap"
  }, t))), React.createElement("button", {
    type: "button",
    className: "mt-1 min-h-[44px] rounded-xl border border-slate-400/60 px-3 py-1 text-[12px] font-bold text-slate-200",
    "data-alf-intro-ok": true,
    onClick: () => {
      ALF_STORE.set({
        intro: true
      });
      try {
        storeSet(ALF_INTRO_KEY, true, false);
      } catch {}
    }
  }, "分かった")), React.createElement("p", {
    className: sec,
    style: hideIfEmpty
  }, "🏘 いまの行き来"), React.createElement("div", {
    className: card,
    "data-alf-now": true,
    style: hideIfEmpty
  }, st.out && React.createElement("div", {
    className: "flex items-center gap-2",
    "data-alf-now-out": true
  }, st.out.ids.map(id => React.createElement(AlfFace, {
    key: id,
    id: id,
    size: 28
  })), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11.5px] text-slate-100"
  }, React.createElement("span", {
    className: "break-words"
  }, "［助手］", st.out.ids.map(assistantLifeName).join('・')), "が", React.createElement("span", {
    className: "break-words"
  }, "［プレイヤー］", st.out.name, "さんの家へ")), React.createElement("button", {
    type: "button",
    className: "shrink-0 rounded-xl bg-amber-300 px-2.5 py-1 text-[11px] font-black text-slate-950",
    "data-alf-act": "out",
    onClick: () => openScene('out')
  }, "▶ 様子")), !st.out && st.back && !st.back.seen && React.createElement("div", {
    className: "flex items-center gap-2",
    "data-alf-now-back": true
  }, st.back.ids.map(id => React.createElement(AlfFace, {
    key: id,
    id: id,
    size: 28
  })), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11.5px] text-slate-100"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, st.back.ids.map(assistantLifeName).join('・')), "が帰ってきた"), React.createElement("button", {
    type: "button",
    className: "shrink-0 rounded-xl bg-amber-300 px-2.5 py-1 text-[11px] font-black text-slate-950",
    "data-alf-act": "back",
    onClick: () => openScene('back')
  }, "おかえり！")), st.came.map((c, i) => React.createElement("div", {
    key: i,
    className: "mt-1 flex items-center gap-2",
    "data-alf-now-come": true
  }, React.createElement(AlfFace, {
    id: c.aid,
    size: 28
  }), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11.5px] text-slate-100"
  }, React.createElement("span", {
    className: "break-words"
  }, "［プレイヤー］", c.name, "さんの［助手］", assistantLifeName(c.aid)), "が遊びに来た"), !c.seen ? React.createElement("button", {
    type: "button",
    className: "shrink-0 rounded-xl bg-sky-300 px-2.5 py-1 text-[11px] font-black text-slate-950",
    "data-alf-act": "come",
    onClick: () => openScene('come', i)
  }, "▶ 迎える") : React.createElement("span", {
    className: "shrink-0 text-[10px] text-slate-400"
  }, "迎えた"))), !st.out && !(st.back && !st.back.seen) && !st.came.length && React.createElement("p", {
    className: "text-[11px] text-slate-400"
  }, "いまは、みんな家にいます。"), React.createElement("p", {
    className: "mt-1.5 flex flex-wrap gap-x-3 text-[10px] text-slate-300",
    "data-alf-today": true
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "助手が行った ", st.go, "/", lim.go), React.createElement("span", {
    className: "whitespace-nowrap"
  }, "来てくれた ", st.come, "/", lim.come), React.createElement("span", {
    className: "whitespace-nowrap"
  }, "置き手紙 ", st.look, "通"), React.createElement("span", {
    className: "whitespace-nowrap"
  }, "おみやげ ", st.beatP, "/", ALF_BEAT_P.dayMax, "P"))), nowFirst && housesBlock, !alfEmpty && typeof AlfGuestBook === 'function' && React.createElement(AlfGuestBook, {
    s: s,
    card: card,
    sec: sec,
    onVisit: setVisit
  }), React.createElement("p", {
    className: sec,
    style: hideIfEmpty
  }, "✉️ 置き手紙"), React.createElement("div", {
    className: card,
    "data-alf-notes": true,
    style: hideIfEmpty
  }, React.createElement(AlfNotesBody, {
    s: s,
    notes: notes
  })), !alfEmpty && typeof AlfSentNotes === 'function' && React.createElement(AlfSentNotes, {
    s: s,
    card: card,
    sec: sec,
    onVisit: setVisit
  }), !alfEmpty && typeof AlfFavEditor === 'function' && React.createElement(AlfFavEditor, {
    s: s,
    card: card,
    sec: sec
  }), React.createElement("p", {
    className: sec
  }, "⚙️ 行き来の設定"), React.createElement("div", {
    className: card,
    "data-alf-settings": true
  }, React.createElement(AlfSettingsBody, {
    s: s
  })), React.createElement(AlfSceneSheet, {
    scene: scene,
    onClose: () => setScene(null)
  }), visit && React.createElement(AlfFriendHouseView, {
    friend: visit,
    onClose: () => setVisit(null)
  }));
}
function AssistantLifeVisitTyped({
  life,
  tabs,
  tab = 'visit',
  onTab,
  onBack
}) {
  const s = useAssistantLifeFriendState();
  const [scene, setScene] = React.useState(null);
  const [visit, setVisit] = React.useState(null);
  const [sheet, setSheet] = React.useState(null);
  const [menu, setMenu] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      await ALF_STORE.load();
      await assistantLifeFriendOnOpen(life);
      await alfFetchVisits();
      if (alive) assistantLifeFriendMarkSeen();
    })();
    if (typeof albEnabled === 'function' && albEnabled() && typeof albLoad === 'function') void albLoad();
    return () => {
      alive = false;
    };
  }, []);
  const frame = (children, overlay = null, scene = null) => React.createElement(AluFrame, {
    title: "フレンド",
    onBack: onBack,
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    overlay: overlay,
    scene: scene,
    sceneFill: scene ? 0.3 : 0,
    "data-assistant-life-typed-visit": "1"
  }, children);
  if (!alfEnabled() || !s.ready || s.mode === 'off') {
    return frame(React.createElement("div", {
      className: "alu-card alu-t",
      "data-alf-page": "off"
    }, !alfEnabled() || s.mode === 'off' ? '🏘 フレンドの家との行き来は、いまお休み中です。' : '読み込み中…'));
  }
  const st = s.st;
  const houses = alfOpenHouses('look');
  const waiting = s.roster.filter(f => !houses.some(h => h.id === f.id) && !s.settings.muted.includes(f.id)).slice(0, 30);
  const notes = assistantLifeFriendNotes(s);
  const bondOn = typeof albEnabled === 'function' && albEnabled() && !!s.bond;
  const bondOf = id => {
    if (!bondOn) return null;
    const x = albOne(s.bond, id);
    return {
      lv: albLv(x.st),
      title: albTitle(x.st),
      next: albNext(x.st)
    };
  };
  const today = alfDay();
  const cameToday = id => (st.came || []).some(c => c && c.host === id) || notes.some(n => n.dir === 'in' && n.who === id && n.day === today);
  const homeN = h => alfHomeIds(h.house).length;
  const open = houses.filter(h => assistantLifeFriendCanLook(h.id) === 'ok');
  const best = open.slice().sort((a, b) => cameToday(b.id) - cameToday(a.id) || ((bondOf(a.id) || {}).next || {
    need: 99
  }).need - ((bondOf(b.id) || {}).next || {
    need: 99
  }).need || homeN(b) - homeN(a))[0] || null;
  const openScene = async (kind, i) => {
    if (kind === 'out') {
      setScene(assistantLifeFriendGoScene(st.out));
      const r = await assistantLifeFriendSeeOuting('out');
      if (r && r.beatP) setScene(x => x && {
        ...x,
        reward: `🎁 おみやげ ビートP ${r.beatP}${r.photo ? '・写真1枚' : ''}`
      });
    }
    if (kind === 'back') {
      setScene(assistantLifeFriendBackScene(st.back));
      const r = await assistantLifeFriendSeeOuting('back');
      if (r && r.beatP) setScene(x => x && {
        ...x,
        reward: `🎁 おみやげ ビートP ${r.beatP}${r.photo ? '・写真1枚' : ''}`
      });
    }
    if (kind === 'come') {
      setScene(assistantLifeFriendComeScene(st.came[i]));
      void assistantLifeFriendSeeCome(i);
    }
  };
  const faces = (ids, size = 22) => React.createElement("div", {
    style: {
      display: 'flex'
    },
    "aria-hidden": "true"
  }, ids.map((id, k) => React.createElement("div", {
    key: id,
    style: {
      marginLeft: k ? -6 : 0
    }
  }, React.createElement(AlfFace, {
    id: id,
    size: size
  }))));
  const nw = t => React.createElement("span", {
    className: "alu-nw",
    style: {
      display: 'block',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, t);
  const news = [];
  (st.came || []).forEach((c, i) => {
    if (c && !c.seen) news.push({
      k: `come${i}`,
      pic: faces([c.aid], 30),
      text: `${c.name}さんの${assistantLifeName(c.aid)}が遊びに来た`,
      note: 'いま家に来ています',
      btn: '迎える',
      act: 'come',
      on: () => openScene('come', i)
    });
  });
  if (st.back && !st.back.seen) news.push({
    k: 'back',
    pic: faces(st.back.ids.slice(0, 2), 30),
    text: `${st.back.ids.map(assistantLifeName).join('・')}が帰ってきた`,
    note: 'おみやげがあるかも',
    btn: 'おかえり',
    act: 'back',
    on: () => openScene('back')
  });else if (st.out) news.push({
    k: 'out',
    pic: faces(st.out.ids.slice(0, 2), 30),
    text: `${st.out.ids.map(assistantLifeName).join('・')}が${st.out.name}さんの家へ`,
    note: '遊びに行っています',
    btn: '様子',
    act: 'out',
    on: () => openScene('out')
  });
  const nb = best && bondOf(best.id);
  const goSub = !best ? '' : nb && nb.next ? `あと${nb.next.need}個でLv${nb.lv + 1}` : cameToday(best.id) ? 'お返しに' : `家に${homeN(best)}人`;
  const lookAll = houses.map(h => assistantLifeFriendCanLook(h.id));
  const goWhy = best ? '' : !houses.length ? 'フレンドが助手ライフを開くと、その人の家を訪ねられます' : lookAll.includes('max') ? '今日はもう3軒訪ねました' : '今日訪ねられる家は、もう全部訪ねました';
  const lastIn = notes.find(n => n.dir === 'in');
  const houseRow = f => {
    const can = assistantLifeFriendCanLook(f.id);
    const b = bondOf(f.id);
    const sum = [can === 'done' ? '今日は訪ねた' : `家に${homeN(f)}人`, b ? `おなじみLv${b.lv}` : ''].filter(Boolean).join('・');
    return React.createElement("div", {
      key: f.id,
      className: "alu-fv-row",
      "data-alf-house": f.id
    }, faces(alfHomeIds(f.house).slice(0, 3), 28), React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, React.createElement("div", {
      className: "alu-t alu-nw",
      style: {
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, f.name, "さん"), React.createElement("div", {
      className: "alu-n alu-nw",
      style: {
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, b ? React.createElement("span", {
      "data-alb-chip": f.id
    }, sum) : sum, f.house.ac1 && can !== 'done' ? `・${f.house.ac1.x}` : '')), React.createElement("span", {
      className: "acts",
      style: {
        display: 'flex',
        gap: 4
      }
    }, React.createElement(PlateButton, {
      thin: true,
      disabled: can === 'off',
      "data-alf-act": "look",
      style: {
        '--pl-edge': '#f9a8d4',
        '--pl-face': '#4a2340',
        '--pl-face2': '#3b1a33'
      },
      onClick: () => setVisit(f)
    }, "訪ねる"), React.createElement(PlateButton, {
      thin: true,
      "aria-label": "その他",
      "data-alf-act": "menu",
      className: "fv-more",
      onClick: () => setMenu(menu === f.id ? null : f.id)
    }, "その他")), menu === f.id ? React.createElement("div", {
      style: {
        gridColumn: '1 / -1',
        display: 'flex',
        justifyContent: 'flex-end'
      }
    }, React.createElement(PlateButton, {
      thin: true,
      "data-alf-act": "mute",
      onClick: () => {
        assistantLifeFriendMute(f.id, true);
        setMenu(null);
      }
    }, "来ないようにする")) : null);
  };
  const card = 'mt-1.5 rounded-2xl border border-amber-300/25 bg-slate-900/85 p-2';
  const sec = 'mt-3 inline-block rounded-full bg-slate-950/85 px-2.5 py-0.5 text-[12px] font-black text-amber-200 shadow';
  const sheetNode = sheet === 'notes' ? React.createElement(AluSheet, {
    title: "置き手紙",
    gain: "お礼を返すと、相手のお客さん帳に残る",
    onClose: () => setSheet(null)
  }, React.createElement("div", {
    "data-alf-notes": true
  }, React.createElement(AlfNotesBody, {
    s: s,
    notes: notes
  }))) : sheet === 'guests' ? React.createElement(AluSheet, {
    title: "お客さん帳(この7日)",
    gain: "おなじみ度(来てくれた日にスタンプ1個)",
    onClose: () => setSheet(null)
  }, typeof AlfGuestBook === 'function' ? React.createElement(AlfGuestBook, {
    s: s,
    card: card,
    sec: sec,
    onVisit: h => {
      setSheet(null);
      setVisit(h);
    }
  }) : null) : sheet === 'sent' ? React.createElement(AluSheet, {
    title: "残した置き手紙",
    onClose: () => setSheet(null)
  }, typeof AlfSentNotes === 'function' ? React.createElement(AlfSentNotes, {
    s: s,
    card: card,
    sec: sec,
    onVisit: h => {
      setSheet(null);
      setVisit(h);
    }
  }) : null) : sheet === 'fav' ? React.createElement(AluSheet, {
    title: "お気に入りの棚",
    gain: "フレンドがあなたの家を訪ねたときに見せる物",
    onClose: () => setSheet(null)
  }, typeof AlfFavEditor === 'function' ? React.createElement(AlfFavEditor, {
    s: s,
    card: card,
    sec: sec
  }) : null) : sheet === 'settings' ? React.createElement(AluSheet, {
    title: "行き来の設定",
    onClose: () => setSheet(null)
  }, React.createElement("div", {
    "data-alf-settings": true
  }, React.createElement(AlfSettingsBody, {
    s: s
  }))) : sheet === 'help' ? React.createElement(AluSheet, {
    title: "フレンドの家との行き来",
    onClose: () => setSheet(null)
  }, React.createElement("div", {
    className: "alu-t",
    "data-alf-intro-text": true,
    style: {
      lineHeight: 1.6
    }
  }, "助手たちは、ときどき自分でフレンドの家へ遊びに行きます。フレンドの助手が遊びに来ることもあります。あなたも「🚪 訪ねる」でフレンドの家を見て回れます。"), bondOn ? React.createElement("div", {
    className: "alu-n",
    "data-alf-bond-note": true,
    style: {
      marginTop: 6,
      lineHeight: 1.6
    }
  }, "🏠 おなじみ度は、その人との行き来の記録です。訪ねた家で「話す・部屋を見る・置き手紙」をそろえると、スタンプが1個たまります(1軒につき1日1個)。来てくれた日にも1個たまります。") : null) : null;
  const sceneHouse = best || houses[0] || null;
  const sceneNode = React.createElement("div", {
    "data-alf-scene": true,
    style: {
      position: 'relative',
      width: '100%',
      height: '100%'
    }
  }, React.createElement("img", {
    src: "images/home/facility-life.webp",
    alt: "",
    draggable: false,
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: '50% 40%'
    }
  }), sceneHouse ? React.createElement("div", {
    className: "alf-scene-tag",
    style: {
      position: 'absolute',
      left: 8,
      right: 8,
      bottom: 8,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 10px',
      borderRadius: 12,
      background: '#151130e6',
      border: '1px solid #3b3566'
    }
  }, faces(alfHomeIds(sceneHouse.house).slice(0, 4), 32), React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "alu-t alu-nw",
    style: {
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, sceneHouse.name, "さんの家"), React.createElement("div", {
    className: "alu-n alu-nw"
  }, "家に", homeN(sceneHouse), "人"))) : null);
  const overlay = React.createElement(React.Fragment, null, sheetNode, React.createElement(AlfSceneSheet, {
    scene: scene,
    onClose: () => setScene(null)
  }), visit ? React.createElement(AlfFriendHouseView, {
    friend: visit,
    onClose: () => setVisit(null)
  }) : null);
  return frame(React.createElement(React.Fragment, null, React.createElement("style", null, `.alu-fv-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:10px;row-gap:6px;padding:8px 0;border-top:1px solid #ffffff14}
.alu-fv-row .mhg-plate{min-width:64px;padding:0 10px;letter-spacing:0}
.alu-fv-row .mhg-plate.fv-more{min-width:44px;padding:0 8px;font-size:11px}
@media (max-width:360px){.alu-fv-row[data-alf-house]{grid-template-columns:auto minmax(0,1fr)}.alu-fv-row[data-alf-house] .acts{grid-column:1/-1;justify-content:flex-end}}
.alu-fv-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.alu-fv-more .mhg-plate{padding:0 6px;letter-spacing:0;font-size:12.5px}
@media (max-height:640px){.alf-scene-tag{display:none!important}}
.alu-go-plate .alu-fv-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`), news.length ? React.createElement("div", {
    className: "alu-card",
    "data-alf-now": true,
    style: {
      borderLeft: '3px solid #f9a8d4'
    }
  }, news.slice(0, 2).map(x => React.createElement("div", {
    key: x.k,
    "data-alf-now-item": x.act
  }, React.createElement(AluRow, {
    pic: x.pic,
    text: nw(x.text),
    note: nw(x.note),
    action: React.createElement(PlateButton, {
      thin: true,
      "data-alf-act": x.act,
      style: {
        '--pl-edge': '#f9a8d4',
        '--pl-face': '#4a2340',
        '--pl-face2': '#3b1a33',
        minWidth: 72,
        padding: '0 10px'
      },
      onClick: x.on
    }, x.btn)
  })))) : null, React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      flex: 'none'
    },
    "data-alu-go": true,
    "data-assistant-life-visit-go": true,
    disabled: !best,
    gain: goSub,
    onClick: () => best && setVisit(best)
  }, best ? React.createElement("span", {
    className: "alu-fv-name",
    style: {
      display: 'block'
    }
  }, `${best.name}さんの家を訪ねる`) : '訪ねる'), goWhy ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: -4
    },
    "data-assistant-life-visit-why": true
  }, goWhy) : null, React.createElement("div", {
    className: "alu-card",
    "data-alf-houses": true
  }, React.createElement("div", {
    className: "alu-h"
  }, "フレンドの家"), houses.map(houseRow), waiting.map(f => React.createElement("div", {
    key: f.id,
    className: "alu-fv-row",
    style: {
      gridTemplateColumns: 'minmax(0,1fr)'
    },
    "data-alf-house-waiting": f.id
  }, React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "alu-t"
  }, nw(`${f.name}さん`)), React.createElement("div", {
    className: "alu-n",
    style: JA_WRAP_STYLE
  }, jaWrap('助手ライフを開くと訪ねられます'))))), !houses.length && !waiting.length ? React.createElement("div", {
    className: "alu-n"
  }, "フレンドができると、ここにその人の家が並びます。") : null, React.createElement("div", {
    className: "alu-n",
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      marginTop: 4
    }
  }, React.createElement("span", {
    className: "alu-nw",
    style: {
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, bondOn ? 'おなじみ度は、その人との行き来の記録' : '訪ねると、その家の助手と話せます'), React.createElement(PlateButton, {
    thin: true,
    "aria-label": "説明",
    "data-assistant-life-visit-open": "help",
    onClick: () => setSheet('help'),
    style: {
      minWidth: 44,
      padding: '0 8px',
      flex: 'none'
    }
  }, "?"))), React.createElement("div", {
    className: "alu-card"
  }, React.createElement(AluRow, {
    text: nw(`置き手紙 ${notes.length}通`),
    note: nw(lastIn ? `${lastIn.name}さん${lastIn.note && s.settings.noteShow && !s.settings.noteOff.includes(lastIn.who) ? `「${lastIn.note}」` : alfWordQuote(lastIn.word) || ''}` : 'まだ置き手紙はありません'),
    action: React.createElement(PlateButton, {
      thin: true,
      "data-assistant-life-visit-open": "notes",
      style: {
        minWidth: 64,
        padding: '0 10px',
        flex: 'none'
      },
      onClick: () => setSheet('notes')
    }, "読む")
  })), React.createElement("div", {
    className: "alu-fv-more"
  }, bondOn && typeof AlfGuestBook === 'function' ? React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-visit-open": "guests",
    onClick: () => setSheet('guests')
  }, "お客さん帳") : null, typeof AlfSentNotes === 'function' ? React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-visit-open": "sent",
    onClick: () => setSheet('sent')
  }, "残した置き手紙") : null, bondOn && typeof AlfFavEditor === 'function' ? React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-visit-open": "fav",
    onClick: () => setSheet('fav')
  }, "お気に入りの棚") : null, React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-visit-open": "settings",
    onClick: () => setSheet('settings')
  }, "行き来の設定"))), overlay, sceneNode);
}
const assistantLifeFriendDecorateRooms = rooms => {
  if (!alfEnabled() || !rooms) return rooms;
  for (const id of Object.keys(rooms)) {
    const o = assistantLifeFriendAwayOf(id);
    if (!o || !rooms[id]) continue;
    rooms[id] = {
      tag: [`🏘 ${o.name}さんの家へ`, o.ids.length > 1 ? `${o.ids.length}人で 遊びに` : 'ひとりで 遊びに', o.ids.length > 1 ? assistantLifeGroupNames(o.ids, 4) : null]
    };
  }
  if (typeof albEnabled === 'function' && albEnabled()) for (const c of ALF_STORE.state.st.came || []) {
    if (!c || c.seen || !c.mine || !rooms[c.mine] || assistantLifeFriendAwayOf(c.mine)) continue;
    rooms[c.mine] = {
      ...rooms[c.mine],
      tag: [`🚪 ${c.name}さんの${assistantLifeName(c.aid)}が来ている`, 'いっしょに おしゃべり', null]
    };
  }
  return rooms;
};
function AssistantLifeFriendHomeBadge({
  rect,
  dockTop
}) {
  const s = useAssistantLifeFriendState();
  const topBase = typeof dockTop === 'number' && isFinite(dockTop) ? dockTop : rect ? rect.y : 0;
  const [toast, setToast] = React.useState('');
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (alfEnabled()) void (async () => {
      await ALF_STORE.load();
      const m = await alfLoadMode();
      if (m !== 'off') await alfEnsureHouse();
      await alfRoster();
      await alfFetchVisits();
      if (typeof albCountIncoming === 'function') {
        try {
          await albCountIncoming();
        } catch {}
      }
    })();
  }, []);
  const n = alfEnabled() && s.loaded && s.mode && s.mode !== 'off' ? assistantLifeFriendUnseen(s) : 0;
  React.useEffect(() => {
    if (lastRef.current != null && n > lastRef.current) {
      const seen = new Set(s.st.seen);
      const note = assistantLifeFriendNotes(s).find(x => !seen.has(x.id));
      setToast(note ? note.kind === 'player' ? `🏘 ${note.name}さんが訪ねてくれました` : note.dir === 'away' ? `🏘 ${note.ids.map(assistantLifeName).join('・')}が${note.name}さんの家へ行っていました` : `🏘 ${note.name}さんの${note.ids.map(assistantLifeName).join('・')}が来ました` : '🏘 フレンドの家から知らせがあります');
      const t = setTimeout(() => setToast(''), 3000);
      lastRef.current = n;
      return () => clearTimeout(t);
    }
    lastRef.current = n;
    return undefined;
  }, [n]);
  const here = typeof albEnabled === 'function' && albEnabled() && s.loaded && s.mode && s.mode !== 'off' ? (s.st.came || []).find(c => c && !c.seen) : null;
  const badgeRef = React.useRef(null);
  const [badgeAt, setBadgeAt] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!(n > 0) || !rect || typeof document === 'undefined') return undefined;
    const place = () => {
      const el = badgeRef.current;
      if (!el) return;
      const bw = el.offsetWidth || 30,
        bh = el.offsetHeight || 16,
        W = window.innerWidth,
        H = window.innerHeight,
        pic = rect.p;
      const cands = [{
        left: rect.x - 6,
        top: rect.y - 8
      }];
      if (pic) for (const dy of [8, 4, 0]) cands.push({
        left: pic.right - bw + 6,
        top: pic.top - dy
      }, {
        left: pic.left - 6,
        top: pic.top - dy
      });
      const lifeBtn = document.querySelector('[data-home-fac="life"]');
      const obs = [...document.querySelectorAll('[data-assistant-life-home-faces], [data-home-fac]:not([data-home-fac="life"]), [data-home-monhero-success], .mh-home-dock-card, .mh-home-side-btn, .mh-home-event-banner, .mh-home-tour-banner')].filter(o => o.offsetParent !== null || o.getAttribute('data-assistant-life-home-faces') != null).filter(o => !(lifeBtn && (o.contains(lifeBtn) || lifeBtn.contains(o)))).map(o => o.getBoundingClientRect()).filter(r => r.width > 0);
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const ok = c => {
        const r = {
          left: c.left,
          top: c.top,
          right: c.left + bw,
          bottom: c.top + bh
        };
        return r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= H && !obs.some(o => hit(r, o));
      };
      const c = cands.find(ok) || cands[0];
      const next = {
        left: Math.max(2, Math.min(W - bw - 2, c.left)),
        top: Math.max(2, c.top)
      };
      setBadgeAt(prev => prev && prev.left === next.left && prev.top === next.top ? prev : next);
    };
    place();
    const id = setInterval(place, 700);
    return () => clearInterval(id);
  }, [n > 0, rect && rect.x, rect && rect.y, rect && rect.p && rect.p.left, rect && rect.p && rect.p.top]);
  if (!n && !toast && !here) return null;
  return React.createElement(React.Fragment, null, n > 0 && rect && React.createElement("span", {
    ref: badgeRef,
    className: "pointer-events-none fixed rounded-full border border-white/70 bg-sky-300 px-1 text-[9.5px] font-black leading-[15px] text-slate-950 shadow",
    "data-alf-badge": true,
    style: {
      zIndex: 41,
      left: badgeAt ? badgeAt.left : Math.max(2, rect.x - 6),
      top: badgeAt ? badgeAt.top : rect.y - 8
    }
  }, "🏘 ", n), toast && rect && React.createElement("div", {
    className: "pointer-events-none fixed whitespace-nowrap rounded-full border border-sky-200/60 bg-slate-950/90 px-2.5 text-[11px] font-black leading-[20px] text-sky-50 shadow-lg",
    "data-alf-toast": true,
    style: {
      zIndex: 60,
      top: Math.max(4, topBase - 28),
      ...(rect.right ? {
        right: Math.max(4, (typeof window !== 'undefined' ? window.innerWidth : 390) - rect.x - rect.w)
      } : {
        left: Math.max(4, rect.x)
      })
    }
  }, toast), !toast && here && rect && React.createElement("div", {
    className: "pointer-events-none fixed whitespace-nowrap rounded-full border border-amber-300/80 bg-amber-100 px-2.5 text-[11px] font-black leading-[20px] text-amber-950 shadow-lg",
    "data-alb-here": true,
    style: {
      zIndex: 60,
      top: Math.max(4, topBase - 28),
      ...(rect.right ? {
        right: Math.max(4, (typeof window !== 'undefined' ? window.innerWidth : 390) - rect.x - rect.w)
      } : {
        left: Math.max(4, rect.x)
      })
    }
  }, "🚪 ", here.name, "さんの", assistantLifeName(here.aid), "が来ています"));
}
