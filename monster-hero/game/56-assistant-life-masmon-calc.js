const MASMON_CALC = (() => {
  const KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (v, d = 0) => v === null || v === undefined || v === '' ? d : Number.isFinite(Number(v)) ? Number(v) : d;
  const STAT_MAX = 999;
  const POWER_W = Object.freeze({
    stat: 2.5,
    statUp: 2,
    statAt: 900,
    tech: 100,
    mastery: 1,
    lv: 15,
    loyal: 10,
    pop: 10,
    techMax: 8
  });
  const statPower = v => {
    const x = clamp(num(v), 0, STAT_MAX);
    return x * (POWER_W.stat + POWER_W.statUp * x / POWER_W.statAt);
  };
  const power = o => {
    const {
      stats,
      masteries,
      lv = 1,
      loyal = 0,
      pop = 0
    } = o && typeof o === 'object' ? o : {};
    const st = stats && typeof stats === 'object' ? stats : {};
    const sum = KEYS.reduce((a, k) => a + statPower(st[k]), 0);
    const tech = (Array.isArray(masteries) ? masteries : []).slice(0, POWER_W.techMax).reduce((a, m) => a + POWER_W.tech + clamp(num(m), 0, 100) * POWER_W.mastery, 0);
    return Math.round(sum + tech + clamp(num(lv, 1), 1, 99) * POWER_W.lv + clamp(num(loyal), 0, 100) * POWER_W.loyal + clamp(num(pop), 0, 100) * POWER_W.pop);
  };
  const powerClassic = o => {
    const {
      stats,
      masteries,
      lv = 1,
      loyal = 0,
      pop = 0
    } = o && typeof o === 'object' ? o : {};
    const st = stats && typeof stats === 'object' ? stats : {};
    const sum = KEYS.reduce((a, k) => a + clamp(num(st[k]), 0, STAT_MAX), 0);
    const tech = (Array.isArray(masteries) ? masteries : []).slice(0, POWER_W.techMax).reduce((a, m) => a + POWER_W.tech + clamp(num(m), 0, 100) * POWER_W.mastery, 0);
    return Math.round(sum * POWER_W.stat + tech + clamp(num(lv, 1), 1, 99) * POWER_W.lv + clamp(num(loyal), 0, 100) * POWER_W.loyal + clamp(num(pop), 0, 100) * POWER_W.pop);
  };
  const RANKS_CLASSIC = Object.freeze([['G', 0], ['F', 2000], ['E', 3000], ['D', 4500], ['C', 6000], ['B', 8000], ['A', 11000], ['S', 14000], ['SS', 16000], ['SSS', 18000], ['M', 19500]]);
  const rankClassicOf = p => {
    const v = num(p);
    let i = 0;
    RANKS_CLASSIC.forEach(([, min], j) => {
      if (v >= min) i = j;
    });
    return RANKS_CLASSIC[i][0];
  };
  const RANKS = Object.freeze([['G', 0], ['F', 2000], ['E', 3000], ['D', 4500], ['C', 6000], ['B', 8000], ['A', 11000], ['S', 14000], ['SS', 16000], ['SSS', 18000], ['M', 20000]]);
  const M_STEP = 500;
  const M_LETTERS = Object.freeze(['', 'G', 'F', 'E', 'D', 'C', 'B', 'A']);
  const mLabelOf = v => {
    const i = Math.min(M_LETTERS.length * 10 - 1, Math.max(0, Math.floor((v - RANKS[RANKS.length - 1][1]) / M_STEP)));
    const b = Math.floor(i / 10),
      n = i % 10;
    return {
      label: `M${M_LETTERS[b]}${n ? n : ''}`,
      labelMin: RANKS[RANKS.length - 1][1] + i * M_STEP,
      labelNext: i + 1 < M_LETTERS.length * 10 ? RANKS[RANKS.length - 1][1] + (i + 1) * M_STEP : null
    };
  };
  const rankOf = p => {
    const v = num(p);
    let i = 0;
    RANKS.forEach(([, min], j) => {
      if (v >= min) i = j;
    });
    const key = RANKS[i][0];
    const m = key === 'M' ? mLabelOf(v) : {
      label: key,
      labelMin: RANKS[i][1],
      labelNext: RANKS[i + 1] ? RANKS[i + 1][1] : null
    };
    return {
      key,
      min: RANKS[i][1],
      next: RANKS[i + 1] ? RANKS[i + 1][1] : null,
      index: i,
      ...m
    };
  };
  const FUSE = Object.freeze({
    top: 200,
    pow: 1.5,
    ref: 999
  });
  const fuseBonus = (a, b) => {
    const x = clamp(num(a), 0, STAT_MAX);
    const y = clamp(num(b), 0, STAT_MAX);
    const hi = Math.max(x, y);
    const lo = Math.min(x, y);
    if (hi <= 0) return 0;
    return Math.round(FUSE.top * Math.pow((x + y) / 2 * Math.sqrt(lo / hi) / FUSE.ref, FUSE.pow));
  };
  const fuseStats = (base, a, b) => {
    const st = {};
    const add = {};
    for (const k of KEYS) {
      add[k] = fuseBonus(a && a[k], b && b[k]);
      st[k] = clamp(Math.round(num(base && base[k]) + add[k]), 1, STAT_MAX);
    }
    return {
      st,
      add
    };
  };
  const PACE = 3;
  const GROW_TYPES = Object.freeze([{
    key: 'vearly',
    name: '超早熟',
    c: [1.3, 1.7, 1.7, 1.4, 1.1, 0.9, 0.8, 0.7, 0.7, 0.6]
  }, {
    key: 'early',
    name: '早熟',
    c: [1.1, 1.4, 1.6, 1.6, 1.3, 1.0, 0.9, 0.8, 0.7, 0.6]
  }, {
    key: 'normal',
    name: '普通',
    c: [0.9, 1.0, 1.2, 1.4, 1.5, 1.4, 1.2, 1.0, 0.8, 0.7]
  }, {
    key: 'late',
    name: '晩成',
    c: [0.7, 0.8, 0.9, 1.0, 1.2, 1.4, 1.5, 1.5, 1.2, 0.9]
  }, {
    key: 'vlate',
    name: '超晩成',
    c: [0.7, 0.8, 0.8, 0.9, 1.0, 1.1, 1.3, 1.5, 1.6, 1.4]
  }, {
    key: 'steady',
    name: '持続',
    c: [1.0, 1.1, 1.15, 1.15, 1.15, 1.15, 1.15, 1.15, 1.1, 1.0]
  }]);
  const typeOf = t => GROW_TYPES[clamp(Math.round(num(t, 2)), 0, GROW_TYPES.length - 1)];
  const ageMult = (t, frac) => {
    const f = num(frac);
    if (f >= 1) return 0;
    const c = typeOf(t).c;
    return c[clamp(Math.floor(Math.max(0, f) * 10), 0, 9)];
  };
  const peakOf = t => {
    const c = typeOf(t).c;
    const top = Math.max(...c);
    const idx = c.map((v, i) => v === top ? i : -1).filter(i => i >= 0);
    return {
      from: idx[0] / 10,
      to: (idx[idx.length - 1] + 1) / 10,
      mult: top
    };
  };
  const typeFromApt = (apt, r) => {
    const s = String(apt || '');
    const hi = (s.match(/A/g) || []).length;
    const lo = (s.match(/[CDE]/g) || []).length;
    const w = [1, 2, 3, 2, 1, 1];
    if (hi >= 2) {
      w[0] += 1;
      w[1] += 2;
    } else if (lo >= 4) {
      w[3] += 2;
      w[4] += 1;
    }
    const total = w.reduce((a, b) => a + b, 0);
    let x = clamp(num(r), 0, 0.999999) * total;
    for (let i = 0; i < w.length; i++) {
      if (x < w[i]) return i;
      x -= w[i];
    }
    return 2;
  };
  const POLICIES = Object.freeze([{
    name: '超溺愛',
    life: 40,
    stress: 0.6,
    gain: 0.80,
    sab: 2.0
  }, {
    name: '溺愛',
    life: 37,
    stress: 0.75,
    gain: 0.87,
    sab: 1.6
  }, {
    name: '甘い',
    life: 33,
    stress: 0.9,
    gain: 0.94,
    sab: 1.3
  }, {
    name: '普通',
    life: 30,
    stress: 1.0,
    gain: 1.00,
    sab: 1.0
  }, {
    name: '厳しい',
    life: 27,
    stress: 1.15,
    gain: 1.06,
    sab: 0.8
  }, {
    name: 'スパルタ',
    life: 23,
    stress: 1.3,
    gain: 1.12,
    sab: 0.6
  }, {
    name: '超スパルタ',
    life: 20,
    stress: 1.5,
    gain: 1.18,
    sab: 0.4
  }]);
  const policyOf = pol => POLICIES[clamp(Math.round(num(pol)), -3, 3) + 3];
  const POLICY_STEP = 10;
  const policyMove = (pol, pp, dir) => {
    let p = clamp(Math.round(num(pol)), -3, 3);
    let q = clamp(Math.round(num(pp)), -(POLICY_STEP - 1), POLICY_STEP - 1) + (dir > 0 ? 1 : dir < 0 ? -1 : 0);
    if (q >= POLICY_STEP) {
      if (p < 3) {
        p += 1;
        q = 0;
      } else q = POLICY_STEP - 1;
    }
    if (q <= -POLICY_STEP) {
      if (p > -3) {
        p -= 1;
        q = 0;
      } else q = -(POLICY_STEP - 1);
    }
    return {
      pol: p,
      pp: q
    };
  };
  const lifeLen = (pol, base = 30) => policyOf(pol).life / 30 * Math.max(1, num(base, 30));
  const lifeStep = (pol, base = 30) => 1 / lifeLen(pol, base);
  const ageLabel = months => {
    const m = Math.max(0, Math.floor(num(months)));
    return `${Math.floor(m / 12)}歳${m % 12}か月`;
  };
  const noActChance = loyal => (100 - clamp(num(loyal, 100), 0, 100)) * 0.0025;
  const critBonus = pop => clamp(num(pop), 0, 100) / 500;
  const CRIT_CAP = 0.30;
  const critOf = (base, pop) => Math.min(CRIT_CAP + critBonus(pop), Math.max(0, num(base)) + critBonus(pop));
  const sabLoyalMult = loyal => 1.5 - clamp(num(loyal, 50), 0, 100) / 100;
  const POP = Object.freeze({
    pvpWin: 2,
    pvpLose: 0.5,
    peerWin: 1,
    peerLose: 0.2,
    spar: 0.2,
    idleDays: 7,
    idleDrop: 1
  });
  const popAfterBattle = (pop, kind, win) => {
    const d = kind === 'pvp' ? win ? POP.pvpWin : POP.pvpLose : kind === 'peer' ? win ? POP.peerWin : POP.peerLose : kind === 'spar' && win ? POP.spar : 0;
    return clamp(num(pop) + d, 0, 100);
  };
  const RESULTS = Object.freeze({
    great: {
      name: '大成功',
      mult: 1.5,
      str: -3
    },
    ok: {
      name: '成功',
      mult: 1,
      str: 0
    },
    fail: {
      name: '失敗',
      mult: 0.3,
      str: 0
    },
    cheat: {
      name: 'ズル',
      mult: 0.2,
      str: 0,
      noFat: true
    },
    skip: {
      name: 'サボり',
      mult: 0,
      fat: -5,
      str: -5
    }
  });
  const resultOf = o => {
    const {
      loyal = 50,
      pol = 0,
      sab = 0,
      fail = 0,
      r = 0.5
    } = o && typeof o === 'object' ? o : {};
    const L = clamp(num(loyal, 50), 0, 100);
    const x = clamp(num(r), 0, 0.999999);
    const pSkip = clamp(num(sab) * sabLoyalMult(L) * policyOf(pol).sab, 0, 0.9);
    const pCheat = L < 50 ? Math.min(0.10, (50 - L) / 500) : 0;
    const pFail = clamp(num(fail), 0, 0.9);
    const pGreat = L >= 80 ? 0.11 : 0.08;
    let a = pSkip;
    if (x < a) return 'skip';
    a += pCheat;
    if (x < a) return 'cheat';
    a += pFail;
    if (x < a) return 'fail';
    a += pGreat;
    if (x < a) return 'great';
    return 'ok';
  };
  const reactOf = (result, act) => {
    const good = result === 'great' || result === 'ok';
    const bad = result === 'cheat' || result === 'skip';
    if (act === 'praise') return {
      loyal: good ? 3 : result === 'fail' ? 1 : bad ? -3 : 0,
      dir: -1
    };
    if (act === 'scold') return {
      loyal: bad ? 4 : result === 'fail' ? -2 : good ? -5 : 0,
      dir: 1
    };
    return {
      loyal: 0,
      dir: 0
    };
  };
  const condLen = (load, r) => {
    const v = clamp(num(load), 0, 100);
    const x = clamp(num(r), 0, 0.999999);
    const heavy = v >= 90 ? 0.3 : v >= 80 ? 0.15 : 0.05;
    const light = v >= 90 ? 0.2 : v >= 80 ? 0.35 : 0.5;
    return x < heavy ? 6 : x < heavy + light ? 1 : 3;
  };
  return Object.freeze({
    KEYS,
    STAT_MAX,
    POWER_W,
    statPower,
    power,
    powerClassic,
    RANKS_CLASSIC,
    rankClassicOf,
    RANKS,
    M_STEP,
    M_LETTERS,
    rankOf,
    FUSE,
    fuseBonus,
    fuseStats,
    PACE,
    GROW_TYPES,
    typeOf,
    ageMult,
    peakOf,
    typeFromApt,
    POLICIES,
    policyOf,
    POLICY_STEP,
    policyMove,
    lifeLen,
    lifeStep,
    ageLabel,
    noActChance,
    critBonus,
    CRIT_CAP,
    critOf,
    sabLoyalMult,
    POP,
    popAfterBattle,
    RESULTS,
    resultOf,
    reactOf,
    condLen
  });
})();
const ASSISTANT_MASMON_BOND_KEY = 'mh_assistant_masmon_bond_v1';
const AMGB_NUM = Object.freeze({
  loy0: 50,
  pop0: 0,
  idleDays: 7,
  scoldDay: 3,
  scoldStr: 5,
  warnDays: 5,
  baseLife: 30,
  log: 9
});
const AMGB_TRAIN_ACTS = Object.freeze(['light', 'heavy', 'real', 'focus', 'weak', 'joint', 'shugyo']);
const AMGB_RESULT_ICON = Object.freeze({
  great: '🌟',
  ok: '⭕',
  fail: '❌',
  cheat: '🤫',
  skip: '💤'
});
const AMGB_RANK_COLOR = Object.freeze({
  G: '#94a3b8',
  F: '#94a3b8',
  E: '#4ade80',
  D: '#4ade80',
  C: '#67e8f9',
  B: '#60a5fa',
  A: '#c084fc',
  S: '#facc15',
  SS: '#facc15',
  SSS: '#facc15',
  M: '#f472b6'
});
const amgbKey = (aid, slot, monster) => `${aid}:${slot}:${monster}`;
const amgbKeyOk = k => typeof k === 'string' && /^[a-z]{2,12}:[1-8]:\w{2,40}$/.test(k);
const amgbBlank = v => v === null || v === undefined || v === '';
const amgbInt = (v, d, lo, hi) => !amgbBlank(v) && Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.round(Number(v)))) : d;
const amgbNum = (v, d, lo, hi) => !amgbBlank(v) && Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : d;
const amgbNormOne = x => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const rs = (Array.isArray(x.rs) ? x.rs : []).filter(r => r && Number.isInteger(r.s) && AMGB_RESULT_ICON[r.r]).slice(-AMGB_NUM.log).map(r => ({
    s: r.s,
    r: r.r,
    ...(r.a === 'praise' || r.a === 'scold' ? {
      a: r.a
    } : {})
  }));
  return {
    loy: amgbNum(x.loy, AMGB_NUM.loy0, 0, 100),
    pop: amgbNum(x.pop, AMGB_NUM.pop0, 0, 100),
    pol: amgbInt(x.pol, 0, -3, 3),
    pp: amgbInt(x.pp, 0, -9, 9),
    gt: amgbInt(x.gt, 2, 0, 5),
    age: amgbInt(x.age, 0, 0, 99999),
    life: Math.round(amgbNum(x.life, 0, 0, 1000) * 100) / 100,
    last: amgbInt(x.last, -1, -1, 1e7),
    touch: amgbInt(x.touch, -1, -1, 1e7),
    fight: amgbInt(x.fight, -1, -1, 1e7),
    sc: {
      d: amgbInt(x.sc && x.sc.d, -1, -1, 1e7),
      n: amgbInt(x.sc && x.sc.n, 0, 0, 99)
    },
    rs
  };
};
const normalizeAssistantMasmonBond = raw => {
  const out = {
    v: 1,
    start: -1,
    mons: {},
    bt: []
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  out.start = amgbInt(raw.start, -1, -1, 1e7);
  out.bt = (Array.isArray(raw.bt) ? raw.bt : []).filter(x => typeof x === 'string' && x.length <= 120).slice(-60);
  if (raw.mons && typeof raw.mons === 'object' && !Array.isArray(raw.mons)) for (const [k, x] of Object.entries(raw.mons)) {
    if (!amgbKeyOk(k)) continue;
    const one = amgbNormOne(x);
    if (one) out.mons[k] = one;
  }
  return out;
};
const AMGB_STORE = {
  state: normalizeAssistantMasmonBond(null),
  loaded: false,
  subs: new Set(),
  dirty: false,
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_BOND_KEY, null, false) : null;
      } catch (_) {}
      this.loaded = true;
      this.set(normalizeAssistantMasmonBond(raw));
      return this.state;
    })();
    return this._p;
  }
};
const amgbOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonBond === true;
const amgbSave = next => {
  if (!AMGB_STORE.loaded) return false;
  AMGB_STORE.set(next);
  if (!AMGB_STORE.dirty) {
    AMGB_STORE.dirty = true;
    Promise.resolve().then(() => {
      AMGB_STORE.dirty = false;
      try {
        if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_BOND_KEY, AMGB_STORE.state, false);
      } catch (_) {}
    });
  }
  return true;
};
try {
  setTimeout(() => {
    try {
      if (amgbOn()) void AMGB_STORE.load();
    } catch (_) {}
  }, 0);
} catch (_) {}
const amgbLive = () => amgbOn() && AMGB_STORE.loaded && typeof MASMON_CALC !== 'undefined';
const amgbSeed = () => typeof ASSISTANT_MASMON_STORE !== 'undefined' && ASSISTANT_MASMON_STORE.state && ASSISTANT_MASMON_STORE.state.seed || '';
const amgbRng = text => typeof assistantMasmonRng === 'function' ? assistantMasmonRng(text) : () => 0.5;
const amgbTypeFor = (aid, row) => MASMON_CALC.typeFromApt(typeof AMG_APT !== 'undefined' ? AMG_APT[row.monster] : '', amgbRng(`${amgbSeed()}|${aid}|bond-type|${row.slot}:${row.monster}`)());
const amgbEntryOf = (aid, row, st = AMGB_STORE.state) => {
  if (!row) return null;
  const x = st.mons[amgbKey(aid, row.slot, row.monster)];
  return x || amgbNormOne({
    gt: amgbTypeFor(aid, row)
  });
};
const amgbPut = (st, aid, row, x) => ({
  ...st,
  mons: {
    ...st.mons,
    [amgbKey(aid, row.slot, row.monster)]: x
  }
});
const amgbLifeFrac = b => b ? Math.min(1, b.life / 1000) : 0;
const amgbCondLen = (load, r) => amgbLive() ? MASMON_CALC.condLen(load, r) : null;
const amgbLifeOver = (aid, row) => {
  if (!amgbLive()) return false;
  const b = amgbEntryOf(aid, row);
  return !!b && b.life >= 1000;
};
const amgbLifeLeftOf = (aid, row) => {
  if (!amgbLive() || !row) return null;
  const b = amgbEntryOf(aid, row);
  if (!b) return null;
  const f = amgbLifeFrac(b);
  const left = Math.max(0, Math.ceil((1 - f) * MASMON_CALC.lifeLen(b.pol, AMGB_NUM.baseLife)));
  return {
    over: f >= 1,
    left,
    soon: f < 1 && left <= AMGB_NUM.warnDays
  };
};
const amgbTick = (aid, row, slot) => {
  if (!amgbLive() || !row) return false;
  const day = typeof amgSlotDay === 'function' ? amgSlotDay(slot) : Math.floor(slot / 3);
  let st = AMGB_STORE.state;
  if (st.start < 0) st = {
    ...st,
    start: day
  };
  const b0 = st.mons[amgbKey(aid, row.slot, row.monster)];
  if (!b0) {
    amgbSave(amgbPut(st, aid, row, amgbNormOne({
      gt: amgbTypeFor(aid, row),
      last: day,
      touch: day,
      fight: day
    })));
    return true;
  }
  if (b0.last >= day) {
    if (st !== AMGB_STORE.state) amgbSave(st);
    return false;
  }
  if (b0.last < 0) {
    amgbSave(amgbPut(st, aid, row, {
      ...b0,
      last: day,
      touch: b0.touch < 0 ? day : b0.touch,
      fight: b0.fight < 0 ? day : b0.fight
    }));
    return true;
  }
  const d = Math.min(1, day - b0.last);
  const b = {
    ...b0,
    sc: {
      ...b0.sc
    },
    rs: [...b0.rs]
  };
  b.age = b0.age + d;
  b.life = Math.min(1000, Math.round(b0.life * 100 + Math.ceil(d * 1000 * MASMON_CALC.lifeStep(b0.pol, AMGB_NUM.baseLife) * 100)) / 100);
  const idleL = Math.max(0, day - b0.touch - AMGB_NUM.idleDays);
  const prevL = Math.max(0, b0.last - b0.touch - AMGB_NUM.idleDays);
  if (b0.touch >= 0 && idleL > prevL) b.loy = Math.max(0, b0.loy - (idleL - prevL));
  const idleP = Math.max(0, day - b0.fight - AMGB_NUM.idleDays);
  const prevP = Math.max(0, b0.last - b0.fight - AMGB_NUM.idleDays);
  if (b0.fight >= 0 && idleP > prevP) b.pop = Math.max(0, b0.pop - (idleP - prevP));
  b.last = day;
  amgbSave(amgbPut(st, aid, row, b));
  return true;
};
const amgbPre = (aid, row, slot, e, act, plan) => {
  if (!amgbLive() || !row || !e || !act || !AMGB_TRAIN_ACTS.includes(act.a)) return null;
  const b = amgbEntryOf(aid, row);
  const sab = plan || typeof amgpSabChance !== 'function' ? 0 : amgpSabChance(e.fat, e.str);
  const r = MASMON_CALC.resultOf({
    loyal: b.loy,
    pol: b.pol,
    sab,
    fail: 0,
    r: amgbRng(`${amgbSeed()}|${aid}|bond-res|${row.slot}:${row.monster}|${slot}`)()
  });
  return r;
};
const amgbGainMult = (aid, row, pre) => {
  if (!amgbLive() || !row) return 1;
  const b = amgbEntryOf(aid, row);
  const f = amgbLifeFrac(b);
  if (f >= 1) return 0;
  const res = MASMON_CALC.RESULTS[pre] && (pre === 'great' || pre === 'cheat') ? MASMON_CALC.RESULTS[pre].mult : 1;
  return MASMON_CALC.PACE * MASMON_CALC.ageMult(b.gt, f) * MASMON_CALC.policyOf(b.pol).gain * res;
};
const amgbPace = () => amgbLive() ? MASMON_CALC.PACE : 1;
const amgbSabMult = (aid, row) => {
  if (!amgbLive() || !row) return 1;
  const b = amgbEntryOf(aid, row);
  return MASMON_CALC.sabLoyalMult(b.loy) * MASMON_CALC.policyOf(b.pol).sab;
};
const amgbStressMult = (aid, row) => {
  if (!amgbLive() || !row) return 1;
  return MASMON_CALC.policyOf(amgbEntryOf(aid, row).pol).stress;
};
const amgbAfter = (aid, row, slot, e, act, pre, failed, fat0) => {
  if (!amgbLive() || !row || !e || !act) return;
  let r = null;
  if (act.a === 'saboru') r = 'skip';else if (AMGB_TRAIN_ACTS.includes(act.a)) r = failed ? 'fail' : pre === 'great' || pre === 'cheat' ? pre : 'ok';
  if (!r) return;
  if (r === 'cheat' && Number.isFinite(fat0)) e.fat = Math.min(e.fat, fat0);
  if (r === 'great') e.str = Math.max(0, e.str + MASMON_CALC.RESULTS.great.str);
  const st = AMGB_STORE.state;
  const b0 = st.mons[amgbKey(aid, row.slot, row.monster)] || amgbEntryOf(aid, row);
  if (b0.rs.some(x => x.s === slot)) return;
  amgbSave(amgbPut(st, aid, row, {
    ...b0,
    rs: [...b0.rs, {
      s: slot,
      r
    }].slice(-AMGB_NUM.log)
  }));
};
const amgbTouch = (aid, row, now = Date.now()) => {
  if (!amgbLive() || !row) return false;
  const day = amgSlotDay(amgSlotOf(now));
  const st = AMGB_STORE.state;
  const b0 = st.mons[amgbKey(aid, row.slot, row.monster)];
  if (!b0 || b0.touch >= day) return false;
  return amgbSave(amgbPut(st, aid, row, {
    ...b0,
    touch: day
  }));
};
const amgbPendOf = (b, now = Date.now()) => {
  if (!b || !b.rs.length) return null;
  const x = b.rs[b.rs.length - 1];
  return !x.a && amgSlotDay(x.s) === amgSlotDay(amgSlotOf(now)) ? x : null;
};
const amgbReact = (aid, row, act, now = Date.now()) => {
  if (!amgbLive() || !row || act !== 'praise' && act !== 'scold') return {
    ok: false,
    why: 'いまはできません'
  };
  const st = AMGB_STORE.state;
  const key = amgbKey(aid, row.slot, row.monster);
  const b0 = st.mons[key];
  const p = amgbPendOf(b0, now);
  if (!p) return {
    ok: false,
    why: '今日の訓練の結果がまだありません'
  };
  const day = amgSlotDay(amgSlotOf(now));
  const fx = MASMON_CALC.reactOf(p.r, act);
  const mv = MASMON_CALC.policyMove(b0.pol, b0.pp, fx.dir);
  const sc = act === 'scold' ? {
    d: day,
    n: (b0.sc.d === day ? b0.sc.n : 0) + 1
  } : b0.sc;
  const b = {
    ...b0,
    loy: Math.max(0, Math.min(100, b0.loy + fx.loyal)),
    pol: mv.pol,
    pp: mv.pp,
    sc,
    touch: day,
    rs: b0.rs.map(x => x === p ? {
      ...x,
      a: act
    } : x)
  };
  if (!amgbSave({
    ...st,
    mons: {
      ...st.mons,
      [key]: b
    }
  })) return {
    ok: false,
    why: '読み込み中です'
  };
  if (act === 'scold' && sc.n >= AMGB_NUM.scoldDay && typeof AMG_STORE !== 'undefined' && AMG_STORE.loaded) {
    const S = AMG_STORE.state;
    const mk = amgMonKey(row.slot, row.monster);
    const e = S.mons[aid] && S.mons[aid][mk];
    if (e) amgSave({
      ...S,
      mons: {
        ...S.mons,
        [aid]: {
          ...S.mons[aid],
          [mk]: {
            ...e,
            str: Math.min(100, e.str + AMGB_NUM.scoldStr)
          }
        }
      }
    });
  }
  return {
    ok: true,
    loy: b.loy,
    dl: b.loy - b0.loy,
    pol: b.pol,
    moved: b.pol !== b0.pol,
    r: p.r,
    over: act === 'scold' && sc.n >= AMGB_NUM.scoldDay
  };
};
const assistantMasmonBondBattle = (aid, row, kind, win, now = Date.now()) => {
  if (!amgbLive() || !row) return false;
  const st = AMGB_STORE.state;
  const b0 = st.mons[amgbKey(aid, row.slot, row.monster)] || amgbEntryOf(aid, row);
  return amgbSave(amgbPut(st, aid, row, {
    ...b0,
    pop: MASMON_CALC.popAfterBattle(b0.pop, kind, !!win),
    fight: amgSlotDay(amgSlotOf(now))
  }));
};
const amgbCopyOf = (aid, slot, monster) => {
  if (!AMGB_STORE.loaded) return null;
  const x = AMGB_STORE.state.mons[amgbKey(aid, slot, monster)];
  return x ? {
    ...x,
    sc: {
      ...x.sc
    },
    rs: [...x.rs]
  } : null;
};
const amgbBedOk = x => amgbNormOne(x);
const amgbWake = (aid, slot, outMonster, inMonster, bd, now = Date.now()) => {
  if (!AMGB_STORE.loaded) return false;
  const day = amgSlotDay(amgSlotOf(now));
  const mons = {
    ...AMGB_STORE.state.mons
  };
  delete mons[amgbKey(aid, slot, outMonster)];
  if (bd) mons[amgbKey(aid, slot, inMonster)] = {
    ...bd,
    last: bd.last < 0 ? -1 : day,
    touch: Math.max(bd.touch, day),
    fight: Math.max(bd.fight, day)
  };else delete mons[amgbKey(aid, slot, inMonster)];
  return amgbSave({
    ...AMGB_STORE.state,
    mons
  });
};
const amgbFuseChild = (aid, mainRow, mainBd, matBd) => {
  const m = mainBd || amgbNormOne({
    gt: amgbTypeFor(aid, mainRow)
  });
  const pops = [mainBd ? mainBd.pop : 0, matBd ? matBd.pop : 0];
  return amgbNormOne({
    loy: m.loy,
    pop: Math.max(...pops) / 2,
    pol: m.pol,
    pp: 0,
    gt: m.gt,
    age: 0,
    life: 0,
    last: -1,
    touch: -1,
    fight: -1
  });
};
const amgbBedPower = bed => {
  if (typeof MASMON_CALC === 'undefined' || !bed || !bed.g || !bed.g.st) return null;
  const t = bed.t;
  const ms = t && Array.isArray(t.learn) ? t.learn.map(id => Number(t.m && t.m[id]) || 0) : [];
  const power = MASMON_CALC.power({
    stats: bed.g.st,
    masteries: ms,
    lv: bed.g.lv,
    loyal: bed.bd ? bed.bd.loy : AMGB_NUM.loy0,
    pop: bed.bd ? bed.bd.pop : 0
  });
  return {
    power,
    rank: MASMON_CALC.rankOf(power)
  };
};
const amgbBattleOnce = (id, aid, rows, kind, win, now = Date.now()) => {
  if (!amgbLive() || typeof id !== 'string' || !id || !Array.isArray(rows)) return false;
  const st0 = AMGB_STORE.state;
  const bid = id.slice(0, 120);
  if (st0.bt.includes(bid)) return false;
  const day = amgSlotDay(amgSlotOf(now));
  let st = {
    ...st0,
    bt: [...st0.bt, bid].slice(-60)
  };
  for (const row of rows) {
    if (!row || !Number.isInteger(row.slot) || !row.monster) continue;
    const b0 = st.mons[amgbKey(aid, row.slot, row.monster)] || amgbEntryOf(aid, row);
    st = amgbPut(st, aid, row, {
      ...b0,
      pop: MASMON_CALC.popAfterBattle(b0.pop, kind, !!win),
      fight: day
    });
  }
  return amgbSave(st);
};
const amgbMasteriesOf = (aid, row) => {
  try {
    if (typeof AMGT_STORE === 'undefined') return [];
    const me = (AMGT_STORE.state.mons[aid] || {})[`${row.slot}:${row.monster}`];
    return me ? me.learn.map(id => Number(me.m[id]) || 0) : [];
  } catch (_) {
    return [];
  }
};
const amgPowerOf = (aid, row) => {
  if (typeof MASMON_CALC === 'undefined' || !row || typeof amgEntryOf !== 'function') return null;
  const e = amgEntryOf(aid, row);
  if (!e || !e.st) return null;
  const b = amgbEntryOf(aid, row);
  const power = MASMON_CALC.power({
    stats: e.st,
    masteries: amgbMasteriesOf(aid, row),
    lv: e.lv,
    loyal: b ? b.loy : AMGB_NUM.loy0,
    pop: b ? b.pop : 0
  });
  return {
    power,
    rank: MASMON_CALC.rankOf(power)
  };
};
const amgbStars = pop => pop >= 90 ? '★★★' : pop >= 60 ? '★★' : pop >= 30 ? '★' : '';
function AmgbLifeChip({
  aid,
  row
}) {
  const x = amgbLifeLeftOf(aid, row);
  if (!x) return null;
  const cls = x.over ? 'bg-slate-600 text-slate-100' : x.soon ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 border border-white/15';
  return React.createElement("span", {
    className: `inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-black leading-none ${cls}`,
    "data-amgb-life-chip": x.over ? 'over' : x.soon ? 'soon' : 'long'
  }, x.over ? '⏳ 寿命' : `⏳ 寿命まで あと約${x.left}日`);
}
const useAmgbState = () => {
  const [st, setSt] = React.useState(AMGB_STORE.state);
  React.useEffect(() => {
    AMGB_STORE.subs.add(setSt);
    if (amgbOn()) void AMGB_STORE.load();
    return () => {
      AMGB_STORE.subs.delete(setSt);
    };
  }, []);
  return st;
};
function AmgbRankChip({
  rank,
  small = false
}) {
  if (!rank) return null;
  const c = AMGB_RANK_COLOR[rank.key] || '#94a3b8';
  const frame = ['SS', 'SSS', 'M'].includes(rank.key);
  return React.createElement("b", {
    className: `inline-flex items-center justify-center rounded-md px-1 font-black leading-none ${small ? 'min-w-[22px] text-[10px] py-[2px]' : 'min-w-[30px] text-[13px] py-[3px]'}`,
    style: {
      color: '#0f172a',
      background: rank.key === 'M' ? 'linear-gradient(90deg,#f472b6,#facc15,#4ade80,#60a5fa,#c084fc)' : c,
      boxShadow: frame ? `0 0 0 2px #fde68a` : 'none'
    },
    "data-amgb-rank": rank.key
  }, rank.label || rank.key);
}
function AmgbPowerTag({
  aid,
  row
}) {
  useAmgbState();
  if (!amgbOn()) return null;
  const p = amgPowerOf(aid, row);
  if (!p) return React.createElement("span", {
    className: "text-[10px] font-bold text-slate-400",
    "data-amgb-power": "none"
  }, "総合力 —");
  return React.createElement("span", {
    className: "inline-flex items-center gap-1 text-[10.5px] font-black text-amber-100",
    "data-amgb-power": p.power
  }, React.createElement(AmgbRankChip, {
    rank: p.rank,
    small: true
  }), p.power.toLocaleString());
}
function AmgbBedTag({
  bed
}) {
  if (!amgbOn()) return null;
  const p = amgbBedPower(bed);
  if (!p) return null;
  const over = !!(bed.bd && amgbLifeFrac(amgbNormOne(bed.bd)) >= 1);
  return React.createElement("span", {
    className: "inline-flex items-center gap-1 text-[10.5px] font-black text-amber-100",
    "data-amgb-bed-power": p.power
  }, React.createElement(AmgbRankChip, {
    rank: p.rank,
    small: true
  }), p.power.toLocaleString(), over && React.createElement("small", {
    className: "rounded bg-slate-700 px-1 text-[9.5px] text-slate-200",
    "data-amgb-bed-over": true
  }, "⏳ 寿命"));
}
function AmgbFusePreview({
  main,
  mat,
  plan
}) {
  if (!amgbOn() || typeof MASMON_CALC === 'undefined' || !main || !mat || !plan) return null;
  const c = amgbFuseChild(main.aid, {
    slot: main.slot,
    monster: main.row.monster
  }, main.bd || null, mat.bd || null);
  const now = amgbBedPower(main);
  const after = amgbBedPower({
    g: {
      st: plan.st,
      lv: 1
    },
    t: {
      learn: plan.learn,
      m: plan.m
    },
    bd: c
  });
  const mb = main.bd && amgbNormOne(main.bd) || amgbNormOne({});
  return React.createElement("div", {
    className: "mt-1 rounded-xl bg-slate-800 p-2 text-[11px] font-bold text-slate-200",
    "data-amgb-fuse-preview": true
  }, now && after && React.createElement("p", {
    className: "flex items-center justify-between gap-1"
  }, React.createElement("span", null, "総合力"), React.createElement("span", {
    className: "inline-flex items-center gap-1"
  }, React.createElement(AmgbRankChip, {
    rank: now.rank,
    small: true
  }), now.power.toLocaleString(), " → ", React.createElement(AmgbRankChip, {
    rank: after.rank,
    small: true
  }), React.createElement("b", {
    className: "text-amber-200",
    "data-amgb-fuse-power": after.power
  }, after.power.toLocaleString()))), React.createElement("p", {
    "data-amgb-fuse-age": true
  }, "🎂 ", MASMON_CALC.ageLabel(mb.age), " → ", React.createElement("b", {
    className: "text-amber-200"
  }, MASMON_CALC.ageLabel(0)), "(寿命も新しくなります)"), React.createElement("p", null, "忠誠度 ", React.createElement("b", {
    className: "text-amber-200",
    "data-amgb-fuse-loy": Math.round(c.loy)
  }, Math.round(c.loy)), "(主のまま) ・ 人気 ", React.createElement("b", {
    className: "text-amber-200",
    "data-amgb-fuse-pop": Math.round(c.pop)
  }, Math.round(c.pop)), "(2体の高い方の半分)"));
}
function AmgbBedPanel({
  bed
}) {
  if (!amgbOn() || typeof MASMON_CALC === 'undefined' || !bed) return null;
  const b = bed.bd && amgbNormOne(bed.bd) || amgbNormOne({});
  const p = amgbBedPower(bed);
  const f = amgbLifeFrac(b);
  const left = Math.max(0, Math.ceil((1 - f) * MASMON_CALC.lifeLen(b.pol, AMGB_NUM.baseLife)));
  return React.createElement("div", {
    className: "mt-2 rounded-2xl border border-white/10 bg-slate-800/70 p-2",
    "data-amgb-bed-panel": true
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "総合力"), p ? React.createElement("p", {
    className: "flex items-center gap-1.5 text-[16px] font-black text-amber-100",
    "data-amgb-bed-total": p.power
  }, React.createElement(AmgbRankChip, {
    rank: p.rank
  }), p.power.toLocaleString()) : React.createElement("p", {
    className: "text-[12px] font-bold text-slate-400"
  }, "—")), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-bold text-slate-200"
  }, React.createElement("p", null, "忠誠度 ", React.createElement("b", {
    className: "text-amber-200",
    "data-amgb-bed-loy": true
  }, Math.round(b.loy))), React.createElement("p", null, "人気 ", React.createElement("b", {
    className: "text-amber-200",
    "data-amgb-bed-pop": true
  }, Math.round(b.pop))), React.createElement("p", {
    "data-amgb-bed-age": b.age
  }, "🎂 ", MASMON_CALC.ageLabel(b.age)), React.createElement("p", {
    "data-amgb-bed-life": b.life
  }, f >= 1 ? '⏳ 寿命が来ました(自分では伸びません)' : `⏳ 寿命まで あと約${left}日`)), React.createElement("p", {
    className: "mt-0.5 text-[9.5px] font-bold text-slate-400"
  }, "眠っている間は年をとりません"));
}
function AmgbPanel({
  who,
  t
}) {
  const bst = useAmgbState();
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => {
    if (amgbOn()) {
      void AMGB_STORE.load().then(() => amgbTouch(who.id, t));
    }
  }, [who.id, t.slot, t.monster]);
  const b0 = amgbOn() ? amgbEntryOf(who.id, t, bst) : null;
  const lastS = b0 && b0.rs.length ? b0.rs[b0.rs.length - 1].s : -1;
  React.useEffect(() => {
    setMsg('');
  }, [lastS, who.id, t.slot, t.monster]);
  if (!amgbOn()) return null;
  const b = b0;
  const p = amgPowerOf(who.id, t);
  if (!b) return null;
  const pol = MASMON_CALC.policyOf(b.pol);
  const gt = MASMON_CALC.typeOf(b.gt);
  const f = amgbLifeFrac(b);
  const lifeDays = MASMON_CALC.lifeLen(b.pol, AMGB_NUM.baseLife);
  const left = Math.max(0, Math.ceil((1 - f) * lifeDays));
  const pk = MASMON_CALC.peakOf(b.gt);
  const mult = MASMON_CALC.ageMult(b.gt, f);
  const inPeak = f < 1 && f >= pk.from && f < pk.to;
  const toPeak = f < pk.from ? Math.ceil((pk.from - f) * lifeDays) : 0;
  const pend = amgbPendOf(b);
  const last = b.rs.length ? b.rs[b.rs.length - 1] : null;
  const react = act => {
    const r = amgbReact(who.id, t, act);
    setMsg(r.ok ? `${act === 'praise' ? '👏 褒めた' : '📣 叱った'}: 忠誠度 ${r.dl >= 0 ? '+' : '−'}${Math.abs(r.dl)}${r.moved ? ` ・ 育成方針が「${MASMON_CALC.policyOf(r.pol).name}」になった` : ''}${r.over ? ' ・ 叱りすぎてストレスが少したまった' : ''}` : r.why);
  };
  const polBar = (b.pol + 3) / 6 * 100;
  return React.createElement("div", {
    className: "mhm-card mt-2",
    "data-amgb-panel": true
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "総合力"), p ? React.createElement("p", {
    className: "flex items-center gap-1.5 text-[18px] font-black text-amber-100",
    "data-amgb-total": p.power
  }, React.createElement(AmgbRankChip, {
    rank: p.rank
  }), p.power.toLocaleString()) : React.createElement("p", {
    className: "text-[12px] font-bold text-slate-400"
  }, "—")), p && (p.rank.labelNext || p.rank.next) && React.createElement("p", {
    className: "text-right text-[9.5px] font-bold text-slate-400"
  }, "次のランクまで ", ((p.rank.labelNext || p.rank.next) - p.power).toLocaleString()), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1"
  }, React.createElement("div", {
    className: "flex items-center gap-1.5 text-[10.5px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "w-[40px] shrink-0"
  }, "忠誠度"), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${b.loy}%`,
      background: 'linear-gradient(90deg,#34d399,#22d3ee)'
    }
  })), React.createElement("b", {
    className: "w-[26px] text-right text-amber-200",
    "data-amgb-loy": true
  }, Math.round(b.loy))), React.createElement("div", {
    className: "flex items-center gap-1.5 text-[10.5px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "w-[40px] shrink-0"
  }, "人気"), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${b.pop}%`,
      background: 'linear-gradient(90deg,#f472b6,#facc15)'
    }
  })), React.createElement("b", {
    className: "w-[26px] text-right text-amber-200",
    "data-amgb-pop": true
  }, Math.round(b.pop)))), React.createElement("p", {
    className: "mt-1 text-[9.5px] font-bold text-slate-400"
  }, "忠誠度が低いと対戦で意味不明な行動をする番が出ることがあります ・ 人気が高いほど会心の一撃が出やすくなります", amgbStars(b.pop) ? ` ・ 人気 ${amgbStars(b.pop)}` : ''), React.createElement("div", {
    className: "mt-1.5 text-[10.5px] font-bold text-slate-200",
    "data-amgb-policy": b.pol
  }, React.createElement("div", {
    className: "flex items-center justify-between"
  }, React.createElement("span", null, "🧭 育成方針: ", React.createElement("b", {
    className: "text-amber-200"
  }, pol.name)), React.createElement("small", {
    className: "text-[9.5px] text-slate-400"
  }, "褒める ← → 叱る")), React.createElement("div", {
    className: "relative mt-1 h-[8px] rounded-full",
    style: {
      background: 'linear-gradient(90deg,#f9a8d4,#e2e8f0,#93c5fd)'
    }
  }, React.createElement("i", {
    className: "absolute top-[-3px] h-[14px] w-[6px] rounded bg-slate-900 ring-2 ring-amber-200",
    style: {
      left: `calc(${polBar}% - 3px)`
    }
  })), React.createElement("p", {
    className: "mt-0.5 text-[9.5px] text-slate-400"
  }, "甘いほど寿命が長くストレスがたまりにくいけれど、サボりやすく伸びも少し落ちます。厳しいほどその逆です")), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-x-3 text-[10.5px] font-bold text-slate-200"
  }, React.createElement("p", {
    "data-amgb-age": b.age
  }, "🎂 ", MASMON_CALC.ageLabel(b.age)), React.createElement("p", {
    "data-amgb-life": b.life
  }, f >= 1 ? '⏳ 寿命が来ました(自分では伸びません)' : `⏳ 寿命まで あと約${left}日`)), React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-emerald-200",
    "data-amgb-type": gt.key
  }, "📊 成長の型: ", gt.name, f >= 1 ? '' : inPeak ? ` ・ いまピーク(伸び ×${mult})` : toPeak > 0 ? ` ・ ピークまで あと約${toPeak}日` : ` ・ 伸び ×${mult}`), React.createElement(AmgbCurve, {
    gt: b.gt,
    frac: f
  }), f < 1 && left <= AMGB_NUM.warnDays && React.createElement("p", {
    className: "mt-1 rounded-lg bg-amber-900/50 p-1.5 text-[10.5px] font-bold text-amber-100",
    "data-amgb-warn": true
  }, who.name || '助手', "「そろそろ伸びが止まりそう。", typeof amgsFuseOn === 'function' && amgsFuseOn() ? '合体も考えてみる?' : 'いまのうちに、たくさん鍛えておこうね', "」"), f >= 1 && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-slate-400"
  }, "寿命が来ても、いなくなったりはしません。対戦にも出られます"), React.createElement("div", {
    className: "mt-2 rounded-xl border border-white/10 p-2",
    "data-amgb-result": true
  }, React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-200"
  }, last ? `1番新しい訓練: ${AMGB_RESULT_ICON[last.r]} ${MASMON_CALC.RESULTS[last.r].name}${last.a ? `(${last.a === 'praise' ? '褒めた' : '叱った'})` : ''}` : 'まだ訓練の結果はありません'), pend && React.createElement("div", {
    className: "mt-1.5 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    className: "min-h-[40px] flex-1 rounded-xl bg-sky-700 px-2 text-[12px] font-black",
    onClick: () => react('scold'),
    "data-amgb-act": "scold"
  }, "📣 叱る"), React.createElement("button", {
    type: "button",
    className: "min-h-[40px] flex-1 rounded-xl bg-pink-600 px-2 text-[12px] font-black",
    onClick: () => react('praise'),
    "data-amgb-act": "praise"
  }, "👏 褒める")), pend && React.createElement("p", {
    className: "mt-1 text-[9.5px] font-bold text-slate-400"
  }, "結果に合うほうを選ぶと忠誠度が上がります(しなくても大丈夫)"), msg && React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-amber-200",
    "data-amgb-msg": true
  }, msg)));
}
function AmgbCurve({
  gt,
  frac
}) {
  const c = MASMON_CALC.typeOf(gt).c;
  const W = 200,
    H = 34;
  const top = 1.8;
  const pts = c.map((v, i) => `${i / 9 * W},${H - v / top * H}`).join(' ');
  const x = Math.min(1, Math.max(0, frac)) * W;
  return React.createElement(React.Fragment, null, React.createElement("svg", {
    viewBox: `0 0 ${W} ${H + 2}`,
    className: "mt-1 h-[36px] w-full",
    preserveAspectRatio: "none",
    "aria-hidden": "true",
    "data-amgb-curve": true
  }, React.createElement("polyline", {
    points: pts,
    fill: "none",
    stroke: "#6ee7b7",
    strokeWidth: "2",
    vectorEffect: "non-scaling-stroke"
  }), React.createElement("line", {
    x1: x,
    x2: x,
    y1: "0",
    y2: H,
    stroke: "#fde68a",
    strokeWidth: "2",
    strokeDasharray: "3 2",
    vectorEffect: "non-scaling-stroke"
  })), React.createElement("div", {
    className: "flex justify-between text-[9px] font-bold leading-none text-slate-400",
    "data-amgb-curve-ends": true
  }, React.createElement("span", null, "0歳"), React.createElement("span", null, "寿命")));
}
const ASSISTANT_MASMON_GROW_KEY = 'mh_assistant_masmon_grow_v1';
const AMG_STATS = Object.freeze([['life', 'ライフ'], ['pow', 'ちから'], ['wise', 'かしこさ'], ['hit', '命中'], ['eva', '回避'], ['tough', '丈夫さ']]);
const AMG_KEYS = AMG_STATS.map(x => x[0]);
const AMG_MAX = 999;
const AMG_APT = Object.freeze({
  Mocchi: 'CCCBBB',
  Suezo: 'DCABDD',
  Golem: 'CACEEA',
  Tiger: 'DDBABE',
  Ham: 'CAECAE',
  Pixie: 'EDABBE',
  Mia: 'DCABBE',
  Pandora: 'DBAABE',
  Monol: 'DCCDEA',
  Oboro: 'BECCDD',
  Plant: 'AECCDE',
  Zan: 'EBEAAE',
  Eiki: 'DADBBE',
  KenshiMocchi: 'DAEACE',
  Mitarashi: 'CBBBCB',
  Ark: 'CCCDCB',
  Iblis: 'DCCDCC',
  Snegurochka: 'CEBABD',
  Undine: 'CEBABD',
  Yaobikuni: 'CEBABD',
  Yggdrasil: 'AECDEA',
  MelWhip: 'ADCCEA',
  Melody: 'AECBEA',
  Kuromy: 'BACBDB',
  Ghost: 'EEBBBE',
  Spooky: 'EEBBBE',
  Illumine: 'DBEABC',
  Dreamy: 'CBEAAC',
  Kyubi: 'CCAACD',
  Orihime: 'CDAACC'
});
const AMG_INIT = Object.freeze({
  Mocchi: [110, 100, 120, 140, 150, 130],
  Suezo: [80, 120, 170, 130, 90, 100],
  Golem: [100, 220, 110, 70, 60, 160],
  Tiger: [80, 90, 130, 160, 140, 70],
  Ham: [50, 130, 70, 100, 140, 40],
  Pixie: [50, 80, 170, 150, 140, 60],
  Mia: [94, 104, 204, 124, 94, 94],
  Pandora: [85, 135, 224, 150, 94, 50],
  Monol: [110, 130, 140, 100, 10, 220],
  Oboro: [140, 50, 120, 110, 100, 80],
  Plant: [160, 40, 120, 110, 100, 70],
  Zan: [60, 135, 60, 160, 160, 60],
  Eiki: [85, 170, 85, 140, 135, 55],
  KenshiMocchi: [85, 170, 60, 170, 110, 55],
  Mitarashi: [100, 110, 140, 150, 120, 160],
  Ark: [110, 110, 110, 85, 110, 135],
  Iblis: [85, 110, 110, 85, 110, 110],
  Snegurochka: [50, 10, 150, 110, 100, 60],
  Undine: [50, 10, 150, 110, 100, 60],
  Yaobikuni: [50, 10, 150, 110, 100, 60],
  Yggdrasil: [160, 60, 110, 85, 60, 160],
  MelWhip: [160, 85, 110, 110, 60, 160],
  Melody: [160, 60, 110, 135, 60, 160],
  Kuromy: [135, 160, 110, 135, 85, 135],
  Ghost: [100, 90, 120, 140, 150, 80],
  Spooky: [100, 90, 120, 140, 150, 80],
  Illumine: [65, 120, 45, 150, 120, 85],
  Dreamy: [85, 120, 45, 150, 150, 85],
  Kyubi: [110, 110, 160, 160, 110, 85],
  Orihime: [110, 85, 160, 160, 110, 110]
});
const AMG_APT_MULT = Object.freeze({
  A: 1.3,
  B: 1.15,
  C: 1,
  D: 0.85,
  E: 0.7
});
const amgAptOf = monster => {
  const s = AMG_APT[monster] || 'CCCCCC';
  const o = {};
  AMG_KEYS.forEach((k, i) => {
    o[k] = AMG_APT_MULT[s[i]] ? s[i] : 'C';
  });
  return o;
};
const AMG_LIGHT = Object.freeze({
  life: '走り込み',
  pow: '腕立て',
  wise: '勉強',
  hit: '的当て',
  eva: 'ステップ',
  tough: '受け身'
});
const AMG_HEAVY = Object.freeze({
  life: '長距離走',
  pow: '重量上げ',
  wise: '高度研究',
  hit: '高速射撃',
  eva: '障害物回避',
  tough: '耐久特訓'
});
const AMG_SPECIAL = Object.freeze({
  real: '実戦訓練',
  joint: '合同訓練',
  focus: '集中訓練',
  weak: '弱点克服'
});
const AMG_SUB = Object.freeze({
  life: 'tough',
  pow: 'life',
  wise: 'hit',
  hit: 'eva',
  eva: 'hit',
  tough: 'life'
});
const AMG_POLICY = Object.freeze({
  '攻撃型': ['pow', 'hit'],
  '防御型': ['tough', 'eva'],
  'ライフ型': ['life'],
  'ガッツ型': ['wise'],
  'すばやさ型': ['eva', 'hit']
});
const AMG_TRAIT = Object.freeze({
  mua: {
    name: '積極型',
    heavy: 0.6,
    special: 0.15,
    rest: 65,
    like: ['pow']
  },
  kiki: {
    name: '分析型',
    heavy: 0.4,
    special: 0.15,
    rest: 60,
    like: []
  },
  momosuke: {
    name: '安定型',
    heavy: 0.25,
    special: 0.1,
    rest: 45,
    like: ['life']
  },
  dra: {
    name: '大胆型',
    heavy: 0.55,
    special: 0.25,
    rest: 70,
    like: ['pow']
  },
  atsu: {
    name: 'バランス型',
    heavy: 0.4,
    special: 0.15,
    rest: 60,
    like: []
  },
  kyuko: {
    name: '研究型',
    heavy: 0.35,
    special: 0.2,
    rest: 55,
    like: ['wise']
  },
  sorashido: {
    name: '柔軟型',
    heavy: 0.4,
    special: 0.3,
    rest: 60,
    like: []
  },
  erubin: {
    name: '防御型',
    heavy: 0.35,
    special: 0.15,
    rest: 55,
    like: ['tough', 'eva']
  }
});
const AMG_DAY_CAP = 15;
const AMG_CARE = Object.freeze({
  viewCap: 20,
  viewMult: 1.1,
  pickMult: 1.3,
  pickFail: 0.5,
  picksPerDay: 3,
  askMult: 1.1,
  ranchMult: 1.2
});
const AMG_LV_MAX = 99;
const amgLvNeed = lv => 10 + lv;
const AMG_XP = Object.freeze({
  light: 1,
  heavy: 2,
  real: 3,
  joint: 2,
  focus: 2,
  weak: 2,
  rest: 0,
  play: 0,
  shugyo: 2
});
const AMG_CATCH_UP = 6;
const AMG_LOG = 21;
const AMG_PERIOD_NAME = Object.freeze(['朝', '昼', '夜']);
const amgSlotOf = (now = Date.now()) => {
  const t = Number(now) + 9 * 3600000 - 4 * 3600000;
  const day = Math.floor(t / 86400000);
  const h = (t - day * 86400000) / 3600000;
  return day * 3 + (h < 8 ? 0 : h < 14 ? 1 : 2);
};
const amgSlotDay = slot => Math.floor(slot / 3);
const amgClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const amgNum = (v, d, lo, hi) => Number.isFinite(Number(v)) ? amgClamp(Math.round(Number(v)), lo, hi) : d;
const amgMonKey = (slot, monster) => `${slot}:${monster}`;
const normalizeAssistantMasmonGrow = raw => {
  const out = {
    v: 1,
    mons: {},
    done: {},
    focus: {},
    rest: {},
    care: {},
    plan: {},
    boost: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const okAid = aid => typeof aid === 'string' && /^[a-z]{2,12}$/.test(aid);
  if (raw.mons && typeof raw.mons === 'object') for (const [aid, ms] of Object.entries(raw.mons)) {
    if (!okAid(aid) || !ms || typeof ms !== 'object') continue;
    const one = {};
    for (const [key, e] of Object.entries(ms).slice(-64)) {
      if (!/^[1-8]:\w{2,40}$/.test(key) || !e || typeof e !== 'object' || !e.st || typeof e.st !== 'object') continue;
      const st = {};
      for (const k of AMG_KEYS) st[k] = amgNum(e.st[k], 0, 0, AMG_MAX);
      const ind = {};
      for (const k of AMG_KEYS) ind[k] = amgNum(e.ind && e.ind[k], 0, -1, 1);
      const log = (Array.isArray(e.log) ? e.log : []).filter(x => x && typeof x === 'object' && Number.isInteger(x.s) && typeof x.a === 'string').slice(-AMG_LOG).map(x => ({
        s: x.s,
        a: x.a.slice(0, 12),
        k: AMG_KEYS.includes(x.k) ? x.k : '',
        g: Object.fromEntries(Object.entries(x.g && typeof x.g === 'object' ? x.g : {}).filter(([k, n]) => AMG_KEYS.includes(k) && Number.isFinite(n)).map(([k, n]) => [k, amgClamp(Math.round(n), -99, 99)])),
        ...(x.f ? {
          f: 1
        } : {}),
        ...(x.p ? {
          p: 1
        } : {}),
        ...(x.r ? {
          r: 1
        } : {})
      }));
      one[key] = {
        st,
        fat: amgNum(e.fat, 0, 0, 100),
        str: amgNum(e.str, 0, 0, 100),
        ind,
        log,
        src: 'init_v1',
        dg: {
          d: amgNum(e.dg && e.dg.d, 0, 0, 1e7),
          n: amgNum(e.dg && e.dg.n, 0, 0, 999)
        },
        lv: amgNum(e.lv, 1, 1, AMG_LV_MAX),
        xp: amgNum(e.xp, 0, 0, 9999),
        cg: Object.fromEntries(['view', 'pick', 'ask', 'ranch'].map(k => [k, Number.isFinite(Number(e.cg && e.cg[k])) ? Math.max(0, Math.min(1e6, Number(e.cg[k]))) : 0]))
      };
    }
    out.mons[aid] = one;
  }
  if (raw.done && typeof raw.done === 'object') for (const [aid, s] of Object.entries(raw.done)) if (okAid(aid) && Number.isInteger(s) && s > 0) out.done[aid] = s;
  if (raw.focus && typeof raw.focus === 'object') for (const [aid, f] of Object.entries(raw.focus)) {
    if (!okAid(aid) || !f || typeof f !== 'object') continue;
    const o = {};
    for (const [sl, x] of Object.entries(f)) {
      const n = Number(sl);
      if (Number.isInteger(n) && n >= 1 && n <= 8 && x && AMG_KEYS.includes(x.k) && Number.isInteger(x.until)) o[n] = {
        k: x.k,
        until: x.until
      };
    }
    out.focus[aid] = o;
  }
  if (raw.rest && typeof raw.rest === 'object') for (const [aid, f] of Object.entries(raw.rest)) {
    if (!okAid(aid) || !f || typeof f !== 'object') continue;
    const o = {};
    for (const [sl, x] of Object.entries(f)) {
      const n = Number(sl);
      if (Number.isInteger(n) && n >= 1 && n <= 8 && x === true) o[n] = true;
    }
    out.rest[aid] = o;
  }
  if (raw.care && typeof raw.care === 'object') for (const [aid, c] of Object.entries(raw.care)) {
    if (!okAid(aid) || !c || typeof c !== 'object') continue;
    const view = {};
    for (const [sl, x] of Object.entries(c.view && typeof c.view === 'object' ? c.view : {})) {
      const n = Number(sl);
      if (Number.isInteger(n) && n >= 1 && n <= 8 && x === true) view[n] = true;
    }
    out.care[aid] = {
      d: amgNum(c.d, 0, 0, 1e7),
      view,
      picks: amgNum(c.picks, 0, 0, 99)
    };
  }
  const ACTS = ['light', 'heavy', 'real', 'joint', 'focus', 'weak', 'rest', 'play'];
  if (raw.plan && typeof raw.plan === 'object') for (const [aid, p] of Object.entries(raw.plan)) {
    if (!okAid(aid) || !p || typeof p !== 'object') continue;
    const o = {};
    for (const [sl, x] of Object.entries(p)) {
      const n = Number(sl);
      if (Number.isInteger(n) && n >= 1 && n <= 8 && x && Number.isInteger(x.s) && ACTS.includes(x.a) && (!x.k || AMG_KEYS.includes(x.k))) o[n] = {
        s: x.s,
        a: x.a,
        k: x.k || ''
      };
    }
    out.plan[aid] = o;
  }
  if (raw.boost && typeof raw.boost === 'object') for (const [aid, b] of Object.entries(raw.boost)) if (okAid(aid) && b && Number.isInteger(b.d) && Number.isInteger(b.s)) out.boost[aid] = {
    d: b.d,
    s: b.s
  };
  return out;
};
const AMG_INIT_VAR = 0.1;
const AMG_INIT_LV_BONUS = 3;
const AMG_INIT_FLOOR = 50;
const amgInitial = (row, rnd) => {
  const base = AMG_INIT[row.monster] || [110, 110, 110, 110, 110, 110];
  const lv = Number.isFinite(row.lv) ? row.lv : 10;
  const pol = AMG_POLICY[String(row.grow || '').split('(')[0]] || [];
  const st = {};
  AMG_KEYS.forEach((k, i) => {
    st[k] = amgClamp(Math.round(base[i] * (1 + (rnd() - 0.5) * 2 * AMG_INIT_VAR) + (pol.includes(k) ? lv * AMG_INIT_LV_BONUS : 0)), Math.max(1, AMG_INIT_FLOOR), AMG_MAX);
  });
  const ind = {};
  for (const k of AMG_KEYS) {
    const r = rnd();
    ind[k] = r < 0.2 ? -1 : r > 0.8 ? 1 : 0;
  }
  return {
    st,
    fat: 0,
    str: 0,
    ind,
    log: [],
    src: 'init_v1',
    dg: {
      d: 0,
      n: 0
    },
    lv: amgClamp(Math.round(lv), 1, AMG_LV_MAX),
    xp: 0
  };
};
const amgRange = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const amgChoose = (aid, e, row, rnd, focusK, restReq, slot = 0) => {
  const T = AMG_TRAIT[aid] || AMG_TRAIT.atsu;
  if (restReq) return {
    a: 'rest'
  };
  if (e.fat >= (typeof amgtRestAt === 'function' ? amgtRestAt(aid, T.rest) : T.rest)) return {
    a: 'rest'
  };
  if (e.str >= 50) return {
    a: 'play'
  };
  if (typeof amgtChoose === 'function') {
    const x = amgtChoose(aid, e, row, rnd, slot);
    if (x) return x;
  }
  const apt = amgAptOf(row.monster);
  const pol = AMG_POLICY[typeof assistantMasmonGrowKind === 'function' ? assistantMasmonGrowKind(row.grow) : String(row.grow || '').split('(')[0]] || [];
  let k = focusK && AMG_KEYS.includes(focusK) ? focusK : '';
  if (!k) {
    let best = -1;
    for (const key of AMG_KEYS) {
      const want = (pol.includes(key) ? 2 : 0) + (T.like.includes(key) ? 0.8 : 0);
      const gap = 1 - e.st[key] / (AMG_MAX * (AMG_APT_MULT[apt[key]] / 1.3));
      const sc = want + gap * 2 + rnd() * 0.9;
      if (sc > best) {
        best = sc;
        k = key;
      }
    }
  }
  const r = rnd();
  if (r < T.special) {
    const kinds = ['real', 'focus', 'weak', 'joint'];
    const sp = kinds[Math.floor(rnd() * kinds.length)];
    const weakest = AMG_KEYS.reduce((a, b) => e.st[b] / AMG_APT_MULT[apt[b]] < e.st[a] / AMG_APT_MULT[apt[a]] ? b : a, AMG_KEYS[0]);
    return {
      a: sp,
      k: sp === 'weak' ? weakest : k
    };
  }
  return {
    a: r < T.special + T.heavy && e.fat < 40 ? 'heavy' : 'light',
    k
  };
};
const amgDo = (aid, e, row, rnd, slot, act, care = {}) => {
  const apt = amgAptOf(row.monster);
  const g = {};
  let fail = false;
  const day = amgSlotDay(slot);
  const pre = typeof amgbPre === 'function' ? amgbPre(aid, row, slot, e, act, !!care.plan) : null;
  if (pre === 'skip') act = {
    a: 'saboru',
    k: act.k || ''
  };
  const fat0 = e.fat;
  const sh0 = e.shugyo;
  const bm = typeof amgbGainMult === 'function' ? amgbGainMult(aid, row, pre) : 1;
  const pace = typeof amgbPace === 'function' ? amgbPace() : 1;
  const cap = (care.viewed || care.plan ? AMG_CARE.viewCap : AMG_DAY_CAP) * pace;
  const mult = (care.viewed ? AMG_CARE.viewMult : 1) * (act.picked ? AMG_CARE.pickMult : 1) * (act.asked ? AMG_CARE.askMult : 1) * (care.ranch ? AMG_CARE.ranchMult : 1);
  const left = () => Math.max(0, cap - (e.dg.d === day ? e.dg.n : 0));
  const lead = typeof amgtLeadMult === 'function' ? amgtLeadMult(aid) : 1;
  const failMul = typeof amgtFailMult === 'function' ? amgtFailMult(aid) : 1;
  const sm = (typeof amgtStressMult === 'function' ? amgtStressMult(aid) : 1) * (typeof amgbStressMult === 'function' ? amgbStressMult(aid, row) : 1);
  const up = v => v > 0 ? Math.round(v * sm) : v;
  const parts = [['view', care.viewed ? AMG_CARE.viewMult : 1], ['pick', act.picked ? AMG_CARE.pickMult : 1], ['ask', act.asked ? AMG_CARE.askMult : 1], ['ranch', care.ranch ? AMG_CARE.ranchMult : 1]].filter(x => x[1] > 1);
  const lnAll = parts.reduce((a, x) => a + Math.log(x[1]), 0);
  const add = (k, lo, hi) => {
    if (bm <= 0) {
      amgRange(rnd, lo, hi);
      return;
    }
    const base = amgRange(rnd, lo, hi) * AMG_APT_MULT[apt[k]] * (1 + 0.1 * (e.ind[k] || 0)) * (e.fat >= 50 ? 0.7 : 1) * (fail ? 0.5 : 1) * mult * lead * bm;
    const n = Math.min(Math.max(1, Math.round(base)), left(), AMG_MAX - e.st[k]);
    if (n <= 0) return;
    e.st[k] += n;
    g[k] = (g[k] || 0) + n;
    e.dg = {
      d: day,
      n: (e.dg.d === day ? e.dg.n : 0) + n
    };
    if (lnAll > 0) {
      const extra = n - n / mult;
      e.cg = {
        ...(e.cg || {})
      };
      for (const [key, m] of parts) e.cg[key] = Math.round(((e.cg[key] || 0) + extra * Math.log(m) / lnAll) * 100) / 100;
    }
  };
  const failChance = extra => Math.min(0.4, e.str / 200 + extra) * (act.picked ? AMG_CARE.pickFail : 1) * failMul;
  const idle = typeof AMGP_IDLE !== 'undefined' ? AMGP_IDLE[act.a] : null;
  if (idle) {
    e.fat = amgClamp(e.fat + idle.fat, 0, 100);
    e.str = amgClamp(e.str + idle.str, 0, 100);
  } else if (act.a === 'rest') {
    e.fat = amgClamp(e.fat - 30, 0, 100);
    e.str = amgClamp(e.str - 5, 0, 100);
  } else if (act.a === 'play') {
    e.fat = amgClamp(e.fat - 10, 0, 100);
    e.str = amgClamp(e.str - 15, 0, 100);
  } else if (act.a === 'light') {
    fail = rnd() < failChance(0);
    add(act.k, 3, 6);
    e.fat = amgClamp(e.fat + 5, 0, 100);
    e.str = amgClamp(e.str + up(fail ? 6 : 1), 0, 100);
  } else if (act.a === 'heavy') {
    fail = rnd() < failChance(0.05);
    add(act.k, 7, 12);
    add(AMG_SUB[act.k], 1, 3);
    e.fat = amgClamp(e.fat + 14, 0, 100);
    e.str = amgClamp(e.str + up(fail ? 9 : 4), 0, 100);
  } else if (act.a === 'shugyo' && typeof amgtDo === 'function') {
    amgtDo(aid, e, row, rnd, slot, act, add, failChance);
  } else {
    fail = rnd() < failChance(0.03);
    const others = AMG_KEYS.filter(k => k !== act.k);
    const sub = others[Math.floor(rnd() * others.length)];
    add(act.k, 4, 9);
    add(sub, 2, 5);
    e.fat = amgClamp(e.fat + amgRange(rnd, 10, 18), 0, 100);
    e.str = amgClamp(e.str + up(act.a === 'joint' ? -3 : fail ? 8 : 3), 0, 100);
  }
  e.xp = (e.xp || 0) + (AMG_XP[act.a] || 0) * pace;
  e.lv = e.lv || 1;
  if (typeof amgbAfter === 'function') amgbAfter(aid, row, slot, e, act, pre, fail || !!(act.a === 'shugyo' && e.shugyo !== sh0 && e.shugyo && e.shugyo.f), fat0);
  while (e.lv < AMG_LV_MAX && e.xp >= amgLvNeed(e.lv)) {
    e.xp -= amgLvNeed(e.lv);
    e.lv += 1;
  }
  e.log = [...e.log, {
    s: slot,
    a: act.a,
    k: act.k || '',
    g,
    ...(fail ? {
      f: 1
    } : {}),
    ...(act.picked ? {
      p: 1
    } : {}),
    ...(care.ranch ? {
      r: 1
    } : {})
  }].slice(-AMG_LOG);
  if (act.a !== 'shugyo' && !idle && typeof amgtAfterAct === 'function') amgtAfterAct(aid, act, fail, slot);
  return e;
};
const amgCatchUp = (state, aid, rows, seed, nowSlot) => {
  const mons = {
    ...(state.mons[aid] || {})
  };
  let changed = false;
  for (const row of rows) {
    const key = amgMonKey(row.slot, row.monster);
    if (!mons[key] && typeof assistantMasmonRng === 'function') {
      mons[key] = amgInitial(row, assistantMasmonRng(`${seed}|${aid}|grow-init|${key}`));
      changed = true;
    }
  }
  const last = state.done[aid];
  const reset = Number.isInteger(last) && last > nowSlot + AMG_CATCH_UP;
  let from = reset ? nowSlot + 1 : Number.isInteger(last) ? last + 1 : nowSlot;
  from = Math.max(from, nowSlot - AMG_CATCH_UP + 1);
  const focus = {
    ...(state.focus[aid] || {})
  };
  const rest = {
    ...(state.rest[aid] || {})
  };
  const plan = {
    ...(state.plan[aid] || {})
  };
  const care = state.care[aid] || {
    d: -1,
    view: {},
    picks: 0
  };
  for (let s = from; s <= nowSlot; s++) {
    for (const row of rows) {
      const key = amgMonKey(row.slot, row.monster);
      const e0 = mons[key];
      if (!e0) continue;
      const e = {
        ...e0,
        st: {
          ...e0.st
        },
        dg: {
          ...e0.dg
        }
      };
      if (typeof amgbTick === 'function') amgbTick(aid, row, s);
      const rnd = assistantMasmonRng(`${seed}|${aid}|grow|${key}|${s}`);
      const f = focus[row.slot] && focus[row.slot].until >= s ? focus[row.slot].k : '';
      const pl = plan[row.slot] && plan[row.slot].s === s ? plan[row.slot] : null;
      const pp = typeof amgpActAt === 'function' ? amgpActAt(aid, row, s, e, seed) : null;
      const act = pp ? pp.act : pl ? {
        a: pl.a,
        k: pl.k,
        picked: true
      } : amgChoose(aid, e, row, rnd, f, !!rest[row.slot], s);
      if (!pp && !pl && f && act.k === f) act.asked = true;
      if (rest[row.slot]) delete rest[row.slot];
      if (plan[row.slot] && plan[row.slot].s <= s) delete plan[row.slot];
      mons[key] = amgDo(aid, e, row, rnd, s, act, {
        viewed: care.d === amgSlotDay(s) && !!care.view[row.slot],
        ranch: !!(state.boost[aid] && state.boost[aid].s === s),
        plan: !!(pp && pp.plan)
      });
      if (pp && typeof amgpAfterAct === 'function') amgpAfterAct(aid, row, s, mons[key], pp, seed);
    }
    changed = true;
  }
  if (!changed && !reset && (state.done[aid] === nowSlot || Number.isInteger(last) && last > nowSlot)) return state;
  return {
    ...state,
    mons: {
      ...state.mons,
      [aid]: mons
    },
    done: {
      ...state.done,
      [aid]: reset ? nowSlot : Math.max(nowSlot, state.done[aid] || 0)
    },
    focus: {
      ...state.focus,
      [aid]: focus
    },
    rest: {
      ...state.rest,
      [aid]: rest
    },
    plan: {
      ...state.plan,
      [aid]: plan
    }
  };
};
const amgActName = x => typeof amgpActName === 'function' && amgpActName(x) || (x.a === 'shugyo' ? typeof amgtActName === 'function' ? amgtActName(x) : '修行' : x.a === 'rest' ? '休養' : x.a === 'play' ? '遊び' : x.a === 'light' ? AMG_LIGHT[x.k] : x.a === 'heavy' ? AMG_HEAVY[x.k] : x.a === 'tkt' ? `${AMG_LIGHT[x.k] || ''}(あなたのトレーニングチケット)` : x.a === 'tktH' ? `${AMG_HEAVY[x.k] || ''}(あなたの重トレーニングチケット)` : AMG_SPECIAL[x.a]) || '';
const AMG_STORE = {
  state: normalizeAssistantMasmonGrow(null),
  loaded: false,
  subs: new Set(),
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_GROW_KEY, null, false) : null;
      } catch (_) {}
      this.loaded = true;
      this.set(normalizeAssistantMasmonGrow(raw));
      return this.state;
    })();
    return this._p;
  }
};
const amgOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonGrow === true;
const amgSave = next => {
  if (!AMG_STORE.loaded) return false;
  AMG_STORE.set(next);
  try {
    if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_GROW_KEY, next, false);
  } catch (_) {}
  return true;
};
try {
  setTimeout(() => {
    try {
      if (amgOn()) void AMG_STORE.load();
    } catch (_) {}
  }, 0);
} catch (_) {}
const amgTick = async (aid, now = Date.now()) => {
  if (!amgOn() || typeof ASSISTANT_MASMON_STORE === 'undefined') return null;
  await ASSISTANT_MASMON_STORE.load();
  await AMG_STORE.load();
  if (typeof amgpLoad === 'function') await amgpLoad();
  if (typeof amgbOn === 'function' && amgbOn() && typeof AMGB_STORE !== 'undefined') await AMGB_STORE.load();
  const ms = ASSISTANT_MASMON_STORE.state;
  if (!ms.seed) return null;
  const rows = typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ms, aid) : [];
  if (!rows.length) return null;
  const next = amgCatchUp(AMG_STORE.state, aid, rows, ms.seed, amgSlotOf(now));
  if (next !== AMG_STORE.state) amgSave(next);
  return next;
};
const amgView = (aid, slot, now = Date.now()) => {
  if (!AMG_STORE.loaded) return false;
  const st = AMG_STORE.state;
  const d = amgSlotDay(amgSlotOf(now));
  const c = st.care[aid] && st.care[aid].d === d ? st.care[aid] : {
    d,
    view: {},
    picks: 0
  };
  if (c.view[slot]) return false;
  amgSave({
    ...st,
    care: {
      ...st.care,
      [aid]: {
        ...c,
        view: {
          ...c.view,
          [slot]: true
        }
      }
    }
  });
  return true;
};
const amgPicksLeft = (aid, now = Date.now(), st = AMG_STORE.state) => {
  const d = amgSlotDay(amgSlotOf(now));
  const c = st.care[aid];
  return AMG_CARE.picksPerDay - (c && c.d === d ? c.picks : 0);
};
const amgPick = (aid, slot, act, now = Date.now()) => {
  if (!AMG_STORE.loaded) return false;
  const st = AMG_STORE.state;
  const s = amgSlotOf(now) + 1;
  const d = amgSlotDay(amgSlotOf(now));
  if (!act || !['light', 'heavy', 'rest', 'play'].includes(act.a) || (act.a === 'light' || act.a === 'heavy') && !AMG_KEYS.includes(act.k)) return false;
  const e = (st.mons[aid] || {})[Object.keys(st.mons[aid] || {}).find(k => k.startsWith(`${slot}:`)) || ''];
  if (e && act.k && e.st[act.k] >= AMG_MAX) return false;
  const had = st.plan[aid] && st.plan[aid][slot] && st.plan[aid][slot].s === s;
  if (!had && amgPicksLeft(aid, now) <= 0) return false;
  const c = st.care[aid] && st.care[aid].d === d ? st.care[aid] : {
    d,
    view: {},
    picks: 0
  };
  amgSave({
    ...st,
    plan: {
      ...st.plan,
      [aid]: {
        ...(st.plan[aid] || {}),
        [slot]: {
          s,
          a: act.a,
          k: act.k || ''
        }
      }
    },
    care: {
      ...st.care,
      [aid]: {
        ...c,
        picks: c.picks + (had ? 0 : 1)
      }
    }
  });
  return true;
};
const assistantMasmonTrainBoost = (aid, opts = {}, now = Date.now()) => {
  if (!amgOn() || !AMG_STORE.loaded || typeof aid !== 'string' || !/^[a-z]{2,12}$/.test(aid) || opts && opts.source && opts.source !== 'ranch') return false;
  if (typeof amgrOn === 'function' && amgrOn()) return false;
  const st = AMG_STORE.state;
  const s = amgSlotOf(now);
  const d = amgSlotDay(s);
  if (st.boost[aid] && st.boost[aid].d === d) return false;
  amgSave({
    ...st,
    boost: {
      ...st.boost,
      [aid]: {
        d,
        s: s + 1
      }
    }
  });
  return true;
};
try {
  if (typeof ASSISTANT_LIFE_LINKS === 'object' && ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.masmonTrainBoost = assistantMasmonTrainBoost;
} catch (_) {}
const amgCareGainOf = e => {
  const c = e && e.cg || {};
  const o = {
    view: Math.round(c.view || 0),
    pick: Math.round(c.pick || 0),
    ask: Math.round(c.ask || 0),
    ranch: Math.round(c.ranch || 0)
  };
  return {
    total: Math.round((c.view || 0) + (c.pick || 0) + (c.ask || 0) + (c.ranch || 0)),
    ...o
  };
};
const amgEntryOf = (aid, t, st = AMG_STORE.state) => (t && st.mons[aid] ? st.mons[aid][amgMonKey(t.slot, t.monster)] : null) || null;
const amgAdvise = (aid, slot, what, now = Date.now()) => {
  if (!AMG_STORE.loaded) return false;
  const st = AMG_STORE.state;
  const s = amgSlotOf(now);
  if (what === 'rest') {
    amgSave({
      ...st,
      rest: {
        ...st.rest,
        [aid]: {
          ...(st.rest[aid] || {}),
          [slot]: true
        }
      }
    });
    return true;
  }
  if (what === 'auto') {
    const f = {
      ...(st.focus[aid] || {})
    };
    delete f[slot];
    amgSave({
      ...st,
      focus: {
        ...st.focus,
        [aid]: f
      }
    });
    return true;
  }
  if (!AMG_KEYS.includes(what)) return false;
  amgSave({
    ...st,
    focus: {
      ...st.focus,
      [aid]: {
        ...(st.focus[aid] || {}),
        [slot]: {
          k: what,
          until: s + 9
        }
      }
    }
  });
  return true;
};
const useAmgState = () => {
  const [st, setSt] = React.useState(AMG_STORE.state);
  React.useEffect(() => {
    AMG_STORE.subs.add(setSt);
    return () => {
      AMG_STORE.subs.delete(setSt);
    };
  }, []);
  return st;
};
function AmgStatBars({
  e,
  small = false,
  cols = 2
}) {
  return React.createElement("div", {
    className: `grid gap-x-3 ${small ? 'gap-y-0.5' : 'gap-y-1'} ${cols === 1 ? 'grid-cols-1' : 'grid-cols-2'}`,
    "data-amg-stats": true
  }, AMG_STATS.map(([k, label]) => React.createElement("div", {
    key: k,
    className: `flex items-center gap-1.5 font-bold ${small ? 'text-[9.5px] text-slate-300' : 'text-[10.5px] text-slate-200'}`
  }, React.createElement("span", {
    className: `${small ? 'w-[40px]' : 'w-[48px]'} shrink-0 whitespace-nowrap`
  }, label), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${Math.round(e.st[k] / AMG_MAX * 100)}%`
    }
  })), !small && React.createElement("b", {
    className: "w-[28px] shrink-0 text-right text-amber-200",
    "data-amg-stat": k
  }, e.st[k]))));
}
const AMG_PICK_OPTIONS = Object.freeze([...AMG_KEYS.map(k => ({
  v: `light:${k}`,
  label: `軽トレ ${AMG_LIGHT[k]}(${(AMG_STATS.find(x => x[0] === k) || [])[1]})`
})), ...AMG_KEYS.map(k => ({
  v: `heavy:${k}`,
  label: `重トレ ${AMG_HEAVY[k]}(${(AMG_STATS.find(x => x[0] === k) || [])[1]})`
})), {
  v: 'rest:',
  label: '休養'
}, {
  v: 'play:',
  label: '遊び'
}]);
function AmgPickRow({
  who,
  t,
  e,
  st
}) {
  if (typeof amgpOn === 'function' && amgpOn()) return React.createElement(AmgpPickMoved, {
    who: who
  });
  const next = amgSlotOf() + 1;
  const pl = st.plan[who.id] && st.plan[who.id][t.slot] && st.plan[who.id][t.slot].s === next ? st.plan[who.id][t.slot] : null;
  const [v, setV] = React.useState(pl ? `${pl.a}:${pl.k}` : `light:${AMG_KEYS.reduce((a, b) => e.st[b] < e.st[a] ? b : a)}`);
  const left = amgPicksLeft(who.id, Date.now(), st);
  const pick = () => {
    const [a, k] = v.split(':');
    amgPick(who.id, t.slot, {
      a,
      k
    });
  };
  const auto = () => {
    const p = {
      ...(st.plan[who.id] || {})
    };
    delete p[t.slot];
    amgSave({
      ...st,
      plan: {
        ...st.plan,
        [who.id]: p
      }
    });
  };
  return React.createElement("div", {
    className: "mt-1.5 rounded-xl border border-white/10 p-2",
    "data-amg-pick": true
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "🗓 次の回(", AMG_PERIOD_NAME[next % 3], ")の育成 ・ 自分で決める(今日あと", Math.max(0, left), "回)か、", who.name, "に任せる"), pl ? React.createElement("p", {
    className: "mt-0.5 text-[11px] font-bold text-sky-200",
    "data-amg-pick-now": true
  }, "あなたが決めた: ", amgActName(pl), "(よく伸びて、失敗しにくい) ", React.createElement("button", {
    type: "button",
    className: "ml-1 underline",
    onClick: auto,
    "data-amg-pick-auto": true
  }, who.name, "に任せる")) : React.createElement("div", {
    className: "mt-1 flex flex-wrap items-center gap-1.5"
  }, React.createElement("select", {
    className: "min-w-0 flex-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-white",
    value: v,
    onChange: ev => setV(ev.target.value),
    "data-amg-pick-select": true
  }, AMG_PICK_OPTIONS.map(o => React.createElement("option", {
    key: o.v,
    value: o.v,
    disabled: !!o.v.split(':')[1] && e.st[o.v.split(':')[1]] >= AMG_MAX
  }, o.label))), React.createElement("button", {
    type: "button",
    className: "mhl-btn px-3 text-[11px]",
    disabled: left <= 0,
    onClick: pick,
    "data-amg-pick-go": true
  }, "決める")));
}
function AmgpPickMoved({
  who
}) {
  return React.createElement("div", {
    className: "mt-1.5 rounded-xl border border-white/10 p-2",
    "data-amg-pick-moved": true
  }, React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, "🗓 訓練の予定は「📒 育成ノート」で組めます(計画して育てるマスモン・次の回だけ変える)"), typeof assistantMasmonNoteOpen === 'function' && React.createElement("button", {
    type: "button",
    className: "mt-1 min-h-[40px] rounded-xl bg-emerald-700 px-3 text-[11.5px] font-black",
    onClick: () => assistantMasmonNoteOpen(who && who.id),
    "data-amg-pick-note": true
  }, "📒 育成ノートを開く"));
}
function AmgGrowCard({
  who,
  t,
  e,
  kindText = '',
  growMine = null
}) {
  const amgSt = useAmgState();
  React.useEffect(() => {
    if (amgOn()) amgView(who.id, t.slot);
  }, [who.id, t.slot]);
  const today = amgSlotDay(amgSlotOf());
  const logs = e.log.filter(x => amgSlotDay(x.s) === today);
  const T = AMG_TRAIT[who.id] || null;
  return React.createElement("div", {
    className: "mhm-card",
    "data-assistant-masmon-detail-stats": true,
    "data-amg-card": true
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "能力(6つ・上限", AMG_MAX, ")"), React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AmgStatBars, {
    e: e
  })), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-x-3"
  }, React.createElement("div", {
    className: "flex items-center gap-1.5 text-[10.5px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "w-[48px] shrink-0"
  }, "疲労"), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${e.fat}%`,
      background: 'linear-gradient(90deg,#fb7185,#f97316)'
    }
  })), React.createElement("b", {
    className: "w-[24px] text-right text-amber-200",
    "data-amg-fat": true
  }, e.fat)), React.createElement("div", {
    className: "flex items-center gap-1.5 text-[10.5px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "w-[48px] shrink-0"
  }, "ストレス"), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${e.str}%`,
      background: 'linear-gradient(90deg,#60a5fa,#a78bfa)'
    }
  })), React.createElement("b", {
    className: "w-[24px] text-right text-amber-200",
    "data-amg-str": true
  }, e.str))), React.createElement("p", {
    className: "mt-1.5 text-[11px] font-bold text-amber-200"
  }, "📈 ", typeof amgbOn === 'function' && amgbOn() ? '得意な伸ばし方' : '育成方針', ": ", t.grow, " ・ 育成 Lv.", e.lv, React.createElement("small", {
    className: "ml-1 text-[9.5px] text-slate-400"
  }, "(次まで ", amgLvNeed(e.lv) - e.xp, ")")), growMine && React.createElement("p", {
    className: "text-[10.5px] font-bold text-sky-200",
    "data-assistant-masmon-grow-mine": true
  }, "🌱 育て方: ", growMine.kind, "(", growMine.day ? `${growMine.day.slice(5).replace('-', '/')} ` : '', "あなたの提案)"), kindText && React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, kindText), React.createElement("p", {
    className: "mt-1.5 text-[10px] font-black text-slate-400"
  }, "今日の育成(", who.name, T ? `・${T.name}` : '', ")"), logs.length ? logs.map((x, i) => React.createElement("p", {
    key: `${x.s}-${i}`,
    className: "text-[11px] font-bold text-slate-100",
    "data-amg-log": x.a
  }, ['🌅', '☀', '🌙'][x.s % 3], " ", AMG_PERIOD_NAME[x.s % 3], " ", amgActName(x), x.p ? '(あなたが決めた)' : '', x.r ? '(M/B管理でいっしょにトレーニング)' : '', x.f ? '(うまくいかなかった)' : '', " ", Object.entries(x.g).map(([k, n]) => `${(AMG_STATS.find(s => s[0] === k) || [])[1]} ${n >= 0 ? `+${n}` : `−${-n}`}`).join('・'), x.a === 'rest' ? '(疲れがとれた)' : x.a === 'play' ? '(気分転換)' : '')) : React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-400"
  }, "まだ今日の育成はありません(朝4:00・昼12:00・夜18:00に", who.name, "が育てます)"), amgSt.care[who.id] && amgSt.care[who.id].d === today && amgSt.care[who.id].view[t.slot] && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-pink-200",
    "data-amg-viewed": true
  }, "👀 今日は様子を見に来たので、いつもより伸びやすい"), React.createElement(AmgPickRow, {
    who: who,
    t: t,
    e: e,
    st: amgSt
  }), typeof AmgtCard === 'function' && React.createElement(AmgtCard, {
    who: who,
    t: t,
    e: e
  }), typeof AmgbPanel === 'function' && React.createElement(AmgbPanel, {
    who: who,
    t: t
  }));
}
const ASSISTANT_MASMON_TRAIN_KEY = 'mh_assistant_masmon_train_v1';
const AMGT_KINDS = Object.freeze({
  pow: {
    name: 'ちから修行',
    act: '岩割り',
    stat: 'pow',
    aim: 'ちから技'
  },
  wise: {
    name: 'かしこさ修行',
    act: '瞑想',
    stat: 'wise',
    aim: 'かしこさ技'
  },
  hit: {
    name: '命中修行',
    act: '一点突き',
    stat: 'hit',
    aim: '当てにくい技'
  },
  eva: {
    name: '回避修行',
    act: '見切り',
    stat: 'eva',
    aim: '間合いの判断'
  },
  tough: {
    name: '防御修行',
    act: '受け止め',
    stat: 'tough',
    aim: 'ガード'
  },
  real: {
    name: '実戦修行',
    act: '手合わせ',
    stat: 'life',
    aim: '交代の判断と全部の技'
  }
});
const AMGT_KIND_KEYS = Object.keys(AMGT_KINDS);
const AMGT_SENSE = Object.freeze([['guard', 'ガード'], ['dist', '間合いの判断'], ['swap', '交代の判断']]);
const AMGT_SENSE_KEYS = AMGT_SENSE.map(x => x[0]);
const AMGT_RANKS = Object.freeze([[100, '極み'], [75, '達人'], [50, '得意'], [25, '慣れ'], [0, '見習い']]);
const amgtRankOf = v => (AMGT_RANKS.find(r => v >= r[0]) || AMGT_RANKS[AMGT_RANKS.length - 1])[1];
const AMGT_NUM = Object.freeze({
  gain: [3, 6],
  realAll: [1, 1],
  stat: [2, 4],
  fat: 12,
  str: 2,
  perDay: 3,
  fatStop: 45,
  goAt: 0.4,
  initPerLv: 0.3,
  initMax: 30,
  askMult: 1.1
});
const AMGT_BONUS = Object.freeze({
  hit: 0.06,
  guts: 0.15,
  guard: 0.08
});
const AMGT_BR = Object.freeze([['know', '育成知識'], ['lead', '指導力'], ['obs', '観察力'], ['tac', '戦術力'], ['trust', '信頼構築'], ['exp', '育成経験']]);
const AMGT_BR_KEYS = AMGT_BR.map(x => x[0]);
const AMGT_BR_INIT = Object.freeze({
  mua: [25, 40, 20, 30, 35, 20],
  kiki: [40, 25, 40, 35, 20, 20],
  momosuke: [30, 25, 40, 20, 40, 20],
  dra: [20, 40, 15, 40, 30, 20],
  atsu: [30, 30, 30, 30, 30, 20],
  kyuko: [45, 25, 35, 30, 20, 20],
  sorashido: [30, 30, 30, 35, 35, 20],
  erubin: [35, 25, 35, 25, 35, 20]
});
const AMGT_TRAIT = Object.freeze({
  mua: {
    p: 0.4,
    like: ['pow', 'real']
  },
  kiki: {
    p: 0.4,
    like: ['wise', 'eva']
  },
  momosuke: {
    p: 0.3,
    like: ['tough']
  },
  dra: {
    p: 0.45,
    like: ['pow', 'real']
  },
  atsu: {
    p: 0.35,
    like: []
  },
  kyuko: {
    p: 0.5,
    like: ['wise', 'hit']
  },
  sorashido: {
    p: 0.4,
    like: ['eva', 'real']
  },
  erubin: {
    p: 0.35,
    like: ['tough', 'eva']
  }
});
const AMGT_BR_EFFECT = Object.freeze({
  lead: 0.20,
  know: 0.60,
  trust: 0.60,
  obs: 10
});
const AMGT_BR_RANKS = Object.freeze([[80, 'ベテラン'], [60, '一人前'], [40, 'なかなか'], [20, '駆け出し'], [0, '始めたて']]);
const amgtBrRankOf = v => (AMGT_BR_RANKS.find(r => v >= r[0]) || AMGT_BR_RANKS[AMGT_BR_RANKS.length - 1])[1];
const AMGT_BR_XP = Object.freeze({
  light: ['lead'],
  heavy: ['lead'],
  real: ['tac', 'lead'],
  joint: ['trust', 'lead'],
  focus: ['lead'],
  weak: ['know'],
  rest: ['obs'],
  play: ['obs', 'trust'],
  shugyo: ['know', 'tac'],
  fail: ['know'],
  ask: ['trust']
});
const AMGT_LOG = 21;
const AMGT_EV = 30;
const AMGT_AT = 12;
const AMGT_PLACE = 'battle';
const AMGT_PLACE_NAME = 'モンヒロバトル';
const amgtSlotDay = slot => Math.floor(slot / 3);
const amgtSlotOf = (now = Date.now()) => {
  const t = Number(now) + 9 * 3600000 - 4 * 3600000;
  const day = Math.floor(t / 86400000);
  const h = (t - day * 86400000) / 3600000;
  return day * 3 + (h < 8 ? 0 : h < 14 ? 1 : 2);
};
const amgtClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const amgtNum = (v, d, lo, hi) => Number.isFinite(Number(v)) ? amgtClamp(Math.round(Number(v)), lo, hi) : d;
const amgtOkAid = aid => typeof aid === 'string' && /^[a-z]{2,12}$/.test(aid);
const amgtRngOf = text => {
  if (typeof assistantMasmonRng === 'function') return assistantMasmonRng(text);
  let h = 2166136261;
  for (const ch of String(text)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  let x = h >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
};
const amgtRange = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const amgtTechsOf = monster => typeof ASSISTANT_MASMON_TECHS !== 'undefined' && ASSISTANT_MASMON_TECHS.species && Array.isArray(ASSISTANT_MASMON_TECHS.species[monster]) ? ASSISTANT_MASMON_TECHS.species[monster] : [];
const amgtTechIdOk = id => typeof id === 'string' && /^(?:sk-\d{4}|[a-z]{2,20}_o?\d{2})$/.test(id);
const amgtCanon = id => typeof ASSISTANT_MASMON_TECHS !== 'undefined' && ASSISTANT_MASMON_TECHS && typeof ASSISTANT_MASMON_TECHS.canon === 'function' ? ASSISTANT_MASMON_TECHS.canon(id) : id;
const AMGT_TECH_MAX = 64;
const normalizeAssistantMasmonTrain = raw => {
  const out = {
    v: 1,
    mons: {},
    br: {},
    ask: {},
    ev: {},
    at: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.mons && typeof raw.mons === 'object') for (const [aid, ms] of Object.entries(raw.mons)) {
    if (!amgtOkAid(aid) || !ms || typeof ms !== 'object') continue;
    const one = {};
    for (const [key, e] of Object.entries(ms).slice(-24)) {
      if (!/^[1-8]:\w{2,40}$/.test(key) || !e || typeof e !== 'object' || !e.m || typeof e.m !== 'object') continue;
      const m = {};
      for (const k of AMGT_SENSE_KEYS) m[k] = amgtNum(e.m[k], 0, 0, 100);
      for (const [k, v] of Object.entries(e.m).slice(0, AMGT_TECH_MAX + AMGT_SENSE_KEYS.length)) if (amgtTechIdOk(k)) {
        const c = amgtCanon(k);
        m[c] = Math.max(m[c] || 0, amgtNum(v, 0, 0, 100));
      }
      const learn = [...new Set((Array.isArray(e.learn) ? e.learn : []).filter(amgtTechIdOk).map(amgtCanon))].slice(0, AMGT_TECH_MAX);
      const log = (Array.isArray(e.log) ? e.log : []).filter(x => x && typeof x === 'object' && Number.isInteger(x.s) && AMGT_KIND_KEYS.includes(x.k)).slice(-AMGT_LOG).map(x => ({
        s: x.s,
        k: x.k,
        g: Object.fromEntries(Object.entries(x.g && typeof x.g === 'object' ? x.g : {}).filter(([k, n]) => (AMGT_SENSE_KEYS.includes(k) || amgtTechIdOk(k)) && Number.isFinite(n)).map(([k, n]) => [amgtTechIdOk(k) ? amgtCanon(k) : k, amgtClamp(Math.round(n), 0, 99)])),
        ...(amgtTechIdOk(x.l) ? {
          l: amgtCanon(x.l)
        } : {}),
        ...(x.f ? {
          f: 1
        } : {})
      }));
      one[key] = {
        m,
        learn,
        day: {
          d: amgtNum(e.day && e.day.d, -1, -1, 1e7),
          n: amgtNum(e.day && e.day.n, 0, 0, 9)
        },
        log,
        src: 'init_v1'
      };
    }
    out.mons[aid] = one;
  }
  if (raw.br && typeof raw.br === 'object') for (const [aid, b] of Object.entries(raw.br)) {
    if (!amgtOkAid(aid) || !b || typeof b !== 'object' || !b.ab || typeof b.ab !== 'object') continue;
    const ab = {};
    const xp = {};
    for (const k of AMGT_BR_KEYS) {
      ab[k] = amgtNum(b.ab[k], 20, 0, 100);
      xp[k] = Number.isFinite(Number(b.xp && b.xp[k])) ? amgtClamp(Math.round(Number(b.xp[k]) * 2) / 2, 0, 999) : 0;
    }
    out.br[aid] = {
      ab,
      xp,
      src: 'init_v1'
    };
  }
  if (raw.ask && typeof raw.ask === 'object') for (const [aid, a] of Object.entries(raw.ask)) {
    if (!amgtOkAid(aid) || !a || typeof a !== 'object' || !Number.isInteger(a.d)) continue;
    const o = {
      d: a.d,
      q: typeof a.q === 'string' ? a.q.slice(0, 12) : '',
      slot: amgtNum(a.slot, 1, 1, 8)
    };
    if (typeof a.a === 'string') o.a = a.a.slice(0, 12);
    if (Number.isInteger(a.until)) o.until = a.until;
    out.ask[aid] = o;
  }
  if (raw.ev && typeof raw.ev === 'object') for (const [aid, list] of Object.entries(raw.ev)) {
    if (!amgtOkAid(aid) || !Array.isArray(list)) continue;
    out.ev[aid] = list.filter(x => x && Number.isInteger(x.s) && typeof x.t === 'string').slice(-AMGT_EV).map(x => ({
      s: x.s,
      t: x.t.slice(0, 12),
      x: typeof x.x === 'string' ? x.x.slice(0, 60) : ''
    }));
  }
  if (raw.at && typeof raw.at === 'object') for (const [aid, list] of Object.entries(raw.at)) {
    if (!amgtOkAid(aid) || !Array.isArray(list)) continue;
    out.at[aid] = [...new Set(list.filter(n => Number.isInteger(n) && n > 0))].sort((a, b) => a - b).slice(-AMGT_AT);
  }
  return out;
};
const amgtCanLearn = (t, st, me) => {
  if (!t || !t.learn) return false;
  if (t.learn.start) return true;
  for (const [k, v] of Object.entries(t.learn.st || {})) if (!st || !(Number(st[k]) >= v)) return false;
  for (const [id, v] of Object.entries(t.learn.need || {})) if (!me || !me.learn.includes(id) || !((me.m[id] || 0) >= v)) return false;
  return true;
};
const amgtInitMon = (monster, lv, st) => {
  const base = Math.min(AMGT_NUM.initMax, Math.round((Number.isFinite(lv) ? lv : 1) * AMGT_NUM.initPerLv));
  const learn = amgtTechsOf(monster).filter(t => t.learn && t.learn.start).map(t => t.id);
  const m = {};
  for (const k of AMGT_SENSE_KEYS) m[k] = base;
  for (const id of learn) m[id] = base;
  return {
    m,
    learn,
    day: {
      d: -1,
      n: 0
    },
    log: [],
    src: 'init_v1'
  };
};
const amgtInitBreeder = aid => {
  const a = AMGT_BR_INIT[aid] || AMGT_BR_INIT.atsu;
  const ab = {};
  const xp = {};
  AMGT_BR_KEYS.forEach((k, i) => {
    ab[k] = a[i];
    xp[k] = 0;
  });
  return {
    ab,
    xp,
    src: 'init_v1'
  };
};
const amgtBrNeed = v => 4 + Math.floor(v / 8);
const amgtBrCap = (br, k) => k === 'exp' ? 100 : Math.min(100, 60 + Math.floor(br.ab.exp * 0.4));
const amgtBrGain = (br, kinds, onUp) => {
  for (const k of [...kinds, 'exp']) {
    br.xp[k] = (br.xp[k] || 0) + (k === 'exp' ? 0.5 : 1);
    while (br.ab[k] < amgtBrCap(br, k) && br.xp[k] >= amgtBrNeed(br.ab[k])) {
      br.xp[k] -= amgtBrNeed(br.ab[k]);
      const before = br.ab[k];
      br.ab[k] += 1;
      if (onUp && [40, 60, 80].some(n => before < n && br.ab[k] >= n)) onUp(k, br.ab[k]);
    }
  }
  return br;
};
const amgtPickKind = (aid, me, techs, st, rnd, askK) => {
  if (askK && AMGT_KINDS[askK]) return askK;
  const T = AMGT_TRAIT[aid] || AMGT_TRAIT.atsu;
  const learned = techs.filter(t => me.learn.includes(t.id));
  const lowOf = k => {
    if (k === 'eva') return me.m.dist;
    if (k === 'tough') return me.m.guard;
    if (k === 'real') return me.m.swap;
    const list = k === 'hit' ? learned : learned.filter(t => t.kind === k);
    return list.length ? Math.min(...list.map(t => me.m[t.id] || 0)) : 100;
  };
  let best = '';
  let sc = -1;
  for (const k of AMGT_KIND_KEYS) {
    const canNew = techs.some(t => !me.learn.includes(t.id) && t.learn && t.learn.by === k && amgtCanLearn(t, st, me)) ? 0.9 : 0;
    const s = (T.like.includes(k) ? 0.7 : 0) + (1 - lowOf(k) / 100) * 1.5 + canNew + rnd() * 0.8;
    if (s > sc) {
      sc = s;
      best = k;
    }
  }
  return best;
};
const AMGT_PRE_TECH2_KEY = 'mh_assistant_masmon_train_v1_pre_tech2';
const AMGT_SLEEP_PRE_TECH2_KEY = 'mh_assistant_masmon_sleep_v1_pre_tech2';
const AMGT_TECH2_FLAG = 'mh_assistant_masmon_tech2_migrated_v1';
const amgtHasOldTechId = raw => {
  try {
    const im = ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.idmap || {};
    if (!raw || typeof raw !== 'object') return false;
    const txt = JSON.stringify(raw);
    return Object.keys(im).some(k => txt.includes(`"${k}"`));
  } catch (_) {
    return false;
  }
};
const amgtBackupBeforeTech2 = async trainRaw => {
  try {
    if (typeof storeGet !== 'function' || typeof storeSet !== 'function') return;
    if (typeof ASSISTANT_MASMON_TECHS === 'undefined' || !ASSISTANT_MASMON_TECHS || !(ASSISTANT_MASMON_TECHS.version >= 2)) return;
    if (await storeGet(AMGT_TECH2_FLAG, false, false)) return;
    const sleepRaw = await storeGet('mh_assistant_masmon_sleep_v1', null, false);
    const copies = [[AMGT_PRE_TECH2_KEY, trainRaw], [AMGT_SLEEP_PRE_TECH2_KEY, sleepRaw]].filter(([, r]) => amgtHasOldTechId(r));
    for (const [key, r] of copies) {
      const had = await storeGet(key, null, false);
      if (had == null) await storeSet(key, r, false);
    }
    await storeSet(AMGT_TECH2_FLAG, true, false);
  } catch (_) {}
};
const AMGT_STORE = {
  state: normalizeAssistantMasmonTrain(null),
  loaded: false,
  subs: new Set(),
  dirty: false,
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null;
      try {
        raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_TRAIN_KEY, null, false) : null;
      } catch (_) {}
      await amgtBackupBeforeTech2(raw);
      this.loaded = true;
      this.set(normalizeAssistantMasmonTrain(raw));
      return this.state;
    })();
    return this._p;
  }
};
const amgtOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonTrain === true;
const amgtSave = next => {
  if (!AMGT_STORE.loaded) return false;
  AMGT_STORE.set(next);
  if (AMGT_STORE.dirty) return;
  AMGT_STORE.dirty = true;
  Promise.resolve().then(() => {
    AMGT_STORE.dirty = false;
    try {
      if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_TRAIN_KEY, AMGT_STORE.state, false);
    } catch (_) {}
  });
  return true;
};
if (typeof window !== 'undefined') setTimeout(() => {
  try {
    if (amgtOn()) AMGT_STORE.load();
  } catch (_) {}
}, 0);
const amgtSeed = () => typeof ASSISTANT_MASMON_STORE !== 'undefined' && ASSISTANT_MASMON_STORE.state && ASSISTANT_MASMON_STORE.state.seed || '';
const amgtKeyOf = row => `${row.slot}:${row.monster}`;
const amgtEnsure = (st, aid, row, e) => {
  const key = amgtKeyOf(row);
  const mons = {
    ...(st.mons[aid] || {})
  };
  const me0 = mons[key] || amgtInitMon(row.monster, e && e.lv, e && e.st);
  const me = {
    ...me0,
    m: {
      ...me0.m
    },
    learn: [...me0.learn],
    day: {
      ...me0.day
    },
    log: [...me0.log]
  };
  mons[key] = me;
  const br0 = st.br[aid] || amgtInitBreeder(aid);
  const br = {
    ab: {
      ...br0.ab
    },
    xp: {
      ...br0.xp
    },
    src: 'init_v1'
  };
  return {
    next: {
      ...st,
      mons: {
        ...st.mons,
        [aid]: mons
      },
      br: {
        ...st.br,
        [aid]: br
      },
      ev: {
        ...st.ev,
        [aid]: [...(st.ev[aid] || [])]
      }
    },
    me,
    br
  };
};
const amgtPushEv = (next, aid, s, t, x) => {
  next.ev[aid] = [...next.ev[aid], {
    s,
    t,
    x: String(x || '').slice(0, 60)
  }].slice(-AMGT_EV);
};
const amgtLifeSlotsToGrow = abs => {
  if (typeof assistantLifeSlotOfAbs !== 'function' || !Number.isInteger(abs)) return [];
  const day = Math.floor(abs / 12);
  const s = assistantLifeSlotOfAbs(abs);
  if (!s || !Number.isFinite(s.from)) return [];
  const t0 = day * 86400000 + s.from * 3600000 - 9 * 3600000;
  const t1 = day * 86400000 + s.to * 3600000 - 9 * 3600000 - 1;
  return [...new Set([amgtSlotOf(t0), amgtSlotOf(t1)])];
};
const amgtNoteLife = life => {
  if (!amgtOn() || !AMGT_STORE.loaded || !life || !Number.isInteger(life.abs)) return false;
  const ids = [...(life.groups || []).filter(g => g && g.place === AMGT_PLACE).flatMap(g => g.ids || []), ...Object.entries(life.solo || {}).filter(([, s]) => s && s.place === AMGT_PLACE).map(([id]) => id)].filter(amgtOkAid);
  if (!ids.length) return false;
  const slots = amgtLifeSlotsToGrow(life.abs);
  if (!slots.length) return false;
  const st = AMGT_STORE.state;
  let changed = false;
  const at = {
    ...st.at
  };
  for (const id of ids) {
    const cur = at[id] || [];
    const add = slots.filter(n => !cur.includes(n));
    if (add.length) {
      at[id] = [...cur, ...add].sort((a, b) => a - b).slice(-AMGT_AT);
      changed = true;
    }
  }
  if (changed) amgtSave({
    ...st,
    at
  });
  return changed;
};
const amgtOnLifeSlot = life => {
  try {
    return amgtNoteLife(life);
  } catch (_) {
    return false;
  }
};
const amgtWasAtPlace = (aid, slot, st = AMGT_STORE.state) => {
  if (typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.life) amgtNoteLife(ASSISTANT_LIFE_STORE.state.life);
  const day = amgtSlotDay(slot);
  return ((AMGT_STORE.state.at || st.at)[aid] || []).some(n => amgtSlotDay(n) === day && n <= slot);
};
const amgtChoose = (aid, e, row, _rnd, slot) => {
  if (!amgtOn() || !AMGT_STORE.loaded || !row || !e || !Number.isInteger(slot)) return null;
  if (e.fat >= AMGT_NUM.fatStop || e.str >= 50) return null;
  if (!amgtWasAtPlace(aid, slot)) return null;
  const st = AMGT_STORE.state;
  const me = (st.mons[aid] || {})[amgtKeyOf(row)] || amgtInitMon(row.monster, e.lv, e.st);
  const day = amgtSlotDay(slot);
  if (me.day.d === day && me.day.n >= AMGT_NUM.perDay) return null;
  const rnd = amgtRngOf(`${amgtSeed()}|${aid}|shugyo-pick|${amgtKeyOf(row)}|${slot}`);
  const ask = st.ask[aid];
  const askK = ask && ask.q === 'next' && ask.a && ask.slot === row.slot && Number.isInteger(ask.until) && ask.until >= slot ? ask.a : '';
  const T = AMGT_TRAIT[aid] || AMGT_TRAIT.atsu;
  if (!askK && rnd() >= T.p + AMGT_NUM.goAt) return null;
  return {
    a: 'shugyo',
    k: amgtPickKind(aid, me, amgtTechsOf(row.monster), e.st, rnd, askK),
    asked: !!askK
  };
};
const amgtDo = (aid, e, row, _rnd, slot, act, add, failChance) => {
  if (!amgtOn() || !AMGT_STORE.loaded || !act || !AMGT_KINDS[act.k]) return e;
  const K = AMGT_KINDS[act.k];
  const rnd = amgtRngOf(`${amgtSeed()}|${aid}|shugyo|${amgtKeyOf(row)}|${slot}`);
  const me0 = (AMGT_STORE.state.mons[aid] || {})[amgtKeyOf(row)];
  if (me0 && me0.log.some(x => x.s === slot)) return e;
  const {
    next,
    me,
    br
  } = amgtEnsure(AMGT_STORE.state, aid, row, e);
  const techs = amgtTechsOf(row.monster);
  const fail = rnd() < (typeof failChance === 'function' ? failChance(0.03) : 0.05) * amgtFailMult(aid);
  const lead = 1 + br.ab.lead / 100 * AMGT_BR_EFFECT.lead;
  const ask = act.asked ? AMGT_NUM.askMult : 1;
  const solo = typeof amgcSparMult === 'function' ? amgcSparMult(aid) : 1;
  const g = {};
  const nameOf = k => (AMGT_SENSE.find(x => x[0] === k) || [])[1] || (techs.find(t => t.id === k) || {}).name || '';
  const over = typeof amgbLifeOver === 'function' && amgbLifeOver(aid, row);
  const up = (k, lo, hi) => {
    if (over) return;
    const cur = me.m[k] || 0;
    const n = Math.min(100 - cur, Math.max(1, Math.round(amgtRange(rnd, lo, hi) * lead * ask * solo * (fail ? 0.5 : 1))));
    if (n > 0) {
      me.m[k] = cur + n;
      g[k] = (g[k] || 0) + n;
      if (amgtRankOf(cur) !== amgtRankOf(me.m[k])) amgtPushEv(next, aid, slot, 'rank', `${amgtKeyOf(row)}|${nameOf(k)}|${amgtRankOf(me.m[k])}`);
    }
  };
  let learned = '';
  if (!fail) {
    const t = techs.find(x => !me.learn.includes(x.id) && x.learn && x.learn.by === act.k && amgtCanLearn(x, e.st, me));
    if (t) {
      me.learn = [...me.learn, t.id];
      me.m[t.id] = me.m[t.id] || 0;
      learned = t.id;
      amgtPushEv(next, aid, slot, 'learn', `${amgtKeyOf(row)}|${t.name}`);
    }
  }
  const known = techs.filter(t => me.learn.includes(t.id));
  const lowest = list => list.slice().sort((a, b) => (me.m[a.id] || 0) - (me.m[b.id] || 0) || a.id.localeCompare(b.id))[0];
  let main = '';
  if (act.k === 'eva') main = 'dist';else if (act.k === 'tough') main = 'guard';else if (act.k === 'real') main = 'swap';else if (learned) main = learned;else {
    const pool = act.k === 'hit' ? known.slice().sort((a, b) => a.hit - b.hit).slice(0, 2) : known.filter(t => t.kind === act.k);
    const t = lowest(pool.length ? pool : known);
    main = t ? t.id : 'swap';
  }
  up(main, AMGT_NUM.gain[0], AMGT_NUM.gain[1]);
  if (act.k === 'real') for (const t of known) up(t.id, AMGT_NUM.realAll[0], AMGT_NUM.realAll[1]);
  if (typeof add === 'function') add(K.stat, AMGT_NUM.stat[0], AMGT_NUM.stat[1]);
  e.fat = amgtClamp(e.fat + AMGT_NUM.fat, 0, 100);
  e.str = amgtClamp(e.str + Math.round((AMGT_NUM.str + (fail ? 5 : 0)) * amgtStressMult(aid)), 0, 100);
  const day = amgtSlotDay(slot);
  me.day = {
    d: day,
    n: (me.day.d === day ? me.day.n : 0) + 1
  };
  me.log = [...me.log, {
    s: slot,
    k: act.k,
    g,
    ...(learned ? {
      l: learned
    } : {}),
    ...(fail ? {
      f: 1
    } : {})
  }].slice(-AMGT_LOG);
  amgtPushEv(next, aid, slot, 'shugyo', `${amgtKeyOf(row)}|${act.k}`);
  amgtBrGain(br, AMGT_BR_XP.shugyo.concat(fail ? AMGT_BR_XP.fail : []), (k, v) => amgtPushEv(next, aid, slot, 'breeder', `${k}|${v}`));
  amgtSave(next);
  e.shugyo = {
    k: act.k,
    g,
    ...(learned ? {
      l: learned
    } : {}),
    ...(fail ? {
      f: 1
    } : {})
  };
  return e;
};
const amgtAfterAct = (aid, act, failed, slot) => {
  if (!amgtOn() || !AMGT_STORE.loaded || !act || act.a === 'shugyo' || !amgtOkAid(aid)) return;
  const st = AMGT_STORE.state;
  const br0 = st.br[aid] || amgtInitBreeder(aid);
  const br = {
    ab: {
      ...br0.ab
    },
    xp: {
      ...br0.xp
    },
    src: 'init_v1'
  };
  const next = {
    ...st,
    br: {
      ...st.br,
      [aid]: br
    },
    ev: {
      ...st.ev,
      [aid]: [...(st.ev[aid] || [])]
    }
  };
  amgtBrGain(br, (AMGT_BR_XP[act.a] || []).concat(failed ? AMGT_BR_XP.fail : []), (k, v) => amgtPushEv(next, aid, Number.isInteger(slot) ? slot : 0, 'breeder', `${k}|${v}`));
  amgtSave(next);
};
const amgtBr = aid => (AMGT_STORE.state.br[aid] || amgtInitBreeder(aid)).ab;
const amgtLeadMult = aid => amgtOn() ? 1 + amgtBr(aid).lead / 100 * AMGT_BR_EFFECT.lead : 1;
const amgtFailMult = aid => amgtOn() ? 1 - amgtBr(aid).know / 100 * AMGT_BR_EFFECT.know : 1;
const amgtStressMult = aid => amgtOn() ? 1 - amgtBr(aid).trust / 100 * AMGT_BR_EFFECT.trust : 1;
const amgtRestAt = (aid, base) => {
  if (!amgtOn() || !Number.isFinite(base)) return base;
  const pull = Math.round(amgtBr(aid).obs / 100 * AMGT_BR_EFFECT.obs);
  return base > 55 ? Math.max(55, base - pull) : Math.min(55, base + pull);
};
const amgtActName = x => x && x.a === 'shugyo' && AMGT_KINDS[x.k] ? `${AMGT_PLACE_NAME}で${AMGT_KINDS[x.k].act}(${AMGT_KINDS[x.k].name})` : '';
const amgtEntryOf = (aid, t, st = AMGT_STORE.state) => (t && st.mons[aid] ? st.mons[aid][amgtKeyOf(t)] : null) || null;
const amgtBattleOf = (aid, t, lv, st = AMGT_STORE.state) => {
  const me = amgtEntryOf(aid, t, st) || amgtInitMon(t && t.monster, lv, null);
  return {
    techs: [...me.learn],
    mastery: {
      ...me.m
    }
  };
};
const amgtTacticsOf = (aid, rows, st = AMGT_STORE.state) => {
  const br = (st.br[aid] || amgtInitBreeder(aid)).ab;
  const list = (Array.isArray(rows) ? rows : []).map(t => amgtEntryOf(aid, t, st)).filter(Boolean);
  const avg = list.length ? list.reduce((a, me) => a + (me.m.dist + me.m.swap) / 2, 0) / list.length : 0;
  return amgtClamp(Math.round(br.tac * 0.8 + avg * 0.2), 0, 100);
};
const amgtAskOf = (aid, rows, day, growOf, st = AMGT_STORE.state) => {
  if (!Array.isArray(rows) || !rows.length) return null;
  const done = st.ask[aid] && st.ask[aid].d === day ? st.ask[aid] : null;
  const rnd = amgtRngOf(`${amgtSeed()}|${aid}|shugyo-ask|${day}`);
  const t = rows[Math.floor(rnd() * rows.length)];
  const g = typeof growOf === 'function' ? growOf(t) : null;
  const me = amgtEntryOf(aid, t, st) || amgtInitMon(t.monster, g ? g.lv : t.lv, g ? g.st : null);
  const techs = amgtTechsOf(t.monster);
  const near = techs.find(x => !me.learn.includes(x.id) && x.learn && !x.learn.start && amgtCanLearn(x, g ? g.st : null, me));
  let q = 'next';
  if (g && g.fat >= 50) q = 'rest';else if (near && rnd() < 0.6) q = 'learn';
  const opts = q === 'rest' ? ['rest', 'more'] : q === 'learn' ? [near.learn.by, near.learn.by === 'real' ? 'hit' : 'real'] : AMGT_KIND_KEYS.map(k => [k, rnd()]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
  return {
    q,
    slot: t.slot,
    row: t,
    opts,
    tech: near ? near.name : '',
    answered: done ? done.a : ''
  };
};
const amgtAnswer = (aid, ask, choice, nowSlot) => {
  if (!amgtOn() || !AMGT_STORE.loaded || !ask || !ask.opts.includes(choice) || !Number.isInteger(nowSlot)) return false;
  const day = amgtSlotDay(nowSlot);
  const st = AMGT_STORE.state;
  if (st.ask[aid] && st.ask[aid].d === day && st.ask[aid].a) return false;
  const br0 = st.br[aid] || amgtInitBreeder(aid);
  const br = {
    ab: {
      ...br0.ab
    },
    xp: {
      ...br0.xp
    },
    src: 'init_v1'
  };
  const next = {
    ...st,
    br: {
      ...st.br,
      [aid]: br
    },
    ev: {
      ...st.ev,
      [aid]: [...(st.ev[aid] || [])]
    }
  };
  const kind = AMGT_KINDS[choice] ? choice : '';
  next.ask = {
    ...st.ask,
    [aid]: {
      d: day,
      q: kind ? 'next' : ask.q,
      slot: ask.slot,
      a: choice,
      ...(kind ? {
        until: nowSlot + 9
      } : {})
    }
  };
  if (choice === 'rest' && !(typeof amgAdvise === 'function' && amgAdvise(aid, ask.slot, 'rest') !== false)) return false;
  amgtPushEv(next, aid, nowSlot, 'ask', `${ask.slot}|${choice}`);
  amgtBrGain(br, AMGT_BR_XP.ask, (k, v) => amgtPushEv(next, aid, nowSlot, 'breeder', `${k}|${v}`));
  amgtSave(next);
  return true;
};
const amgtRoomLine = (aid, now = Date.now()) => {
  if (!amgtOn() || !AMGT_STORE.loaded || !amgtOkAid(aid)) return null;
  const life = typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state ? ASSISTANT_LIFE_STORE.state.life : null;
  const here = life && typeof assistantLifeSlotAt === 'function' && life.abs === assistantLifeSlotAt(now).abs && ((life.groups || []).some(g => g && g.place === AMGT_PLACE && (g.ids || []).includes(aid)) || (life.solo || {})[aid] && life.solo[aid].place === AMGT_PLACE);
  if (here) return `いま${AMGT_PLACE_NAME}で修行中`;
  const st = AMGT_STORE.state;
  const day = amgtSlotDay(amgtSlotOf(now));
  const ask = st.ask[aid];
  const rows = typeof ASSISTANT_MASMON_STORE !== 'undefined' && typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid) : [];
  if (rows.length && !(ask && ask.d === day && ask.a)) return '修行の相談があるみたい';
  const n = Object.values(st.mons[aid] || {}).reduce((a, me) => a + (me.day.d === day ? me.day.n : 0), 0);
  return n ? `今日は${AMGT_PLACE_NAME}で${n}回修行した` : null;
};
const AMGT_ASK_TEXT = Object.freeze({
  next: n => `${n}、次はどの修行がいいかな?`,
  rest: n => `${n}、ちょっと疲れてるみたい。休ませた方がいいかな?`,
  learn: (n, tech) => `${n}、もうすぐ「${tech}」を覚えられそう! どの修行がいいと思う?`
});
const AMGT_OPT_TEXT = Object.freeze({
  rest: '休ませよう',
  more: 'もう少しがんばろう'
});
const AMGT_DIST = '零近中遠';
const useAmgtState = () => {
  const [st, setSt] = React.useState(AMGT_STORE.state);
  React.useEffect(() => {
    AMGT_STORE.subs.add(setSt);
    if (!AMGT_STORE.loaded) AMGT_STORE.load();
    return () => {
      AMGT_STORE.subs.delete(setSt);
    };
  }, []);
  return st;
};
const amgtEvText = (x, rowsByKey) => {
  const [a, b, c] = String(x.x || '').split('|');
  const nm = k => rowsByKey[k] && rowsByKey[k].nick || 'マスモン';
  if (x.t === 'shugyo') return AMGT_KINDS[b] ? `${nm(a)}が${AMGT_PLACE_NAME}で${AMGT_KINDS[b].act}をした` : '';
  if (x.t === 'rank') return `${nm(a)}の「${b}」が「${c}」になった`;
  if (x.t === 'learn') return `${nm(a)}が「${b}」を覚えた!`;
  if (x.t === 'breeder') return `ブリーダーの${(AMGT_BR.find(m => m[0] === a) || [])[1] || ''}が上がった`;
  if (x.t === 'ask') return '相談に答えてもらった';
  return '';
};
function AmgtBreederBars({
  who,
  st
}) {
  const ab = (st.br[who.id] || amgtInitBreeder(who.id)).ab;
  return React.createElement("div", {
    className: "mhm-card",
    "data-amgt-breeder": true
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, who.name, "のブリーダーの腕"), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5"
  }, AMGT_BR.map(([k, label]) => React.createElement("div", {
    key: k,
    className: "flex items-center gap-1.5 text-[10px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "w-[52px] shrink-0 whitespace-nowrap"
  }, label), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${ab[k]}%`,
      background: 'linear-gradient(90deg,#34d399,#22d3ee)'
    }
  })), React.createElement("b", {
    className: "w-[52px] shrink-0 text-right text-[9.5px] text-emerald-200",
    "data-amgt-br": k
  }, amgtBrRankOf(ab[k]))))));
}
function AmgtCard({
  who,
  t,
  e
}) {
  const st = useAmgtState();
  if (!amgtOn() || !who || !t) return null;
  const me = amgtEntryOf(who.id, t, st) || amgtInitMon(t.monster, e && e.lv, e && e.st);
  const nowSlot = amgtSlotOf();
  const day = amgtSlotDay(nowSlot);
  const rows = typeof ASSISTANT_MASMON_STORE !== 'undefined' && typeof assistantMasmonRowsOf === 'function' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, who.id) : [t];
  const growOf = r => typeof amgEntryOf === 'function' ? amgEntryOf(who.id, r) : null;
  const ask = amgtAskOf(who.id, rows, day, growOf, st);
  const rowsByKey = Object.fromEntries(rows.map(r => [amgtKeyOf(r), r]));
  const evs = (st.ev[who.id] || []).filter(x => amgtSlotDay(x.s) === day).map(x => amgtEvText(x, rowsByKey)).filter(Boolean).slice(-6);
  const techs = amgtTechsOf(t.monster);
  return React.createElement("div", {
    className: "mt-2 space-y-2",
    "data-amgt-card": true
  }, React.createElement("div", {
    className: "mhm-card"
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "⚔ 技と熟練(モンヒロバトルの修行で覚える・磨く)"), React.createElement("div", {
    className: "mt-1 grid items-center gap-x-1.5 gap-y-1",
    style: {
      gridTemplateColumns: 'max-content 40px minmax(24px,1fr) 34px'
    },
    "data-amgt-grid": true
  }, techs.map(x => {
    const has = me.learn.includes(x.id);
    return React.createElement("div", {
      key: x.id,
      style: {
        display: 'contents'
      },
      className: `text-[10.5px] font-bold ${has ? 'text-slate-100' : 'text-slate-500'}`,
      "data-amgt-tech": x.id
    }, React.createElement("span", {
      className: `whitespace-nowrap text-left leading-[16px] tracking-tight ${has ? x.kind === 'wise' ? 'text-sky-200' : 'text-rose-200' : ''}`,
      "data-amgt-tech-name": true
    }, has ? x.name : '???'), React.createElement("span", {
      className: "whitespace-nowrap text-center text-[9px] leading-[16px]"
    }, [0, 1, 2, 3].map(d => React.createElement("i", {
      key: d,
      className: `not-italic ${x.dist.includes(d) && has ? 'text-amber-300' : 'text-slate-600'}`
    }, AMGT_DIST[d]))), React.createElement("span", {
      className: "mhm-bar"
    }, React.createElement("i", {
      style: {
        width: `${has ? me.m[x.id] || 0 : 0}%`,
        background: 'linear-gradient(90deg,#fbbf24,#f472b6)'
      }
    })), React.createElement("b", {
      className: "whitespace-nowrap text-center text-[9.5px] leading-[16px] text-amber-200"
    }, has ? amgtRankOf(me.m[x.id] || 0) : 'まだ'));
  }), AMGT_SENSE.map(([k, label]) => React.createElement("div", {
    key: k,
    style: {
      display: 'contents'
    },
    className: "text-[10.5px] font-bold text-slate-200",
    "data-amgt-sense": k
  }, React.createElement("span", {
    className: "whitespace-nowrap text-left leading-[16px]",
    style: {
      gridColumn: 'span 2'
    }
  }, label), React.createElement("span", {
    className: "mhm-bar"
  }, React.createElement("i", {
    style: {
      width: `${me.m[k] || 0}%`,
      background: 'linear-gradient(90deg,#a78bfa,#f472b6)'
    }
  })), React.createElement("b", {
    className: "whitespace-nowrap text-center text-[9.5px] leading-[16px] text-amber-200"
  }, amgtRankOf(me.m[k] || 0)))))), ask && ask.slot === t.slot && React.createElement("div", {
    className: "mhm-card",
    "data-amgt-ask": ask.q
  }, React.createElement("p", {
    className: "text-[11px] font-bold text-pink-100"
  }, "💬 ", who.name, "「", AMGT_ASK_TEXT[ask.q](t.nick || 'マスモン', ask.tech), "」"), ask.answered ? React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-sky-200",
    "data-amgt-ask-done": true
  }, "あなたの答え: ", AMGT_KINDS[ask.answered] ? AMGT_KINDS[ask.answered].name : AMGT_OPT_TEXT[ask.answered]) : React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, ask.opts.map(o => React.createElement("button", {
    key: o,
    type: "button",
    className: "mhl-btn px-3 text-[11px]",
    onClick: () => amgtAnswer(who.id, ask, o, nowSlot),
    "data-amgt-ask-opt": o
  }, AMGT_KINDS[o] ? AMGT_KINDS[o].name : AMGT_OPT_TEXT[o])))), evs.length > 0 && React.createElement("div", {
    className: "mhm-card",
    "data-amgt-events": true
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "今日の出来事"), evs.map((s, i) => React.createElement("p", {
    key: i,
    className: "text-[10.5px] font-bold text-slate-100"
  }, "・", s))), React.createElement(AmgtBreederBars, {
    who: who,
    st: st
  }));
}
const ASSISTANT_LIFE_PLAN_KEY = 'mh_assistant_life_plan_v1';
const ASSISTANT_LIFE_PLAN_PLACES = Object.freeze(['cafe', 'plaza', 'garden', 'hill', 'studio', 'ranch', 'cardroom', 'library', 'battle', 'home', 'clinic']);
const ASSISTANT_LIFE_PLAN_FIRST_J = 2;
const ASSISTANT_LIFE_PLAN_TRUST = Object.freeze({
  base: 0.65,
  perLv: 0.01,
  max: 0.93
});
const assistantLifePlanOn = () => {
  try {
    return typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifePlan === true;
  } catch (_) {
    return false;
  }
};
const assistantLifePlanOkId = id => typeof id === 'string' && typeof ASSISTANT_LIFE_PREFS !== 'undefined' && !!ASSISTANT_LIFE_PREFS[id];
const assistantLifePlanOkPlace = p => ASSISTANT_LIFE_PLAN_PLACES.includes(p);
const assistantLifePlanCanAsk = id => {
  if (!assistantLifePlanOkId(id)) return false;
  try {
    return typeof assistantPartnerOkNow !== 'function' || assistantPartnerOkNow(id) === true;
  } catch (_) {
    return false;
  }
};
const normalizeAssistantLifePlan = (raw, day) => {
  const out = {
    day: Number.isInteger(day) ? day : null,
    plan: {},
    result: {},
    went: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Number.isInteger(day) || raw.day !== day) return out;
  const inDay = k => {
    const a = Number(k);
    return Number.isInteger(a) && Math.floor(a / 12) === day;
  };
  if (raw.plan && typeof raw.plan === 'object' && !Array.isArray(raw.plan)) {
    for (const [k, m] of Object.entries(raw.plan)) {
      if (!inDay(k) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
      const row = {};
      for (const [id, p] of Object.entries(m)) if (assistantLifePlanOkId(id) && assistantLifePlanOkPlace(p)) row[id] = p;
      if (Object.keys(row).length) out.plan[String(Number(k))] = row;
    }
  }
  if (raw.result && typeof raw.result === 'object' && !Array.isArray(raw.result)) {
    for (const [k, m] of Object.entries(raw.result)) {
      if (!inDay(k) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
      const row = {};
      for (const [id, r] of Object.entries(m)) if (assistantLifePlanOkId(id) && (r === 'ok' || r === 'no')) row[id] = r;
      if (Object.keys(row).length) out.result[String(Number(k))] = row;
    }
  }
  if (raw.went && typeof raw.went === 'object' && !Array.isArray(raw.went)) {
    for (const [k, m] of Object.entries(raw.went)) {
      if (!inDay(k) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
      const row = {};
      for (const [id, p] of Object.entries(m)) if (assistantLifePlanOkId(id) && typeof ASSISTANT_LIFE_PLACES !== 'undefined' && ASSISTANT_LIFE_PLACES[p]) row[id] = p;
      if (Object.keys(row).length) out.went[String(Number(k))] = row;
    }
  }
  return out;
};
const assistantLifePlanTrust = lv => {
  const L = Number.isFinite(lv) ? Math.max(1, Math.floor(lv)) : 1;
  return Math.min(ASSISTANT_LIFE_PLAN_TRUST.max, ASSISTANT_LIFE_PLAN_TRUST.base + (L - 1) * ASSISTANT_LIFE_PLAN_TRUST.perLv);
};
const assistantLifePlanTrustOf = (id, abs) => {
  const lv = typeof assistantLifePlanLvOf === 'function' ? assistantLifePlanLvOf(id) : 1;
  const adj = typeof assistantLifeBodyTrustAdj === 'function' ? assistantLifeBodyTrustAdj(id, abs) : 0;
  return Math.max(0, Math.min(1, assistantLifePlanTrust(lv) + (Number.isFinite(adj) ? adj : 0)));
};
const ASSISTANT_LIFE_PLAN_EASE = Object.freeze([Object.freeze({
  min: 0.85,
  mark: '◎',
  label: '聞いてくれそう'
}), Object.freeze({
  min: 0.65,
  mark: '○',
  label: 'たぶん聞いてくれる'
}), Object.freeze({
  min: 0,
  mark: '△',
  label: '断られるかも'
})]);
const assistantLifePlanEaseOfP = p => {
  const q = Number.isFinite(p) ? p : 0;
  return ASSISTANT_LIFE_PLAN_EASE.find(x => q >= x.min) || ASSISTANT_LIFE_PLAN_EASE[ASSISTANT_LIFE_PLAN_EASE.length - 1];
};
const assistantLifePlanEaseOf = (id, abs) => {
  const p = assistantLifePlanTrustOf(id, abs);
  return {
    p,
    ...assistantLifePlanEaseOfP(p)
  };
};
const assistantLifePlanLvOf = id => {
  try {
    const p = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
    return Number.isFinite(p) && typeof assistantBondLevelOf === 'function' ? assistantBondLevelOf(p) : 1;
  } catch (_) {
    return 1;
  }
};
const assistantLifePlanApply = (decided, want, trust = {}, salt = '') => {
  if (!decided || !want || typeof want !== 'object') return {
    life: decided,
    result: {}
  };
  const abs = decided.abs;
  const all = new Set([...(decided.groups || []).flatMap(g => g.ids), ...Object.keys(decided.solo || {})]);
  const result = {};
  const yes = {};
  for (const id of Object.keys(want).sort()) {
    const place = want[id];
    if (!all.has(id) || !assistantLifePlanOkPlace(place)) continue;
    const r = assistantLifeRng(`${salt}|plan|${abs}|${id}`)();
    const p = Number.isFinite(trust[id]) ? trust[id] : ASSISTANT_LIFE_PLAN_TRUST.base;
    if (r < p) {
      result[id] = 'ok';
      yes[id] = place;
    } else result[id] = 'no';
  }
  const ids = Object.keys(yes);
  if (!ids.length) return {
    life: decided,
    result
  };
  const where = id => {
    const g = (decided.groups || []).find(x => x.ids.includes(id));
    return g ? g.place : (decided.solo[id] || {}).place;
  };
  const moved = ids.filter(id => where(id) !== yes[id]);
  if (!moved.length) return {
    life: decided,
    result
  };
  const mv = new Set(moved);
  const solo = {
    ...decided.solo
  };
  const groups = [];
  for (const g of decided.groups || []) {
    const left = g.ids.filter(id => !mv.has(id));
    if (left.length === g.ids.length) {
      groups.push(g);
      continue;
    }
    if (left.length >= 2 && !(g.place === 'home' && left.length < 3)) groups.push({
      ...g,
      ids: left
    });else for (const id of left) solo[id] = {
      doing: g.doing,
      place: g.place,
      reason: 'mypace'
    };
  }
  for (const id of moved) delete solo[id];
  const doingAt = (id, place, groupOnly) => {
    const pw = ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].w || {};
    const w = {};
    for (const [d, def] of Object.entries(ASSISTANT_LIFE_DOINGS)) if (def.places.includes(place) && (!groupOnly || def.group) && d !== 'sleep') w[d] = (pw[d] || 0) + 0.2;
    return assistantLifePickWeighted(w, assistantLifeRng(`${salt}|plan-do|${abs}|${id}|${place}`));
  };
  const byPlace = {};
  for (const id of moved.sort()) (byPlace[yes[id]] = byPlace[yes[id]] || []).push(id);
  for (const [place, list] of Object.entries(byPlace)) {
    const gd = list.length >= 2 && !(place === 'home' && list.length < 3) ? doingAt(list[0], place, true) : null;
    if (gd) {
      groups.push({
        ids: [...list].sort(),
        doing: gd,
        place
      });
      continue;
    }
    for (const id of list) solo[id] = {
      doing: doingAt(id, place, false) || 'idle',
      place,
      reason: 'mypace'
    };
  }
  const lonely = (decided.lonely || []).filter(id => solo[id] && solo[id].reason === 'lonely');
  const moods = {
    ...decided.moods
  };
  for (const id of moved) if (moods[id] === 'lonely' || moods[id] === 'sleepy') moods[id] = 'happy';
  return {
    life: {
      ...decided,
      groups,
      solo,
      lonely,
      moods
    },
    result
  };
};
const ASSISTANT_LIFE_PLAN_STORE = {
  state: {
    loaded: false,
    data: normalizeAssistantLifePlan(null, null),
    open: null
  },
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (_) {}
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
      let raw = null;
      try {
        raw = await storeGet(ASSISTANT_LIFE_PLAN_KEY, null, false);
      } catch (_) {
        raw = null;
      }
      const day = Math.floor(assistantLifeSlotAt().abs / 12);
      this.set({
        loaded: true,
        data: normalizeAssistantLifePlan(raw, day)
      });
      return this.state;
    })();
    return this.loading;
  }
};
const assistantLifePlanToday = (now = Date.now()) => {
  const st = ASSISTANT_LIFE_PLAN_STORE.state;
  const day = Math.floor(assistantLifeSlotAt(now).abs / 12);
  return st.data && st.data.day === day ? st.data : normalizeAssistantLifePlan(null, day);
};
const assistantLifePlanSave = data => {
  ASSISTANT_LIFE_PLAN_STORE.set({
    data
  });
  try {
    storeSet(ASSISTANT_LIFE_PLAN_KEY, data, false);
  } catch (_) {}
};
const assistantLifePlanSet = (abs, id, place, now = Date.now()) => {
  if (!assistantLifePlanOn() || !Number.isInteger(abs) || !assistantLifePlanCanAsk(id)) return false;
  const cur = assistantLifeSlotAt(now).abs;
  if (abs <= cur || Math.floor(abs / 12) !== Math.floor(cur / 12) || abs % 12 < ASSISTANT_LIFE_PLAN_FIRST_J) return false;
  if (place != null && !assistantLifePlanOkPlace(place)) return false;
  const d = assistantLifePlanToday(now);
  const row = {
    ...(d.plan[String(abs)] || {})
  };
  if (place == null) delete row[id];else row[id] = place;
  const plan = {
    ...d.plan
  };
  if (Object.keys(row).length) plan[String(abs)] = row;else delete plan[String(abs)];
  assistantLifePlanSave({
    ...d,
    plan
  });
  return true;
};
const assistantLifePlanClearWho = (id, now = Date.now()) => {
  if (!assistantLifePlanOn()) return false;
  const d = assistantLifePlanToday(now);
  const cur = assistantLifeSlotAt(now).abs;
  const plan = {};
  for (const [k, m] of Object.entries(d.plan)) {
    const row = {
      ...m
    };
    if (Number(k) > cur) delete row[id];
    if (Object.keys(row).length) plan[k] = row;
  }
  assistantLifePlanSave({
    ...d,
    plan
  });
  return true;
};
const assistantLifePlanSlotsLeft = (now = Date.now()) => {
  const cur = assistantLifeSlotAt(now).abs;
  const day = Math.floor(cur / 12);
  const out = [];
  for (let j = Math.max(ASSISTANT_LIFE_PLAN_FIRST_J, cur % 12 + 1); j < 12; j++) out.push(day * 12 + j);
  return out;
};
const assistantLifePlanOnDecide = (decided, salt = '') => {
  try {
    if (!assistantLifePlanOn() || !ASSISTANT_LIFE_PLAN_STORE.state.loaded || !decided) return decided;
    const d = ASSISTANT_LIFE_PLAN_STORE.state.data;
    if (!d || d.day !== Math.floor(decided.abs / 12)) return decided;
    const want0 = d.plan[String(decided.abs)] || {};
    const want = {};
    for (const [id, p] of Object.entries(want0)) if (assistantLifePlanCanAsk(id)) want[id] = p;
    if (!want || !Object.keys(want).length || d.result[String(decided.abs)] && Object.keys(d.result[String(decided.abs)]).length) return decided;
    const trust = {};
    for (const id of Object.keys(want)) trust[id] = assistantLifePlanTrustOf(id, decided.abs);
    const r = assistantLifePlanApply(decided, want, trust, salt);
    const went = {};
    for (const [id, v] of Object.entries(r.result)) if (v === 'no') {
      const g = (r.life.groups || []).find(x => x.ids.includes(id));
      const pl = g ? g.place : (r.life.solo[id] || {}).place;
      if (pl) went[id] = pl;
    }
    assistantLifePlanSave({
      ...d,
      result: {
        ...d.result,
        [String(decided.abs)]: r.result
      },
      went: {
        ...(d.went || {}),
        [String(decided.abs)]: went
      }
    });
    return r.life;
  } catch (_) {
    return decided;
  }
};
const assistantLifePlanResultOf = (abs, id) => {
  const d = ASSISTANT_LIFE_PLAN_STORE.state.data;
  const m = d && d.result[String(abs)];
  return m && m[id] ? m[id] : null;
};
const assistantLifePlanOf = (abs, id) => {
  const d = ASSISTANT_LIFE_PLAN_STORE.state.data;
  const m = d && d.plan[String(abs)];
  return m && m[id] ? m[id] : null;
};
const assistantLifePlanLineOf = (abs, id) => {
  const r = assistantLifePlanResultOf(abs, id);
  if (!r) return null;
  const L = typeof ASSISTANT_LIFE_PLAN_LINES !== 'undefined' && ASSISTANT_LIFE_PLAN_LINES[id] ? ASSISTANT_LIFE_PLAN_LINES[id][r] : null;
  if (!Array.isArray(L) || !L.length) return null;
  const d = ASSISTANT_LIFE_PLAN_STORE.state.data;
  const want = assistantLifePlanOf(abs, id);
  const went = d && d.went && d.went[String(abs)] ? d.went[String(abs)][id] : null;
  const place = r === 'ok' ? want : went || want;
  const pick = L[assistantLifeHash(`plan-line|${abs}|${id}`) % L.length];
  let call = 'あなた';
  try {
    if (typeof assistantPeerPlayerCall === 'function') call = assistantPeerPlayerCall(id);
  } catch (_) {}
  return {
    e: pick.e,
    text: pick.t.replace(/\{place\}/g, place ? ASSISTANT_LIFE_PLACES[place] : 'いつもの場所').replace(/\{want\}/g, want ? ASSISTANT_LIFE_PLACES[want] : '').replace(/\{c\}/g, call)
  };
};
const assistantLifePlanOpen = (opt = {}) => {
  if (!assistantLifePlanOn()) return false;
  void ASSISTANT_LIFE_PLAN_STORE.load().then(() => ASSISTANT_LIFE_PLAN_STORE.set({
    open: {
      who: opt.who || null,
      place: opt.place || null
    }
  }));
  return true;
};
const assistantLifePlanClose = () => ASSISTANT_LIFE_PLAN_STORE.set({
  open: null
});
const assistantLifePlanRowInfo = id => {
  if (!assistantLifePlanOn() || !assistantLifePlanCanAsk(id)) return null;
  const left = assistantLifePlanSlotsLeft();
  if (!left.length) return null;
  const next = left[0];
  const p = assistantLifePlanOf(next, id);
  const h = assistantLifeSlotOfAbs(next).from;
  return {
    next,
    hour: h,
    sub: `${h}時から: ${p ? assistantLifePlaceLabel(p) : 'おまかせ'}`
  };
};
const assistantLifePlanFreeCount = ids => {
  if (!assistantLifePlanOn()) return 0;
  const left = assistantLifePlanSlotsLeft();
  let n = 0;
  for (const abs of left) if ((ids || []).filter(assistantLifePlanCanAsk).some(id => !assistantLifePlanOf(abs, id))) n++;
  return n;
};
const assistantLifePlanUse = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_PLAN_STORE.state);
  React.useEffect(() => {
    const fn = s => setSt(s);
    ASSISTANT_LIFE_PLAN_STORE.listeners.add(fn);
    void ASSISTANT_LIFE_PLAN_STORE.load();
    return () => {
      ASSISTANT_LIFE_PLAN_STORE.listeners.delete(fn);
    };
  }, []);
  return st;
};
const ASSISTANT_LIFE_PLAN_ICON = Object.freeze({
  cafe: '🍰',
  plaza: '⛲',
  garden: '🌷',
  hill: '🌄',
  studio: '🎵',
  ranch: '🐾',
  cardroom: '🃏',
  library: '📚',
  battle: '⚔',
  home: '🏡',
  clinic: '🏥'
});
const assistantLifePlanPerk = place => {
  if (place === 'battle') return 'マスモンが修行する';
  return typeof assistantLifePlacePerkTail === 'function' ? assistantLifePlacePerkTail(place) : '';
};
const assistantLifePlanName = id => {
  try {
    return typeof assistantLifeName === 'function' ? assistantLifeName(id) : id;
  } catch (_) {
    return id;
  }
};
function AssistantLifePlanPicker({
  id,
  abs,
  onDone
}) {
  const fav = ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].fav;
  const cur = assistantLifePlanOf(abs, id);
  const places = typeof assistantLifeBodyPlaces === 'function' ? assistantLifeBodyPlaces(ASSISTANT_LIFE_PLAN_PLACES) : ASSISTANT_LIFE_PLAN_PLACES.filter(p => p !== 'clinic');
  const list = [...places].sort((a, b) => (assistantLifePlanPerk(b) ? 1 : 0) - (assistantLifePlanPerk(a) ? 1 : 0));
  const h = assistantLifeSlotOfAbs(abs).from;
  return React.createElement("div", {
    className: "mt-1 rounded-xl border border-sky-300/60 bg-slate-900/95 p-1.5",
    "data-assistant-life-plan-picker": abs
  }, React.createElement("p", {
    className: "px-1 text-[11.5px] font-black text-sky-200"
  }, assistantLifePlanName(id), "に ", h, "〜", (h + 2) % 24, "時 に行ってもらう場所"), typeof assistantLifeBodyCondOf === 'function' && assistantLifeBodyCondOf(id) && React.createElement("p", {
    className: "px-1 text-[11px] font-bold text-rose-200",
    "data-assistant-life-plan-cond-note": id
  }, ASSISTANT_LIFE_BODY_COND_NAME[assistantLifeBodyCondOf(id).k], "のあいだは、家と🏥病院だけ選べます"), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-1"
  }, list.map(p => React.createElement("button", {
    key: p,
    type: "button",
    "data-assistant-life-plan-place": p,
    disabled: typeof assistantLifeBodyCanGo === 'function' && !assistantLifeBodyCanGo(id, p),
    onClick: () => {
      assistantLifePlanSet(abs, id, p);
      onDone && onDone();
    },
    className: `min-h-[44px] rounded-xl px-1.5 text-left text-[12px] font-black leading-tight ${cur === p ? 'bg-sky-600 text-white' : 'bg-white/10 text-white'} active:scale-95 disabled:opacity-35`
  }, ASSISTANT_LIFE_PLAN_ICON[p], " ", typeof assistantLifeBodyLabel === 'function' && assistantLifeBodyLabel(p) ? React.createElement(React.Fragment, null, assistantLifeBodyLabel(p)[0]) : typeof assistantLifePlaceShow === 'function' ? assistantLifePlaceShow(p) : ASSISTANT_LIFE_PLACES[p], p === fav ? typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn() ? ' ♥ 好きな場所' : ' ♥' : '', assistantLifePlanPerk(p) && React.createElement("span", {
    className: "block text-[10px] font-bold text-amber-200"
  }, "得: ", assistantLifePlanPerk(p)), typeof AssistantLifeBodyPlaceStat === 'function' && React.createElement(AssistantLifeBodyPlaceStat, {
    place: p,
    abs: abs
  }))), React.createElement("button", {
    type: "button",
    "data-assistant-life-plan-place": "auto",
    onClick: () => {
      assistantLifePlanSet(abs, id, null);
      onDone && onDone();
    },
    className: "col-span-2 min-h-[44px] rounded-xl bg-white/5 text-[12px] font-black text-slate-200 active:scale-95"
  }, "おまかせに戻す")));
}
function AssistantLifePlanWho({
  id,
  cur
}) {
  const [pick, setPick] = React.useState(null);
  const day = Math.floor(cur / 12);
  const rows = [];
  for (let j = ASSISTANT_LIFE_PLAN_FIRST_J; j < 12; j++) {
    const abs = day * 12 + j;
    const s = assistantLifeSlotOfAbs(abs);
    const p = assistantLifePlanOf(abs, id);
    const r = assistantLifePlanResultOf(abs, id);
    const past = abs < cur,
      now = abs === cur;
    let body;
    if (past || now) body = React.createElement("span", {
      className: "min-w-0 flex-1 text-[12.5px] font-bold"
    }, p ? `📍 ${assistantLifePlaceLabel(p)}` : React.createElement("span", {
      className: "text-slate-400"
    }, "おまかせ"), (() => {
      const bw = r && typeof assistantLifeBodyWhyOf === 'function' ? assistantLifeBodyWhyOf(abs, id) : null;
      if (bw && bw.why !== 'rest') return React.createElement("span", {
        className: "ml-1 inline-block whitespace-nowrap rounded-full bg-rose-800 px-1.5 text-[10px] text-rose-100",
        "data-assistant-life-plan-body-why": `${id}@${abs}`
      }, bw.why === 'skip' ? '😪 疲れてサボり、家へ' : `🤒 具合が悪くて${assistantLifePlaceLabel(bw.place) || '家'}へ`);
      return React.createElement(React.Fragment, null, r === 'ok' && React.createElement("span", {
        className: "ml-1 rounded-full bg-emerald-800 px-1.5 text-[10px] text-emerald-100"
      }, "✓ お願いどおり"), r === 'no' && React.createElement("span", {
        className: "ml-1 rounded-full bg-violet-800 px-1.5 text-[10px] text-violet-100"
      }, "🌀 気分で別の場所へ"));
    })(), now && React.createElement("span", {
      className: "block text-[10.5px] text-emerald-300"
    }, "いまの時間"), (() => {
      const bw = typeof assistantLifeBodyWhyOf === 'function' ? assistantLifeBodyWhyOf(abs, id) : null;
      const ln = bw && bw.why !== 'rest' ? null : assistantLifePlanLineOf(abs, id);
      return ln ? React.createElement("span", {
        className: "block text-[11px] text-pink-100",
        "data-assistant-life-plan-line": `${id}@${abs}`,
        style: {
          wordBreak: 'auto-phrase'
        }
      }, assistantLifePlanName(id), "「", ln.text, "」") : null;
    })());else body = React.createElement("span", {
      className: "min-w-0 flex-1 text-[12.5px] font-bold"
    }, p ? React.createElement(React.Fragment, null, "📍 ", ASSISTANT_LIFE_PLAN_ICON[p], " ", assistantLifePlaceLabel(p), assistantLifePlanPerk(p) && React.createElement("span", {
      className: "block text-[10.5px] text-emerald-300"
    }, assistantLifePlanPerk(p))) : React.createElement("span", {
      className: "text-slate-400"
    }, "おまかせ", React.createElement("span", {
      className: "block text-[10.5px]"
    }, assistantLifePlanName(id), "が自分で決める")));
    rows.push(React.createElement("div", {
      key: abs,
      "data-assistant-life-plan-row": abs,
      className: `rounded-xl border px-1.5 py-1 ${now ? 'border-amber-300 bg-amber-900/50' : 'border-white/15 bg-white/5'} ${past ? 'opacity-50' : ''}`
    }, React.createElement("div", {
      className: "flex min-h-[40px] items-center gap-1.5"
    }, React.createElement("span", {
      className: "w-[62px] shrink-0 text-[11px] font-black leading-tight text-sky-200"
    }, s.from, "〜", (s.from + 2) % 24, "時", React.createElement("span", {
      className: "block text-[10px] text-slate-400"
    }, s.label)), body, !past && !now && React.createElement("button", {
      type: "button",
      "data-assistant-life-plan-edit": abs,
      onClick: () => setPick(pick === abs ? null : abs),
      className: `min-h-[44px] shrink-0 rounded-xl px-2 text-[11.5px] font-black active:scale-95 ${p ? 'bg-white/15 text-slate-100' : 'bg-amber-400 text-slate-900'}`
    }, p ? '変える' : '📍 決める')), pick === abs && React.createElement(AssistantLifePlanPicker, {
      id: id,
      abs: abs,
      onDone: () => setPick(null)
    })));
  }
  return React.createElement("div", {
    className: "flex flex-col gap-1",
    "data-assistant-life-plan-who": id
  }, typeof AssistantLifeBodyPanel === 'function' && React.createElement(AssistantLifeBodyPanel, {
    key: id,
    id: id,
    cur: cur
  }), rows);
}
function AssistantLifePlanTable({
  ids,
  cur,
  onCell,
  onWho = null
}) {
  const left = assistantLifePlanSlotsLeft();
  const [page, setPage] = React.useState(0);
  const cols = left.slice(page * 4, page * 4 + 4);
  if (!cols.length) return React.createElement("p", {
    className: "p-2 text-[12px] font-bold text-slate-300"
  }, "今日の移動はもうありません。明日の朝からまた決められます。");
  return React.createElement("div", {
    "data-assistant-life-plan-table": true
  }, React.createElement("table", {
    className: "w-full table-fixed border-separate",
    style: {
      borderSpacing: 2
    }
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    className: "w-[74px]"
  }), cols.map(a => {
    const s = assistantLifeSlotOfAbs(a);
    return React.createElement("th", {
      key: a,
      className: "text-[10.5px] font-black text-sky-200"
    }, s.from, "〜", (s.from + 2) % 24, "時 ", React.createElement("span", {
      className: "text-slate-400"
    }, s.label));
  }))), React.createElement("tbody", null, ids.map(id => React.createElement("tr", {
    key: id
  }, React.createElement("td", {
    className: "p-0"
  }, (() => {
    const bd = typeof assistantLifeBodyBadge === 'function' ? assistantLifeBodyBadge(id) : '';
    return onWho && typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn() ? React.createElement("button", {
      type: "button",
      "data-assistant-life-plan-who-open": id,
      "aria-label": `${assistantLifePlanName(id)}の疲れ・ストレスと予定`,
      onClick: () => onWho(id),
      className: "h-[40px] w-full truncate rounded-lg bg-white/10 px-1 text-left text-[11.5px] font-black text-white active:scale-95"
    }, bd, assistantLifePlanName(id), " ", React.createElement("span", {
      className: "text-[10px] text-sky-200"
    }, "▶")) : React.createElement("span", {
      className: "block truncate text-[11.5px] font-black text-white"
    }, assistantLifePlanName(id));
  })()), cols.map(a => {
    const p = assistantLifePlanOf(a, id);
    return React.createElement("td", {
      key: a,
      className: "p-0"
    }, React.createElement("button", {
      type: "button",
      "data-assistant-life-plan-cell": `${id}@${a}`,
      onClick: () => onCell(id, a),
      className: `h-[40px] w-full truncate rounded-lg border text-[11px] font-black ${p ? 'border-sky-300 bg-blue-900 text-white' : 'border-white/15 bg-white/5 text-slate-400'}`
    }, p ? `📍${assistantLifePlaceLabel(p)}` : 'おまかせ'));
  }))))), left.length > 4 && React.createElement("div", {
    className: "mt-1 flex justify-end gap-1"
  }, React.createElement("button", {
    type: "button",
    disabled: page === 0,
    onClick: () => setPage(page - 1),
    className: "min-h-[44px] rounded-xl bg-white/10 px-3 text-[12px] font-black text-white disabled:opacity-40"
  }, "◀ 前の回"), React.createElement("button", {
    type: "button",
    disabled: (page + 1) * 4 >= left.length,
    onClick: () => setPage(page + 1),
    className: "min-h-[44px] rounded-xl bg-white/10 px-3 text-[12px] font-black text-white disabled:opacity-40"
  }, "次の回 ▶")));
}
function AssistantLifePlanPlace({
  place,
  ids,
  cur
}) {
  const next = assistantLifePlanSlotsLeft()[0];
  if (!Number.isInteger(next)) return React.createElement("p", {
    className: "p-2 text-[12px] font-bold text-slate-300"
  }, "今日の移動はもうありません。");
  const h = assistantLifeSlotOfAbs(next).from;
  return React.createElement("div", {
    "data-assistant-life-plan-for-place": place
  }, React.createElement("p", {
    className: "px-1 text-[12px] font-black text-sky-200"
  }, h, "時からの回に、", ASSISTANT_LIFE_PLAN_ICON[place], " ", assistantLifePlaceLabel(place), "へ来てもらう助手"), React.createElement("div", {
    className: "mt-1 flex flex-col gap-1"
  }, ids.map(id => {
    const on = assistantLifePlanOf(next, id) === place;
    return React.createElement("button", {
      key: id,
      type: "button",
      "data-assistant-life-plan-ask": id,
      onClick: () => assistantLifePlanSet(next, id, on ? null : place),
      className: `flex min-h-[44px] items-center justify-between rounded-xl px-2 text-[12.5px] font-black ${on ? 'bg-sky-600 text-white' : 'bg-white/10 text-white'} active:scale-95`
    }, React.createElement("span", null, assistantLifePlanName(id)), React.createElement("span", {
      className: "text-[11px]"
    }, on ? '📍 お願いした(もう1度押すと取り消し)' : '📍 来てもらう'));
  })));
}
function AssistantLifePlanHost({
  ids = [],
  land = false
}) {
  const st = assistantLifePlanUse();
  const [who, setWho] = React.useState(null);
  const [cell, setCell] = React.useState(null);
  const open = st.open;
  React.useEffect(() => {
    if (open) {
      setWho(open.who || (land ? null : ids[0] || null));
      setCell(null);
    }
  }, [open, land]);
  if (!assistantLifePlanOn() || !open) return null;
  const cur = assistantLifeSlotAt().abs;
  const list = (ids || []).filter(assistantLifePlanCanAsk);
  const lv = who ? assistantLifePlanLvOf(who) : null;
  return React.createElement("div", {
    className: "absolute inset-0 grid place-items-center bg-[#0b1020]/95 p-2",
    style: {
      zIndex: 60
    },
    "data-assistant-life-plan": true,
    onClick: e => {
      if (e.target === e.currentTarget) assistantLifePlanClose();
    }
  }, React.createElement("div", {
    className: "flex max-h-full w-full flex-col overflow-hidden rounded-2xl border-2 border-amber-300 bg-slate-950 p-2 text-white",
    style: {
      maxWidth: land ? 820 : 460
    }
  }, React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("p", {
    className: "text-[15px] font-black text-amber-200"
  }, "📅 今日の予定表"), React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    "data-assistant-life-plan-close": true,
    onClick: assistantLifePlanClose,
    className: "order-last ml-auto min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95"
  }, "✕"), land && React.createElement("p", {
    className: "min-w-0 flex-1 truncate text-[11px] font-bold text-slate-300"
  }, typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn() ? 'マスを押すと行き先・名前を押すと疲れ・ストレス' : 'マスを押して、助手に行き先をお願いできます'), React.createElement("span", {
    className: "ml-auto w-2"
  })), !land && React.createElement("p", {
    className: "px-0.5 pb-1 text-[11.5px] font-bold leading-snug text-slate-300"
  }, "次の移動で、助手に行き先をお願いできます。たいてい聞いてくれますが、気分で別の場所へ行くこともあります。"), React.createElement("div", {
    className: "min-h-0 overflow-y-auto"
  }, open.place ? React.createElement(AssistantLifePlanPlace, {
    place: open.place,
    ids: list,
    cur: cur
  }) : land && !who ? cell ? React.createElement(AssistantLifePlanPicker, {
    id: cell.id,
    abs: cell.abs,
    onDone: () => setCell(null)
  }) : React.createElement(AssistantLifePlanTable, {
    ids: list,
    cur: cur,
    onCell: (id, abs) => setCell({
      id,
      abs
    }),
    onWho: setWho
  }) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mb-1 flex gap-1 overflow-x-auto",
    "data-assistant-life-plan-tabs": true
  }, list.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "data-assistant-life-plan-tab": id,
    onClick: () => setWho(id),
    className: `min-h-[44px] shrink-0 rounded-xl border-2 px-2 text-[11.5px] font-black ${who === id ? 'border-pink-300 bg-pink-900/70' : 'border-transparent bg-white/10'}`
  }, assistantLifePlanName(id)))), land && who && React.createElement("button", {
    type: "button",
    "data-assistant-life-plan-back": true,
    onClick: () => setWho(null),
    className: "mb-1 min-h-[44px] rounded-xl bg-white/10 px-3 text-[12px] font-black text-sky-100 active:scale-95"
  }, "◀ 8人の表へ"), who && React.createElement(AssistantLifePlanWho, {
    id: who,
    cur: cur
  }), who && React.createElement("button", {
    type: "button",
    "data-assistant-life-plan-clear": true,
    onClick: () => assistantLifePlanClearWho(who),
    className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-white/10 text-[12px] font-black text-slate-100"
  }, assistantLifePlanName(who), "を 全部おまかせに"), who && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-pink-200"
  }, "💗 仲良し度が高いほど、お願いを聞いてくれます(いま 約", Math.round(assistantLifePlanTrust(lv) * 100), "%)")))));
}
function AssistantLifePlanBand({
  ids = [],
  land = false,
  typed = false
}) {
  assistantLifePlanUse();
  if (!assistantLifePlanOn() || !assistantLifePlanSlotsLeft().length) return null;
  const n = assistantLifePlanFreeCount(ids);
  if (typed && typeof AluRow === 'function') return React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-typed-plan": true
  }, React.createElement(AluRow, {
    pic: "📅",
    text: "今日の予定表",
    note: n ? `あと${n}回の移動が「おまかせ」` : '今日の予定を組みました',
    action: React.createElement(AluBtn, {
      "data-assistant-life-plan-band": true,
      onClick: () => assistantLifePlanOpen({})
    }, "開く")
  }));
  return React.createElement("button", {
    type: "button",
    "data-assistant-life-plan-band": true,
    onClick: () => assistantLifePlanOpen({}),
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-dashed border-amber-300/80 bg-slate-950/85 px-2 text-left text-white`,
    style: {
      width: 'calc(100% - 24px)'
    }
  }, React.createElement("span", {
    className: "text-[13px] font-black text-amber-200"
  }, "📅 今日の予定表"), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[11px] font-bold text-slate-300"
  }, n ? `あと${n}回の移動が「おまかせ」` : '今日の予定を組みました'), React.createElement("span", {
    className: "shrink-0 rounded-xl bg-amber-400 px-2 py-1 text-[11.5px] font-black text-slate-900"
  }, "開く"));
}
const ASSISTANT_LIFE_BODY_KEY = 'mh_assistant_life_body_v1';
const ASSISTANT_LIFE_BODY_PLACE = Object.freeze({
  battle: {
    fat: 12,
    st: 5,
    hard: true
  },
  studio: {
    fat: 10,
    st: -5,
    hard: true
  },
  ranch: {
    fat: 10,
    st: 5,
    hard: true
  },
  plaza: {
    fat: 3,
    st: -8,
    hard: true
  },
  cardroom: {
    fat: 5,
    st: 3
  },
  library: {
    fat: 3,
    st: 3
  },
  cafe: {
    fat: -5,
    st: -15
  },
  garden: {
    fat: -5,
    st: -10
  },
  hill: {
    fat: -10,
    st: -10
  },
  home: {
    fat: -10,
    st: -5
  },
  clinic: {
    fat: -15,
    st: 0
  },
  temple: {
    fat: 0,
    st: -5
  },
  market: {
    fat: 3,
    st: -3
  }
});
const ASSISTANT_LIFE_BODY_SLEEP_FAT = -25;
const ASSISTANT_LIFE_BODY_FAV_ST = -5;
const ASSISTANT_LIFE_BODY_START = Object.freeze({
  fat: 20,
  st: 20
});
const ASSISTANT_LIFE_BODY_LINE = Object.freeze({
  fatWarn: 60,
  fatBad: 70,
  stWarn: 50,
  stBad: 60,
  sulky: 80
});
const ASSISTANT_LIFE_BODY_COND = Object.freeze({
  hurt: {
    light: {
      slots: 24,
      visits: 1
    },
    heavy: {
      slots: 48,
      visits: 2
    }
  },
  sick: {
    light: {
      slots: 36,
      visits: 2
    },
    heavy: {
      slots: 60,
      visits: 3
    }
  }
});
const ASSISTANT_LIFE_BODY_GAP = Object.freeze({
  fat: -8,
  st: -3,
  max: 84
});
const ASSISTANT_LIFE_BODY_REST = Object.freeze(['home', 'hill', 'cafe', 'garden', 'clinic']);
const ASSISTANT_LIFE_BODY_LOG_MAX = 36;
const ASSISTANT_LIFE_BODY_WHY = Object.freeze(['skip', 'cond', 'rest']);
const ASSISTANT_LIFE_BODY_LABEL = Object.freeze(Object.fromEntries(['studio', 'ranch', 'cardroom'].map(k => {
  const w = typeof ASSISTANT_LIFE_WORDS !== 'undefined' && ASSISTANT_LIFE_WORDS.places[k];
  return [k, w ? [w.show, w.line] : [ASSISTANT_LIFE_PLACES[k], ASSISTANT_LIFE_PLACES[k]]];
})));
const ASSISTANT_LIFE_BODY_PERK = Object.freeze({
  cafe: 'ストレスが大きく下がる・一緒の助手となかよく',
  plaza: 'ほかの助手と会いやすい・なかよく',
  garden: 'マスモンが遊んでストレスが下がる',
  hill: 'ごきげんに(次のお願いが通りやすい)',
  library: 'マスモンの技が少し伸びる',
  home: '疲れがいちばん取れる(寝ると たくさん)',
  clinic: 'けが・病気を治す(マスモンも)'
});
const ASSISTANT_LIFE_BODY_OUTING = Object.freeze(['cafe', 'plaza']);
const assistantLifeBodyOn = () => {
  try {
    return typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeBody === true;
  } catch (_) {
    return false;
  }
};
const assistantLifeBodyClamp = n => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const assistantLifeBodyOkId = id => typeof id === 'string' && typeof ASSISTANT_LIFE_PREFS !== 'undefined' && !!ASSISTANT_LIFE_PREFS[id];
const assistantLifeBodyFresh = () => ({
  fat: ASSISTANT_LIFE_BODY_START.fat,
  st: ASSISTANT_LIFE_BODY_START.st,
  cond: null
});
const normalizeAssistantLifeBodyCond = c => {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  if (!ASSISTANT_LIFE_BODY_COND[c.k] || !ASSISTANT_LIFE_BODY_COND[c.k][c.sev]) return null;
  const left = Number(c.left),
    visits = Number(c.visits);
  if (!Number.isInteger(left) || left <= 0 || !Number.isInteger(visits) || visits <= 0) return null;
  return {
    k: c.k,
    sev: c.sev,
    left: Math.min(left, 120),
    visits: Math.min(visits, 5)
  };
};
const normalizeAssistantLifeBody = raw => {
  const out = {
    v: 1,
    at: null,
    s: {},
    log: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (Number.isInteger(raw.at) && raw.at >= 0) out.at = raw.at;
  if (raw.s && typeof raw.s === 'object' && !Array.isArray(raw.s)) {
    for (const [id, e] of Object.entries(raw.s)) {
      if (!assistantLifeBodyOkId(id) || !e || typeof e !== 'object' || Array.isArray(e)) continue;
      const fat = typeof e.fat === 'number' ? e.fat : NaN,
        st = typeof e.st === 'number' ? e.st : NaN;
      out.s[id] = {
        fat: Number.isFinite(fat) ? assistantLifeBodyClamp(fat) : ASSISTANT_LIFE_BODY_START.fat,
        st: Number.isFinite(st) ? assistantLifeBodyClamp(st) : ASSISTANT_LIFE_BODY_START.st,
        cond: normalizeAssistantLifeBodyCond(e.cond)
      };
    }
  }
  if (raw.log && typeof raw.log === 'object' && !Array.isArray(raw.log)) {
    for (const [id, list] of Object.entries(raw.log)) {
      if (!assistantLifeBodyOkId(id) || !Array.isArray(list)) continue;
      const ok = list.filter(r => r && Number.isInteger(r.abs) && typeof r.place === 'string').map(r => ({
        abs: r.abs,
        place: r.place,
        ev: typeof r.ev === 'string' ? r.ev : '',
        ...(ASSISTANT_LIFE_BODY_WHY.includes(r.why) ? {
          why: r.why
        } : {})
      }));
      if (ok.length) out.log[id] = ok.slice(-ASSISTANT_LIFE_BODY_LOG_MAX);
    }
  }
  return out;
};
const assistantLifeBodyStepOne = (e0, place, doing, fav, rand) => {
  const e = {
    fat: e0.fat,
    st: e0.st,
    cond: e0.cond ? {
      ...e0.cond
    } : null
  };
  const P = ASSISTANT_LIFE_BODY_PLACE[place] || {
    fat: 0,
    st: 0
  };
  e.fat = assistantLifeBodyClamp(e.fat + (place === 'home' && doing === 'sleep' ? ASSISTANT_LIFE_BODY_SLEEP_FAT : P.fat));
  e.st = assistantLifeBodyClamp(e.st + P.st + (place === fav && place !== 'home' ? ASSISTANT_LIFE_BODY_FAV_ST : 0));
  let ev = '';
  if (e.cond) {
    e.cond.left -= 1;
    if (place === 'clinic') {
      e.cond.visits -= 1;
      ev = 'clinic';
    }
    if (e.cond.k === 'sick') e.st = assistantLifeBodyClamp(e.st - 5);
    if (e.cond.left <= 0 || e.cond.visits <= 0) {
      e.cond = null;
      ev = 'healed';
    }
    return {
      e,
      ev
    };
  }
  const L = ASSISTANT_LIFE_BODY_LINE;
  const r = rand();
  const pHurt = P.hard && e.fat >= L.fatBad ? Math.min(0.3, (e.fat - L.fatBad) * 0.015) : 0;
  const pSick = e.st >= L.stBad && place !== 'clinic' ? Math.min(0.3, (e.st - L.stBad) * 0.01) : 0;
  let k = null,
    over = 0;
  if (r < pHurt) {
    k = 'hurt';
    over = e.fat - L.fatBad;
  } else if (r < pHurt + pSick) {
    k = 'sick';
    over = e.st - L.stBad;
  }
  if (k) {
    const sev = rand() < Math.min(0.6, over * 0.03) ? 'heavy' : 'light';
    const c = ASSISTANT_LIFE_BODY_COND[k][sev];
    e.cond = {
      k,
      sev,
      left: c.slots,
      visits: c.visits
    };
    ev = k;
  }
  return {
    e,
    ev
  };
};
const assistantLifeBodyGapOne = (e0, n) => {
  const m = Math.max(0, Math.min(ASSISTANT_LIFE_BODY_GAP.max, Math.floor(n)));
  if (!m) return e0;
  const e = {
    fat: assistantLifeBodyClamp(e0.fat + ASSISTANT_LIFE_BODY_GAP.fat * m),
    st: assistantLifeBodyClamp(e0.st + ASSISTANT_LIFE_BODY_GAP.st * m),
    cond: e0.cond ? {
      ...e0.cond
    } : null
  };
  if (e.cond) {
    e.cond.left -= m;
    if (e.cond.left <= 0) e.cond = null;
  }
  return e;
};
const assistantLifeBodySkipChance = (e, place) => {
  if (!e || ASSISTANT_LIFE_BODY_REST.includes(place)) return 0;
  const L = ASSISTANT_LIFE_BODY_LINE;
  return Math.min(0.35, Math.max(0, e.fat - L.fatWarn) * 0.01 + Math.max(0, e.st - L.stWarn) * 0.01);
};
const assistantLifeBodyHurtChance = (fat, place) => {
  const P = ASSISTANT_LIFE_BODY_PLACE[place];
  return P && P.hard && fat >= ASSISTANT_LIFE_BODY_LINE.fatBad ? Math.min(0.3, (fat - ASSISTANT_LIFE_BODY_LINE.fatBad) * 0.015) : 0;
};
const assistantLifeBodySickChance = (st, place) => st >= ASSISTANT_LIFE_BODY_LINE.stBad && place !== 'clinic' ? Math.min(0.3, (st - ASSISTANT_LIFE_BODY_LINE.stBad) * 0.01) : 0;
const assistantLifeBodyPreview = (e, place, abs, fav) => {
  const s = typeof assistantLifeSlotOfAbs === 'function' ? assistantLifeSlotOfAbs(abs) : null;
  const sleep = place === 'home' && s && (s.id === 'late' || s.id === 'night');
  const P = ASSISTANT_LIFE_BODY_PLACE[place] || {
    fat: 0,
    st: 0
  };
  const fat = assistantLifeBodyClamp(e.fat + (sleep ? ASSISTANT_LIFE_BODY_SLEEP_FAT : P.fat));
  const st = assistantLifeBodyClamp(e.st + P.st + (place === fav && place !== 'home' ? ASSISTANT_LIFE_BODY_FAV_ST : 0));
  return {
    fat,
    st,
    skip: assistantLifeBodySkipChance(e, place),
    hurt: assistantLifeBodyHurtChance(fat, place),
    sick: assistantLifeBodySickChance(st, place)
  };
};
const ASSISTANT_LIFE_BODY_STORE = {
  state: {
    loaded: false,
    data: normalizeAssistantLifeBody(null)
  },
  listeners: new Set(),
  loading: null,
  set(patch) {
    this.state = {
      ...this.state,
      ...patch
    };
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (_) {}
    }
  },
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      let raw = null;
      try {
        raw = await storeGet(ASSISTANT_LIFE_BODY_KEY, null, false);
      } catch (_) {
        raw = null;
      }
      this.set({
        loaded: true,
        data: normalizeAssistantLifeBody(raw)
      });
      return this.state;
    })();
    return this.loading;
  }
};
const assistantLifeBodySave = data => {
  ASSISTANT_LIFE_BODY_STORE.set({
    data
  });
  try {
    storeSet(ASSISTANT_LIFE_BODY_KEY, data, false);
  } catch (_) {}
};
const assistantLifeBodyOf = id => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded || !assistantLifeBodyOkId(id)) return null;
  return ASSISTANT_LIFE_BODY_STORE.state.data.s[id] || assistantLifeBodyFresh();
};
const assistantLifeBodyCondOf = id => {
  const e = assistantLifeBodyOf(id);
  return e ? e.cond : null;
};
const assistantLifeBodyWhere = (life, id) => {
  const g = (life.groups || []).find(x => x.ids.includes(id));
  if (g) return {
    place: g.place,
    doing: g.doing
  };
  const s = (life.solo || {})[id];
  return s ? {
    place: s.place,
    doing: s.doing
  } : null;
};
const assistantLifeBodyOnDecide = (decided, salt = '') => {
  try {
    if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded || !decided || typeof assistantLifePlanApply !== 'function') return decided;
    const abs = decided.abs;
    const D = ASSISTANT_LIFE_BODY_STORE.state.data;
    const gap = Number.isInteger(D.at) && abs > D.at ? abs - D.at - 1 : 0;
    const ids = [...new Set([...(decided.groups || []).flatMap(g => g.ids), ...Object.keys(decided.solo || {})])].sort();
    const slot = assistantLifeSlotOfAbs(abs);
    const day = slot.id !== 'late' && slot.id !== 'night';
    const want = {};
    const why = {};
    for (const id of ids) {
      const e = assistantLifeBodyGapOne(D.s[id] || assistantLifeBodyFresh(), gap);
      const w = assistantLifeBodyWhere(decided, id);
      if (!w) continue;
      const asked = typeof assistantLifePlanResultOf === 'function' && assistantLifePlanResultOf(abs, id) === 'ok';
      const rand = assistantLifeRng(`${salt}|body-go|${abs}|${id}`);
      if (e.cond) {
        if (asked && w.place === 'clinic') continue;
        want[id] = day && rand() < 0.35 ? 'clinic' : 'home';
        why[id] = 'cond';
        continue;
      }
      if (rand() < assistantLifeBodySkipChance(e, w.place)) {
        want[id] = 'home';
        why[id] = 'skip';
        continue;
      }
      if (!asked) {
        const pf = e.fat >= 50 ? Math.min(0.95, 0.5 + (e.fat - 50) * 0.03) : 0;
        const ps = e.st >= 45 ? Math.min(0.95, 0.5 + (e.st - 45) * 0.03) : 0;
        if (ASSISTANT_LIFE_BODY_REST.includes(w.place)) {} else if (pf && rand() < pf) {
          want[id] = 'home';
          why[id] = 'rest';
        } else if (ps && rand() < ps) {
          want[id] = rand() < 0.5 ? 'cafe' : 'hill';
          why[id] = 'rest';
        }
      }
    }
    for (const id of Object.keys(want)) if (assistantLifeBodyWhere(decided, id).place === want[id]) {
      delete want[id];
      delete why[id];
    }
    ASSISTANT_LIFE_BODY_STORE.why = {
      abs,
      m: why
    };
    if (!Object.keys(want).length) return decided;
    const trust = {};
    for (const id of Object.keys(want)) trust[id] = 1;
    return assistantLifePlanApply(decided, want, trust, `${salt}|body`).life;
  } catch (_) {
    return decided;
  }
};
const assistantLifeBodyOnSlot = (life, slot) => {
  try {
    if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded || !life || !slot) return null;
    const D = ASSISTANT_LIFE_BODY_STORE.state.data;
    if (Number.isInteger(D.at) && D.at === slot.abs) return null;
    const gap = Number.isInteger(D.at) && D.at < slot.abs ? slot.abs - D.at - 1 : 0;
    const ids = [...new Set([...(life.groups || []).flatMap(g => g.ids), ...Object.keys(life.solo || {})])].filter(assistantLifeBodyOkId).sort();
    const s = {
      ...D.s
    };
    const log = {
      ...D.log
    };
    const evs = {};
    for (const id of ids) {
      const w = assistantLifeBodyWhere(life, id);
      if (!w) continue;
      const fav = ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].fav;
      const r = assistantLifeBodyStepOne(assistantLifeBodyGapOne(s[id] || assistantLifeBodyFresh(), gap), w.place, w.doing, fav, assistantLifeRng(`${life.salt || ''}|body|${slot.abs}|${id}`));
      s[id] = r.e;
      evs[id] = r.ev;
      const W = ASSISTANT_LIFE_BODY_STORE.why;
      const why = W && W.abs === slot.abs && W.m[id];
      log[id] = [...(log[id] || []), {
        abs: slot.abs,
        place: w.place,
        ev: r.ev,
        ...(why ? {
          why
        } : {})
      }].slice(-ASSISTANT_LIFE_BODY_LOG_MAX);
    }
    assistantLifeBodySave({
      v: 1,
      at: slot.abs,
      s,
      log
    });
    if (typeof assistantPeerGain === 'function') {
      for (const g of life.groups || []) {
        if (!ASSISTANT_LIFE_BODY_OUTING.includes(g.place)) continue;
        for (let i = 0; i < g.ids.length; i++) for (let j = i + 1; j < g.ids.length; j++) {
          try {
            void assistantPeerGain(g.ids[i], g.ids[j], 'outing');
          } catch (_) {}
        }
      }
    }
    return evs;
  } catch (_) {
    return null;
  }
};
const assistantLifeBodyTrustAdj = (id, abs) => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded) return 0;
  const e = assistantLifeBodyOf(id);
  if (!e) return 0;
  const last = (ASSISTANT_LIFE_BODY_STORE.state.data.log[id] || []).slice(-1)[0];
  let n = 0;
  if (last && last.place === 'hill' && last.abs === abs - 1) n += 0.1;
  if (e.st >= ASSISTANT_LIFE_BODY_LINE.sulky) n -= 0.3;
  return n;
};
const assistantLifePlaceSlotsOf = (aid, place) => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded) return [];
  return (ASSISTANT_LIFE_BODY_STORE.state.data.log[aid] || []).filter(r => r.place === place).map(r => r.abs);
};
const assistantLifeBodyWhyOf = (abs, id) => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded) return null;
  const r = (ASSISTANT_LIFE_BODY_STORE.state.data.log[id] || []).find(x => x.abs === abs);
  return r && r.why ? {
    why: r.why,
    place: r.place
  } : null;
};
const assistantLifeHospitalSlotsOf = aid => assistantLifePlaceSlotsOf(aid, 'clinic');
const assistantLifeHospitalCureSlotsOf = aid => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded) return [];
  return (ASSISTANT_LIFE_BODY_STORE.state.data.log[aid] || []).filter(r => r.place === 'clinic' && r.ev === 'cure').map(r => r.abs);
};
const ASSISTANT_LIFE_BODY_CURE_ITEM = 'life_cure';
const ASSISTANT_LIFE_BODY_CURE_HOOK = {
  have: 0,
  use: null,
  listeners: new Set(),
  set(patch) {
    Object.assign(this, patch);
    for (const fn of this.listeners) {
      try {
        fn(this.have);
      } catch (_) {}
    }
  }
};
const assistantLifeBodyCanCure = (id, abs) => {
  if (!assistantLifeBodyOn() || !ASSISTANT_LIFE_BODY_STORE.state.loaded || !assistantLifeBodyOkId(id) || !Number.isInteger(abs)) return false;
  const D = ASSISTANT_LIFE_BODY_STORE.state.data;
  const e = D.s[id];
  if (!e || !e.cond || D.at !== abs) return false;
  const last = (D.log[id] || []).slice(-1)[0];
  return !!last && last.abs === abs && last.place === 'clinic';
};
const assistantLifeBodyCure = (id, abs) => {
  if (!assistantLifeBodyCanCure(id, abs)) return false;
  const D = ASSISTANT_LIFE_BODY_STORE.state.data;
  const list = [...D.log[id]];
  list[list.length - 1] = {
    ...list[list.length - 1],
    ev: 'cure'
  };
  assistantLifeBodySave({
    ...D,
    s: {
      ...D.s,
      [id]: {
        ...D.s[id],
        cond: null
      }
    },
    log: {
      ...D.log,
      [id]: list
    }
  });
  return true;
};
const assistantLifeBodyCureUse = () => {
  const [have, setHave] = React.useState(ASSISTANT_LIFE_BODY_CURE_HOOK.have);
  React.useEffect(() => {
    const fn = n => setHave(n);
    ASSISTANT_LIFE_BODY_CURE_HOOK.listeners.add(fn);
    setHave(ASSISTANT_LIFE_BODY_CURE_HOOK.have);
    return () => {
      ASSISTANT_LIFE_BODY_CURE_HOOK.listeners.delete(fn);
    };
  }, []);
  return have;
};
function AssistantLifeBodyCure({
  id,
  cur,
  onCured
}) {
  const have = assistantLifeBodyCureUse();
  const [busy, setBusy] = React.useState(false);
  const can = assistantLifeBodyCanCure(id, cur);
  if (!can) return React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold leading-snug text-slate-300",
    "data-assistant-life-body-cure-hint": id
  }, "🏥 病院にいる回なら「特別な治療」(ビートP交換所)で、その場で治せます", have > 0 ? `(持っている ${have}枚)` : '');
  const use = ASSISTANT_LIFE_BODY_CURE_HOOK.use;
  return React.createElement("div", {
    className: "mt-1 rounded-lg border border-emerald-300/50 bg-emerald-950/60 p-1.5",
    "data-assistant-life-body-cure": id
  }, React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-emerald-100"
  }, "いま病院にいます。特別な治療を1枚使うと、重くてもその場で治ります(助手のマスモンも)"), React.createElement("button", {
    type: "button",
    disabled: busy || have <= 0 || typeof use !== 'function',
    "data-assistant-life-body-cure-use": id,
    onClick: async () => {
      setBusy(true);
      let ok = false;
      try {
        ok = await use(id, cur);
      } catch (_) {
        ok = false;
      }
      setBusy(false);
      if (ok && onCured) onCured();
    },
    className: "mt-1 min-h-[44px] w-full rounded-xl bg-emerald-500 px-2 text-[12.5px] font-black text-slate-950 active:scale-95 disabled:opacity-40"
  }, "🏥 特別な治療を使う(", have > 0 ? `持っている ${have}枚` : 'ビートP交換所 300P', ")"));
}
const assistantLifeBodyPerk = place => assistantLifeBodyOn() ? ASSISTANT_LIFE_BODY_PERK[place] || '' : '';
const assistantLifeBodyPlaces = list => assistantLifeBodyOn() ? [...list.filter(p => p !== 'clinic'), 'clinic'] : list.filter(p => p !== 'clinic');
const assistantLifeBodyLabel = place => assistantLifeBodyOn() && ASSISTANT_LIFE_BODY_LABEL[place] || null;
const assistantLifeBodyCanGo = (id, place) => {
  const c = assistantLifeBodyCondOf(id);
  return !c || place === 'home' || place === 'clinic';
};
const assistantLifeBodyUse = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_BODY_STORE.state);
  React.useEffect(() => {
    const fn = s => setSt(s);
    ASSISTANT_LIFE_BODY_STORE.listeners.add(fn);
    void ASSISTANT_LIFE_BODY_STORE.load();
    return () => {
      ASSISTANT_LIFE_BODY_STORE.listeners.delete(fn);
    };
  }, []);
  return st;
};
const ASSISTANT_LIFE_BODY_COND_NAME = Object.freeze({
  hurt: '🤕 けが',
  sick: '🤒 病気'
});
const assistantLifeBodyCondText = (c, atClinic = false) => {
  if (!c) return '';
  const d = Math.floor(c.left / 12),
    h = c.left % 12 * 2;
  return `${ASSISTANT_LIFE_BODY_COND_NAME[c.k]}(${c.sev === 'heavy' ? '重い' : '軽い'})・${atClinic ? '病院で診てもらっています' : '家で休んでいます'}(あと${d ? `${d}日` : ''}${h ? `${h}時間` : ''})・🏥 病院へあと${c.visits}回で治ります`;
};
const assistantLifeBodyCondShort = id => {
  const c = assistantLifeBodyCondOf(id);
  if (!c) return '';
  return `${ASSISTANT_LIFE_BODY_COND_NAME[c.k]}(${c.sev === 'heavy' ? '重い' : '軽い'})・家か🏥病院で休んでいます`;
};
const assistantLifeBodyDelta = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0';
function AssistantLifeBodyPlaceStat({
  place,
  abs
}) {
  if (!assistantLifeBodyOn()) return null;
  const P = ASSISTANT_LIFE_BODY_PLACE[place];
  if (!P) return null;
  const s = Number.isInteger(abs) && typeof assistantLifeSlotOfAbs === 'function' ? assistantLifeSlotOfAbs(abs) : null;
  const fat = place === 'home' && s && (s.id === 'late' || s.id === 'night') ? ASSISTANT_LIFE_BODY_SLEEP_FAT : P.fat;
  const cls = n => n > 0 ? 'text-rose-300' : n < 0 ? 'text-emerald-300' : 'text-slate-400';
  return React.createElement("span", {
    className: "block text-[10px] font-bold leading-tight",
    "data-assistant-life-body-place": place
  }, React.createElement("span", {
    className: cls(fat)
  }, "疲れ", assistantLifeBodyDelta(fat)), " ", React.createElement("span", {
    className: cls(P.st)
  }, "ストレス", assistantLifeBodyDelta(P.st)));
}
function AssistantLifeBodyBar({
  label,
  v,
  warn,
  bad,
  color
}) {
  const tone = v >= bad ? 'text-rose-300' : v >= warn ? 'text-amber-300' : 'text-slate-100';
  return React.createElement("div", {
    className: "flex items-center gap-1.5 text-[11px] font-black"
  }, React.createElement("span", {
    className: "w-[64px] shrink-0"
  }, label), React.createElement("span", {
    className: "relative block h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("span", {
    className: "block h-full rounded-full",
    style: {
      width: `${v}%`,
      background: v >= bad ? '#f87171' : v >= warn ? '#fbbf24' : color
    }
  }), React.createElement("span", {
    className: "absolute inset-y-0 w-0.5 bg-amber-300",
    style: {
      left: `${warn}%`
    }
  }), React.createElement("span", {
    className: "absolute inset-y-0 w-0.5 bg-rose-400",
    style: {
      left: `${bad}%`
    }
  })), React.createElement("span", {
    className: `w-[28px] shrink-0 text-right ${tone}`
  }, v));
}
function AssistantLifeBodyPanel({
  id,
  cur
}) {
  assistantLifeBodyUse();
  const [cured, setCured] = React.useState(false);
  const e = assistantLifeBodyOf(id);
  if (!e) return null;
  const L = ASSISTANT_LIFE_BODY_LINE;
  const fav = ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].fav;
  const note = e.cond ? assistantLifeBodyCondText(e.cond, assistantLifeBodyCanCure(id, cur)) : e.fat >= L.fatWarn || e.st >= L.stWarn ? `${e.fat >= L.fatWarn ? '疲れ' : 'ストレス'}がたまっています。休ませる回(家・ひなたの丘・おやつ屋さん)を入れましょう` : '元気です';
  const rows = [];
  if (!e.cond && Number.isInteger(cur) && typeof assistantLifePlanOf === 'function') {
    let v = {
      fat: e.fat,
      st: e.st
    };
    for (let a = cur + 1; a < Math.floor(cur / 12) * 12 + 12; a++) {
      const p = assistantLifePlanOf(a, id);
      if (!p) break;
      const pv = assistantLifeBodyPreview(v, p, a, fav);
      rows.push({
        abs: a,
        place: p,
        fat: pv.fat,
        st: pv.st,
        risk: Math.max(pv.hurt, pv.sick, pv.skip),
        kind: pv.hurt >= pv.sick && pv.hurt >= pv.skip ? 'けが' : pv.sick >= pv.skip ? '病気' : 'サボり'
      });
      v = {
        fat: pv.fat,
        st: pv.st
      };
    }
  }
  return React.createElement("div", {
    className: "mb-1.5 rounded-xl border border-white/15 bg-slate-900/80 p-1.5",
    "data-assistant-life-body-panel": id
  }, React.createElement(AssistantLifeBodyBar, {
    label: "😮‍💨 疲れ",
    v: e.fat,
    warn: L.fatWarn,
    bad: L.fatBad,
    color: "#38bdf8"
  }), React.createElement("div", {
    className: "mt-0.5"
  }, React.createElement(AssistantLifeBodyBar, {
    label: "💢 ストレス",
    v: e.st,
    warn: L.stWarn,
    bad: L.stBad,
    color: "#c084fc"
  })), React.createElement("p", {
    className: `mt-1 text-[11px] font-bold leading-snug ${e.cond ? 'text-rose-200' : 'text-indigo-200'}`,
    "data-assistant-life-body-note": true
  }, note), cured && !e.cond ? React.createElement("p", {
    className: "mt-1 rounded-lg bg-emerald-900/70 px-1.5 py-1 text-[11px] font-black text-emerald-100",
    "data-assistant-life-body-cured": id
  }, "🏥 特別な治療で、すっかり治りました！") : e.cond && React.createElement(AssistantLifeBodyCure, {
    id: id,
    cur: cur,
    onCured: () => setCured(true)
  }), rows.length > 0 && React.createElement("div", {
    className: "mt-1 flex flex-col gap-0.5",
    "data-assistant-life-body-forecast": true
  }, rows.map(r => {
    const s = assistantLifeSlotOfAbs(r.abs);
    return React.createElement("p", {
      key: r.abs,
      className: "flex flex-wrap items-center gap-x-1 text-[10.5px] font-bold leading-tight text-slate-200",
      "data-assistant-life-body-forecast-row": r.abs
    }, React.createElement("span", {
      className: "w-[58px] shrink-0 text-sky-200"
    }, s.from, "〜", (s.from + 2) % 24, "時"), React.createElement("span", {
      className: "min-w-0 flex-1 truncate"
    }, assistantLifePlaceLabel(r.place), "のあと"), React.createElement("span", {
      className: "shrink-0 whitespace-nowrap"
    }, "疲れ", r.fat, "・ストレス", r.st), r.risk > 0 && React.createElement("span", {
      className: "shrink-0 whitespace-nowrap text-rose-300"
    }, "⚠ ", r.kind, " ", Math.round(r.risk * 100), "%"));
  })));
}
const ASSISTANT_LIFE_COND_FACES = Object.freeze({
  genki: Object.freeze({
    emoji: '😊',
    label: '元気'
  }),
  futsu: Object.freeze({
    emoji: '🙂',
    label: 'ふつう'
  }),
  otsukare: Object.freeze({
    emoji: '😓',
    label: 'おつかれ'
  }),
  hetoheto: Object.freeze({
    emoji: '😵',
    label: 'へとへと'
  }),
  nemui: Object.freeze({
    emoji: '😪',
    label: 'ねむい'
  })
});
const ASSISTANT_LIFE_COND_GENKI = 30;
const assistantLifeCondFaceKey = (e, opt = {}) => {
  if (!e || typeof e !== 'object') return 'futsu';
  const L = ASSISTANT_LIFE_BODY_LINE;
  const fat = assistantLifeBodyClamp(e.fat),
    st = assistantLifeBodyClamp(e.st);
  const h = Number.isFinite(opt.hour) ? Math.floor(opt.hour) : -1;
  if (opt.sleeping || h >= 0 && h < 6) return 'nemui';
  if (e.cond || fat >= L.fatBad || st >= L.stBad) return 'hetoheto';
  if (fat >= L.fatWarn || st >= L.stWarn) return 'otsukare';
  if (fat < ASSISTANT_LIFE_COND_GENKI && st < ASSISTANT_LIFE_COND_GENKI) return 'genki';
  return 'futsu';
};
const assistantLifeCondFaceOf = (id, opt = {}) => {
  const e = assistantLifeBodyOf(id);
  if (!e) return null;
  const key = assistantLifeCondFaceKey(e, opt);
  const mark = e.cond ? e.cond.k === 'hurt' ? '🤕' : '🤒' : '';
  return {
    key,
    ...ASSISTANT_LIFE_COND_FACES[key],
    mark
  };
};
const assistantLifeBodyBadge = id => {
  const e = assistantLifeBodyOf(id);
  if (!e) return '';
  if (e.cond) return e.cond.k === 'hurt' ? '🤕' : '🤒';
  const L = ASSISTANT_LIFE_BODY_LINE;
  return e.fat >= L.fatBad || e.st >= L.stBad ? '💤' : '';
};
const AMBW_ENGINE_SRC = 'data/assistant-masmon-battle.js';
const AMBW_DIST = ['零', '近', '中', '遠'];
const ambwWhyOf = (k, why) => k === 'sulk' ? '意味不明な行動をしてしまった…' : (why || {})[k];
const AMBW_STAT_JP = Object.freeze({
  life: 'ライフ',
  pow: 'ちから',
  wise: 'かしこさ',
  hit: '命中',
  eva: '回避',
  tough: '丈夫さ'
});
const AMBW_DIFFS = Object.freeze([-20, -10, 0, 5, 10, 20, 30]);
const AMBW_SPEEDS = Object.freeze([{
  id: 'x1',
  label: '×1',
  ms: 1100
}, {
  id: 'x2',
  label: '×2',
  ms: 560
}, {
  id: 'x4',
  label: '×4',
  ms: 260
}, {
  id: 'hl',
  label: '★ 見せ場だけ',
  ms: 1300
}]);
const AMBW_BALANCE_NOTE = Object.freeze({
  A: 'ふつう',
  B: 'ゆるめ(能力の差が効きにくい)',
  C: '強め(能力の差が効きやすい)'
});
const AMBW_DEFAULT = Object.freeze({
  A: {
    assistant: 'kiki',
    species: ['Golem', 'Eiki', 'Ghost']
  },
  B: {
    assistant: 'mua',
    species: ['Golem', 'Eiki', 'Ghost']
  }
});
let ambwLoading = null;
const ambwLoadEngine = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.ASSISTANT_MASMON_BATTLE) return Promise.resolve(window.ASSISTANT_MASMON_BATTLE);
  if (!ambwLoading) {
    ambwLoading = new Promise(res => {
      const s = document.createElement('script');
      s.src = AMBW_ENGINE_SRC;
      s.onload = () => res(window.ASSISTANT_MASMON_BATTLE || null);
      s.onerror = () => {
        ambwLoading = null;
        res(null);
      };
      document.head.appendChild(s);
    });
  }
  return ambwLoading;
};
const ambwDraftTechs = mons => {
  const G = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'];
  const species = {};
  for (const id of Object.keys(mons).sort()) {
    const apt = (mons[id].distAptitude || ['C', 'C', 'C', 'C']).map(g => G.indexOf(g));
    let best = 0;
    apt.forEach((v, i) => {
      if (v > apt[best]) best = i;
    });
    const near = best === 0 ? 1 : best === 3 ? 2 : apt[best - 1] >= apt[best + 1] ? best - 1 : best + 1;
    const bigKind = best <= 1 ? 'pow' : 'wise';
    const other = bigKind === 'pow' ? 'wise' : 'pow';
    const k = id.toLowerCase();
    species[id] = [{
      id: `${k}_01`,
      name: '仮・軽打',
      kind: 'pow',
      dist: [0, 1],
      power: 12,
      hit: 8,
      guts: 12,
      crit: 5,
      gd: 3,
      learn: {
        start: true
      }
    }, {
      id: `${k}_02`,
      name: '仮・遠撃',
      kind: 'wise',
      dist: [2, 3],
      power: 14,
      hit: 4,
      guts: 16,
      crit: 5,
      gd: 5,
      learn: {
        start: true
      }
    }, {
      id: `${k}_03`,
      name: '仮・大技',
      kind: bigKind,
      dist: [best],
      power: 34,
      hit: -14,
      guts: 42,
      crit: 12,
      gd: 8
    }, {
      id: `${k}_04`,
      name: '仮・ガッツ崩し',
      kind: other,
      dist: [Math.min(best, near), Math.max(best, near)],
      power: 10,
      hit: 2,
      guts: 22,
      crit: 5,
      gd: 28
    }, {
      id: `${k}_05`,
      name: '仮・会心',
      kind: 'pow',
      dist: [1, 2],
      power: 18,
      hit: 16,
      guts: 24,
      crit: 22,
      gd: 5
    }];
  }
  return {
    version: 0,
    draft: true,
    species
  };
};
const ambwTechTable = () => {
  const real = typeof ASSISTANT_MASMON_TECHS !== 'undefined' ? ASSISTANT_MASMON_TECHS : null;
  if (real && typeof real === 'object' && real.species) return real;
  return ambwDraftTechs(ALL_PLAYER_MONSTERS);
};
const ambwStatsOf = (engine, speciesId, total) => {
  const rnd = engine.makeRng('ambw-shape-' + speciesId);
  const w = engine.STAT_KEYS.map(() => 0.55 + rnd());
  const sum = w.reduce((a, b) => a + b, 0);
  const out = {};
  engine.STAT_KEYS.forEach((k, i) => {
    out[k] = Math.max(1, Math.min(engine.STAT_MAX || 999, Math.round(total * w[i] / sum)));
  });
  return out;
};
const ambwTeamOf = (engine, side, size, total, catalog, allTechs) => ({
  assistantId: side.assistant,
  tactics: 40,
  members: side.species.slice(0, size).map(sp => ({
    species: sp,
    name: ALL_PLAYER_MONSTERS[sp] && ALL_PLAYER_MONSTERS[sp].name || sp,
    lv: 30,
    stats: ambwStatsOf(engine, sp, total),
    ...(allTechs && catalog && catalog.species[sp] && Array.isArray(catalog.species[sp].techs) ? {
      techs: catalog.species[sp].techs.map(t => t.id)
    } : {})
  }))
});
const ambwFramesOf = log => {
  const st = log[0] || {};
  const cur = {
    hp: {
      A: (st.aHp || []).slice(),
      B: (st.bHp || []).slice()
    },
    g: {
      A: 50,
      B: 50
    },
    act: {
      A: 0,
      B: 0
    },
    d: st.d || 0,
    r: 0
  };
  return log.map(e => {
    cur.d = Number.isFinite(e.d) ? e.d : cur.d;
    cur.r = Number.isFinite(e.r) ? e.r : cur.r;
    if ((e.ev === 'enter' || e.ev === 'swap') && e.side) cur.act[e.side] = e.i;
    if (Number.isFinite(e.ga)) cur.g.A = e.ga;else if (e.side === 'A' && Number.isFinite(e.guts)) cur.g.A = e.guts;
    if (Number.isFinite(e.gb)) cur.g.B = e.gb;else if (e.side === 'B' && Number.isFinite(e.guts)) cur.g.B = e.guts;
    if (e.ev === 'tech' && e.side) {
      const foe = e.side === 'A' ? 'B' : 'A';
      const ti = Number.isFinite(e.ti) ? e.ti : cur.act[foe];
      if (Number.isFinite(e.foeHp)) cur.hp[foe][ti] = e.foeHp;
      if (!Number.isFinite(e.ga) && Number.isFinite(e.foeGuts)) cur.g[foe] = e.foeGuts;
    }
    return {
      hp: {
        A: cur.hp.A.slice(),
        B: cur.hp.B.slice()
      },
      g: {
        A: cur.g.A,
        B: cur.g.B
      },
      act: {
        A: cur.act.A,
        B: cur.act.B
      },
      d: cur.d,
      r: cur.r
    };
  });
};
const ambwIsHighlight = (e, maxHp) => {
  if (!e) return false;
  if (e.ev === 'ko' || e.ev === 'swap' || e.ev === 'end' || e.ev === 'start') return true;
  if (e.ev !== 'tech') return false;
  if (e.crit) return true;
  const foe = e.side === 'A' ? 'B' : 'A';
  const mx = Math.max(...(maxHp[foe] || [1]), 1);
  if (e.hit && e.dmg >= mx * 0.3) return true;
  return false;
};
const AMBW_CSS = `
.ambw{position:fixed;inset:0;z-index:9500;overflow-y:auto;background:linear-gradient(180deg,#221a44,#141026 40%);color:#fff;font-weight:700;-webkit-overflow-scrolling:touch}
/* iPhone の時計・電波の帯(上)とホームの棒(下)・横向きの切り欠きにかからないよう、端の安全な余白を足す(2026-11-14 えるびんさん「もどるが押せない」) */
.ambw-in{max-width:460px;margin:0 auto;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.ambw-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;font-weight:900;color:#f9a8d4}
.ambw-top b{color:#fff;background:#3b3566;border-radius:99px;padding:2px 10px;white-space:nowrap}
.ambw-card{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:9px;margin-top:8px}
.ambw-card.me{border-color:#f472b6aa}.ambw-card.foe{border-color:#38bdf8aa}
.ambw-row{display:flex;align-items:center;gap:8px}
.ambw-face{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #fff3;background:#312e5a;flex-shrink:0}
.ambw-small{font-size:11px;color:#cbd5e1;line-height:1.5}
.ambw-bench{display:flex;gap:4px}.ambw-bn{width:32px}.ambw-bn img{display:block;width:32px;height:30px;object-fit:contain;background:#0f172a;border-radius:7px}
.ambw-bn i{display:block;height:3px;border-radius:3px;background:#34d399;margin-top:2px}.ambw-bn.dead img{filter:grayscale(1) brightness(.45)}
.ambw-mn{font-size:13px;width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ambw-bar{height:10px;border-radius:9px;background:#334155;overflow:hidden}.ambw-bar i{display:block;height:100%;background:linear-gradient(90deg,#34d399,#a3e635);transition:width .35s}
.ambw-bar.low i{background:linear-gradient(90deg,#fb7185,#f97316)}.ambw-bar.pt i{background:linear-gradient(90deg,#f59e0b,#fb923c)}
.ambw-gbar{height:6px;border-radius:6px;background:#334155;margin-top:4px;position:relative;overflow:hidden}.ambw-gbar i{display:block;height:100%;background:linear-gradient(90deg,#fde047,#facc15);transition:width .35s}
.ambw-gbar u{position:absolute;top:0;width:1px;height:100%;background:#0f172a}
.ambw-num{width:78px;text-align:right;font-size:14px;line-height:1.15;font-weight:900}.ambw-num small{font-size:10px;color:#94a3b8}.ambw-num em{font-style:normal;font-size:11px;color:#fde047}
.ambw-chips{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap}
.ambw-chip{flex:1 1 22%;min-width:0;font-size:10px;font-weight:800;background:#0f172a;border:1px solid #475569;color:#64748b;border-radius:8px;padding:3px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;line-height:1.3}
.ambw-chip .msa-tn{display:block;white-space:normal;word-break:keep-all;overflow-wrap:normal;line-height:1.15}.ambw-chip .msa-tn-s{white-space:nowrap}
.ambw-chip{white-space:normal!important;text-overflow:clip!important}
[data-ambw-cards]{display:block}
.ambw-chip small{display:block;font-size:9px;line-height:1.2}.ambw-chip small.ambw-hit{font-size:10px;font-weight:900;color:#fde68a}.ambw-chip.use small.ambw-hit{color:#7c2d12}.ambw-chip.on{border-color:#fde047;color:#fff;background:#3b2f0b}.ambw-chip.ng{border-color:#64748b;color:#cbd5e1}.ambw-chip.use{background:#fde047;color:#422006;border-color:#fde047}
.ambw-ring{position:relative;height:244px;margin-top:8px;border-radius:14px;background:radial-gradient(ellipse at 50% 85%,#4c3f8f 0,#241d4a 55%,#171230 100%);border:1px solid #3b3566;overflow:hidden}
.ambw-dist{position:absolute;bottom:6px;left:50%;transform:translateX(-50%);display:flex;gap:4px}
.ambw-dist span{font-size:11px;font-weight:900;color:#94a3b8;background:#0f172a;border-radius:6px;padding:1px 10px}.ambw-dist .cur{background:#fde047;color:#422006}
.ambw-stage{position:absolute;z-index:2;left:0;right:0;bottom:30px;display:flex;justify-content:center;align-items:flex-end}
.ambw-gap{transition:width .4s}
.ambw-f{position:relative;text-align:center;width:92px}.ambw-f img{width:88px;height:88px;object-fit:contain;display:block;margin:0 auto;filter:drop-shadow(0 6px 4px #0008)}
.ambw-f em{font-style:normal;font-size:10.5px;font-weight:900;background:#0009;border-radius:6px;padding:0 6px;white-space:nowrap}
.ambw-f.down img{filter:grayscale(1) brightness(.5);transform:rotate(80deg) translateY(10px)}
.ambw-flip{transform:scaleX(-1)}
@keyframes ambwLungeA{0%{transform:translateX(0)}35%{transform:translateX(26px)}100%{transform:translateX(0)}}
@keyframes ambwLungeB{0%{transform:translateX(0)}35%{transform:translateX(-26px)}100%{transform:translateX(0)}}
@keyframes ambwShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px) rotate(-5deg)}45%{transform:translateX(7px) rotate(5deg)}70%{transform:translateX(-4px)}}
@keyframes ambwPop{0%{opacity:0;transform:translateY(12px) scale(.6) rotate(-8deg)}25%{opacity:1;transform:translateY(-6px) scale(1.2) rotate(-8deg)}100%{opacity:1;transform:translateY(-14px) scale(1) rotate(-8deg)}}
@keyframes ambwCut{0%{opacity:0;transform:translateX(-40px) skewX(-10deg)}100%{opacity:1;transform:translateX(0) skewX(-10deg)}}
@keyframes ambwFlash{0%{filter:drop-shadow(0 0 14px #f87171) brightness(1.7)}100%{filter:drop-shadow(0 6px 4px #0008)}}
.ambw-lungeA{animation:ambwLungeA .42s ease-out}.ambw-lungeB{animation:ambwLungeB .42s ease-out}
.ambw-hit{animation:ambwShake .45s ease-out}.ambw-hit img{animation:ambwFlash .5s ease-out}
.ambw-dmg{position:absolute;z-index:3;top:-30px;left:50%;margin-left:-60px;width:120px;text-align:center;font-size:27px;font-weight:900;color:#fde047;text-shadow:0 2px 0 #b91c1c,0 0 8px #f97316;line-height:.95;animation:ambwPop .5s ease-out both;pointer-events:none}
.ambw-dmg small{display:block;font-size:12px;color:#fff;margin-bottom:3px}.ambw-dmg.miss{color:#cbd5e1;font-size:19px;text-shadow:0 2px 0 #0f172a}
.ambw-cut{position:absolute;z-index:1;top:8px;left:-6px;right:36px;padding:3px 18px;background:linear-gradient(90deg,#a855f7,#6366f1 70%,#6366f100);animation:ambwCut .22s ease-out both}
.ambw-cut.pow{background:linear-gradient(90deg,#f97316,#ef4444 70%,#ef444400)}.ambw-cut.B{left:36px;right:-6px;text-align:right;background:linear-gradient(270deg,#0ea5e9,#2563eb 70%,#2563eb00)}
.ambw-cut.etc{background:linear-gradient(90deg,#475569,#334155 70%,#33415500)}
.ambw-cut b{display:block;font-size:17px;letter-spacing:.04em;text-shadow:0 2px 0 #0006;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ambw-cut small{font-size:10px;font-weight:900}
.ambw-bubble{background:#fff;color:#1e1b4b;border-radius:12px;padding:6px 10px;font-size:12px;font-weight:800;line-height:1.5;flex:1}
.ambw-log p{margin:2px 0;font-size:11px;color:#cbd5e1;padding-left:6px;border-left:3px solid #64748b}.ambw-log p.A{border-color:#f472b6}.ambw-log p.B{border-color:#38bdf8}.ambw-log p small{color:#64748b;margin-right:4px}
.ambw-seek{height:8px;border-radius:6px;background:#334155;margin-top:12px;position:relative}.ambw-seek i{display:block;height:100%;border-radius:6px;background:#f472b6}
.ambw-seek button{position:absolute;top:-9px;margin-left:-9px;width:18px;height:22px;font-size:11px;color:#7dd3fc;background:none;border:0;padding:0}.ambw-seek button.A{color:#f9a8d4}
.ambw-ctl{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:10px;flex-wrap:wrap}
.ambw-btn,.ambw-btn2,.ambw-sp{border-radius:999px;padding:8px 13px;font-weight:900;font-size:12px;white-space:nowrap;border:0;color:#fff;min-height:36px}
.ambw-btn{background:linear-gradient(90deg,#f472b6,#fb923c)}.ambw-btn2{background:#334155}
.ambw-sp{background:#1e293b;border:1px solid #475569;color:#94a3b8}.ambw-sp.on{background:#fde047;color:#422006;border-color:#fde047}
.ambw-tabs{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}
.ambw-tabs button{flex:1;text-align:center;font-size:12px;font-weight:900;padding:7px 4px;border-radius:10px;background:#1e293b;color:#94a3b8;border:1px solid #475569;white-space:nowrap;min-height:34px}
.ambw-tabs button.on{background:#fde047;color:#422006;border-color:#fde047}
.ambw-sel{width:100%;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:9px;padding:6px 4px;font-size:12px;font-weight:800;min-height:34px}
.ambw-slot{flex:1;min-width:0;text-align:center}.ambw-slot img{width:54px;height:54px;object-fit:contain;display:block;margin:0 auto 3px}
.ambw-res{text-align:center;margin-top:8px}.ambw-res b{display:block;font-size:30px;letter-spacing:.08em;color:#fde047}.ambw-res span{display:block;font-size:12px;color:#e2e8f0}
.ambw-tbl{width:100%;border-collapse:collapse;font-size:12px;font-weight:800}.ambw-tbl td{padding:4px 3px;border-bottom:1px solid #fff1;text-align:right}.ambw-tbl td:first-child{text-align:left}
.ambw-tbl .A{color:#f9a8d4}.ambw-tbl .B{color:#7dd3fc}.ambw-tbl tr.cur td{background:#fde04718}
.ambw-k{display:flex;align-items:center;gap:6px;font-size:12px;margin:4px 0}.ambw-k span:first-child{width:150px;white-space:nowrap}.ambw-k b{width:46px;text-align:right;color:#fcd34d}.ambw-k .ambw-bar{flex:1}
`;
const ambwHitCache = new WeakMap();
const ambwHitPct = (catalog, teams, side, frame, id) => {
  const eng = typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE : null;
  if (!eng || typeof eng.hitPreviewer !== 'function' || !catalog || !teams || !teams.A || !teams.B) return null;
  let st = ambwHitCache.get(teams.A);
  if (!st || st.b !== teams.B) {
    st = {
      b: teams.B,
      f: eng.hitPreviewer(catalog, teams.A, teams.B)
    };
    ambwHitCache.set(teams.A, st);
  }
  const v = st.f(side, frame.act.A, frame.act.B, frame.g[side], frame.d)[id];
  return Number.isFinite(v) ? v : null;
};
const AMBW_HIT_BASE = 75;
const ambwHitOf = (hitPct, extra) => {
  const eng = typeof window !== 'undefined' && window.ASSISTANT_MASMON_BATTLE ? window.ASSISTANT_MASMON_BATTLE : null;
  return eng && typeof eng.techHitPreview === 'function' ? eng.techHitPreview(hitPct, extra) : AMBW_HIT_BASE + (Number(hitPct) || 0) + (Number(extra) || 0) * 100;
};
const ambwTechItems = (catalog, member, list) => {
  const sp = catalog && member && catalog.species && catalog.species[member.species];
  const byId = {};
  if (sp && Array.isArray(sp.techs)) for (const t of sp.techs) byId[t.id] = t;
  return (Array.isArray(list) ? list : []).map(mv => {
    const t = byId[mv.id];
    return {
      ...mv,
      dist: Array.isArray(mv.dist) ? mv.dist : [],
      hit: t ? ambwHitOf(t.hit) : 0,
      power: t ? Number(t.power) || 0 : 0,
      ...(t ? {
        base: {
          power: t.power,
          hit: t.hit,
          gd: t.gd,
          crit: t.crit
        }
      } : {})
    };
  });
};
function AmbwPanel({
  side,
  team,
  frame,
  maxHp,
  moves,
  lastMove,
  mine,
  catalog = null,
  teams = null,
  cards = false,
  rep = null,
  onOpen = null
}) {
  const who = ASSISTANT_LIST.find(a => a.id === team.assistantId) || ASSISTANT_LIST[0];
  const style = (window.ASSISTANT_MASMON_BATTLE.STYLES[team.assistantId] || {}).label || '';
  const i = frame.act[side];
  const hp = Math.max(0, frame.hp[side][i] || 0),
    mx = maxHp[side][i] || 1,
    g = frame.g[side];
  const list = moves && moves[i] || [];
  useEffect(() => {
    if (typeof msaFitTechNames === 'function') msaFitTechNames();
  });
  return React.createElement("div", {
    className: `ambw-card ${mine ? 'me' : 'foe'}`,
    "data-ambw-panel": side
  }, React.createElement("div", {
    className: "ambw-row"
  }, React.createElement("img", {
    className: "ambw-face",
    src: assistantFaceSrc(who, 'normal'),
    alt: ""
  }), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "ambw-small"
  }, mine ? '手前' : '奥'), React.createElement("b", {
    style: {
      fontSize: 14
    }
  }, who.name, " ", React.createElement("small", {
    style: {
      fontSize: 10.5,
      color: '#cbd5e1'
    }
  }, style))), React.createElement("div", {
    className: "ambw-bench"
  }, team.members.map((m, j) => j === i ? null : React.createElement("div", {
    key: j,
    className: `ambw-bn ${frame.hp[side][j] <= 0 ? 'dead' : ''}`
  }, React.createElement("img", {
    src: ALL_PLAYER_MONSTERS[m.species].imgUrl,
    alt: ""
  }), React.createElement("i", {
    style: {
      width: `${Math.max(0, Math.round(frame.hp[side][j] / (maxHp[side][j] || 1) * 100))}%`
    }
  }))))), React.createElement("div", {
    className: "ambw-row",
    style: {
      marginTop: 6
    }
  }, React.createElement("b", {
    className: "ambw-mn"
  }, team.members[i].name), React.createElement("div", {
    style: {
      flex: 1
    }
  }, React.createElement("div", {
    className: `ambw-bar ${hp / mx < 0.3 ? 'low' : ''}`
  }, React.createElement("i", {
    style: {
      width: `${Math.round(hp / mx * 100)}%`
    }
  })), React.createElement("div", {
    className: "ambw-gbar"
  }, React.createElement("i", {
    style: {
      width: `${Math.max(0, Math.min(100, g))}%`
    }
  }), [25, 50, 75].map(x => React.createElement("u", {
    key: x,
    style: {
      left: `${x}%`
    }
  })))), React.createElement("div", {
    className: "ambw-num"
  }, React.createElement("span", {
    "data-ambw-hp": side
  }, hp), React.createElement("small", null, "/", mx), React.createElement("br", null), React.createElement("em", null, "ガッツ ", Math.round(g)))), cards && typeof MsaDistCards === 'function' ? React.createElement("div", {
    className: "ambw-chips",
    "data-ambw-cards": side
  }, React.createElement(MsaDistCards, {
    list: ambwTechItems(catalog, team.members && team.members[i], list),
    rep: rep,
    dist: frame.d,
    guts: g,
    lastMove: lastMove,
    dataSide: side,
    hitAt: (t, d) => {
      const v = ambwHitPct(catalog, teams, side, {
        ...frame,
        d
      }, t.id);
      return v != null ? v : t.hit;
    },
    onOpen: onOpen ? d => onOpen(side, d) : null
  })) : React.createElement("div", {
    className: "ambw-chips"
  }, list.map(mv => {
    const reach = Array.isArray(mv.dist) && mv.dist.includes(frame.d),
      ok = g >= mv.guts;
    const cls = lastMove === mv.id ? 'use' : reach && ok ? 'on' : reach ? 'ng' : '';
    const hp = ambwHitPct(catalog, teams, side, frame, mv.id);
    return React.createElement("span", {
      key: mv.id,
      className: `ambw-chip ${cls}`
    }, typeof MsaTechName === 'function' ? React.createElement(MsaTechName, {
      name: mv.name,
      icon: mv.kind === 'pow' ? '🏋️' : '📖'
    }) : React.createElement(React.Fragment, null, mv.kind === 'pow' ? '🏋️' : '📖', mv.name), hp != null ? React.createElement("small", {
      className: "ambw-hit",
      "data-ambw-hit": hp
    }, "命中 ", hp, "%") : null, React.createElement("small", null, "ガッツ", mv.guts, "・", (mv.dist || []).map(d => AMBW_DIST[d]).join('')));
  })));
}
const ASSISTANT_MASMON_BATTLE_KEY = 'mh_assistant_masmon_battle_v1';
const ambbInt = (v, lo, hi, d) => {
  if (v === null || v === '' || typeof v === 'boolean') return d;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d;
};
const AMBB_V = 1;
const AMBB_PLANS = Object.freeze([{
  id: 'omakase',
  label: 'おまかせ',
  note: '助手の考えどおり'
}, {
  id: 'attack',
  label: 'ガンガン攻める',
  note: '攻めを強く・守りは少なめ'
}, {
  id: 'guard',
  label: 'じっくり守る',
  note: 'ガードとガッツの節約を多めに'
}, {
  id: 'range',
  label: '間合いを取る',
  note: '得意な距離へ動く'
}, {
  id: 'big',
  label: '大技狙い',
  note: '威力の大きい技を好む'
}]);
const AMBB_SWAPS = Object.freeze([{
  id: 'omakase',
  label: 'おまかせ'
}, {
  id: 'early',
  label: '早めに替える'
}, {
  id: 'late',
  label: 'ねばる'
}]);
const AMBB_SET_DEF = Object.freeze({
  team: 'team',
  rounds: 'auto',
  dist: 'auto',
  guts: 50,
  fx: 'full',
  balance: 'A',
  seedLock: false,
  ctl: 'auto'
});
const AMBB_SET_OPTS = Object.freeze({
  team: [{
    id: 'team',
    label: 'チーム',
    note: '交代あり'
  }, {
    id: 'ko',
    label: '勝ち抜き',
    note: '交代なし・倒れたら次'
  }],
  rounds: ['auto', 30, 60, 90, 120],
  dist: ['auto', 0, 1, 2, 3],
  guts: [30, 50, 70, 99],
  fx: [{
    id: 'full',
    label: 'たっぷり'
  }, {
    id: 'lite',
    label: '少なめ'
  }],
  ctl: [{
    id: 'manual',
    label: '手動',
    note: '手番ごとに自分で選ぶ'
  }, {
    id: 'auto',
    label: 'オートで観戦'
  }],
  balance: [{
    id: 'A',
    label: 'そのまま'
  }, {
    id: 'B',
    label: '差を縮める'
  }, {
    id: 'C',
    label: '差を広げる'
  }]
});
const normalizeAmbbSet = raw => {
  const x = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    team: x.team === 'ko' ? 'ko' : 'team',
    rounds: x.rounds === 'auto' || x.rounds == null || Number(x.rounds) === 150 ? 'auto' : ambbInt(x.rounds, 10, 300, 'auto'),
    dist: Number.isInteger(x.dist) && x.dist >= 0 && x.dist <= 3 ? x.dist : 'auto',
    guts: ambbInt(x.guts, 0, 99, AMBB_SET_DEF.guts),
    fx: x.fx === 'lite' ? 'lite' : 'full',
    balance: ['A', 'B', 'C'].includes(x.balance) ? x.balance : 'A',
    seedLock: x.seedLock === true,
    ctl: x.ctl === 'manual' ? 'manual' : 'auto'
  };
};
const ambbMatchOpts = set => {
  const rules = {};
  if (set.dist !== 'auto') rules.distStart = set.dist;
  if (set.guts !== AMBB_SET_DEF.guts) rules.gutsStart = set.guts;
  if (set.team === 'ko') rules.noSwap = true;
  return {
    ...(Object.keys(rules).length ? {
      rules
    } : {}),
    ...(set.rounds !== 'auto' && Number.isFinite(set.rounds) ? {
      roundLimit: set.rounds
    } : {}),
    balance: set.balance,
    cpuFocus: true,
    ...(typeof monsucMoveAtkRule === 'function' ? monsucMoveAtkRule() : {})
  };
};
const ambbSetDiff = set => Object.keys(AMBB_SET_DEF).filter(k => k !== 'fx' && k !== 'ctl' && set[k] !== AMBB_SET_DEF[k]).length;
const AMBB_TIERS = Object.freeze([{
  id: 'bronze',
  label: 'ブロンズ',
  icon: '🥉',
  min: -Infinity
}, {
  id: 'silver',
  label: 'シルバー',
  icon: '🥈',
  min: 1450
}, {
  id: 'gold',
  label: 'ゴールド',
  icon: '🥇',
  min: 1550
}, {
  id: 'platinum',
  label: 'プラチナ',
  icon: '💠',
  min: 1650
}, {
  id: 'diamond',
  label: 'ダイヤ',
  icon: '💎',
  min: 1750
}]);
const ambbTierOf = rating => {
  const r = Number.isFinite(Number(rating)) ? Number(rating) : 1500;
  let t = AMBB_TIERS[0];
  for (const x of AMBB_TIERS) if (r >= x.min) t = x;
  return t;
};
const AMBB_CARE_JP = Object.freeze({
  view: '見に来た',
  pick: '自分で決めた',
  ask: '相談',
  ranch: 'M/B管理'
});
const ambbPvpOn = () => ambbOn() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonBattlePvp === true && typeof masmonPvpChallenge === 'function' && !(typeof masmonPvpPaused === 'function' && masmonPvpPaused());
const ambbPvpRest = () => ambbOn() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonBattlePvp === true && typeof masmonPvpPaused === 'function' && masmonPvpPaused();
const AMBB_KINDS = Object.freeze([{
  id: 'raw',
  label: '育ったまま',
  note: '育てた能力そのままで戦う'
}, {
  id: 'fair',
  label: '公平',
  note: '能力の合計とLvをそろえて、戦い方で勝負'
}]);
const ambbPvpReason = reason => reason === 'locked' ? 'この端末では登録できません。お問い合わせ(サポート)へ連絡してください' : typeof masmonPvpReasonText === 'function' ? masmonPvpReasonText(reason) : 'うまくいきませんでした';
const ambbWeekOf = (now = Date.now()) => {
  const d = new Date(now + 9 * 3600000 - 4 * 3600000);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
};
const ambbPvpMemberOf = u => {
  const x = u.unit || {},
    techs = Array.isArray(x.techs) && x.techs.length ? x.techs.slice() : undefined;
  const keep = new Set([...(techs || []), 'guard', 'dist', 'swap']);
  const mastery = {};
  for (const [k, v] of Object.entries(x.mastery || {})) {
    const n = Math.round(Number(v));
    if (keep.has(k) && Number.isFinite(n) && n > 0) mastery[k] = Math.min(100, n);
  }
  const name = typeof x.name === 'string' && x.name.trim() || typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[x.species] && ALL_PLAYER_MONSTERS[x.species].name || x.species;
  return {
    slot: u.row.slot,
    species: x.species,
    name: String(name).slice(0, 24),
    lv: x.lv,
    stats: x.stats,
    ...(techs ? {
      techs
    } : {}),
    mastery,
    ...(Number.isInteger(x.loy) ? {
      loy: x.loy
    } : {}),
    ...(Number.isInteger(x.pop) ? {
      pop: x.pop
    } : {})
  };
};
const ambbOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonBattleBeta === true && RELEASE_FLAGS.assistantMasmonGrow === true;
const normalizeAssistantMasmonBattleSave = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {
    v: AMBB_V,
    speed: 'x1',
    mode: {},
    last: {},
    rec: {},
    done: [],
    reg: {},
    rep: {},
    set: normalizeAmbbSet(src.set)
  };
  if (typeof src.speed === 'string' && typeof AMBW_SPEEDS !== 'undefined' && AMBW_SPEEDS.some(s => s.id === src.speed)) out.speed = src.speed;
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  for (const [aid, m] of Object.entries(obj(src.mode))) if (m === 'auto' || m === 'self') out.mode[aid] = m;
  for (const [aid, l] of Object.entries(obj(src.last))) {
    const x = obj(l);
    out.last[aid] = {
      size: ambbInt(x.size, 1, 3, 3),
      order: (Array.isArray(x.order) ? x.order : []).filter(k => typeof k === 'string').slice(0, 3),
      plan: AMBB_PLANS.some(p => p.id === x.plan) ? x.plan : 'omakase',
      swap: AMBB_SWAPS.some(p => p.id === x.swap) ? x.swap : 'omakase',
      foe: typeof x.foe === 'string' ? x.foe : ''
    };
  }
  for (const [aid, r] of Object.entries(obj(src.rec))) {
    const x = obj(r);
    out.rec[aid] = {
      w: ambbInt(x.w, 0, 1e7, 0),
      l: ambbInt(x.l, 0, 1e7, 0),
      d: ambbInt(x.d, 0, 1e7, 0)
    };
  }
  out.done = (Array.isArray(src.done) ? src.done : []).filter(x => typeof x === 'string').slice(-40);
  out.rep = {};
  for (const [aid, r] of Object.entries(obj(src.rep))) {
    const o = {};
    for (const [k, v] of Object.entries(obj(r)).slice(0, 60)) {
      if (!Array.isArray(v)) continue;
      const ids = [0, 1, 2, 3].map(i => typeof v[i] === 'string' && v[i] && v[i].length <= 40 ? v[i] : null);
      if (ids.some(Boolean)) o[k] = ids;
    }
    if (Object.keys(o).length) out.rep[aid] = o;
  }
  for (const [aid, r] of Object.entries(obj(src.reg))) {
    const x = obj(r);
    const at = ambbInt(x.at, 0, 9e15, 0);
    if (at) out.reg[aid] = {
      at,
      size: ambbInt(x.size, 1, 3, 3)
    };
  }
  return out;
};
const AMBB_STORE = {
  state: normalizeAssistantMasmonBattleSave(null),
  loaded: false,
  subs: new Set(),
  set(next) {
    this.state = next;
    this.subs.forEach(f => {
      try {
        f(next);
      } catch (_) {}
    });
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    if (this._p) return this._p;
    this._p = (async () => {
      let raw = null;
      try {
        if (typeof storeGet === 'function') raw = await storeGet(ASSISTANT_MASMON_BATTLE_KEY, null, false);
      } catch (_) {}
      this.loaded = true;
      this.set(normalizeAssistantMasmonBattleSave(raw));
      return this.state;
    })();
    return this._p;
  }
};
const ambbSave = fn => {
  if (!AMBB_STORE.loaded || !ambbOn()) return false;
  const next = normalizeAssistantMasmonBattleSave(fn(AMBB_STORE.state));
  AMBB_STORE.set(next);
  try {
    if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_BATTLE_KEY, next, false);
  } catch (_) {}
  return true;
};
const useAmbbSave = () => {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick(n => n + 1);
    AMBB_STORE.subs.add(f);
    void AMBB_STORE.load();
    return () => {
      AMBB_STORE.subs.delete(f);
    };
  }, []);
  return AMBB_STORE.state;
};
const ambbPlanOf = (engine, planId) => planId !== 'omakase' && engine && engine.PLANS && engine.PLANS[planId] ? planId : undefined;
const ambbSwapOf = (engine, swapId) => swapId !== 'omakase' && engine && engine.SWAP_PACES && engine.SWAP_PACES[swapId] ? swapId : undefined;
const ambbRowKey = t => `${t.slot}:${t.monster}`;
const ambbRowsOf = aid => {
  try {
    return typeof assistantMasmonRowsOf === 'function' && typeof ASSISTANT_MASMON_STORE !== 'undefined' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid).filter(t => t && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[t.monster]) : [];
  } catch (_) {
    return [];
  }
};
const ambbUnitsOf = (engine, aid, rows) => rows.map(row => {
  const entry = typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null;
  let train;
  try {
    if (typeof amgtBattleOf === 'function') train = amgtBattleOf(aid, row, entry && entry.lv);
  } catch (_) {
    train = undefined;
  }
  let bond;
  try {
    if (typeof amgbOn === 'function' && amgbOn() && typeof amgbEntryOf === 'function') bond = amgbEntryOf(aid, row) || undefined;
  } catch (_) {
    bond = undefined;
  }
  const u = engine.unitFromGrow(row, entry, train, bond);
  return {
    row,
    entry,
    unit: u,
    total: entry && entry.st ? Object.values(entry.st).reduce((a, b) => a + (Number(b) || 0), 0) : 0
  };
});
const ambbUnitTechItems = (engine, catalog, unit) => {
  const sp = catalog && unit && catalog.species && catalog.species[unit.species];
  if (!sp || !Array.isArray(sp.techs) || !sp.techs.length) return [];
  const st = sp.techs.filter(t => t.start),
    start = st.length ? st : sp.techs.slice();
  const known = Array.isArray(unit.techs) ? sp.techs.filter(t => unit.techs.includes(t.id)) : start;
  const list = known.length ? known : st.length ? start : [sp.techs[0]];
  const hitMax = engine && Number.isFinite(engine.MASTERY_HIT_MAX) ? engine.MASTERY_HIT_MAX : 0,
    cut = engine && Number.isFinite(engine.MASTERY_GUTS_CUT) ? engine.MASTERY_GUTS_CUT : 0;
  return list.map(t => {
    const m = Math.max(0, Math.min(100, Number(unit.mastery && unit.mastery[t.id]) || 0));
    return {
      id: t.id,
      name: t.name,
      kind: t.kind,
      dist: t.dist,
      power: t.power,
      hit: ambwHitOf(t.hit),
      base: {
        power: t.power,
        hit: t.hit,
        gd: t.gd,
        crit: t.crit
      },
      shown: ambwHitOf(t.hit, m / 100 * hitMax),
      guts: Math.round(t.guts * (1 - m / 100 * cut))
    };
  });
};
const ambbTacticsOf = (aid, rows) => {
  try {
    return typeof amgtTacticsOf === 'function' ? amgtTacticsOf(aid, rows) : 40;
  } catch (_) {
    return 40;
  }
};
const ambbAssistantsWithRows = () => (typeof ASSISTANT_LIST !== 'undefined' ? ASSISTANT_LIST : []).filter(a => (typeof assistantReleased !== 'function' || assistantReleased(a.id)) && ambbRowsOf(a.id).length > 0);
const AMBB_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (_) {}
    });
  }
};
const assistantMasmonBattleOpen = (opts = {}) => {
  const o = opts && typeof opts === 'object' ? opts : {};
  const preview = !ambbOn();
  if (preview && o.from !== 'debug') return false;
  const tryPvp = o.from === 'debug' && o.tryPvp === true && typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS;
  if (tryPvp) RELEASE_FLAGS.assistantMasmonBattlePvp = true;
  AMBB_HOST.set({
    assistantId: typeof o.assistantId === 'string' ? o.assistantId : '',
    from: typeof o.from === 'string' ? o.from : 'room',
    foeAssistantId: typeof o.foeAssistantId === 'string' ? o.foeAssistantId : '',
    presetFriend: typeof o.friendId === 'string' && typeof o.friendAssistantId === 'string' && o.friendId && o.friendAssistantId ? `${o.friendId}|${o.friendAssistantId}` : '',
    preview,
    tryPvp,
    at: Date.now()
  });
  return true;
};
const assistantMasmonBattleRowInfo = assistantId => {
  if (!ambbOn()) return null;
  const rows = ambbRowsOf(assistantId);
  const base = {
    label: '⚔ マスモンで対戦(β)',
    gain: 0
  };
  if (!rows.length) return {
    ...base,
    sub: 'マスモンを迎えると対戦できます',
    disabled: true,
    why: 'マスモンを迎えると対戦できます'
  };
  if (!ambbPvpOn() && !ambbAssistantsWithRows().some(a => a.id !== assistantId)) return {
    ...base,
    sub: 'ほかの助手がマスモンを迎えたら対戦できます',
    disabled: true,
    why: 'ほかの助手がマスモンを迎えたら対戦できます'
  };
  const rec = AMBB_STORE.state.rec[assistantId];
  let gain = 0;
  try {
    if (typeof amgCareGainOf === 'function' && typeof amgEntryOf === 'function') for (const t of rows) gain += amgCareGainOf(amgEntryOf(assistantId, t)).total;
  } catch (_) {}
  return {
    ...base,
    sub: rec && rec.w + rec.l + rec.d ? `${rec.w}勝 ${rec.l}敗${rec.d ? ` ${rec.d}分` : ''}` : 'この端末の助手どうしで対戦',
    gain,
    disabled: false,
    why: null
  };
};
try {
  setTimeout(() => {
    try {
      if (ambbOn()) void AMBB_STORE.load();
    } catch (_) {}
  }, 0);
} catch (_) {}
function AssistantMasmonBattleHost() {
  const [open, setOpen] = useState(AMBB_HOST.open);
  useEffect(() => {
    const f = v => setOpen(v);
    AMBB_HOST.subs.add(f);
    return () => {
      AMBB_HOST.subs.delete(f);
    };
  }, []);
  if (!open) return null;
  return React.createElement(AssistantMasmonBattleBeta, _extends({
    key: open.at
  }, open, {
    onClose: () => AMBB_HOST.set(null)
  }));
}
const AMBB_CSS = `
.ambb-tabs{display:flex;gap:6px;flex-wrap:wrap}
.ambb-tabs button{flex:1 1 auto;min-height:40px;padding:6px 10px;border-radius:12px;border:2px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font-weight:900;font-size:13px}
.ambb-tabs button.on{border-color:#f9a8d4;background:rgba(249,168,212,.22)}
.ambb-tabs button small{display:block;font-size:10px;color:#cbd5e1;font-weight:700}
.ambb-mons{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.ambb-mon{position:relative;border-radius:12px;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);padding:4px 2px 5px;text-align:center;color:#fff}
.ambb-mon img{display:block;width:48px;height:48px;margin:0 auto;object-fit:contain} /* 絵は札のまんなか(img はブロックなので text-align が効かない・2026-11-21 社長「モンスターが左に寄ってる」) */
.ambb-mon b{display:block;font-size:10.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ambb-mon small{display:block;font-size:9.5px;color:#cbd5e1}
.ambb-mon.on{border-color:#f9a8d4;background:rgba(249,168,212,.18)}
.ambb-mon i{position:absolute;top:-6px;left:-6px;width:22px;height:22px;border-radius:50%;background:#ec4899;font-style:normal;font-size:12px;line-height:22px;font-weight:900}
.ambb-beta{display:inline-block;margin-left:4px;padding:0 6px;border-radius:8px;background:#f59e0b;color:#1f1300;font-size:10px;font-weight:900;vertical-align:middle}
.ambb-vs{display:flex;align-items:center;gap:8px}
.ambb-vs img{width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.1)}
.ambb-gain{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px dashed rgba(255,255,255,.12)}
.ambb-gain:first-of-type{border-top:0}
.ambb-gain img{width:36px;height:36px;object-fit:contain}
.ambb-gain b{color:#86efac}
.ambb-tier{display:flex;justify-content:space-between;padding:5px 2px;border-top:1px dashed rgba(255,255,255,.12);font-size:12.5px}
.ambb-if{padding:8px;border-radius:12px;background:rgba(96,165,250,.14);margin-top:6px}
.ambb-cmp-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px}
.ambb-cmp-head div{display:flex;align-items:center;gap:6px;min-width:0}
.ambb-cmp-head div:last-child{flex-direction:row-reverse;text-align:right}
.ambb-cmp-head img{width:46px;height:46px;object-fit:contain;flex:none}
.ambb-cmp-head b{font-size:12.5px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ambb-cmp-head small{display:block;font-size:10px;color:#cbd5e1}
.ambb-cmp-head em{font-style:normal;font-weight:900;color:#fde047;font-size:15px}
.ambb-cmp-sec{margin-top:8px;font-size:10.5px;color:#a5b4fc;font-weight:900;text-align:center}
.ambb-cmp-row{display:grid;grid-template-columns:40px 1fr 68px 1fr 40px;align-items:center;gap:4px;margin-top:4px;font-size:11.5px}
.ambb-cmp-row>span{text-align:center;font-size:11px;color:#e2e8f0;white-space:nowrap}
.ambb-cmp-row>b{font-size:12px;color:#cbd5e1}
.ambb-cmp-row>b.L{text-align:right}.ambb-cmp-row>b.R{text-align:left}
.ambb-cmp-row>b.win.L{color:#f9a8d4}.ambb-cmp-row>b.win.R{color:#7dd3fc}
.ambb-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.08);position:relative;overflow:hidden}
.ambb-bar i{position:absolute;top:0;bottom:0;border-radius:6px;animation:ambbGrow .55s cubic-bezier(.2,.8,.3,1) both}
.ambb-bar.L i{right:0;background:linear-gradient(270deg,#f472b6,#9d174d);transform-origin:right center}
.ambb-bar.R i{left:0;background:linear-gradient(90deg,#38bdf8,#075985);transform-origin:left center}
@keyframes ambbGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.ambb-cmp-note{margin-top:6px;font-size:10.5px;line-height:1.5;color:#94a3b8;text-align:center;word-break:keep-all;overflow-wrap:anywhere}
.ambb-set-row{display:grid;grid-template-columns:86px 1fr;align-items:center;gap:6px;margin-top:6px}
.ambb-set-row>span{font-size:11.5px;color:#e2e8f0}
.ambb-set-row .ambb-tabs button{min-height:34px;padding:4px 6px;font-size:12px;border-radius:10px}
.ambb-set-row .ambb-tabs button small{font-size:9.5px}
.ambb-set-row input[type=range]{width:100%;accent-color:#f9a8d4}
.ambb-fold{margin-top:8px;border-top:1px dashed rgba(255,255,255,.14);padding-top:6px}
.ambb-fold summary{font-size:12px;font-weight:900;color:#c4b5fd;cursor:pointer;list-style:none}
.ambb-fold summary::-webkit-details-marker{display:none}
/* 観戦の画面(2026-11-21 段3b r1119-070): 並べ方は MsaMatchView(56-monhero-success-arena.jsx の .msa.msa-mv)と同じ。ここは外の入れ物だけ */
/* 背景はモンサクの試合と同じ一色(手動の縦画面で場面を上に留めるときの帯の色と合わせる) */
.ambw.ambb-full{overflow-y:auto;background:#191331}
.ambw.ambb-full .ambw-in{min-height:100%;display:flex;flex-direction:column;padding-bottom:max(8px,env(safe-area-inset-bottom))}
.ambw.ambb-full .ambw-top{min-height:34px}
.ambw.ambb-full [data-ambb-watch]{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.ambw.ambb-full [data-ambb-watch]>.msa-mv{flex:1 1 auto;height:auto;margin-top:4px}
/* βの手動は場面を上に留めない(帯のボタンが留めた場面の下に隠れないように・ミハリ6 #5891)。画面ごと縦に送る */
@media (orientation:portrait){.ambw.ambb-full .msa-mv[data-msa-mode=manual] .msa-main{position:static;z-index:auto}}
.msa-rowh .ambw-bench{margin-left:auto}.msa-rowh .ambw-bn{width:22px}.msa-rowh .ambw-bn img{width:22px;height:20px}
.ambw.ambb-full .msa-mv .ambb-why{min-height:26px}
.ambw.ambb-full .msa-mv .msa-tools button[data-ambb-skip]{flex:1.25;white-space:nowrap}
.ambw.ambb-full .msa-mv .msa-tools button[data-ambb-speed=hl]{flex:1.4;white-space:nowrap;font-size:11px}
.ambw.ambb-full .msa-mv .ambb-why p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ambw.ambb-full .msa-mv .ambb-say{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ambw.ambb-full .msa-mv .ambb-say.A{color:#fbcfe8}.ambw.ambb-full .msa-mv .ambb-say.B{color:#bae6fd}
.ambw.ambb-full .msa-mv .msa-seek{margin-top:2px}
.ambw.ambb-full .ambb-bar-wrap .msxm{margin-top:0;padding:7px}
.ambw.ambb-full .ambb-bar-wrap .msxm-btn{min-height:36px;font-size:11.5px;padding:3px 6px;flex:1 1 22%}
.ambw.ambb-full .ambb-bar-wrap .msxm-btn small{font-size:9.5px;white-space:nowrap}
.ambw.ambb-full .ambb-bar-wrap .msxm-btn:not(.atk):not([data-msxm-move]):not([data-msxm-blow]) small{display:none}
.ambw.ambb-full .ambb-bar-wrap .msxm-sec{margin-top:5px}
.ambw.ambb-full .ambb-bar-wrap .msxm-foot{margin-top:5px}
.ambw.ambb-full [data-ambb-review] .ambw-ctl{margin-top:8px;gap:4px;justify-content:center}
.ambw.ambb-full [data-ambb-review]+.ambw-small+.ambw-seek{margin-top:10px}
@media (max-height:500px) and (orientation:landscape){
  .ambw.ambb-full .ambw-in{max-width:none;padding-top:max(4px,env(safe-area-inset-top));padding-bottom:max(4px,env(safe-area-inset-bottom))}
  .ambw.ambb-full .ambw-top{min-height:28px}
  .ambw.ambb-full .ambb-bar-wrap .msxm-row.cc,.ambw.ambb-full .ambb-bar-wrap .msxm-row.cc.n5{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:360px){.ambw-top{font-size:11px;gap:4px}.ambw-top>span{white-space:nowrap}.ambw-top .ambw-btn2{padding-left:8px;padding-right:8px}}
/* ---- 試合の見せ方(2026-11-14): 入場・NEXT・実況・決着・結果 ---- */
.ambb-op{position:fixed;inset:0;z-index:9700;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#3b1d6e 0%,#160f2e 60%,#0b0818 100%);color:#fff;cursor:pointer;animation:ambbFade .3s ease-out both}
.ambb-op:before{content:"";position:absolute;inset:-20%;background:linear-gradient(160deg,#38bdf833 0 46%,#0000 46% 54%,#f472b633 54% 100%);animation:ambbSlash .5s ease-out both}
.ambb-op-in{position:relative;max-width:460px;height:100%;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));display:flex;flex-direction:column;justify-content:center;gap:10px}
.ambb-op-ttl{text-align:center;animation:ambbDrop .5s cubic-bezier(.2,1.5,.4,1) both}
.ambb-op-ttl b{display:block;font-size:30px;font-weight:900;letter-spacing:.06em;color:#fde047;text-shadow:0 3px 0 #92400e,0 0 18px #fde04788}
.ambb-op-ttl small{display:inline-block;margin-top:4px;font-size:11.5px;font-weight:900;color:#e2e8f0;background:#0f172acc;border-radius:99px;padding:2px 12px}
.ambb-op-side{border-radius:16px;padding:9px 10px;background:#0f172a99;border:2px solid #38bdf8aa;animation:ambbInR .45s .15s cubic-bezier(.2,.9,.3,1) both}
.ambb-op-side.A{border-color:#f472b6aa;animation:ambbInL .45s .5s cubic-bezier(.2,.9,.3,1) both}
.ambb-op-who{display:flex;align-items:center;gap:8px}
.ambb-op-side.B .ambb-op-who{flex-direction:row-reverse;text-align:right}
.ambb-op-who img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #fff6;background:#312e5a;flex:none}
.ambb-op-who b{display:block;font-size:15px;font-weight:900}
.ambb-op-who small{display:block;font-size:11px;color:#cbd5e1}
.ambb-op-mons{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}
.ambb-op-mons>div{text-align:center;animation:ambbPop .4s cubic-bezier(.2,1.6,.4,1) both;min-width:0}
.ambb-op-mons img{display:block;width:100%;height:64px;object-fit:contain;filter:drop-shadow(0 4px 6px #0008)}
.ambb-op-side.A .ambb-op-mons img{transform:scaleX(-1)}
.ambb-op-mons em{display:block;font-style:normal;font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ambb-op-mons i{display:block;font-style:normal;font-size:9.5px;color:#a5b4fc}
.ambb-op-say{margin:6px 0 0;font-size:12px;line-height:1.45;color:#fff;background:#ffffff14;border-radius:10px;padding:5px 8px;animation:ambbFade .4s 1s both}
.ambb-op-side.A .ambb-op-say{animation-delay:1.5s}
.ambb-op-vs{display:flex;align-items:center;gap:10px;animation:ambbStamp .5s .35s cubic-bezier(.2,1.6,.4,1) both}
.ambb-op-vs i{flex:1;height:3px;background:linear-gradient(90deg,#0000,#fde047,#0000)}
.ambb-op-vs b{font-size:40px;font-weight:900;font-style:italic;color:#fde047;text-shadow:3px 0 0 #b91c1c,-3px 0 0 #b91c1c,0 3px 0 #b91c1c,0 -3px 0 #b91c1c,0 0 22px #f87171}
.ambb-op-tap{text-align:center;font-size:12px;font-weight:900;color:#fde68a;animation:ambbBlink 1.2s 1.8s ease-in-out infinite both}
.ambw.ambb-full .ambw-log .msa-call+p:nth-last-child(n+2){display:none}
.ambb-hero{position:relative;overflow:hidden;border-radius:16px;margin-top:8px;padding:12px 10px 10px;background:#1e1a36 center/cover no-repeat;border:2px solid #fde04788;text-align:center}
.ambb-hero.l{border-color:#64748b}
.ambb-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0008,#160f2ee6 80%)}
.ambb-hero>*{position:relative}
.ambb-hero .ambw-res{margin:0;background:none;border:0;padding:0}
.ambb-hero-stamp{display:inline-block;font-size:30px;font-weight:900;font-style:italic;color:#fde047;text-shadow:2px 0 0 #92400e,-2px 0 0 #92400e,0 3px 0 #92400e;animation:ambbStamp .5s cubic-bezier(.2,1.6,.4,1) both}
.ambb-hero.l .ambb-hero-stamp{color:#cbd5e1;text-shadow:0 3px 0 #334155}
.ambb-mvp{display:flex;align-items:center;gap:10px;margin-top:8px;padding:8px;border-radius:12px;background:#0f172acc;text-align:left}
.ambb-mvp img{width:76px;height:76px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 6px #000a)}
.ambb-mvp-badge{display:inline-block;font-size:11px;font-weight:900;color:#422006;background:linear-gradient(90deg,#fde047,#f59e0b);border-radius:6px;padding:0 8px;margin-bottom:2px}
.ambb-mvp b{display:block;font-size:16px}
.ambb-mvp small{display:block;font-size:11px;color:#cbd5e1}
.ambb-hero-talk{display:flex;align-items:center;gap:8px;margin-top:8px;text-align:left;font-size:12.5px;line-height:1.45}
.ambb-hero-talk img{width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:top;border:2px solid #fff6;background:#312e5a;flex:none}
.ambb-hero-talk p{margin:0;background:#fff;color:#1e1b4b;border-radius:12px;padding:5px 9px;flex:1}
.ambb-star{display:grid;grid-template-columns:40px 1fr auto;align-items:center;gap:8px;padding:6px 0;border-top:1px dashed rgba(255,255,255,.12)}
.ambb-star:first-of-type{border-top:0}
.ambb-star img{width:40px;height:40px;object-fit:contain}
.ambb-star b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.ambb-star .ambw-small{font-size:10.5px}
.ambb-star em{font-style:normal;font-size:16px;font-weight:900;color:#fde047;text-align:right}
.ambb-star em small{display:block;font-size:9.5px;color:#cbd5e1}
.ambb-star.mvp b:after{content:"MVP";margin-left:6px;font-size:9.5px;color:#422006;background:#fde047;border-radius:5px;padding:0 5px;vertical-align:1px}
@keyframes ambbFade{from{opacity:0}to{opacity:1}}
@keyframes ambbSlash{from{transform:translateX(-30%) skewX(-10deg);opacity:0}to{transform:none;opacity:1}}
@keyframes ambbDrop{0%{opacity:0;transform:translateY(-30px) scale(1.3)}100%{opacity:1;transform:none}}
@keyframes ambbInL{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}
@keyframes ambbInR{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}
@keyframes ambbPop{0%{opacity:0;transform:translateY(16px) scale(.5)}100%{opacity:1;transform:none}}
@keyframes ambbStamp{0%{opacity:0;transform:scale(2.6)}60%{opacity:1;transform:scale(.9)}100%{opacity:1;transform:scale(1)}}
@keyframes ambbBlink{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes ambbNext{0%{opacity:0}12%{opacity:1}82%{opacity:1}100%{opacity:0}}
@keyframes ambbCall{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
@keyframes ambbSpin{to{transform:rotate(360deg)}}
@keyframes ambbHero{0%{opacity:0;transform:translateY(40px) scale(.6)}100%{opacity:1;transform:none}}
@keyframes ambbHop{0%,100%{transform:none}30%{transform:translateY(-14px)}50%{transform:none}}
@media (prefers-reduced-motion:reduce){.ambb-op,.ambb-op *,.ambb-hero-stamp{animation:none!important}}
@media (max-height:640px){.ambb-op-mons img{height:46px}.ambb-op-ttl b{font-size:24px}.ambb-op-vs b{font-size:30px}}
`;
const AMBB_TALK = Object.freeze({
  mua: {
    in: '「みんな見てるよ! いつもどおりで だいじょうぶ!」',
    next: '「つぎ、おねがい! {n}!」',
    win: '「やったー! みんな すごかったよ!」',
    lose: '「くやしいね… でも次は きっと勝てるよ!」',
    mvp: '「{n}、いちばん がんばってたね!」'
  },
  atsu: {
    in: '「最初から全開でいけ!」',
    next: '「{n}、出番だ! ぶちかませ!」',
    win: '「よっしゃあ! これが おれたちの力だ!」',
    lose: '「…チッ。鍛え直しだな」',
    mvp: '「{n}、今日の主役は おまえだ!」'
  },
  kiki: {
    in: '「そのまま、まっすぐ…!」',
    next: '「{n}… おねがい」',
    win: '「…勝てた。すごく うれしい」',
    lose: '「…つぎは、負けない」',
    mvp: '「{n}… かっこよかった」'
  },
  momosuke: {
    in: '「ここが見せ場だよ! いちばん目立っちゃお!」',
    next: '「{n}、主役交代〜! かましちゃって!」',
    win: '「最高のステージだったね〜!」',
    lose: '「あ〜ん、くやしい! リベンジするよ!」',
    mvp: '「{n}、今日いちばん目立ってた!」'
  },
  dra: {
    in: '「教えたとおりに。おまえならできる」',
    next: '「{n}、落ち着いていけ」',
    win: '「よくやった。胸を張れ」',
    lose: '「負けから学べ。次へつなげるぞ」',
    mvp: '「{n}、見事だった」'
  },
  kyuko: {
    in: '「相手の動き、もう見えてるよ」',
    next: '「{n}、読みどおりに動いて」',
    win: '「ふふ、読みどおりだったね」',
    lose: '「読み負けたか… 作戦を練り直そう」',
    mvp: '「{n}、いい動きだったよ」'
  },
  sorashido: {
    in: '「計算どおりっす! 落ち着いていきましょう!」',
    next: '「{n}、ここからが見せどころっす!」',
    win: '「完璧っす! 計算どおりっすね!」',
    lose: '「計算ちがいっす… データを取り直しましょう」',
    mvp: '「{n}の数字、すごいっす!」'
  },
  erubin: {
    in: '「ちゃんと見てるからね」',
    next: '「{n}、だいじょうぶ。見てるよ」',
    win: '「えらかったね。ちゃんと見てたよ」',
    lose: '「よくがんばったよ。ゆっくり次に備えよう」',
    mvp: '「{n}、えらかったね」'
  }
});
const AMBB_TALK_DEF = Object.freeze({
  in: '「いっしょに がんばろう!」',
  next: '「{n}、おねがい!」',
  win: '「やったね! 勝ったよ!」',
  lose: '「くやしいね… 次はがんばろう」',
  mvp: '「{n}、がんばったね!」'
});
const ambbTalk = (aid, k, n) => String((AMBB_TALK[aid] || {})[k] || AMBB_TALK_DEF[k] || '').split('{n}').join(n || '');
const ambbAsst = id => typeof ASSISTANT_LIST !== 'undefined' ? ASSISTANT_LIST.find(a => a.id === id) || null : null;
const ambbFace = (id, ex) => {
  const a = ambbAsst(id);
  return a && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(a, ex || 'normal') : '';
};
const ambbMonImg = sp => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp] || {}).imgUrl || '';
const ambbSe = k => {
  if (typeof msaSe === 'function') msaSe(k);
};
const ambbIsNext = (log, k) => msaIsNext(log, k);
const ambbStarsOf = (log, side, n) => {
  const out = Array.from({
    length: n
  }, () => ({
    dmg: 0,
    hit: 0,
    n: 0,
    crit: 0,
    ko: 0
  }));
  let act = 0,
    foeAct = 0;
  const foe = side === 'A' ? 'B' : 'A';
  for (const e of log) {
    if ((e.ev === 'enter' || e.ev === 'swap') && e.side === side && Number.isFinite(e.i)) act = e.i;
    if ((e.ev === 'enter' || e.ev === 'swap') && e.side === foe) foeAct = e.i;
    const i = e.side === side && Number.isFinite(e.i) ? e.i : act;
    if (e.ev === 'tech' && e.side === side && out[i]) {
      out[i].n++;
      if (e.hit) {
        out[i].hit++;
        out[i].dmg += e.dmg || 0;
      }
      if (e.crit) out[i].crit++;
    }
    if (e.ev === 'ko' && e.side === foe && out[act]) out[act].ko++;
  }
  void foeAct;
  return out;
};
const ambbMvpOf = stars => {
  let b = -1,
    bs = -1;
  stars.forEach((s, i) => {
    const sc = s.dmg + s.ko * 120;
    if (sc > bs) {
      bs = sc;
      b = i;
    }
  });
  return b;
};
function AmbbOpening({
  teams,
  title,
  sub,
  plan,
  nameA,
  nameB,
  quick,
  onGo
}) {
  const done = useRef(false);
  const go = () => {
    if (done.current) return;
    done.current = true;
    ambbSe('matchReady');
    onGo();
  };
  useEffect(() => {
    ambbSe('swap');
    const t = setTimeout(go, quick ? 1800 : 4600);
    return () => clearTimeout(t);
  }, []);
  const side = sd => {
    const t = teams[sd],
      aid = t.assistantId;
    return React.createElement("div", {
      className: `ambb-op-side ${sd}`
    }, React.createElement("div", {
      className: "ambb-op-who"
    }, React.createElement("img", {
      src: ambbFace(aid, 'normal'),
      alt: ""
    }), React.createElement("div", null, React.createElement("b", null, sd === 'A' ? nameA : nameB), sd === 'A' && plan ? React.createElement("small", null, "作戦: ", plan) : React.createElement("small", null, t.members.length, "体"))), React.createElement("div", {
      className: "ambb-op-mons"
    }, t.members.map((m, i) => React.createElement("div", {
      key: i,
      style: {
        animationDelay: `${(sd === 'B' ? 0.25 : 0.65) + i * 0.12}s`
      }
    }, React.createElement("img", {
      src: ambbMonImg(m.species),
      alt: ""
    }), React.createElement("em", null, m.name), React.createElement("i", null, i === 0 ? '先頭' : `${i + 1}番手`)))), React.createElement("p", {
      className: "ambb-op-say"
    }, ambbTalk(aid, 'in')));
  };
  return React.createElement("div", {
    className: "ambb-op",
    "data-ambb-opening": true,
    onClick: go,
    role: "button",
    "aria-label": "試合を始める"
  }, React.createElement("div", {
    className: "ambb-op-in"
  }, React.createElement("div", {
    className: "ambb-op-ttl"
  }, React.createElement("b", null, title), React.createElement("small", null, sub)), side('B'), React.createElement("div", {
    className: "ambb-op-vs",
    "aria-hidden": "true"
  }, React.createElement("i", null), React.createElement("b", null, "VS"), React.createElement("i", null)), side('A'), React.createElement("div", {
    className: "ambb-op-tap"
  }, "タップで試合開始 ▶")));
}
function AmbbFinish({
  win,
  hero,
  rounds,
  reason,
  meId,
  venueImg,
  onGo
}) {
  const k = win === 'A' ? 'w' : win === 'draw' ? 'd' : 'l';
  return React.createElement(MsaFinish, {
    win: win,
    hero: hero,
    rounds: rounds,
    reason: reason,
    venueImg: venueImg,
    onGo: onGo,
    coach: {
      face: ambbFace(meId, k === 'w' ? 'happy' : k === 'l' ? 'sad' : 'normal'),
      name: (ambbAsst(meId) || {}).name || '',
      line: ambbTalk(meId, k === 'w' ? 'win' : 'lose')
    }
  });
}
function AssistantMasmonBattleBeta({
  assistantId,
  foeAssistantId,
  presetFriend,
  preview,
  tryPvp,
  onClose
}) {
  const save = useAmbbSave();
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [phase, setPhase] = useState('prep');
  const [opening, setOpening] = useState(false);
  const finSeenRef = useRef('');
  const [bg, setBg] = useState(() => typeof msaBgRead === 'function' ? msaBgRead() : 'arena');
  if (typeof useMhBattleBgmHold === 'function') useMhBattleBgmHold(phase === 'watch' || phase === 'finish' || phase === 'review', typeof successSoundBgm === 'function' ? successSoundBgm('cupMatch') : null);
  const [battle, setBattle] = useState(null);
  const [pos, setPos] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ifs, setIfs] = useState(null);
  const [ask, setAsk] = useState(null);
  const [src, setSrc] = useState(null);
  const rootRef = useRef(null);
  useEffect(() => {
    if (rootRef.current) rootRef.current.scrollTop = 0;
  }, [phase]);
  useEffect(() => {
    let alive = true;
    if (!engine && typeof ambwLoadEngine === 'function') ambwLoadEngine().then(e => {
      if (!alive) return;
      if (e) setEngine(e);else setLoadFailed(true);
    });
    (async () => {
      try {
        if (typeof ASSISTANT_MASMON_STORE !== 'undefined') await ASSISTANT_MASMON_STORE.load();
        if (!preview && typeof amgTick === 'function') for (const a of ambbAssistantsWithRows()) await amgTick(a.id);else if (typeof AMG_STORE !== 'undefined') await AMG_STORE.load();
      } catch (_) {}
      if (alive) setTicked(true);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const ready = !!(engine && engine.BALANCE && typeof engine.simulate === 'function' && typeof engine.unitFromGrow === 'function');
  const catalog = useMemo(() => {
    if (!ready) return null;
    try {
      return engine.buildCatalog({
        ALL_PLAYER_MONSTERS,
        ASSISTANT_MASMON_TECHS: ambwTechTable()
      });
    } catch (e) {
      return null;
    }
  }, [ready]);
  const holders = useMemo(() => ticked ? ambbAssistantsWithRows() : [], [ticked]);
  const meId = assistantId && holders.some(a => a.id === assistantId) ? assistantId : (holders[0] || {}).id || assistantId || '';
  const me = typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === meId) || null;
  const last = save.last[meId] || {
    size: 3,
    order: [],
    plan: 'omakase',
    swap: 'omakase',
    foe: ''
  };
  const [mode, setMode] = useState(null);
  const [pick, setPick] = useState(null);
  const modeNow = mode || save.mode[meId] || 'auto';
  const myRows = useMemo(() => ticked && meId ? ambbRowsOf(meId) : [], [ticked, meId]);
  const myUnits = useMemo(() => ready && catalog && myRows.length ? ambbUnitsOf(engine, meId, myRows) : [], [ready, catalog, myRows]);
  const foes = holders.filter(a => a.id !== meId);
  const foeId = pick && pick.foe || (foeAssistantId && foes.some(a => a.id === foeAssistantId) ? foeAssistantId : '') || (foes.some(a => a.id === last.foe) ? last.foe : '') || (foes[0] || {}).id || '';
  const sel = pick || {
    size: last.size,
    order: last.order,
    plan: last.plan,
    swap: last.swap,
    foe: foeId
  };
  const setSel = patch => setPick({
    ...sel,
    foe: foeId,
    ...patch
  });
  const sizeMax = Math.max(1, Math.min(3, myUnits.length || 1));
  const size = Math.max(1, Math.min(sizeMax, sel.size || 3));
  const byTotal = myUnits.slice().sort((a, b) => b.total - a.total);
  const unitOf = k => myUnits.find(x => ambbRowKey(x.row) === k);
  const picked = (!pick && !sel.order.length ? byTotal.slice(0, size).map(u => ambbRowKey(u.row)) : sel.order).filter(unitOf).slice(0, size);
  const chosen = (() => {
    if (modeNow === 'auto') return byTotal.slice(0, size);
    const out = picked.map(unitOf);
    for (const u of byTotal) if (out.length < size && !out.includes(u)) out.push(u);
    return out;
  })();
  const toggleOrder = k => {
    const has = picked.includes(k);
    setSel({
      order: has ? picked.filter(x => x !== k) : [...picked, k].slice(-size)
    });
  };
  const foeUnits = useMemo(() => ready && catalog && foeId ? ambbUnitsOf(engine, foeId, ambbRowsOf(foeId)).sort((a, b) => b.total - a.total) : [], [ready, catalog, foeId, ticked]);
  const foeTeam = () => {
    const rows = ambbRowsOf(foeId);
    const units = foeUnits.slice(0, size);
    return {
      assistantId: foeId,
      tactics: ambbTacticsOf(foeId, rows),
      members: units.map(u => u.unit)
    };
  };
  const [ctlNow, setCtlNow] = useState(() => typeof msaCtlRead === 'function' ? msaCtlRead() : 'manual');
  const putCtl = v => {
    const n = v === 'auto' ? 'auto' : 'manual';
    if (!preview && typeof msaCtlWrite === 'function') msaCtlWrite(n);
    setCtlNow(n);
  };
  const set = {
    ...(save.set || normalizeAmbbSet(null)),
    ctl: ctlNow
  };
  const setSet = patch0 => {
    const {
      ctl: ctlP,
      ...patch
    } = patch0 || {};
    if (ctlP) putCtl(ctlP);
    if (!Object.keys(patch).length) return;
    const next = normalizeAmbbSet({
      ...(save.set || normalizeAmbbSet(null)),
      ...patch
    });
    if (!ambbSave(s => ({
      ...s,
      set: next
    }))) AMBB_STORE.set({
      ...AMBB_STORE.state,
      set: next
    });
  };
  const lite = set.fx === 'lite';
  const lastSeedRef = useRef('');
  const start = () => {
    if (!ready || !catalog || !chosen.length || !foeId) return;
    const plan = modeNow === 'auto' ? 'omakase' : sel.plan,
      swap = modeNow === 'auto' ? 'omakase' : sel.swap;
    const teamA = {
      assistantId: meId,
      tactics: ambbTacticsOf(meId, chosen.map(u => u.row)),
      plan: ambbPlanOf(engine, plan),
      swapPace: ambbSwapOf(engine, swap),
      members: chosen.map(u => u.unit)
    };
    const fb = foeTeam();
    const teamB = {
      assistantId: fb.assistantId,
      tactics: fb.tactics,
      members: fb.members
    };
    const seed = set.seedLock && lastSeedRef.current ? lastSeedRef.current : `ambb-${meId}-${fb.assistantId}-${Date.now()}`;
    lastSeedRef.current = seed;
    const opts = ambbMatchOpts(set);
    let r,
      match = null;
    try {
      if (set.ctl === 'manual' && typeof engine.createMatch === 'function') {
        match = engine.createMatch({
          seed,
          catalog,
          teamA,
          teamB,
          ...opts,
          trace: true,
          control: {
            A: 'human'
          }
        });
        r = match.result() || {
          log: match.log.slice(),
          winner: null,
          rounds: 0
        };
      } else r = engine.simulate({
        seed,
        catalog,
        teamA,
        teamB,
        ...opts,
        trace: true
      });
    } catch (e) {
      return;
    }
    const st = r.log[0] || {};
    setBattle({
      id: `${seed}-${Date.now()}`,
      seed,
      opts,
      r,
      match,
      frames: ambwFramesOf(r.log),
      teamA,
      teamB,
      units: chosen,
      maxHp: {
        A: st.aHp || [],
        B: st.bHp || []
      },
      moves: {
        A: st.aMoves || [],
        B: st.bMoves || []
      },
      plan,
      swap
    });
    setPos(0);
    setPaused(false);
    setIfs(null);
    setOpening(true);
    setPhase('watch');
    ambbSave(s => ({
      ...s,
      mode: {
        ...s.mode,
        [meId]: modeNow
      },
      last: {
        ...s.last,
        [meId]: {
          size,
          order: chosen.map(u => ambbRowKey(u.row)),
          plan: sel.plan,
          swap: sel.swap,
          foe: fb.assistantId
        }
      }
    }));
  };
  const pvp = ambbPvpOn() && !preview || !!tryPvp && typeof masmonPvpChallenge === 'function';
  const rest = !pvp && !preview && ambbPvpRest();
  const srcNow = pvp ? src || (presetFriend ? 'friend' : foes.length ? 'local' : 'friend') : 'local';
  const restFriend = rest && src === 'friend';
  const startPvp = (m, foe) => {
    if (!ready || !catalog || !m || !m.teamA || !m.teamB) return;
    const teamA = {
      ...m.teamA,
      assistantId: m.teamA.assistantId || meId
    };
    const teamB = {
      ...m.teamB,
      assistantId: m.teamB.assistantId || foe.assistantId
    };
    let r;
    try {
      r = engine.simulate({
        seed: m.seed,
        catalog,
        teamA,
        teamB,
        balance: m.balance || 'A',
        trace: true
      });
    } catch (e) {
      return;
    }
    let plain = null;
    try {
      plain = engine.simulate({
        seed: m.seed,
        catalog,
        teamA,
        teamB,
        balance: m.balance || 'A'
      });
    } catch (_) {
      plain = null;
    }
    const same = !!plain && plain.winner === m.winner && plain.rounds === m.rounds && (!m.digest || plain.digest === m.digest);
    const st = r.log[0] || {};
    const units = chosen.filter(u => teamA.members.some(x => x.species === u.unit.species && x.name === u.unit.name));
    setBattle({
      id: `pvp-${m.id}`,
      seed: m.seed,
      r: {
        ...r,
        winner: m.winner || r.winner
      },
      frames: ambwFramesOf(r.log),
      teamA,
      teamB,
      units: units.length ? units : chosen,
      maxHp: {
        A: st.aHp || [],
        B: st.bHp || []
      },
      moves: {
        A: st.aMoves || [],
        B: st.bMoves || []
      },
      pvp: {
        kind: m.kind,
        rated: m.rated,
        rating: m.rating,
        oppRating: m.oppRating,
        remaining: m.remaining,
        same,
        foeName: foe.name
      }
    });
    setPos(0);
    setPaused(false);
    setIfs(null);
    setOpening(true);
    setPhase('watch');
  };
  const speed = save.speed || 'x1';
  const setSpeed = id => {
    if (!ambbSave(s => ({
      ...s,
      speed: id
    }))) AMBB_STORE.set({
      ...AMBB_STORE.state,
      speed: id
    });
  };
  useEffect(() => {
    if (phase !== 'watch' || !battle || paused || opening) return undefined;
    const log = battle.r.log;
    if (pos >= log.length - 1) {
      if (battle.match && !battle.match.done()) return undefined;
      const t = setTimeout(() => {
        const first = finSeenRef.current !== battle.id;
        finSeenRef.current = battle.id;
        setPhase(first ? 'finish' : 'review');
      }, 1100);
      return () => clearTimeout(t);
    }
    const sp = AMBW_SPEEDS.find(s => s.id === speed) || AMBW_SPEEDS[0];
    const cur = log[pos] || {};
    const team = cur.side === 'A' ? battle.teamA : cur.side === 'B' ? battle.teamB : null;
    const f = {
      x1: 1,
      x2: 0.55,
      x4: 0.3
    }[speed];
    const ms0 = f && typeof msaStepMs === 'function' ? Math.round(msaStepMs(cur, team, lite || typeof msaReduce === 'function' && msaReduce(), log, f) * f) : sp.ms;
    const ms = ms0 + (ambbIsNext(log, pos) ? Math.round(MSA_NEXT_MS * (f && !lite ? f : 0.4)) : 0);
    const t = setTimeout(() => {
      let next = pos + 1;
      if (speed === 'hl') while (next < log.length - 1 && !ambwIsHighlight(log[next], battle.maxHp)) next++;
      setPos(next);
    }, ms);
    return () => clearTimeout(t);
  }, [phase, battle, pos, paused, speed, lite, opening]);
  useEffect(() => {
    if (phase !== 'review' && phase !== 'finish' || !battle || battle.pvp) return;
    ambbSave(s => {
      if (s.done.includes(battle.id)) return s;
      const rc = s.rec[meId] || {
        w: 0,
        l: 0,
        d: 0
      };
      const k = battle.r.winner === 'A' ? 'w' : battle.r.winner === 'B' ? 'l' : 'd';
      return {
        ...s,
        rec: {
          ...s.rec,
          [meId]: {
            ...rc,
            [k]: rc[k] + 1
          }
        },
        done: [...s.done, battle.id]
      };
    });
  }, [phase, battle]);
  useEffect(() => {
    if (preview || phase !== 'review' && phase !== 'finish' || !battle || typeof amgbBattleOnce !== 'function') return;
    try {
      amgbBattleOnce(battle.id, meId, (battle.units || []).map(u => u && u.row).filter(Boolean), battle.pvp ? 'pvp' : 'peer', battle.r && battle.r.winner === 'A');
    } catch (_) {}
  }, [phase, battle]);
  useEffect(() => {
    if (phase !== 'review' || !battle || ifs) return undefined;
    const t = setTimeout(() => {
      const N = 20;
      const winsWith = key => {
        const members = battle.teamA.members.map(m => key ? {
          ...m,
          stats: {
            ...m.stats,
            [key]: Math.round((Number(m.stats && m.stats[key]) || 100) * 1.1)
          }
        } : m);
        let w = 0;
        for (let k = 0; k < N; k++) {
          const r = engine.simulate({
            seed: `${battle.seed}-if-${k}`,
            catalog,
            teamA: {
              ...battle.teamA,
              members
            },
            teamB: battle.teamB,
            ...(battle.opts || {})
          });
          if (r.winner === 'A') w++;else if (r.winner === 'draw') w += 0.5;
        }
        return w;
      };
      const base = winsWith(null);
      const list = engine.STAT_KEYS.map(k => ({
        k,
        w: winsWith(k)
      })).sort((a, b) => b.w - a.w);
      setIfs({
        n: N,
        base,
        best: list[0],
        list
      });
    }, 80);
    return () => clearTimeout(t);
  }, [phase, battle, ifs]);
  const syncManual = m => {
    const res = m.result();
    const log = res ? res.log : m.log.slice();
    setBattle(b => b && b.match === m ? {
      ...b,
      r: res || {
        ...b.r,
        log
      },
      frames: ambwFramesOf(log)
    } : b);
    return log.length;
  };
  const manualPick = c => {
    const m = battle && battle.match;
    if (!m) return;
    const busy = pos < battle.r.log.length - 1;
    if (busy) return;
    if (typeof msaSe === 'function') msaSe('decide');
    const r = m.choose(c);
    if (r && r.ok) {
      syncManual(m);
      setPos(p => p + 1);
      setPaused(false);
    }
  };
  const manualAuto = () => {
    const m = battle && battle.match;
    if (!m) return;
    putCtl('auto');
    m.auto('A');
    syncManual(m);
    setPaused(false);
  };
  const [techList, setTechList] = useState(null);
  const [repEdit, setRepEdit] = useState(null);
  const [repSheet, setRepSheet] = useState(null);
  const repOf = k => k && save.rep && save.rep[meId] && save.rep[meId][k] || null;
  const putRep = (k, ids) => {
    const fn = s => {
      const mine = {
        ...((s.rep || {})[meId] || {})
      };
      if (ids) mine[k] = ids;else delete mine[k];
      return {
        ...s,
        rep: {
          ...(s.rep || {}),
          [meId]: mine
        }
      };
    };
    if (!ambbSave(fn)) AMBB_STORE.set(normalizeAssistantMasmonBattleSave(fn(AMBB_STORE.state)));
  };
  const setRep = (k, d, id) => {
    if (!k) return;
    const nx = (repOf(k) || [null, null, null, null]).slice();
    nx[d] = id;
    putRep(k, nx);
  };
  const repKeyOf = i => {
    const m = battle && battle.teamA && battle.teamA.members[i];
    if (!m || !Array.isArray(battle.units)) return null;
    const u = battle.units.find(x => x.unit === m) || battle.units.find(x => x.unit && x.unit.species === m.species && x.unit.name === m.name);
    return u ? ambbRowKey(u.row) : null;
  };
  const repIdsAt = (side, fr) => {
    const i = fr.act[side],
      t = side === 'A' ? battle.teamA : battle.teamB;
    const items = ambwTechItems(catalog, t.members[i], (battle.moves[side] || [])[i]);
    const k = side === 'A' ? repKeyOf(i) : null;
    return {
      k,
      items,
      ids: msaRepIds(items, side === 'A' ? repOf(k) : null),
      name: (t.members[i] || {}).name || ''
    };
  };
  const benchOf = (side, fr) => {
    const t = side === 'A' ? battle.teamA : battle.teamB;
    const ms = t && t.members || [];
    if (ms.length < 2) return null;
    return React.createElement("span", {
      className: "ambw-bench",
      "data-ambb-bench": side
    }, ms.map((m, j) => j === fr.act[side] ? null : React.createElement("span", {
      key: j,
      className: `ambw-bn ${fr.hp[side][j] <= 0 ? 'dead' : ''}`
    }, React.createElement("img", {
      src: (ALL_PLAYER_MONSTERS[m.species] || {}).imgUrl,
      alt: ""
    }), React.createElement("i", {
      style: {
        width: `${Math.max(0, Math.round(fr.hp[side][j] / ((battle.maxHp[side] || [])[j] || 1) * 100))}%`
      }
    }))));
  };
  useEffect(() => {
    if (typeof msaFitTechNames === 'function') msaFitTechNames();
  });
  const manualNow = !!(battle && battle.match && !battle.match.done() && pos >= battle.r.log.length - 1 && phase === 'watch');
  useEffect(() => {
    if (!manualNow) return;
    const box = rootRef.current,
      el = box && box.querySelector('[data-ambb-manual]');
    if (!box || !el || box.scrollHeight <= box.clientHeight) return;
    const r = el.getBoundingClientRect(),
      b = box.getBoundingClientRect();
    const over = r.bottom - b.bottom + 8;
    if (over > 0) box.scrollTop += Math.min(over, Math.max(0, r.top - b.top - 8));
  }, [manualNow, pos]);
  const nameOf = id => (typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === id) || {}).name || id;
  const faceOf = id => {
    const a = typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(x => x.id === id);
    return a ? assistantFaceSrc(a, 'normal') : '';
  };
  const rec = save.rec[meId] || {
    w: 0,
    l: 0,
    d: 0
  };
  const shownF = typeof useMsaShownFrame === 'function' ? useMsaShownFrame(battle ? battle.r.log : [], battle ? battle.frames : [], pos, battle ? {
    A: battle.teamA,
    B: battle.teamB
  } : {}, {
    x1: 1,
    x2: 0.55,
    x4: 0.3
  }[speed] || 1, lite) : null;
  let body = null;
  if (!ticked || !ready && !loadFailed) {
    body = React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("p", {
      className: "ambw-small"
    }, "対戦のじゅんびをしています…"));
  } else if (!ready || !catalog) {
    body = React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("p", {
      className: "ambw-small"
    }, "対戦の計算を読み込めませんでした。通信のよいところで、もう1度開いてください。"));
  } else if (!me || !myUnits.length) {
    body = React.createElement("div", {
      className: "ambw-card",
      "data-ambb-empty": true
    }, React.createElement("p", {
      className: "ambw-small"
    }, "対戦に出せるマスモンがいません。助手ライフで、助手がマスモンを迎えると対戦できます。"));
  } else if (phase === 'prep') {
    const plan = AMBB_PLANS.find(p => p.id === sel.plan) || AMBB_PLANS[0];
    body = React.createElement("div", {
      "data-ambb-prep": true
    }, (pvp || rest) && React.createElement("div", {
      className: "ambb-tabs",
      style: {
        marginBottom: 8
      }
    }, React.createElement("button", {
      "data-ambb-src": "local",
      className: srcNow === 'local' && !restFriend ? 'on' : '',
      onClick: () => setSrc('local')
    }, "🏠 この端末の助手"), React.createElement("button", {
      "data-ambb-src": "friend",
      className: srcNow === 'friend' || restFriend ? 'on' : '',
      onClick: () => setSrc('friend')
    }, "👥 フレンドの助手")), restFriend && React.createElement("div", {
      className: "ambw-card",
      "data-ambb-pvp-rest": true,
      style: {
        textAlign: 'center'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 15
      }
    }, "フレンド対戦はお休み中"), React.createElement("p", {
      className: "ambw-small",
      style: {
        marginTop: 6
      }
    }, "いまはフレンドの助手と対戦できません。再開は更新履歴でお知らせします。この端末の助手どうしの対戦は、いつもどおり遊べます。")), !restFriend && React.createElement(React.Fragment, null, srcNow === 'local' && React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("div", {
      className: "ambb-vs"
    }, React.createElement("img", {
      src: faceOf(meId),
      alt: ""
    }), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("b", {
      style: {
        fontSize: 15
      }
    }, me.name), React.createElement("div", {
      className: "ambw-small"
    }, (engine.STYLES[meId] || {}).label || '', "・", rec.w, "勝 ", rec.l, "敗", rec.d ? ` ${rec.d}分` : '')), React.createElement("b", {
      style: {
        color: '#f9a8d4'
      }
    }, "VS"), React.createElement("div", {
      style: {
        flex: 1,
        textAlign: 'right'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 15
      }
    }, foeId ? nameOf(foeId) : '?'), React.createElement("div", {
      className: "ambw-small"
    }, foeId ? (engine.STYLES[foeId] || {}).label || '' : 'まだいません')), foeId ? React.createElement("img", {
      src: faceOf(foeId),
      alt: ""
    }) : null), foes.length > 1 && React.createElement("div", {
      className: "ambb-tabs",
      style: {
        marginTop: 8
      },
      "data-ambb-foes": true
    }, foes.map(a => React.createElement("button", {
      key: a.id,
      "data-ambb-foe": a.id,
      className: a.id === foeId ? 'on' : '',
      onClick: () => setSel({
        foe: a.id
      })
    }, a.name))), !foes.length && React.createElement("p", {
      className: "ambw-small",
      style: {
        marginTop: 6
      }
    }, "ほかの助手がマスモンを迎えたら対戦できます。")), React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("div", {
      className: "ambb-tabs"
    }, React.createElement("button", {
      "data-ambb-mode": "auto",
      className: modeNow === 'auto' ? 'on' : '',
      onClick: () => setMode('auto')
    }, "🤝 おまかせ", React.createElement("small", null, me.name, "が出る順と作戦を決める")), React.createElement("button", {
      "data-ambb-mode": "self",
      className: modeNow === 'self' ? 'on' : '',
      onClick: () => setMode('self')
    }, "✋ 自分で決める", React.createElement("small", null, "出る順番・作戦・交代")))), modeNow === 'self' && React.createElement("div", {
      className: "ambw-card",
      "data-ambb-self": true
    }, React.createElement("div", {
      className: "ambw-small"
    }, "出るマスモンと順番(押した順に出ます)", picked.length < size ? `・あと ${size - picked.length} 体は能力の高い順` : ''), React.createElement("div", {
      className: "ambb-mons"
    }, myUnits.map(u => {
      const k = ambbRowKey(u.row),
        at = picked.indexOf(k);
      return React.createElement("button", {
        key: k,
        "data-ambb-mon": k,
        className: `ambb-mon ${at >= 0 ? 'on' : ''}`,
        onClick: () => toggleOrder(k)
      }, at >= 0 && React.createElement("i", null, at + 1), React.createElement("img", {
        src: ALL_PLAYER_MONSTERS[u.row.monster].imgUrl,
        alt: ""
      }), React.createElement("b", null, u.row.nick || ALL_PLAYER_MONSTERS[u.row.monster].name), React.createElement("small", null, "Lv", u.entry && u.entry.lv || 1, "・", u.total));
    })), React.createElement("div", {
      className: "ambw-small",
      style: {
        marginTop: 10
      }
    }, "作戦"), React.createElement("div", {
      className: "ambb-tabs"
    }, AMBB_PLANS.map(p => React.createElement("button", {
      key: p.id,
      "data-ambb-plan": p.id,
      className: sel.plan === p.id ? 'on' : '',
      onClick: () => setSel({
        plan: p.id
      })
    }, p.label))), React.createElement("div", {
      className: "ambw-small",
      style: {
        marginTop: 4
      }
    }, plan.note), React.createElement("div", {
      className: "ambw-small",
      style: {
        marginTop: 10
      }
    }, "交代の早さ"), React.createElement("div", {
      className: "ambb-tabs"
    }, AMBB_SWAPS.map(p => React.createElement("button", {
      key: p.id,
      "data-ambb-swap": p.id,
      className: sel.swap === p.id ? 'on' : '',
      onClick: () => setSel({
        swap: p.id
      })
    }, p.label)))), modeNow === 'auto' && React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("div", {
      className: "ambw-small"
    }, me.name, "が選んだ ", size, " 体(この順に出ます)"), React.createElement("div", {
      className: "ambb-mons",
      style: {
        marginTop: 6
      }
    }, chosen.map((u, j) => React.createElement("div", {
      key: ambbRowKey(u.row),
      className: "ambb-mon on"
    }, React.createElement("i", null, j + 1), React.createElement("img", {
      src: ALL_PLAYER_MONSTERS[u.row.monster].imgUrl,
      alt: ""
    }), React.createElement("b", null, u.row.nick || ALL_PLAYER_MONSTERS[u.row.monster].name), React.createElement("small", null, "Lv", u.entry && u.entry.lv || 1))))), srcNow === 'local' && foeId && foeUnits.length > 0 && React.createElement(AmbbCompare, {
      engine: engine,
      catalog: catalog,
      mine: chosen,
      foes: foeUnits.slice(0, size),
      meName: me.name,
      foeName: nameOf(foeId)
    }), chosen.length > 0 && typeof MsaDistCards === 'function' && React.createElement("div", {
      className: "ambw-card",
      "data-ambb-rep-card": true
    }, React.createElement("div", {
      className: "ambw-small",
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8
      }
    }, React.createElement("span", null, "技のカード(間合いごとの代表の技)"), React.createElement("button", {
      type: "button",
      className: "ambw-btn2",
      "data-ambb-rep-open": true,
      style: {
        minHeight: 32,
        padding: '2px 12px',
        fontSize: 12,
        flex: 'none'
      },
      onClick: () => setRepEdit(ambbRowKey(chosen[0].row))
    }, "🃏 技のカードを決める"))), React.createElement(AmbbSettings, {
      set: set,
      onSet: setSet,
      local: srcNow === 'local',
      size: size,
      sizeMax: sizeMax,
      onSize: n => setSel({
        size: n,
        order: picked.slice(0, n)
      }),
      speed: speed,
      onSpeed: setSpeed,
      engine: engine
    })), srcNow === 'friend' && React.createElement(AmbbFriendPanel, {
      me: me,
      meId: meId,
      engine: engine,
      catalog: catalog,
      units: chosen,
      size: size,
      plan: modeNow === 'auto' ? 'omakase' : sel.plan,
      swap: modeNow === 'auto' ? 'omakase' : sel.swap,
      tactics: ambbTacticsOf(meId, chosen.map(u => u.row)),
      reg: save.reg[meId],
      preset: presetFriend,
      onBattle: startPvp
    }), React.createElement("div", {
      className: "ambw-ctl"
    }, srcNow === 'local' && !restFriend && React.createElement("button", {
      className: "ambw-btn",
      "data-ambb-start": true,
      disabled: !foeId,
      onClick: start
    }, "⚔ 対戦する"), React.createElement("button", {
      className: "ambw-btn2",
      "data-ambb-rank-open": true,
      onClick: () => setPhase('rank')
    }, "🏆 ランキング")), preview && React.createElement("p", {
      className: "ambw-small",
      style: {
        textAlign: 'center',
        marginTop: 8
      }
    }, "公開前の確かめです。戦績も設定も保存しません。", tryPvp ? 'フレンド対戦は本物のサーバに登録・記録されます。' : ''));
  } else if (phase === 'rank' && pvp) {
    body = React.createElement(AmbbRanking, {
      me: me,
      faceOf: faceOf,
      nameOf: nameOf,
      onBack: () => setPhase(battle ? 'review' : 'prep')
    });
  } else if (phase === 'rank') {
    body = React.createElement("div", {
      "data-ambb-rank": true
    }, React.createElement("div", {
      className: "ambw-card",
      style: {
        textAlign: 'center'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 16
      }
    }, "🏆 ランキング", React.createElement("span", {
      className: "ambb-beta"
    }, "β")), React.createElement("p", {
      className: "ambw-small",
      style: {
        marginTop: 6
      }
    }, rest ? 'フレンド対戦は、いまお休み中です。再開は更新履歴でお知らせします。' : React.createElement(React.Fragment, null, "β のあいだは準備中です。フレンドの助手と対戦できるようになったら、ポイントの順位と段がここに出ます。"))), React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("div", {
      className: "ambw-small"
    }, "段(ポイントで決まります・はじめは 1500)"), AMBB_TIERS.slice().reverse().map((t, i, arr) => React.createElement("div", {
      key: t.id,
      className: "ambb-tier"
    }, React.createElement("span", null, cardIconNode(t.icon, 14), " ", t.label), React.createElement("span", {
      className: "ambw-small"
    }, Number.isFinite(t.min) ? `${t.min}〜${i > 0 ? arr[i - 1].min - 1 : ''}` : `〜${arr[i - 1].min - 1}`))), React.createElement("p", {
      className: "ambw-small",
      style: {
        marginTop: 6
      }
    }, "順位は1週間ごと(月曜 4:00 に切り替わり)。")), React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("div", {
      className: "ambw-small"
    }, me.name, "のこの端末での戦績"), React.createElement("b", null, rec.w, "勝 ", rec.l, "敗", rec.d ? ` ${rec.d}分` : '')), React.createElement("div", {
      className: "ambw-ctl"
    }, React.createElement("button", {
      className: "ambw-btn2",
      onClick: () => setPhase(battle ? 'review' : 'prep')
    }, "← 戻る")));
  } else if (battle) {
    const log = battle.r.log,
      e = log[pos] || {},
      f = battle.frames[pos] || battle.frames[0];
    const review = phase === 'review',
      finish = phase === 'finish';
    const manualWait = !!(battle.match && !battle.match.done() && pos >= log.length - 1 && battle.match.pending());
    const mem = (side, i) => (side === 'A' ? battle.teamA : battle.teamB).members[i];
    const who = (side, i) => (mem(side, i) || {}).name || '';
    const WHY = engine.WHY || {};
    const lineOf = x => {
      if (!x || !x.side) return '';
      const n = who(x.side, x.i);
      if (x.ev === 'tech' && x.why === 'moveAtk' && x.whiff) return `${n}の ${x.name} … 間合いがずれて 空振り`;
      if (x.ev === 'tech') return x.hit ? `${n}の ${x.why === 'moveAtk' ? '移動攻撃 ' : ''}${x.name}${x.crit ? ' 会心!' : ''} → ${x.dmg}${x.guarded ? '(ガード)' : ''}` : `${n}の ${x.name} … はずれ`;
      if (x.ev === 'move' && x.why === 'moveAtk') return `${n}の 移動攻撃! ${AMBW_DIST[x.to]}距離へ つめて ${x.name || '技'}(相手の次の手のあと)`;
      if (x.ev === 'move' && x.why === 'blown') return `${n}は 吹き飛ばされて 遠距離へ`;
      if (x.ev === 'blow') return `${n}の 吹き飛ばし(相手の次の手のあと 遠へ)`;
      if (x.ev === 'move' && x.why === 'techMove' && typeof msaTechMoveSay === 'function') return msaTechMoveSay(x, n, msaTechMoveName(log, x), `${AMBW_DIST[x.to]}距離`);
      if (x.ev === 'move') return `${n}が ${AMBW_DIST[x.to]}距離へ ${x.step > 0 ? 'さがる' : 'つめる'}`;
      if (x.ev === 'charge') return `${n}は ガッツをためた`;
      if (x.ev === 'guard') return `${n}は 身を守った`;
      if (x.ev === 'swap') return `交代! ${who(x.side, x.from)} → ${n}`;
      if (x.ev === 'ko') return `${x.name} は たおれた`;
      if (x.ev === 'enter') return `${n} が出た`;
      return '';
    };
    const recent = [];
    for (let k = pos - 1; k >= 1 && recent.length < 3; k--) {
      const t = lineOf(log[k]);
      if (t) recent.unshift({
        k,
        t,
        side: log[k].side,
        r: log[k].r
      });
    }
    const actor = e.side ? typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === (e.side === 'A' ? battle.teamA : battle.teamB).assistantId) : null;
    const kos = log.map((x, k) => x.ev === 'ko' ? {
      k,
      side: x.side
    } : null).filter(Boolean);
    const won = battle.r.winner === 'A',
      draw = battle.r.winner === 'draw';
    const stat = side => {
      const t = log.filter(x => x.ev === 'tech' && x.side === side);
      return {
        n: t.length,
        hit: t.filter(x => x.hit).length,
        crit: t.filter(x => x.crit).length,
        dmg: t.reduce((a, x) => a + (x.dmg || 0), 0),
        ko: log.filter(x => x.ev === 'ko' && x.side !== side).length
      };
    };
    const sa = stat('A'),
      sb = stat('B');
    const foeName = battle.pvp ? `${battle.pvp.foeName}の${nameOf(battle.teamB.assistantId)}` : nameOf(battle.teamB.assistantId);
    const gains = battle.units.map(u => ({
      u,
      g: typeof amgCareGainOf === 'function' ? amgCareGainOf(u.entry) : {
        total: 0
      }
    }));
    const bestStat = ifs && ifs.best;
    const stars = ambbStarsOf(log, 'A', battle.teamA.members.length),
      mvp = ambbMvpOf(stars),
      mvpM = battle.teamA.members[mvp] || null;
    const venue = typeof msaVenueBg === 'function' ? msaVenueBg('cup', bg) : typeof MSC_VENUE_IMG !== 'undefined' ? MSC_VENUE_IMG.cup : null;
    let call = null;
    for (let k = pos; k >= Math.max(1, pos - 2) && !call; k--) {
      const c = msaCallOf(log, battle.frames, k, battle.maxHp, who);
      if (c) call = {
        ...c,
        at: k
      };
    }
    const nextOn = !review && !finish && !opening && ambbIsNext(log, pos);
    const lead = bestStat ? battle.units.slice().sort((a, b) => (Number(a.unit.stats && a.unit.stats[bestStat.k]) || 0) - (Number(b.unit.stats && b.unit.stats[bestStat.k]) || 0))[0] : null;
    const seekBar = React.createElement("div", {
      className: "ambw-seek msa-seek",
      "data-ambb-seek": true
    }, React.createElement("i", {
      style: {
        width: `${Math.round(pos / Math.max(1, log.length - 1) * 100)}%`
      }
    }), kos.map(x => React.createElement("button", {
      key: x.k,
      className: x.side,
      style: {
        left: `${x.k / Math.max(1, log.length - 1) * 100}%`
      },
      onClick: () => {
        setPos(x.k);
        setPaused(true);
        setPhase('watch');
      }
    }, "✖")));
    body = React.createElement("div", {
      "data-ambb-watch": true,
      "data-ambb-phase": phase,
      "data-ambw-pos": pos
    }, review && React.createElement("div", {
      "data-ambb-review": true
    }, React.createElement("div", {
      className: `ambb-hero ${won ? 'w' : 'l'}`,
      "data-ambb-hero": true,
      style: venue ? {
        backgroundImage: `url(${venue})`
      } : null
    }, React.createElement("div", {
      className: "ambb-hero-stamp"
    }, draw ? '引き分け' : won ? '勝利!' : '敗北'), React.createElement("div", {
      className: "ambw-res"
    }, React.createElement("b", null, draw ? '引き分け' : won ? `${me.name} の勝ち!` : `${foeName} の勝ち`), React.createElement("span", null, battle.r.rounds, " ラウンド・", battle.r.reason === 'judge' ? '判定' : '全滅で決着')), mvpM && React.createElement("div", {
      className: "ambb-mvp",
      "data-ambb-mvp": true
    }, React.createElement("img", {
      src: ambbMonImg(mvpM.species),
      alt: ""
    }), React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, React.createElement("span", {
      className: "ambb-mvp-badge"
    }, "MVP"), React.createElement("b", null, mvpM.name), React.createElement("small", null, "与えたダメージ ", stars[mvp].dmg, "・たおした数 ", stars[mvp].ko, "・命中 ", stars[mvp].hit, "/", stars[mvp].n))), React.createElement("div", {
      className: "ambb-hero-talk"
    }, React.createElement("img", {
      src: ambbFace(meId, won ? 'happy' : draw ? 'normal' : 'sad'),
      alt: ""
    }), React.createElement("p", null, mvpM && (won || stars[mvp].dmg > 0) ? ambbTalk(meId, 'mvp', mvpM.name) : ambbTalk(meId, won ? 'win' : 'lose')))), React.createElement("div", {
      className: "ambw-card",
      "data-ambb-stars": true
    }, React.createElement("div", {
      className: "ambw-small"
    }, "マスモンごとの活躍"), battle.teamA.members.map((m, i) => React.createElement("div", {
      key: i,
      className: `ambb-star ${i === mvp ? 'mvp' : ''}`
    }, React.createElement("img", {
      src: ambbMonImg(m.species),
      alt: ""
    }), React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, React.createElement("b", null, m.name), React.createElement("div", {
      className: "ambw-small"
    }, "命中 ", stars[i].hit, "/", stars[i].n, stars[i].crit ? `・会心 ${stars[i].crit}` : '', "・たおした数 ", stars[i].ko)), React.createElement("em", null, stars[i].dmg, React.createElement("small", null, "ダメージ"))))), battle.pvp && React.createElement("div", {
      className: "ambw-card",
      "data-ambb-pvp-result": true
    }, React.createElement("div", {
      className: "ambw-small"
    }, "フレンド対戦・", (AMBB_KINDS.find(k => k.id === battle.pvp.kind) || AMBB_KINDS[0]).label), battle.pvp.rated && battle.pvp.rating ? React.createElement("div", null, React.createElement("b", {
      style: {
        fontSize: 15
      }
    }, cardIconNode(ambbTierOf(battle.pvp.rating.rating).icon, 14), " ", battle.pvp.rating.rating, " ポイント"), " ", React.createElement("span", {
      style: {
        color: battle.pvp.rating.delta >= 0 ? '#86efac' : '#fca5a5'
      }
    }, "(", battle.pvp.rating.delta >= 0 ? '+' : '', battle.pvp.rating.delta, ")"), React.createElement("span", {
      className: "ambw-small"
    }, "・", ambbTierOf(battle.pvp.rating.rating).label)) : React.createElement("div", {
      className: "ambw-small"
    }, "この試合はランキングに数えません(数えるのは 3対3 だけ・同じ相手とは1日3回まで)"), Number.isFinite(battle.pvp.remaining) && React.createElement("div", {
      className: "ambw-small"
    }, "今日あと ", battle.pvp.remaining, " 回 挑めます"), !battle.pvp.same && React.createElement("div", {
      className: "ambw-small",
      style: {
        color: '#fcd34d'
      }
    }, "ゲームの版がちがうため、見返しが本当の試合と少しちがうかもしれません。結果はサーバの記録のとおりです。")), React.createElement("div", {
      className: "ambw-card"
    }, React.createElement("table", {
      className: "ambw-tbl"
    }, React.createElement("tbody", null, React.createElement("tr", null, React.createElement("td", null, "この1戦"), React.createElement("td", {
      className: "A"
    }, me.name), React.createElement("td", {
      className: "B"
    }, foeName)), React.createElement("tr", null, React.createElement("td", null, "技が当たった"), React.createElement("td", {
      className: "A"
    }, sa.hit, "/", sa.n), React.createElement("td", {
      className: "B"
    }, sb.hit, "/", sb.n)), React.createElement("tr", null, React.createElement("td", null, "会心"), React.createElement("td", {
      className: "A"
    }, sa.crit, "回"), React.createElement("td", {
      className: "B"
    }, sb.crit, "回")), React.createElement("tr", null, React.createElement("td", null, "与えたダメージ"), React.createElement("td", {
      className: "A"
    }, sa.dmg), React.createElement("td", {
      className: "B"
    }, sb.dmg)), React.createElement("tr", null, React.createElement("td", null, "たおした数"), React.createElement("td", {
      className: "A"
    }, sa.ko), React.createElement("td", {
      className: "B"
    }, sb.ko))))), React.createElement("div", {
      className: "ambw-card",
      "data-ambb-gain": true
    }, React.createElement("div", {
      className: "ambw-small"
    }, "関わって伸びた分(見に来た・自分で決めた・相談・M/B管理)"), gains.map(({
      u,
      g
    }) => React.createElement("div", {
      key: ambbRowKey(u.row),
      className: "ambb-gain"
    }, React.createElement("img", {
      src: ALL_PLAYER_MONSTERS[u.row.monster].imgUrl,
      alt: ""
    }), React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("b", {
      style: {
        color: '#fff'
      }
    }, u.row.nick || ALL_PLAYER_MONSTERS[u.row.monster].name), React.createElement("div", {
      className: "ambw-small"
    }, g.total ? Object.keys(AMBB_CARE_JP).filter(k => g[k]).map(k => `${AMBB_CARE_JP[k]} +${g[k]}`).join('・') : 'まだありません。様子を見に行くと伸びます')), React.createElement("b", null, "+", g.total || 0)))), React.createElement("div", {
      className: "ambw-card",
      "data-ambb-if": true
    }, React.createElement("div", {
      className: "ambw-small"
    }, "もしもこう育っていたら(同じ相手と ", ifs ? ifs.n : 20, " 戦)"), !ifs ? React.createElement("p", {
      className: "ambw-small"
    }, "計算しています…") : React.createElement("div", {
      className: "ambb-if"
    }, React.createElement("div", null, "いまの育ち方: ", React.createElement("b", null, ifs.base, "勝")), React.createElement("div", null, AMBW_STAT_JP[bestStat.k], "があと1割高かったら: ", React.createElement("b", {
      style: {
        color: '#86efac'
      }
    }, bestStat.w, "勝"), bestStat.w > ifs.base ? `(+${bestStat.w - ifs.base})` : ''), bestStat.w <= ifs.base && React.createElement("div", {
      className: "ambw-small",
      style: {
        marginTop: 4
      }
    }, ifs.base >= ifs.n / 2 ? 'いまの育ち方で十分に戦えています。' : '1つの能力を少し上げるだけでは届かない相手です。全体を育てていきましょう。'), lead && typeof AssistantMasmonAskSheet === 'function' && !preview && React.createElement("button", {
      className: "ambw-btn2",
      style: {
        marginTop: 8,
        width: '100%'
      },
      "data-ambb-ask": true,
      onClick: () => setAsk({
        t: lead.row,
        text: `${AMBW_STAT_JP[bestStat.k]}を鍛えて`
      })
    }, "💬 ", me.name, "に「", AMBW_STAT_JP[bestStat.k], "を鍛えて」と提案する"))), React.createElement("div", {
      className: "ambw-ctl"
    }, React.createElement("button", {
      className: "ambw-btn",
      "data-ambb-again": true,
      onClick: () => setPhase('prep')
    }, "⚔ もう1度"), React.createElement("button", {
      className: "ambw-btn2",
      onClick: () => {
        setPos(0);
        setPaused(false);
        setPhase('watch');
      }
    }, "▶ 見返す"), React.createElement("button", {
      className: "ambw-btn2",
      "data-ambb-rank-open": true,
      onClick: () => setPhase('rank')
    }, "🏆 ランキング"))), review && React.createElement("div", {
      className: "ambw-small",
      style: {
        marginTop: 8
      }
    }, "見返す: ✖ はたおれた所。押すとそこから見られます"), review && seekBar, !review && typeof MsaMatchView === 'function' && (() => {
      const fr = shownF || f,
        tms = {
          A: battle.teamA,
          B: battle.teamB
        };
      const rb = repIdsAt('B', fr),
        ra = repIdsAt('A', fr);
      const hitB = (x, dd) => {
        const v = ambwHitPct(catalog, tms, 'B', {
          ...fr,
          d: dd
        }, x.id);
        return v != null ? v : x.hit;
      };
      const hitA = (x, dd) => {
        const v = ambwHitPct(catalog, tms, 'A', {
          ...fr,
          d: dd
        }, x.id);
        return v != null ? v : x.hit;
      };
      const last = recent[recent.length - 1];
      const whyT = actor && e.why ? ambwWhyOf(e.why, WHY) : '';
      return React.createElement(MsaMatchView, {
        mode: battle.match ? 'manual' : 'watch',
        attrs: {
          'data-ambb-match': ''
        },
        foe: !finish && rb.items.length ? {
          list: rb.items,
          rep: rb.ids,
          dist: fr.d,
          guts: fr.g.B,
          hitAt: hitB,
          lastMove: typeof msaLastTechOf === 'function' ? msaLastTechOf(log, pos, 'B') : null,
          danger: typeof msaFoeDangerOf === 'function' ? msaFoeDangerOf(rb.items, fr.d, hitB) : 0,
          extra: benchOf('B', fr),
          onOpen: d => setTechList({
            side: 'B',
            d
          })
        } : null,
        stage: React.createElement(React.Fragment, null, React.createElement(MsaStage, {
          key: opening ? 'op' : 'go',
          log: log,
          frames: battle.frames,
          pos: pos,
          teams: tms,
          venueImg: venue,
          ended: finish,
          win: battle.r.winner,
          endSub: finish ? `${battle.r.rounds} ラウンド` : '',
          sound: phase === 'watch' && !paused && !opening,
          introTitle: battle.teamA.members.length > 1 ? '先頭どうし' : battle.pvp ? 'フレンド対戦' : 'マスモン対戦',
          speedF: {
            x1: 1,
            x2: 0.55,
            x4: 0.3
          }[speed] || 1,
          fill: true,
          wide: true,
          lite: lite
        }), nextOn && (() => {
          const sd = e.side,
            t = sd === 'A' ? battle.teamA : battle.teamB,
            fx = battle.frames[pos] || f;
          return React.createElement(MsaNext, {
            key: `nx-${pos}`,
            side: sd,
            name: who(sd, e.i),
            hp: fx.hp,
            names: {
              A: me.name,
              B: foeName
            },
            face: ambbFace(t.assistantId, 'normal'),
            line: ambbTalk(t.assistantId, 'next', who(sd, e.i))
          });
        })()),
        say: call ? React.createElement("div", {
          key: `call-${call.at}`,
          className: `msa-call ${call.k}`,
          "data-msa-call": call.k
        }, "🎙 ", call.t) : last ? React.createElement("span", {
          key: `ln-${last.k}`,
          className: `ambb-say ${last.side || ''}`,
          "data-ambb-say": true
        }, last.t) : `${battle.pvp ? 'フレンド対戦' : 'マスモン対戦'}、試合開始!`,
        why: React.createElement("div", {
          className: "msa-why ambb-why",
          "data-ambb-why": whyT ? '1' : ''
        }, whyT ? React.createElement(React.Fragment, null, React.createElement("img", {
          src: assistantFaceSrc(actor, 'normal'),
          alt: ""
        }), React.createElement("p", null, actor.name, "「", whyT, "」")) : null),
        mine: !manualWait && ra.items.length ? {
          list: ra.items,
          rep: ra.ids,
          dist: fr.d,
          guts: fr.g.A,
          hitAt: hitA,
          lastMove: typeof msaLastTechOf === 'function' ? msaLastTechOf(log, pos, 'A') : null,
          note: '',
          extra: benchOf('A', fr),
          onOpen: d => setTechList({
            side: 'A',
            d
          })
        } : null,
        controls: manualWait && typeof MsxManualBar === 'function' ? React.createElement("div", {
          className: "ambb-bar-wrap",
          "data-ambb-manual": true
        }, (() => {
          const rq = repIdsAt('A', f);
          return React.createElement(MsxManualBar, {
            opt: battle.match.pending(),
            onPick: manualPick,
            onAuto: manualAuto,
            busy: false,
            rep: rq.ids,
            title: rq.name,
            onRep: rq.k ? (d, id) => setRep(rq.k, d, id) : null,
            look: "c"
          });
        })()) : null,
        tools: finish ? null : React.createElement(React.Fragment, null, React.createElement("button", {
          type: "button",
          className: "msa-pause",
          "data-ambb-pause": true,
          "aria-label": paused ? 'つづける' : '一時停止',
          onClick: () => setPaused(p => !p)
        }, paused ? '▶' : '⏸'), (battle.match ? AMBW_SPEEDS.slice(0, 2) : AMBW_SPEEDS).map(x => React.createElement("button", {
          key: x.id,
          type: "button",
          className: speed === x.id ? 'on' : '',
          "data-ambb-speed": x.id,
          "aria-label": `見せる速さ ${x.label}`,
          onClick: () => {
            setSpeed(x.id);
            setPaused(false);
          }
        }, x.label)), typeof MsaBgToggle === 'function' ? React.createElement(MsaBgToggle, {
          bg: bg,
          onChange: setBg
        }) : null, React.createElement("button", {
          type: "button",
          "data-ambb-skip": true,
          onClick: () => {
            const n = battle.match && !battle.match.done() ? (battle.match.auto('A'), syncManual(battle.match)) : log.length;
            finSeenRef.current = battle.id;
            setOpening(false);
            setPos(n - 1);
            setPhase('review');
          }
        }, "⏭ 結果へ")),
        after: finish ? null : seekBar
      });
    })(), opening && phase === 'watch' && React.createElement(AmbbOpening, {
      teams: {
        A: battle.teamA,
        B: battle.teamB
      },
      title: battle.pvp ? 'フレンド対戦' : 'マスモン対戦',
      sub: `${battle.teamA.members.length}対${battle.teamB.members.length}${battle.match ? '・手動' : ''}`,
      plan: battle.pvp ? '' : (AMBB_PLANS.find(x => x.id === battle.plan) || {}).label || '',
      nameA: me.name,
      nameB: foeName,
      quick: speed === 'x4' || speed === 'hl' || lite,
      onGo: () => setOpening(false)
    }), finish && React.createElement(AmbbFinish, {
      win: battle.r.winner,
      rounds: battle.r.rounds,
      reason: battle.r.reason,
      meId: meId,
      venueImg: venue,
      hero: (() => {
        const sd = battle.r.winner === 'B' ? 'B' : 'A',
          t = sd === 'A' ? battle.teamA : battle.teamB,
          fr = battle.frames[battle.frames.length - 1] || f;
        const i = sd === 'A' ? mvp : (fr.hp.B || []).findIndex(h => h > 0);
        return t.members[i >= 0 ? i : fr.act[sd]] || t.members[0];
      })(),
      onGo: () => setPhase('review')
    }));
  }
  const back = phase === 'prep' || !battle ? onClose : () => setPhase('prep');
  return React.createElement("div", {
    className: `ambw${(phase === 'watch' || phase === 'finish') && battle ? ' ambb-full' : ''}`,
    "data-ambb-root": true,
    ref: rootRef
  }, React.createElement("style", null, AMBW_CSS, AMBB_CSS, typeof MSA_SHOW_CSS === 'string' ? MSA_SHOW_CSS : ''), React.createElement("div", {
    className: "ambw-in"
  }, React.createElement("div", {
    className: "ambw-top"
  }, React.createElement("button", {
    className: "ambw-btn2",
    "data-ambb-close": true,
    onClick: phase === 'rank' && !battle ? () => setPhase('prep') : back
  }, "← ", phase === 'prep' ? '戻る' : 'じゅんびへ'), React.createElement("span", null, "⚔ マスモンで対戦", React.createElement("span", {
    className: "ambb-beta"
  }, "β")), React.createElement("b", null, phase === 'watch' && battle ? `ラウンド ${(battle.frames[pos] || {}).r || 1}` : '')), body), techList && battle && phase !== 'prep' && (() => {
    const side = techList.side,
      d = techList.d,
      fr = battle.frames[Math.min(pos, battle.frames.length - 1)] || battle.frames[0];
    const r = repIdsAt(side, fr),
      teams = {
        A: battle.teamA,
        B: battle.teamB
      };
    const hitAt = (x, dd) => {
      const v = ambwHitPct(catalog, teams, side, {
        ...fr,
        d: dd
      }, x.id);
      return v != null ? v : x.hit;
    };
    return React.createElement("div", {
      "data-ambb-techlist": side
    }, React.createElement(MsaTechSheet, {
      title: `${r.name} の${d == null ? `技(${r.items.length})` : `${AMBW_DIST[d]}の技`}`,
      list: r.items,
      d: d,
      dist: fr.d,
      rep: r.ids,
      hitAt: hitAt,
      onRep: r.k && d != null ? (dd, id) => setRep(r.k, dd, id) : null,
      onClose: () => setTechList(null),
      host: side
    }));
  })(), repEdit && phase === 'prep' && catalog && (() => {
    const units = chosen.concat(myUnits.filter(u => !chosen.includes(u)));
    const u = units.find(x => ambbRowKey(x.row) === repEdit) || units[0];
    if (!u) return null;
    const k = ambbRowKey(u.row),
      items = ambbUnitTechItems(engine, catalog, u.unit),
      ids = msaRepIds(items, repOf(k));
    const nm = x => x.row.nick || ALL_PLAYER_MONSTERS[x.row.monster].name;
    const close = () => {
      setRepEdit(null);
      setRepSheet(null);
    };
    return React.createElement(React.Fragment, null, React.createElement("div", {
      className: "msa-sh",
      "data-ambb-rep-edit": true,
      onClick: close
    }, React.createElement("style", null, MSA_DC_CSS), React.createElement("div", {
      className: "msa-sh-in",
      onClick: ev => ev.stopPropagation()
    }, React.createElement("div", {
      className: "msa-sh-top"
    }, React.createElement("b", null, "🃏 技のカードを決める"), React.createElement("button", {
      type: "button",
      className: "msa-sh-x",
      onClick: close
    }, "閉じる")), React.createElement("p", {
      className: "msa-sh-note"
    }, "試合で間合いごとに出す技(代表の技)です。カードを押して、一覧の「☆ 代表にする」で決めます。決めていない間合いは「命中×威力」がいちばん大きい技になります。"), React.createElement("div", {
      className: "ambb-tabs",
      style: {
        flexWrap: 'wrap',
        marginTop: 6
      }
    }, units.map(x => React.createElement("button", {
      key: ambbRowKey(x.row),
      type: "button",
      "data-ambb-rep-unit": ambbRowKey(x.row),
      className: ambbRowKey(x.row) === k ? 'on' : '',
      onClick: () => {
        setRepEdit(ambbRowKey(x.row));
        setRepSheet(null);
      }
    }, chosen.includes(x) ? '⚔ ' : '', nm(x)))), React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, React.createElement(MsaDistCards, {
      list: items,
      rep: ids,
      hitAt: t => t.shown,
      onOpen: d => setRepSheet(d),
      dataSide: "prep"
    })), repOf(k) ? React.createElement("div", {
      style: {
        textAlign: 'right',
        marginTop: 8
      }
    }, React.createElement("button", {
      type: "button",
      className: "ambw-btn2",
      "data-ambb-rep-reset": true,
      style: {
        minHeight: 30,
        padding: '2px 12px',
        fontSize: 12
      },
      onClick: () => putRep(k, null)
    }, "このモンスターをおまかせに戻す")) : null)), repSheet != null && React.createElement(MsaTechSheet, {
      title: `${nm(u)} の${AMBW_DIST[repSheet]}の技`,
      list: items,
      d: repSheet,
      rep: ids,
      hitAt: t => t.shown,
      onRep: (d, id) => setRep(k, d, id),
      onClose: () => setRepSheet(null)
    }));
  })(), ask && me && React.createElement(AssistantMasmonAskSheet, {
    who: me,
    from: "masmon",
    t: ask.t,
    initialText: ask.text,
    onClose: () => setAsk(null)
  }));
}
const AMBB_SIZE_JP = Object.freeze({
  S: '小さい',
  M: 'ふつう',
  L: '大きい'
});
function AmbbCompare({
  engine,
  catalog,
  mine,
  foes,
  meName,
  foeName
}) {
  const [at, setAt] = useState(0);
  const n = Math.min(mine.length, foes.length);
  if (!n) return null;
  const i = Math.min(at, n - 1);
  const a = mine[i],
    b = foes[i];
  const ua = a.unit || {},
    ub = b.unit || {};
  const ta = typeof engine.unitTraits === 'function' ? engine.unitTraits(catalog, ua) : null;
  const tb = typeof engine.unitTraits === 'function' ? engine.unitTraits(catalog, ub) : null;
  const keys = engine.STAT_KEYS || ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
  const sv = (u, k) => {
    const v = u.stats && typeof u.stats === 'object' ? u.stats[k] : undefined;
    const n = Number(v);
    return v !== null && v !== undefined && v !== '' && Number.isFinite(n) ? Math.max(0, Math.min(999, Math.round(n))) : 100;
  };
  const top = Math.max(1, ...keys.map(k => Math.max(sv(ua, k), sv(ub, k))));
  const grades = [...(engine.GUTS_REGEN_GRADES || []), ...(engine.GUTS_REGEN_GRADES_UP || [])];
  const aptGrades = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'];
  const gIdx = (list, g) => Math.max(0, list.indexOf(g));
  const row = (label, va, vb, fa, fb, txtA, txtB, k) => React.createElement("div", {
    key: k,
    className: "ambb-cmp-row",
    "data-ambb-cmp-row": k
  }, React.createElement("b", {
    className: `L ${va > vb ? 'win' : ''}`
  }, txtA), React.createElement("div", {
    className: "ambb-bar L"
  }, React.createElement("i", {
    key: `${i}-${k}`,
    style: {
      width: `${Math.round(fa * 100)}%`
    }
  })), React.createElement("span", null, label), React.createElement("div", {
    className: "ambb-bar R"
  }, React.createElement("i", {
    key: `${i}-${k}`,
    style: {
      width: `${Math.round(fb * 100)}%`
    }
  })), React.createElement("b", {
    className: `R ${vb > va ? 'win' : ''}`
  }, txtB));
  const img = u => typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[u.species] ? ALL_PLAYER_MONSTERS[u.species].imgUrl : '';
  const nm = x => x.row && x.row.nick || x.unit && x.unit.name || '';
  const regenG = t => t && t.regenGrade || '';
  const sizeV = {
    S: 1,
    M: 2,
    L: 3
  };
  return React.createElement("div", {
    className: "ambw-card",
    "data-ambb-compare": true
  }, React.createElement("div", {
    className: "ambw-small",
    style: {
      textAlign: 'center'
    }
  }, "試合前の比べっこ"), n > 1 && React.createElement("div", {
    className: "ambb-tabs",
    style: {
      marginTop: 6
    }
  }, Array.from({
    length: n
  }, (_, j) => React.createElement("button", {
    key: j,
    "data-ambb-cmp-pair": j,
    className: j === i ? 'on' : '',
    onClick: () => setAt(j)
  }, j + 1, "番手"))), React.createElement("div", {
    className: "ambb-cmp-head",
    style: {
      marginTop: 6
    }
  }, React.createElement("div", null, React.createElement("img", {
    className: "ambw-flip",
    src: img(ua),
    alt: ""
  }), React.createElement("span", {
    style: {
      minWidth: 0
    }
  }, React.createElement("b", null, nm(a)), React.createElement("small", null, meName, "・Lv", ua.lv || 1))), React.createElement("em", null, "VS"), React.createElement("div", null, React.createElement("img", {
    src: img(ub),
    alt: ""
  }), React.createElement("span", {
    style: {
      minWidth: 0
    }
  }, React.createElement("b", null, nm(b)), React.createElement("small", null, foeName, "・Lv", ub.lv || 1)))), React.createElement("div", {
    className: "ambb-cmp-sec"
  }, "能力"), keys.map(k => row(AMBW_STAT_JP[k] || k, sv(ua, k), sv(ub, k), sv(ua, k) / top, sv(ub, k) / top, sv(ua, k), sv(ub, k), k)), ta && tb && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "ambb-cmp-sec"
  }, "種類の等級"), row('ガッツ回復力', ta.regen, tb.regen, (ta.regen || 0) / 8, (tb.regen || 0) / 8, regenG(ta) || ta.regen, regenG(tb) || tb.regen, 'regen'), row('移動速度', gIdx(grades, ta.move), gIdx(grades, tb.move), (gIdx(grades, ta.move) + 1) / 7, (gIdx(grades, tb.move) + 1) / 7, ta.move, tb.move, 'move'), row('サイズ', 0, 0, (sizeV[ta.size] || 2) / 3, (sizeV[tb.size] || 2) / 3, AMBB_SIZE_JP[ta.size] || 'ふつう', AMBB_SIZE_JP[tb.size] || 'ふつう', 'size'), React.createElement("div", {
    className: "ambb-cmp-sec"
  }, "間合い適性"), [0, 1, 2, 3].map(d => row(`${AMBW_DIST[d]}距離`, gIdx(aptGrades, ta.apt[d]), gIdx(aptGrades, tb.apt[d]), (gIdx(aptGrades, ta.apt[d]) + 1) / 12, (gIdx(aptGrades, tb.apt[d]) + 1) / 12, ta.apt[d], tb.apt[d], `apt${d}`)), React.createElement("div", {
    className: "ambb-cmp-note"
  }, React.createElement("div", null, "ガッツ回復力が高いと、与えるダメージは少し下がる"), React.createElement("div", null, "移動速度が速いと先手を取りやすく、受けるダメージは少し増える"), React.createElement("div", null, "小さいと当たりにくく、大きいと受けるダメージが減る"))));
}
function AmbbSettings({
  set,
  onSet,
  local,
  size,
  sizeMax,
  onSize,
  speed,
  onSpeed,
  engine
}) {
  const chips = (key, list, labelOf, noteOf) => React.createElement("div", {
    className: "ambb-tabs"
  }, list.map(o => {
    const id = typeof o === 'object' ? o.id : o;
    return React.createElement("button", {
      key: String(id),
      "data-ambb-set": `${key}:${id}`,
      className: set[key] === id ? 'on' : '',
      onClick: () => onSet({
        [key]: id
      })
    }, labelOf(o), noteOf && noteOf(o) ? React.createElement("small", null, noteOf(o)) : null);
  }));
  const diff = ambbSetDiff(set);
  return React.createElement("div", {
    className: "ambw-card",
    "data-ambb-settings": true
  }, React.createElement("div", {
    className: "ambw-small",
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, React.createElement("span", null, "⚙ 試合の設定"), local && diff > 0 && React.createElement("button", {
    className: "ambw-btn2",
    style: {
      minHeight: 28,
      padding: '2px 10px',
      fontSize: 11
    },
    "data-ambb-set-reset": true,
    onClick: () => onSet({
      ...AMBB_SET_DEF,
      fx: set.fx,
      ctl: set.ctl
    })
  }, "いつもの決まりに戻す")), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "人数"), React.createElement("div", {
    className: "ambb-tabs"
  }, [1, 2, 3].map(k => React.createElement("button", {
    key: k,
    "data-ambb-size": k,
    disabled: k > sizeMax,
    className: size === k ? 'on' : '',
    onClick: () => onSize(k)
  }, k, "対", k)))), local && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "操作"), chips('ctl', AMBB_SET_OPTS.ctl, o => o.label, o => o.note)), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "形式"), chips('team', AMBB_SET_OPTS.team, o => o.label, o => o.note)), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "ラウンド上限"), chips('rounds', AMBB_SET_OPTS.rounds, o => o === 'auto' ? `いつも(${30 * size})` : `${o}`)), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "最初の間合い"), chips('dist', AMBB_SET_OPTS.dist, o => o === 'auto' ? 'おまかせ' : AMBW_DIST[o])), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "ガッツの初期値"), chips('guts', AMBB_SET_OPTS.guts, o => `${o}`))), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "速さ"), React.createElement("div", {
    className: "ambb-tabs"
  }, AMBW_SPEEDS.map(sp => React.createElement("button", {
    key: sp.id,
    "data-ambb-set": `speed:${sp.id}`,
    className: speed === sp.id ? 'on' : '',
    onClick: () => onSpeed(sp.id)
  }, sp.id === 'hl' ? '★見せ場' : sp.label)))), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "演出"), chips('fx', AMBB_SET_OPTS.fx, o => o.label)), local && React.createElement("details", {
    className: "ambb-fold",
    "data-ambb-tune": true
  }, React.createElement("summary", null, "🔧 調整(試す人向け)"), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "ラウンド上限"), React.createElement("div", null, React.createElement("input", {
    type: "range",
    min: "10",
    max: "300",
    step: "5",
    value: set.rounds === 'auto' ? 30 * size : set.rounds,
    "data-ambb-tune-rounds": true,
    onChange: ev => onSet({
      rounds: Number(ev.target.value)
    })
  }), React.createElement("div", {
    className: "ambw-small"
  }, set.rounds === 'auto' ? 30 * size : set.rounds, " ラウンド(いつもは1体あたり30)"))), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "ガッツの初期値"), React.createElement("div", null, React.createElement("input", {
    type: "range",
    min: "0",
    max: "99",
    step: "1",
    value: set.guts,
    "data-ambb-tune-guts": true,
    onChange: ev => onSet({
      guts: Number(ev.target.value)
    })
  }), React.createElement("div", {
    className: "ambw-small"
  }, set.guts, "(いつもは ", AMBB_SET_DEF.guts, ")"))), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "能力の差"), chips('balance', AMBB_SET_OPTS.balance, o => o.label)), React.createElement("div", {
    className: "ambb-set-row"
  }, React.createElement("span", null, "試合の流れ"), React.createElement("div", {
    className: "ambb-tabs"
  }, React.createElement("button", {
    "data-ambb-set": "seedLock:false",
    className: !set.seedLock ? 'on' : '',
    onClick: () => onSet({
      seedLock: false
    })
  }, "毎回ちがう"), React.createElement("button", {
    "data-ambb-set": "seedLock:true",
    className: set.seedLock ? 'on' : '',
    onClick: () => onSet({
      seedLock: true
    })
  }, "同じ流れで", React.createElement("small", null, "設定だけ変えて見くらべる"))))), React.createElement("p", {
    className: "ambw-small",
    style: {
      marginTop: 6
    }
  }, local ? 'この設定は、この端末の助手どうしの対戦だけに効きます。フレンド対戦とランキングはいつもの決まりのままです。' : 'フレンド対戦の決まりはいつものままです(人数・速さ・演出だけ選べます)。'));
}
function AmbbFriendPanel({
  me,
  meId,
  units,
  size,
  plan,
  swap,
  tactics,
  reg,
  preset,
  onBattle
}) {
  const [data, setData] = useState({
    loading: true,
    friends: [],
    remaining: 0,
    reason: ''
  });
  const [pickF, setPickF] = useState(preset || null);
  const [kind, setKind] = useState('raw');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    (async () => {
      let r = null;
      try {
        r = await masmonPvpFriends();
      } catch (_) {
        r = {
          ok: false,
          reason: 'network',
          friends: [],
          remaining: 0
        };
      }
      if (alive) setData({
        loading: false,
        friends: r && r.friends || [],
        remaining: r && r.remaining || 0,
        reason: r && !r.ok ? r.reason : ''
      });
    })();
    return () => {
      alive = false;
    };
  }, []);
  const opts = [];
  for (const f of data.friends) for (const a of f.assistants) opts.push({
    f,
    a,
    key: `${f.friendId}|${a.assistantId}`
  });
  const hit = opts.find(o => pickF && o.key === pickF) || null;
  const cur = hit || (preset && pickF === preset ? null : opts[0]) || null;
  const register = async () => {
    let userName = '',
      icon = null;
    try {
      userName = String((await storeGet('mh_breeder_name', '', false)) || '');
      icon = (await storeGet('mh_breeder_icon', null, false)) || null;
    } catch (_) {}
    const r = await masmonPvpRegister({
      assistantId: meId,
      size,
      members: units.map(ambbPvpMemberOf),
      plan: plan !== 'omakase' ? plan : undefined,
      swapPace: swap !== 'omakase' ? swap : undefined,
      tactics,
      userName,
      icon: typeof icon === 'string' ? icon : null
    });
    if (r && r.ok) ambbSave(s => ({
      ...s,
      reg: {
        ...s.reg,
        [meId]: {
          at: Date.now(),
          size
        }
      }
    }));
    return r || {
      ok: false,
      reason: 'server'
    };
  };
  const doRegister = async () => {
    if (busy) return;
    setBusy('reg');
    setMsg('');
    try {
      const r = await register();
      setMsg(r.ok ? 'この編成をフレンドに見せるように登録しました' : ambbPvpReason(r.reason));
    } finally {
      setBusy('');
    }
  };
  const doChallenge = async () => {
    if (busy || !cur) return;
    setBusy('go');
    setMsg('');
    try {
      const rg = await register();
      if (!rg.ok) {
        setMsg(ambbPvpReason(rg.reason));
        return;
      }
      const m = await masmonPvpChallenge({
        assistantId: meId,
        friendId: cur.f.friendId,
        friendAssistantId: cur.a.assistantId,
        kind,
        size
      });
      if (!m || !m.ok) {
        setMsg(ambbPvpReason(m && m.reason));
        return;
      }
      onBattle(m, {
        name: cur.f.name || 'フレンド',
        assistantId: cur.a.assistantId
      });
    } catch (_) {
      setMsg(ambbPvpReason('network'));
    } finally {
      setBusy('');
    }
  };
  const aName = id => (typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-ambb-friend": true
  }, React.createElement("div", {
    className: "ambw-card"
  }, React.createElement("div", {
    className: "ambw-small"
  }, "相手(フレンドが登録している助手の編成)"), data.loading ? React.createElement("p", {
    className: "ambw-small"
  }, "フレンドを読み込んでいます…") : data.reason ? React.createElement("p", {
    className: "ambw-small"
  }, ambbPvpReason(data.reason)) : !opts.length ? React.createElement("p", {
    className: "ambw-small"
  }, data.friends.length ? 'フレンドが助手の編成を登録すると、ここに出ます。' : 'フレンドができると、フレンドの助手と対戦できます。') : React.createElement("div", {
    className: "ambb-tabs",
    style: {
      marginTop: 6
    }
  }, opts.map(o => React.createElement("button", {
    key: o.key,
    "data-ambb-friend-opt": o.key,
    className: cur && cur.key === o.key ? 'on' : '',
    onClick: () => setPickF(o.key)
  }, o.f.name || 'フレンド', "の", aName(o.a.assistantId), React.createElement("small", null, o.a.members.map(m => typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m.species] ? ALL_PLAYER_MONSTERS[m.species].name : m.species).join('・'))))), preset && hit && pickF === preset ? React.createElement("p", {
    className: "ambw-small",
    "data-ambb-preset": true,
    style: {
      marginTop: 6
    }
  }, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, "家から選んだ相手です。"), " ", React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, "ほかのフレンドにも変えられます。")) : null, preset && !hit && !data.loading && !data.reason && pickF === preset && opts.length > 0 ? React.createElement("p", {
    className: "ambw-small",
    "data-ambb-preset-none": true,
    style: {
      marginTop: 6
    }
  }, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, "この助手はまだ編成を登録していません。"), " ", React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, "ほかの相手を選べます。")) : null, React.createElement("div", {
    className: "ambw-small",
    style: {
      marginTop: 10
    }
  }, "ランキングの区分"), React.createElement("div", {
    className: "ambb-tabs"
  }, AMBB_KINDS.map(k => React.createElement("button", {
    key: k.id,
    "data-ambb-kind": k.id,
    className: kind === k.id ? 'on' : '',
    onClick: () => setKind(k.id)
  }, k.label, React.createElement("small", null, k.note)))), React.createElement("p", {
    className: "ambw-small",
    style: {
      marginTop: 6
    }
  }, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, "ランキングに数えるのは 3対3 だけです。"), !data.loading && !data.reason ? React.createElement(React.Fragment, null, " ", React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, `今日あと ${data.remaining} 回 挑めます。`)) : '')), React.createElement("div", {
    className: "ambw-ctl"
  }, React.createElement("button", {
    className: "ambw-btn",
    "data-ambb-challenge": true,
    disabled: !cur || !!busy || !data.loading && data.remaining <= 0,
    onClick: doChallenge
  }, busy === 'go' ? '対戦しています…' : '⚔ 挑む'), React.createElement("button", {
    className: "ambw-btn2",
    "data-ambb-register": true,
    disabled: !!busy,
    onClick: doRegister
  }, busy === 'reg' ? '登録しています…' : '📮 この編成を登録')), React.createElement("p", {
    className: "ambw-small",
    style: {
      textAlign: 'center'
    }
  }, msg || (reg ? `${me.name}の編成はフレンドに見えています(挑むときに、いまの育ち方で登録し直します)` : '登録すると、フレンドもあなたの助手に挑めるようになります')));
}
function AmbbRanking({
  me,
  faceOf,
  nameOf,
  onBack
}) {
  const [kind, setKind] = useState('raw');
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState({
    loading: true,
    rows: [],
    mine: [],
    reason: ''
  });
  useEffect(() => {
    let alive = true;
    setData(d => ({
      ...d,
      loading: true
    }));
    (async () => {
      let r = null;
      try {
        r = await masmonPvpRatings({
          kind,
          limit: 50,
          week: period === 'week' ? ambbWeekOf() : null
        });
      } catch (_) {
        r = {
          ok: false,
          reason: 'network',
          rows: [],
          mine: []
        };
      }
      if (alive) setData({
        loading: false,
        rows: r && r.rows || [],
        mine: r && r.mine || [],
        reason: r && !r.ok ? r.reason : ''
      });
    })();
    return () => {
      alive = false;
    };
  }, [kind, period]);
  const week = period === 'week';
  return React.createElement("div", {
    "data-ambb-rank": true,
    "data-ambb-rank-live": true
  }, React.createElement("div", {
    className: "ambw-card",
    style: {
      textAlign: 'center'
    }
  }, React.createElement("b", {
    style: {
      fontSize: 16
    }
  }, "🏆 ランキング", React.createElement("span", {
    className: "ambb-beta"
  }, "β")), React.createElement("div", {
    className: "ambb-tabs",
    style: {
      marginTop: 8
    }
  }, AMBB_KINDS.map(k => React.createElement("button", {
    key: k.id,
    "data-ambb-rank-kind": k.id,
    className: kind === k.id ? 'on' : '',
    onClick: () => setKind(k.id)
  }, k.label))), React.createElement("div", {
    className: "ambb-tabs",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    "data-ambb-rank-period": "all",
    className: !week ? 'on' : '',
    onClick: () => setPeriod('all')
  }, "ポイント"), React.createElement("button", {
    "data-ambb-rank-period": "week",
    className: week ? 'on' : '',
    onClick: () => setPeriod('week')
  }, "今週")), React.createElement("p", {
    className: "ambw-small",
    style: {
      marginTop: 6
    }
  }, week ? '今週(月曜 4:00 から)に増えたポイントの順です' : 'ポイントの順です(はじめは 1500)')), React.createElement("div", {
    className: "ambw-card"
  }, data.loading ? React.createElement("p", {
    className: "ambw-small"
  }, "読み込んでいます…") : data.reason ? React.createElement("p", {
    className: "ambw-small"
  }, ambbPvpReason(data.reason)) : !data.rows.length ? React.createElement("p", {
    className: "ambw-small"
  }, "まだだれも載っていません。フレンドの助手に 3対3 で挑むと載ります。") : data.rows.map(r => {
    const t = ambbTierOf(r.rating);
    return React.createElement("div", {
      key: `${r.rank}-${r.assistantId}`,
      className: "ambb-tier",
      "data-ambb-rank-row": true,
      style: r.me ? {
        background: 'rgba(249,168,212,.16)',
        borderRadius: 8
      } : null
    }, React.createElement("span", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        minWidth: 0
      }
    }, React.createElement("b", {
      style: {
        width: 22,
        textAlign: 'right'
      }
    }, r.rank), faceOf(r.assistantId) ? React.createElement("img", {
      src: faceOf(r.assistantId),
      alt: "",
      style: {
        width: 24,
        height: 24,
        borderRadius: '50%'
      }
    }) : null, React.createElement("span", {
      style: {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }
    }, r.name, "の", nameOf(r.assistantId))), React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, week ? `${r.rating >= 0 ? '+' : ''}${r.rating}` : React.createElement(React.Fragment, null, cardIconNode(t.icon, 14), " ", r.rating), React.createElement("span", {
      className: "ambw-small"
    }, " ", r.win, "勝", r.lose, "敗")));
  })), React.createElement("div", {
    className: "ambw-card"
  }, React.createElement("div", {
    className: "ambw-small"
  }, "段(ポイントで決まります)"), AMBB_TIERS.slice().reverse().map((t, i, arr) => React.createElement("div", {
    key: t.id,
    className: "ambb-tier"
  }, React.createElement("span", null, cardIconNode(t.icon, 14), " ", t.label), React.createElement("span", {
    className: "ambw-small"
  }, Number.isFinite(t.min) ? `${t.min}〜${i > 0 ? arr[i - 1].min - 1 : ''}` : `〜${arr[i - 1].min - 1}`)))), React.createElement("div", {
    className: "ambw-ctl"
  }, React.createElement("button", {
    className: "ambw-btn2",
    onClick: onBack
  }, "← 戻る")));
}
