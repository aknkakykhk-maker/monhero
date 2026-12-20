const MSX_KEYS = Object.freeze({
  run: 'mh_monsuc_run_v1',
  box: 'mh_monsuc_box_v1',
  meta: 'mh_monsuc_meta_v1'
});
const MSX_CORE_SRC = 'data/monhero-success.js';
const MSX_LOGO_ART = 'images/success/logo-monhero-success.png';
const MSX_ASSIST_SRC = 'data/monhero-success-assist.js';
const MSX_SCRIPT_SRC = 'data/monhero-success-script-engine.js';
const MSX_EVENTS_SRC = 'data/monhero-success-events.js';
const MSX_SCENES_SRC = 'data/success-scenes.js';
const MSX_ARC_SRC = 'data/monhero-success-arc.js';
const MSX_REGULARS_SRC = 'data/monhero-success-regulars.js';
const MSX_ISSA_ART = 'images/success/issa-hakase.png';
const MSX_SCENARIOS = Object.freeze([{
  aid: 'mua',
  no: 1,
  title: 'いっしょに、ヒーローズファイナルへ!',
  lead: '明るく元気なムードメーカーと、笑いながらヒーローズファイナルの優勝を目指す物語。初めての育成におすすめ',
  tag: 'やさしい',
  perk: '遊ぶ・休むで、ストレスが1.3倍よく減る。褒めたときに上がる甘え度が+1',
  eps: ['はじめての おでかけ', 'はげまし合う夜', 'ふたりの約束']
}, {
  aid: 'atsu',
  no: 2,
  title: '仕上げて、勝ちに行く',
  lead: '面倒見のいい兄貴分と、コツコツ仕上げて大会をとりにいく物語',
  tag: 'ふつう',
  perk: 'トレーニングの組み合わせが あつ流(ちから → ライフ・回避 など)',
  eps: ['はじめての特訓', '雨の日の作戦会議', '仕上げの約束']
}, {
  aid: 'kiki',
  no: 4,
  title: '静かな特訓と、火力の見せどころ',
  lead: 'おとなしい口調で火力を信じる助手と、静かな特訓を重ねて一撃で押し切る物語',
  tag: 'ふつう',
  perk: 'トレーニングの疲れが15%少ない。静かな一撃の大会で優勝すると、1番得意な能力が+12',
  eps: ['静かな特訓', '守りを忘れる', 'ためらいの一撃'],
  hello: 'あの岩に、一撃だけ。全部のちからを、一本にのせてみましょ'
}]);
const MSX_SOON_AIDS = Object.freeze(['momosuke', 'dra', 'kyuko', 'sorashido', 'erubin']);
const MSX_STAT_ICON = Object.freeze({
  life: '❤️',
  pow: '🏋️',
  wise: '📖',
  hit: '🎯',
  eva: '👣',
  tough: '🛡️'
});
const MSX_STAT_NAME = Object.freeze({
  life: 'ライフ',
  pow: 'ちから',
  wise: 'かしこさ',
  hit: '命中',
  eva: '回避',
  tough: '丈夫さ'
});
const MSX_TRAIN_NAME = Object.freeze({
  life: '坂道ダッシュ',
  pow: '丸太割り',
  wise: '積み木パズル',
  hit: '的当て',
  eva: '落ち葉よけ',
  tough: '岩受け止め'
});
const MSX_TRAIN_ICON = Object.freeze({
  life: '🏃',
  pow: '🪵',
  wise: '🧩',
  hit: '🎯',
  eva: '🍂',
  tough: '🪨'
});
const MSX_TRAIN_LV = Object.freeze({
  life: [['坂道ダッシュ', '🏃'], ['丘越えダッシュ', '🏃'], ['山道かけ登り', '⛰️'], ['雪山かけ登り', '🏔️'], ['火山かけ登り', '🌋']],
  pow: [['丸太割り', '🪵'], ['大丸太割り', '🪵'], ['岩割り', '🪨'], ['大岩くだき', '🪨'], ['鉄球くだき', '⚫']],
  wise: [['積み木パズル', '🧱'], ['絵合わせパズル', '🧩'], ['迷路ときあかし', '🌀'], ['星図よみ', '✨'], ['古文書ときあかし', '📜']],
  hit: [['的当て', '🎯'], ['遠くの的当て', '🎯'], ['動く的当て', '🎯'], ['三つ的当て', '🎯'], ['流星の的当て', '🌠']],
  eva: [['落ち葉よけ', '🍂'], ['木の実よけ', '🌰'], ['雪玉よけ', '❄️'], ['落石よけ', '🪨'], ['流れ星よけ', '🌠']],
  tough: [['岩受け止め', '🪨'], ['大岩受け止め', '🪨'], ['滝打たれ', '💧'], ['落石受け止め', '🪨'], ['隕石受け止め', '☄️']]
});
const msxTrainLvAt = lv => Math.max(1, Math.min(5, Math.round(Number(lv)) || 1));
const msxTrainName = (stat, lv) => {
  const t = MSX_TRAIN_LV[stat];
  return t ? t[msxTrainLvAt(lv) - 1][0] : '';
};
const MSX_TRAIN_TAIL = Object.freeze(['ときあかし', 'ダッシュ', 'かけ登り', '受け止め', 'パズル', 'くだき', '的当て', '打たれ', '割り', 'よけ', 'よみ']);
const msxTrainNameParts = (stat, lv) => {
  const n = msxTrainName(stat, lv);
  const t = MSX_TRAIN_TAIL.find(x => n.endsWith(x) && n.length > x.length);
  return t ? [n.slice(0, n.length - t.length), t] : [n];
};
const msxTrainIcon = (stat, lv) => {
  const t = MSX_TRAIN_LV[stat];
  return t ? t[msxTrainLvAt(lv) - 1][1] : '💪';
};
const MSX_STATS = Object.freeze(['life', 'pow', 'wise', 'hit', 'eva', 'tough']);
const MSX_BOX_CAP0 = 100;
const MSX_BOX_CAP_MAX = 100;
let msxDebugOpened = false;
const msxReleased = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monheroSuccess === true;
const msxOn = () => msxReleased() || msxDebugOpened;
const msxLoadScript = (src, globalName) => new Promise(res => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    res(null);
    return;
  }
  const staleCore = globalName === 'MONHERO_SUCCESS' && window[globalName] && !(window[globalName].VERSION >= 10);
  if (window[globalName] && !staleCore) {
    res(window[globalName]);
    return;
  }
  const s = document.createElement('script');
  s.src = staleCore ? src + '?retry=beta4' : src;
  s.onload = () => res(window[globalName] || null);
  s.onerror = () => res(null);
  document.head.appendChild(s);
});
const msxLoadConstScript = (src, check) => new Promise(res => {
  if (check()) {
    res(true);
    return;
  }
  if (typeof document === 'undefined') {
    res(false);
    return;
  }
  const s = document.createElement('script');
  s.src = src;
  s.onload = () => res(check());
  s.onerror = () => res(false);
  document.head.appendChild(s);
});
const msxGlobalConst = name => {
  try {
    return new Function(`return typeof ${name} !== 'undefined' ? ${name} : null;`)();
  } catch (e) {
    return null;
  }
};
const msxRegularsOk = () => !!msxGlobalConst('MONSUC_REGULARS') && !!msxGlobalConst('MONSUC_REGULAR_CUPS');
let msxLoading = null;
let msxSuc = null;
const msxLoad = () => {
  if (msxSuc) return Promise.resolve(msxSuc);
  if (!msxLoading) {
    msxLoading = Promise.all([msxLoadScript(MSX_CORE_SRC, 'MONHERO_SUCCESS'), msxLoadScript(MSX_SCRIPT_SRC, 'MONHERO_SUCCESS_SCRIPT_ENGINE'), msxLoadConstScript(MSX_REGULARS_SRC, msxRegularsOk), msxLoadScript(MSX_SCENES_SRC, 'successHomeScene'), msxLoadScript(MSX_EVENTS_SRC, 'MONHERO_SUCCESS_EVENTS'), msxLoadScript(MSX_ASSIST_SRC, 'MONHERO_SUCCESS_ASSIST'), msxLoadScript(MSX_ARC_SRC, 'MONHERO_SUCCESS_ARC')]).then(([core, script, regOk]) => {
      if (!core || typeof core.create !== 'function' || typeof msxBeta4Rel === 'function' && msxBeta4Rel() && !(core.VERSION >= 10)) {
        msxLoading = null;
        return null;
      }
      if (typeof MASMON_CALC === 'undefined' || typeof AMG_APT === 'undefined' || typeof AMG_INIT === 'undefined') {
        msxLoading = null;
        return null;
      }
      try {
        const SUC = core.create({
          calc: MASMON_CALC,
          apt: AMG_APT,
          init: AMG_INIT,
          atkNames: typeof HERO_ATK_NAMES !== 'undefined' ? HERO_ATK_NAMES : null,
          techs: typeof ASSISTANT_MASMON_TECHS !== 'undefined' ? ASSISTANT_MASMON_TECHS : null,
          types: typeof MONSTER_TYPE_OF !== 'undefined' ? MONSTER_TYPE_OF : null,
          monsters: typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS : null,
          lineage: typeof MONSTER_LINEAGE_MAP !== 'undefined' ? MONSTER_LINEAGE_MAP : null,
          linEv: () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucLineageEvents === true || msxDebugOpened === true,
          regulars: regOk ? msxGlobalConst('MONSUC_REGULARS') : null,
          cupNames: regOk ? msxGlobalConst('MONSUC_REGULAR_CUPS') : null,
          assist: typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ASSIST || null : null,
          arc: typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ARC || null : null
        });
        msxSuc = {
          core,
          SUC,
          script: script || null
        };
        return msxSuc;
      } catch (e) {
        msxLoading = null;
        return null;
      }
    });
  }
  return msxLoading;
};
const msxIsObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const msxNum = (v, d = 0) => Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d;
const msxStr = (v, max = 40, d = '') => typeof v === 'string' ? v.slice(0, max) : d;
const msxColors = v => Array.isArray(v) ? v.slice(0, 6).map(c => typeof c === 'string' && c.length <= 40 ? c : null) : [];
const MSX_RUN_OVER_KEY = 'mh_monsuc_run_over_v1';
const MSX_STAT_ABS = 99999;
const msxRunOverOf = run => {
  const s = msxIsObj(run) && msxIsObj(run.s) ? run.s : null;
  if (!s || !msxIsObj(s.cap) || !msxIsObj(s.stats) || typeof s.id !== 'string') return null;
  const over = {};
  MSX_STATS.forEach(k => {
    const v = Math.round(msxNum(s.stats[k], 0));
    if (v > 999) over[k] = Math.min(MSX_STAT_ABS - 999, v - 999);
  });
  const cap = {};
  MSX_STATS.forEach(k => {
    cap[k] = Math.max(999, Math.min(MSX_STAT_ABS, Math.floor(msxNum(s.cap[k], 999))));
  });
  return {
    id: s.id,
    cap,
    over
  };
};
const msxRunOverMerge = (raw, ov) => {
  if (!msxIsObj(raw) || !msxIsObj(raw.s) || !msxIsObj(ov) || ov.id !== raw.s.id || !msxIsObj(ov.cap)) return raw;
  const s = {
    ...raw.s
  };
  if (!msxIsObj(s.cap)) s.cap = ov.cap;
  if (msxIsObj(s.stats) && msxIsObj(ov.over)) {
    const st = {
      ...s.stats
    };
    MSX_STATS.forEach(k => {
      const o = Math.round(msxNum(ov.over[k], 0));
      const v = msxNum(st[k], 0);
      if (o > 0 && v >= 999 && v < 999 + o) st[k] = 999 + o;
    });
    s.stats = st;
  }
  return {
    ...raw,
    s
  };
};
const msxNormRun = (raw, SUC) => {
  if (!msxIsObj(raw) || raw.v !== 1 || !msxIsObj(raw.s)) return null;
  let s = raw.s;
  const kiFameMul = SUC && Number.isFinite(SUC.FAME_SCALE) && SUC.FAME_V != null && raw.s.fameV !== SUC.FAME_V ? SUC.FAME_SCALE : 1;
  if (SUC && typeof SUC.restore === 'function') {
    try {
      s = SUC.restore(s);
    } catch (e) {
      s = null;
    }
    if (!s) return null;
  } else {
    const okStats = msxIsObj(s.stats) && MSX_STATS.every(k => Number.isFinite(s.stats[k]));
    const okTeam = Array.isArray(s.team) && s.team.length === 6 && Array.isArray(s.bond) && s.bond.length === 6;
    if (s.v !== 1 || !Number.isFinite(s.turn) || s.turn < 1 || !okStats || !okTeam || !Number.isFinite(s.hp) || !Number.isFinite(s.hpMax)) return null;
    if (SUC && Array.isArray(SUC.speciesList) && !SUC.speciesList.includes(s.species)) return null;
  }
  return {
    v: 1,
    id: msxStr(raw.id, 64, s.id),
    s,
    scn: typeof msxScenarioId === 'function' ? msxScenarioId(raw.scn) : 'hero',
    nick: msxStr(raw.nick, 8) || '',
    colors: msxColors(raw.colors),
    from: msxIsObj(raw.from) && typeof raw.from.box === 'string' ? {
      box: raw.from.box.slice(0, 64)
    } : {
      base: msxStr(raw.from && raw.from.base, 24, s.species)
    },
    items: Array.isArray(raw.items) ? raw.items.filter(x => typeof x === 'string').slice(0, 2) : [],
    used: msxNum(raw.used, 0),
    phase: ['main', 'result', 'react', 'issa', 'battle', 'turn', 'over', 'event', 'story', 'awake', 'tevent', 'birth', 'begin', 'intro'].includes(raw.phase) ? raw.phase : 'main',
    out: msxIsObj(raw.out) ? raw.out : null,
    log: Array.isArray(raw.log) ? raw.log.filter(msxIsObj).slice(-20) : [],
    startAt: msxNum(raw.startAt, 0),
    beatSent: msxNum(raw.beatSent, 0),
    beatEnd: raw.beatEnd === true,
    ...(() => {
      const p = raw.showPend;
      if (!msxIsObj(p) || !msxIsObj(p.s) || p.turn !== s.turn || !s.battle) return {};
      let ps = p.s;
      if (SUC && typeof SUC.restore === 'function') {
        try {
          ps = SUC.restore(ps);
        } catch (e) {
          ps = null;
        }
      }
      if (!ps || ps.id !== s.id) return {};
      return {
        showPend: {
          s: ps,
          won: p.won === true,
          turn: s.turn,
          opp: msxIsObj(p.opp) ? p.opp : null,
          gameover: p.gameover === true
        }
      };
    })(),
    ...(raw.omakase && typeof msxOmaNormRun === 'function' && msxOmaNormRun(raw.omakase) ? {
      omakase: msxOmaNormRun(raw.omakase)
    } : {}),
    ...(typeof msxWearNorm === 'function' && msxWearNorm(raw.wear) ? {
      wear: msxWearNorm(raw.wear)
    } : {}),
    rev: msxNum(raw.rev, 0),
    ki: msxIsObj(raw.ki) && Number.isInteger(raw.ki.p) && Number.isFinite(raw.ki.fame) && Number.isFinite(raw.ki.power) ? {
      p: Math.max(0, Math.min(9, raw.ki.p)),
      fame: Math.round(Math.min(1e7, raw.ki.fame * kiFameMul)),
      power: raw.ki.power
    } : null
  };
};
const msxTechCanon = id => {
  try {
    return typeof ASSISTANT_MASMON_TECHS !== 'undefined' && ASSISTANT_MASMON_TECHS && typeof ASSISTANT_MASMON_TECHS.canon === 'function' ? ASSISTANT_MASMON_TECHS.canon(id) : id;
  } catch (e) {
    return id;
  }
};
const msxCanonTechs = (techs, mast) => {
  const ids = [];
  const ms = [];
  (Array.isArray(techs) ? techs : []).forEach((id0, i) => {
    if (typeof id0 !== 'string') return;
    const id = msxTechCanon(id0);
    const m = Array.isArray(mast) && Number.isFinite(Number(mast[i])) ? Number(mast[i]) : null;
    const at = ids.indexOf(id);
    if (at < 0) {
      ids.push(id);
      ms.push(m);
    } else if (m != null && (ms[at] == null || m > ms[at])) ms[at] = m;
  });
  return {
    techs: ids.slice(0, 99),
    mast: ms.slice(0, 99).map(m => m == null ? 0 : m)
  };
};
const msxNormBoxMon = m => {
  if (!msxIsObj(m) || typeof m.id !== 'string' || typeof m.species !== 'string') return null;
  const st = {};
  const stOver = {};
  MSX_STATS.forEach(k => {
    let v = Math.max(0, Math.min(MSX_STAT_ABS, Math.round(msxNum(m.st && m.st[k], 0))));
    const o = Math.round(msxNum(m.stOver && m.stOver[k], 0));
    if (o > 0 && v >= 999 && v < 999 + o) v = Math.min(MSX_STAT_ABS, 999 + o);
    st[k] = v;
    if (v > 999) stOver[k] = v - 999;
  });
  const tm = msxCanonTechs(m.techs, m.mast);
  return {
    ...m,
    gen: Math.max(1, Math.min(999, Math.floor(msxNum(m.gen, 1)))),
    techs: tm.techs,
    ...(msxIsObj(m.techFrom) ? (() => {
      const o = {};
      Object.entries(m.techFrom).slice(0, 64).forEach(([id, sp]) => {
        const cid = msxTechCanon(id);
        if (typeof cid === 'string' && typeof sp === 'string' && sp.length <= 24 && tm.techs.includes(cid)) o[cid] = sp;
      });
      return Object.keys(o).length ? {
        techFrom: o
      } : {
        techFrom: undefined
      };
    })() : {}),
    ...(typeof m.teachTech === 'string' ? {
      teachTech: tm.techs.includes(msxTechCanon(m.teachTech)) ? msxTechCanon(m.teachTech) : undefined
    } : {}),
    mast: tm.mast,
    fav: Array.isArray(m.fav) ? m.fav.filter(k => MSX_STATS.includes(k)).slice(0, 3) : [],
    titles: Array.isArray(m.titles) ? m.titles.filter(x => typeof x === 'string').slice(0, 64) : [],
    id: m.id.slice(0, 64),
    species: m.species.slice(0, 24),
    nick: msxStr(m.nick, 8),
    colors: msxColors(m.colors),
    st,
    stOver: Object.keys(stOver).length ? stOver : undefined,
    loy: Math.max(0, Math.min(100, msxNum(m.loy, 0))),
    pop: Math.max(0, Math.min(100, msxNum(m.pop, 0))),
    lv: Math.max(1, Math.min(99, msxNum(m.lv, 1))),
    rank: msxStr(m.rank, 4, ''),
    score: msxNum(m.score, 0),
    raised: m.raised !== false,
    assists: Array.isArray(m.assists) ? m.assists.filter(msxIsObj).slice(0, 8) : [],
    masteries: tm.mast,
    coach: msxStr(m.coach, 16),
    endAt: msxNum(m.endAt, 0),
    aptUp: [0, 1, 2, 3].map(i => Math.max(0, Math.min(11, Math.round(msxNum(Array.isArray(m.aptUp) ? m.aptUp[i] : 0, 0))))),
    aptBase: [0, 1, 2, 3].map(i => Math.max(0, Math.min(11, Math.round(msxNum(Array.isArray(m.aptBase) ? m.aptBase[i] : 0, 0))))),
    awake: Math.max(0, Math.min(2, Math.round(msxNum(m.awake, 0)))),
    aptAwake: [0, 1, 2, 3].map(i => Math.max(0, Math.min(3, Math.round(msxNum(Array.isArray(m.aptAwake) ? m.aptAwake[i] : 0, 0)))))
  };
};
const msxNormBox = raw => {
  const o = msxIsObj(raw) ? raw : {};
  const mons = (Array.isArray(o.mons) ? o.mons : []).map(msxNormBoxMon).filter(Boolean);
  return {
    ...o,
    v: 1,
    cap: Math.max(MSX_BOX_CAP0, Math.min(MSX_BOX_CAP_MAX, msxNum(o.cap, MSX_BOX_CAP0))),
    mons,
    memory: Array.isArray(o.memory) ? o.memory.filter(msxIsObj).slice(-100) : []
  };
};
const MSX_ASSIST_KEY = 'mh_monsuc_assist_v1';
const MSX_ASSIST_CAP = 100;
const msxNormAssist = raw => {
  const o = msxIsObj(raw) ? raw : {};
  const seen = new Set();
  const mons = [];
  (Array.isArray(o.mons) ? o.mons : []).forEach(x => {
    const m = msxNormBoxMon(x);
    if (!m || seen.has(m.id) || mons.length >= MSX_ASSIST_CAP) return;
    seen.add(m.id);
    mons.push({
      ...m,
      keep: msxIsObj(x.keep) ? {
        from: x.keep.from === 'fuse' ? 'fuse' : 'farewell',
        at: Math.floor(msxNum(x.keep.at, 0))
      } : {
        from: 'farewell',
        at: 0
      }
    });
  });
  return {
    v: 1,
    cap: MSX_ASSIST_CAP,
    mons
  };
};
const MSX_TEACH_KEY = 'mh_monsuc_teach_v1';
const msxTeachRead = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(MSX_TEACH_KEY) || 'null');
    const o = {};
    if (msxIsObj(raw) && msxIsObj(raw.mon)) Object.keys(raw.mon).slice(0, 400).forEach(k => {
      const v = raw.mon[k];
      if (k.length <= 64 && typeof v === 'string' && v.length <= 48) o[k] = v;
    });
    return o;
  } catch (_) {
    return {};
  }
};
const msxTeachWrite = (id, tech) => {
  try {
    const o = msxTeachRead();
    if (typeof tech === 'string' && tech) o[id] = tech;else delete o[id];
    localStorage.setItem(MSX_TEACH_KEY, JSON.stringify({
      v: 1,
      mon: o
    }));
    return true;
  } catch (_) {
    return false;
  }
};
const MSX_PICK_KEY = 'mh_monsuc_techpick_v1';
const msxNormPickMap = raw => {
  const o = {};
  if (!msxIsObj(raw)) return o;
  Object.keys(raw).slice(0, 32).forEach(c => {
    if (/^[1-5]-[0-3]$/.test(c) && typeof raw[c] === 'string' && raw[c].length <= 48) o[c] = raw[c];
  });
  return o;
};
const msxNormTechPick = raw => {
  const o = msxIsObj(raw) ? raw : {};
  const base = {};
  const mon = {};
  if (msxIsObj(o.base)) Object.keys(o.base).slice(0, 64).forEach(k => {
    if (k.length <= 32) base[k] = msxNormPickMap(o.base[k]);
  });
  if (msxIsObj(o.mon)) Object.keys(o.mon).slice(0, 300).forEach(k => {
    if (k.length <= 64) mon[k] = msxNormPickMap(o.mon[k]);
  });
  return {
    v: 1,
    base,
    mon
  };
};
const msxReadTechPick = async () => {
  let raw = null;
  try {
    raw = await storeGet(MSX_PICK_KEY, null);
  } catch (e) {
    raw = null;
  }
  if (raw != null && !msxIsObj(raw)) {
    try {
      await storeSet(MSX_PICK_KEY + '_broken', raw);
    } catch (e) {}
  }
  return msxNormTechPick(raw);
};
const msxWriteTechPick = async (kind, key, map) => {
  const cur = await msxReadTechPick();
  const out = {
    ...cur,
    [kind]: {
      ...cur[kind],
      [key]: msxNormPickMap(map)
    }
  };
  try {
    await storeSet(MSX_PICK_KEY, out);
  } catch (e) {
    return cur;
  }
  return out;
};
const msxReadAssist = async () => {
  let raw = null;
  try {
    raw = await storeGet(MSX_ASSIST_KEY, null);
  } catch (e) {
    raw = null;
  }
  if (raw != null && (!msxIsObj(raw) || !Array.isArray(raw.mons))) {
    try {
      await storeSet(MSX_ASSIST_KEY + '_broken', raw);
    } catch (e) {}
  }
  return msxNormAssist(raw);
};
const msxAssistKeep = async (mons, from) => {
  const cur = await msxReadAssist();
  const list = (Array.isArray(mons) ? mons : []).filter(m => msxIsObj(m) && typeof m.id === 'string');
  let kept = 0;
  let full = 0;
  const next = cur.mons.slice();
  list.forEach(m => {
    if (next.some(x => x.id === m.id)) return;
    if (next.length >= MSX_ASSIST_CAP) {
      full += 1;
      return;
    }
    const c = msxNormBoxMon(JSON.parse(JSON.stringify(m)));
    if (!c) return;
    next.push({
      ...c,
      keep: {
        from: from === 'fuse' ? 'fuse' : 'farewell',
        at: Date.now()
      }
    });
    kept += 1;
  });
  const out = {
    v: 1,
    cap: MSX_ASSIST_CAP,
    mons: next
  };
  if (kept > 0) {
    try {
      await storeSet(MSX_ASSIST_KEY, out);
    } catch (e) {
      return {
        kept: 0,
        full,
        left: MSX_ASSIST_CAP - cur.mons.length,
        assist: cur
      };
    }
  }
  return {
    kept,
    full,
    left: MSX_ASSIST_CAP - out.mons.length,
    assist: out
  };
};
const msxAssistRemove = async ids => {
  const cur = await msxReadAssist();
  const drop = new Set(Array.isArray(ids) ? ids : []);
  const out = {
    ...cur,
    mons: cur.mons.filter(m => !drop.has(m.id))
  };
  await storeSet(MSX_ASSIST_KEY, out);
  return out;
};
const MSX_ITEM_IDS = Object.freeze(['guide', 'loupe', 'band', 'mag', 'hachi', 'omamori', 'dango', 'grass', 'juice', 'powder', 'license', 'pack', 'oil', 'oilyoil', 'herb', 'hourglass', 'hourglass2', 'ticket', 'awakeFruit', 'superAwakeFruit']);
const msxNormMeta = raw => {
  const o = msxIsObj(raw) ? raw : {};
  const items = {};
  const src = msxIsObj(o.items) ? o.items : {};
  MSX_ITEM_IDS.forEach(k => {
    const n = Math.floor(msxNum(src[k], 0));
    if (n > 0) items[k] = Math.min(999, n);
  });
  const team = (Array.isArray(o.team) ? o.team : []).slice(0, 6).map(t => msxIsObj(t) && typeof t.box === 'string' ? {
    box: t.box.slice(0, 64)
  } : msxIsObj(t) && typeof t.assist === 'string' ? {
    assist: t.assist.slice(0, 64)
  } : msxIsObj(t) && typeof t.base === 'string' ? {
    base: t.base.slice(0, 24)
  } : null);
  return {
    ...o,
    v: 1,
    best: msxIsObj(o.best) ? o.best : {},
    titles: Array.isArray(o.titles) ? o.titles.filter(x => typeof x === 'string').slice(0, 200) : [],
    seen: msxIsObj(o.seen) ? o.seen : {},
    team,
    lend: typeof o.lend === 'string' ? o.lend.slice(0, 64) : null,
    gift: msxIsObj(o.gift) ? {
      day: msxStr(o.gift.day, 12),
      n: msxNum(o.gift.n, 0)
    } : {
      day: '',
      n: 0
    },
    items,
    runs: Math.max(0, Math.floor(msxNum(o.runs, 0))),
    picked: msxIsObj(o.picked) ? o.picked : {},
    wonCups: Array.isArray(o.wonCups) ? o.wonCups.filter(x => typeof x === 'string').slice(0, 500) : []
  };
};
const MSX_TECH2_FLAG = 'mh_monsuc_tech2_migrated_v1';
const msxTech2Backup = async (run, box) => {
  try {
    const T = typeof ASSISTANT_MASMON_TECHS !== 'undefined' ? ASSISTANT_MASMON_TECHS : null;
    if (!T || typeof T.canon !== 'function' || !T.idmap) return false;
    if (await storeGet(MSX_TECH2_FLAG, null)) return false;
    const old = ids => Array.isArray(ids) && ids.some(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(T.idmap, id));
    const runOld = msxIsObj(run) && msxIsObj(run.s) && (old(run.s.techs) || msxIsObj(run.s.mastery) && old(Object.keys(run.s.mastery)));
    const boxOld = msxIsObj(box) && Array.isArray(box.mons) && box.mons.some(m => msxIsObj(m) && old(m.techs));
    if (runOld) await storeSet(MSX_KEYS.run + '_pre_tech2', run);
    if (boxOld) await storeSet(MSX_KEYS.box + '_pre_tech2', box);
    await storeSet(MSX_TECH2_FLAG, {
      at: Date.now(),
      run: !!runOld,
      box: !!boxOld
    });
    return true;
  } catch (e) {
    return false;
  }
};
const MSX_STORY_SEEN_KEY = 'mh_rhythm_event_story_v1';
let msxMetAidsNow = [];
const msxMetAidsRead = async () => {
  try {
    const raw = await storeGet(MSX_STORY_SEEN_KEY, [], false);
    const seen = typeof normalizeRhythmEventRewardClaims === 'function' ? normalizeRhythmEventRewardClaims(raw) : Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : [];
    const momo = typeof MOMOSUKE_INTRO_SEEN_KEY !== 'undefined' ? (await storeGet(MOMOSUKE_INTRO_SEEN_KEY, false, false)) === true : false;
    msxMetAidsNow = typeof assistantsUnlockedFrom === 'function' ? assistantsUnlockedFrom(seen).map(w => w && w.id).filter(id => typeof id === 'string' && (id !== 'momosuke' || momo)) : [];
  } catch (_) {
    msxMetAidsNow = [];
  }
  return msxMetAidsNow;
};
const msxReadAll = async SUC => {
  msxMetAidsRead();
  const [run0, box, meta, unlocked, assistRaw, runOver] = await Promise.all([storeGet(MSX_KEYS.run, null), storeGet(MSX_KEYS.box, null), storeGet(MSX_KEYS.meta, null), storeGet('mh_unlocked_monsters', null), storeGet(MSX_ASSIST_KEY, null).catch(() => null), storeGet(MSX_RUN_OVER_KEY, null).catch(() => null)]);
  const run = msxRunOverMerge(run0, runOver);
  await msxTech2Backup(run, box);
  const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
  const list = SUC && Array.isArray(SUC.speciesList) ? SUC.speciesList : Object.keys(all);
  const un = (Array.isArray(unlocked) ? unlocked : []).filter(id => typeof id === 'string' && all[id] && list.includes(id));
  return {
    run: msxNormRun(run, SUC),
    box: msxNormBox(box),
    assist: msxNormAssist(assistRaw),
    meta: msxNormMeta(meta),
    unlocked: un.length ? Array.from(new Set(un)) : list.filter(id => all[id]).slice(0, 1)
  };
};
const msxBeatMark = run => {
  const e = Number(run && run.s && run.s.beatEarned);
  const sent = Number(run && run.beatSent);
  if (!Number.isFinite(e) || e <= 0) return run;
  return Math.floor(e) > (Number.isFinite(sent) ? Math.floor(sent) : 0) ? {
    ...run,
    beatSent: Math.floor(e)
  } : run;
};
let msxSaveChain = Promise.resolve();
const MSX_RUN_GONE_KEY = 'mh_monsuc_run_gone_v1';
const msxRunGoneList = async () => {
  try {
    const v = await storeGet(MSX_RUN_GONE_KEY, null);
    return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(-50) : [];
  } catch (_) {
    return [];
  }
};
const msxRunTurn = r => {
  const t = Number(r && r.s && r.s.turn);
  return Number.isFinite(t) ? t : 0;
};
const msxRunSent = r => Number.isFinite(Number(r && r.beatSent)) ? Math.max(0, Math.floor(Number(r.beatSent))) : 0;
const msxRunIsStale = async (run, stored) => {
  if (!run || typeof run.id !== 'string') return true;
  if (!stored || typeof stored !== 'object') return (await msxRunGoneList()).includes(run.id);
  if (stored.id !== run.id) return Number(run.startAt || 0) <= Number(stored.startAt || 0) || (await msxRunGoneList()).includes(run.id);
  if (msxRunTurn(run) < msxRunTurn(stored)) return true;
  if (msxRunSent(run) < msxRunSent(stored)) return true;
  if (stored.beatEnd === true && run.beatEnd !== true) return true;
  const rv = Number(run.rev);
  const sv = Number(stored.rev);
  if (Number.isFinite(rv) && Number.isFinite(sv) && sv > 0 && rv <= sv) return true;
  return false;
};
const msxSaveRunNow = async (run, noPay) => {
  const stored = await storeGet(MSX_KEYS.run, null);
  if (await msxRunIsStale(run, stored)) return 'stale';
  const ov = msxRunOverOf(run);
  if (ov) {
    try {
      await storeSet(MSX_RUN_OVER_KEY, ov);
    } catch (_) {}
  }
  const sent = msxRunSent(run);
  if (noPay || !sent || typeof saveStoredValuesOrRollback !== 'function' || typeof loadRhythmEventPoints !== 'function' || typeof RHYTHM_EVENT_POINTS_KEY === 'undefined') return storeSet(MSX_KEYS.run, run);
  if (!stored || stored.id !== run.id) return false;
  const add = sent - msxRunSent(stored);
  if (add <= 0) return storeSet(MSX_KEYS.run, run);
  const before = await loadRhythmEventPoints();
  return saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before,
    next: Math.min(Number.MAX_SAFE_INTEGER, before + add)
  }, {
    key: MSX_KEYS.run,
    before: stored,
    next: run
  }], storeGet, storeSet);
};
const msxSaveRun = (run, noPay) => {
  msxSaveChain = msxSaveChain.then(() => msxSaveRunNow(run, noPay)).catch(() => false);
  return msxSaveChain;
};
const msxClearRun = id => {
  msxSaveChain = msxSaveChain.then(async () => {
    const cur = await storeGet(MSX_KEYS.run, null);
    if (!cur) return true;
    if (typeof id === 'string' && cur.id !== id) return 'other';
    if (typeof cur.id === 'string') {
      const raw = await storeGet(MSX_RUN_GONE_KEY, null);
      const g = Array.isArray(raw) ? raw.filter(x => typeof x === 'string').slice(-50) : [];
      if (!g.includes(cur.id) && (await storeSet(MSX_RUN_GONE_KEY, [...g, cur.id].slice(-50))) === false) return false;
    }
    return storeSet(MSX_KEYS.run, null);
  }).catch(() => false);
  return msxSaveChain;
};
const msxStartRunSave = (run, meta) => {
  msxSaveChain = msxSaveChain.then(async () => {
    const [runBefore, metaBefore] = await Promise.all([storeGet(MSX_KEYS.run, null), storeGet(MSX_KEYS.meta, null)]);
    if (typeof saveStoredValuesOrRollback !== 'function') {
      if ((await storeSet(MSX_KEYS.run, run)) === false) return false;
      if ((await storeSet(MSX_KEYS.meta, meta)) === false) {
        await storeSet(MSX_KEYS.run, runBefore);
        return false;
      }
      return true;
    }
    return saveStoredValuesOrRollback([{
      key: MSX_KEYS.meta,
      before: metaBefore,
      next: meta
    }, {
      key: MSX_KEYS.run,
      before: runBefore,
      next: run
    }], storeGet, storeSet);
  }).catch(() => false);
  return msxSaveChain;
};
const msxSaveWait = () => msxSaveChain.then(() => true, () => true);
const msxSaveMeta = meta => storeSet(MSX_KEYS.meta, meta);
const msxMon = id => typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[id] || null;
const msxMonName = id => {
  const m = msxMon(id);
  return m ? m.name : id;
};
const msxMonImg = id => {
  const m = msxMon(id);
  return m ? m.imgUrl : '';
};
const msxMonThumb = id => {
  const m = msxMon(id);
  return m ? m.faceIconUrl || m.iconUrl || m.imgUrl : '';
};
const MsxMonFace = ({
  species,
  colors,
  className,
  style,
  alt = ''
}) => typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
  baseId: species,
  src: msxMonImg(species),
  faceSrc: msxMonThumb(species),
  masuColors: Array.isArray(colors) ? colors : null,
  alt: alt,
  className: className,
  style: style,
  draggable: false
}) : Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
  baseId: species,
  src: msxMonImg(species),
  masuColors: colors,
  alt: alt,
  className: className,
  style: style,
  draggable: false
}) : React.createElement("img", {
  src: msxMonThumb(species),
  alt: alt,
  className: className,
  style: style,
  draggable: false
});
const msxWho = aid => typeof assistantById === 'function' ? assistantById(aid) : null;
const msxWearPick = (aid, ex, draw) => typeof msxWearDraw === 'function' ? msxWearDraw(aid, ex, draw) : draw(ex);
const msxFace = (aid, ex = 'normal') => {
  const w = msxWho(aid);
  return w && typeof assistantFaceImage === 'function' ? msxWearPick(aid, ex, e => assistantFaceImage(w, e)) : '';
};
const msxBreederIconSrc = icon => {
  if (!icon) return null;
  const mon = typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[icon] : null;
  if (mon && mon.iconUrl) return mon.faceIconUrl || mon.iconUrl;
  const items = typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : [];
  const item = items.find(m => m && m.id === icon && m.type === 'icon');
  return item ? item.icon : null;
};
function msxBreederLabel(name, kind) {
  if (kind === 'aid') return '［助手］' + name;
  if (kind === 'friend') return '［プレイヤー］' + name;
  return name;
}
function MsxRivalOwnerIcon({
  rival,
  size = 22
}) {
  if (!rival) return null;
  if (rival.kind === 'aid') {
    const aid = typeof rival.id === 'string' ? rival.id.split(':')[1] : null;
    const src = aid ? msxFace(aid) : '';
    return src ? React.createElement("img", {
      src: src,
      alt: "",
      style: {
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        objectPosition: 'top',
        flexShrink: 0
      }
    }) : null;
  }
  if (typeof ProfileAvatar === 'function') return React.createElement(ProfileAvatar, {
    src: msxBreederIconSrc(rival.icon),
    id: rival.icon || null,
    frameId: rival.profileFrame || null,
    fit: true,
    small: true,
    className: "shrink-0",
    style: {
      width: size,
      height: size
    },
    fallback: React.createElement("span", {
      className: "flex h-full w-full items-center justify-center rounded-full bg-slate-800 text-xs"
    }, "👤")
  });
  return null;
}
function MsxRivalThumb({
  rival,
  size = 20,
  imgStyle
}) {
  const sp = rival && rival.species;
  const colors = rival && rival.colors;
  if (sp && typeof MonsterFaceImage === 'function' && typeof MONSTER_FACE_CROP !== 'undefined' && MONSTER_FACE_CROP[sp]) {
    return React.createElement("span", {
      style: {
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flex: 'none',
        display: 'inline-block',
        background: '#1e1a36',
        verticalAlign: 'middle'
      }
    }, React.createElement(MonsterFaceImage, {
      baseId: sp,
      src: msxMonImg(sp),
      faceSrc: msxMonThumb(sp),
      masuColors: Array.isArray(colors) ? colors : null,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      }
    }));
  }
  if (sp && Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function') {
    return React.createElement("span", {
      style: {
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        flex: 'none',
        display: 'inline-block',
        background: '#1e1a36',
        verticalAlign: 'middle'
      }
    }, React.createElement(DyedMonsterImage, {
      baseId: sp,
      src: msxMonThumb(sp),
      masuColors: colors,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%'
      }
    }));
  }
  return React.createElement("img", {
    src: msxMonThumb(sp),
    alt: "",
    style: imgStyle
  });
}
const msxRivalFaceOf = (rivals, opp) => {
  if (!opp || !opp.rival) return null;
  const cand = Array.isArray(rivals) ? rivals.find(r => r && (opp.rivalId && r.id === opp.rivalId || !opp.rivalId && r.name === opp.name)) : null;
  return cand || {
    kind: opp.rivalKind || null,
    id: opp.rivalId || null
  };
};
const MSX_SANTA_ART_AIDS = Object.freeze(['mua', 'kiki', 'momosuke', 'erubin', 'kyuko', 'dra']);
const msxSantaBody = (aid, ex = 'happy') => {
  if (!MSX_SANTA_ART_AIDS.includes(aid)) return msxBody(aid, ex);
  const w = msxWho(aid);
  const a = w && typeof assistantStandArt === 'function' ? assistantStandArt(w, ex, 'santa') : null;
  return a || msxBody(aid, ex);
};
const msxBody = (aid, ex = 'happy') => {
  const w = msxWho(aid);
  return w && typeof assistantFullImage === 'function' ? msxWearPick(aid, ex, e => assistantFullImage(w, e)) || msxFace(aid, ex) : msxFace(aid, ex);
};
const msxAidName = aid => {
  const w = msxWho(aid);
  return w ? w.name : aid;
};
const msxCoachRows = aid => {
  const id = typeof aid === 'string' && /^[a-z]{1,16}$/.test(aid) ? aid : null;
  const sc = id ? MSX_SCENARIOS.find(x => x.aid === id) : null;
  const w = id ? msxWho(id) : null;
  return [['シナリオ', sc ? `「${sc.title}」` : '—'], ['育てた助手', w && w.name ? w.name : '—']];
};
const MSX_RIVAL_WAIT_MS = 4000;
const msxRivalsBuild = async (SUC, aid) => {
  const ok = sp => !!(SUC && Array.isArray(SUC.speciesList) && SUC.speciesList.includes(sp));
  const out = [];
  try {
    const ids = typeof ALF_IDS !== 'undefined' && Array.isArray(ALF_IDS) ? ALF_IDS : [];
    for (const id of ids) {
      if (id === aid || out.length >= 5 || typeof assistantLifeMasmonShareOf !== 'function') continue;
      const r = assistantLifeMasmonShareOf(id);
      const t = r && Array.isArray(r.list) ? r.list.find(x => x && x.lead && ok(x.monster)) || r.list.find(x => x && ok(x.monster)) : null;
      if (!t) continue;
      const nick = typeof t.nick === 'string' && t.nick.trim() ? [...t.nick.trim()].slice(0, 12).join('') : msxMonName(t.monster);
      const slot = Number.isInteger(t.slot) ? t.slot : 0;
      let stats = t.stats && typeof t.stats === 'object' ? t.stats : null;
      if (!stats && typeof amgEntryOf === 'function') {
        try {
          const e = amgEntryOf(id, t);
          if (e && e.st && typeof e.st === 'object') stats = e.st;
        } catch (_) {}
      }
      let techs = null;
      let mastery = null;
      if (typeof amgtBattleOf === 'function') {
        try {
          const bt = amgtBattleOf(id, t, t.lv);
          if (bt && Array.isArray(bt.techs) && bt.techs.length) {
            techs = bt.techs.filter(x => typeof x === 'string').slice(0, 16);
            if (techs.length && bt.mastery && typeof bt.mastery === 'object') mastery = Object.fromEntries(techs.map(x => [x, Math.max(0, Math.min(100, Math.round(Number(bt.mastery[x]) || 0)))]));
          }
        } catch (_) {}
      }
      const rawSum = stats ? ['life', 'pow', 'wise', 'hit', 'eva', 'tough'].reduce((a, k) => a + (Number.isFinite(Number(stats[k])) ? Number(stats[k]) : 0), 0) : null;
      out.push({
        name: nick,
        breeder: msxAidName(id),
        kind: 'aid',
        species: t.monster,
        id: `aid:${id}:${slot}:${t.monster}`,
        ...(stats ? {
          stats,
          rawSum: Math.round(rawSum)
        } : {}),
        ...(techs && techs.length ? {
          techs,
          mastery: mastery || {}
        } : {}),
        ...(Array.isArray(t.colors) && t.colors.some(Boolean) ? {
          colors: t.colors
        } : {})
      });
    }
  } catch (_) {}
  try {
    if (typeof monsucLendFriends === 'function' && typeof monsucLendMember === 'function') {
      const r = await Promise.race([monsucLendFriends(), new Promise(res => setTimeout(() => res(null), MSX_RIVAL_WAIT_MS))]);
      const rows = r && r.ok && Array.isArray(r.rows) ? r.rows : [];
      for (const row of rows) {
        if (out.length >= 8) break;
        const m = monsucLendMember(row, SUC);
        if (!m || !ok(m.species)) continue;
        const rawSumF = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'].reduce((a, k) => a + (Number.isFinite(Number(m.stats[k])) ? Number(m.stats[k]) : 0), 0);
        out.push({
          name: m.name || msxMonName(m.species),
          breeder: m.friend && m.friend.name ? String(m.friend.name).slice(0, 24) : null,
          kind: 'friend',
          species: m.species,
          stats: m.stats,
          rawSum: Math.round(rawSumF),
          id: `friend:${m.friend && m.friend.id ? m.friend.id : ''}:0:${m.species}`,
          ...(row.icon ? {
            icon: row.icon
          } : {}),
          ...(row.profileFrame ? {
            profileFrame: row.profileFrame
          } : {}),
          ...(Array.isArray(m.colors) && m.colors.some(Boolean) ? {
            colors: m.colors
          } : {})
        });
      }
    }
  } catch (_) {}
  return out.slice(0, 8);
};
const msxFmt = n => Math.round(msxNum(n, 0)).toLocaleString('ja-JP');
const msxCalendar = turn => {
  const k = 7 + Math.max(0, turn - 1);
  const month = k % 12 + 1;
  const year = 1 + Math.floor(k / 12);
  const season = month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
  return {
    year,
    month,
    season
  };
};
const MSX_SEASON = Object.freeze({
  spring: '🌸 春',
  summer: '🌻 夏',
  autumn: '🍁 秋',
  winter: '⛄ 冬'
});
const MSX_TIMES = Object.freeze([['day', '昼'], ['evening', '夕方'], ['night', '夜']]);
const MSX_OLD_BG = Object.freeze({
  day: 'images/story-bg/monhero_plaza.jpg',
  evening: 'images/story-bg/monhero_plaza_evening.jpg',
  night: 'images/story-bg/monhero_night.jpg'
});
const msxSceneBg = (turn = 1) => {
  const t = Math.max(1, Math.round(msxNum(turn, 1)));
  const [time, label] = MSX_TIMES[(t - 1) % 3];
  const cal = msxCalendar(t);
  const pick = typeof window !== 'undefined' && typeof window.successHomeScene === 'function' ? window.successHomeScene(cal.season, time) : null;
  return {
    bg: pick && pick.image ? pick.image : MSX_OLD_BG[time],
    time: label,
    season: cal.season
  };
};
const msxVenueBg = venue => {
  const f = typeof window !== 'undefined' && typeof window.successSceneById === 'function' ? window.successSceneById(`venue-${venue}`) : null;
  return f && f.image ? f.image : 'images/story-bg/monhero_town.jpg';
};
const MSX_RANK_ORDER = Object.freeze(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'M']);
const msxRankCls = r => `rk r${String(r || 'G').replace(/\+/g, '')}`;
const msxScriptLoad = aid => {
  const se = msxSuc && msxSuc.script;
  return se && typeof se.load === 'function' ? se.load(aid).catch(() => false) : Promise.resolve(false);
};
const MSX_EV_KIND = Object.freeze({
  story: 'メインストーリー',
  days: '日々',
  team: '編成のモンスターのイベント',
  ikusei: '育成イベント',
  cup: '大会イベント',
  issa: '大きな賭け'
});
function MsxEvHead({
  kind = 'ikusei',
  label,
  title,
  className = '',
  style
}) {
  const k = MSX_EV_KIND[kind] ? kind : 'ikusei';
  const lb = label || MSX_EV_KIND[k];
  return React.createElement("div", {
    className: `v-ev-h k-${k}${className ? ` ${className}` : ''}`,
    style: style,
    "data-msx-ev-kind": k
  }, lb && lb !== title ? React.createElement("small", null, lb) : null, title);
}
function MsxEvNext({
  text
}) {
  return text ? React.createElement("div", {
    className: "msx-ev-next",
    "data-msx-ev-next": true
  }, React.createElement("b", null, "つづく ▶"), React.createElement("span", {
    style: JA_WRAP_STYLE
  }, jaWrap(text))) : null;
}
const msxPickLine = (ctx, scene, opt = {}) => {
  const se = msxSuc && msxSuc.script;
  if (!se || typeof se.say !== 'function') return null;
  const c = {
    ...ctx,
    bond: opt.bondLv != null ? opt.bondLv : ctx.bond
  };
  try {
    if (opt.who === '*') return se.say(scene, c, {
      who: 'narr',
      salt: opt.salt
    }) || se.say(scene, c, {
      salt: opt.salt
    });
    return se.say(scene, c, {
      who: opt.who,
      salt: opt.salt
    });
  } catch (e) {
    return null;
  }
};
const msxFill = (t, ctx) => {
  const se = msxSuc && msxSuc.script;
  return se && typeof se.fill === 'function' ? se.fill(t, ctx) : String(t || '');
};
const msxStartScene = s => {
  const se = msxSuc && msxSuc.script;
  return se && se.SCENE && typeof se.SCENE.start === 'function' ? se.SCENE.start(s) : 'turn.start.normal';
};
const MSX_HOME_CSS = `
.mh-home-success{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 3px 6px;border:2px solid #f9a8d4dd;border-radius:16px;background:linear-gradient(135deg,#831843ee,#4c1d95ee);color:#fff;text-shadow:0 2px 4px #000;box-shadow:0 3px 10px #0007;touch-action:manipulation}
.mh-home-success:active{transform:scale(.95)}
.mh-home-success .pic{display:block;width:100%;max-width:104px;aspect-ratio:1;border-radius:11px;overflow:hidden}
.mh-home-success .pic img{display:block;width:100%;height:100%;object-fit:cover}
.mh-home-success .txt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:100%;height:calc(9.5px*1.15 + 1px + 9px*1.1)}
.mh-home-success .nm{font-size:9.5px;font-weight:1000;line-height:1.15;white-space:nowrap}
.mh-home-success .sb{font-size:9px;font-weight:800;color:#fbcfe8;line-height:1.1;white-space:nowrap}
@media(max-width:380px){.mh-home-success .nm{font-size:8.5px}.mh-home-success .txt{height:calc(8.5px*1.15 + 1px + 9px*1.1)}}
@media(max-width:350px){.mh-home-success .nm{font-size:7.5px}.mh-home-success .txt{height:calc(7.5px*1.15 + 1px + 9px*1.1)}}
@media(orientation:landscape) and (max-height:600px){.mh-home-success .nm{font-size:8.5px}.mh-home-success .txt{height:calc(8.5px*1.15 + 1px + 9px*1.1)}}
@media(orientation:landscape) and (max-height:600px) and (max-width:700px){.mh-home-success .nm{font-size:7.5px}.mh-home-success .txt{height:calc(7.5px*1.15 + 1px + 9px*1.1)}}
@media(orientation:landscape) and (max-height:600px) and (max-width:600px){.mh-home-success .nm{font-size:7px}.mh-home-success .txt{height:calc(7px*1.15 + 1px + 9px*1.1)}}
@container (min-width:700px) and (min-height:560px){.mh-home-success{gap:2px;padding:7px 5px 8px;border-radius:18px;max-width:128px}.mh-home-success .pic{max-width:120px;border-radius:13px}.mh-home-success .txt{gap:2px;height:calc(8.5px*1.15 + 2px + 9px*1.1)}.mh-home-success .nm{font-size:8.5px}.mh-home-success .sb{font-size:9px}}
@container (min-width:950px) and (min-height:560px){.mh-home-success .nm{font-size:10.5px}.mh-home-success .sb{font-size:10px}.mh-home-success .txt{height:calc(10.5px*1.15 + 2px + 10px*1.1)}}
`;
function MonheroSuccessHomeEntry({
  callNameOf,
  bondLvOf,
  onOpenChange
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (onOpenChange) onOpenChange(open);
    } catch (e) {}
  }, [open]);
  if (!msxReleased()) return null;
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_HOME_CSS), React.createElement("button", {
    type: "button",
    className: "mh-home-success",
    "data-home-monhero-success": true,
    onClick: () => setOpen(true),
    "aria-label": "モンヒロサクセス β"
  }, React.createElement("em", {
    className: "rb mh-home-event-badge",
    "aria-hidden": "true",
    style: typeof homeV2At === 'function' && !homeV2At() && typeof HOME_EVENT_BADGE_STYLE_V1 !== 'undefined' ? HOME_EVENT_BADGE_STYLE_V1 : HOME_EVENT_BADGE_STYLE
  }, React.createElement("i", {
    className: "mh-home-event-badge-shine",
    "aria-hidden": "true"
  }), "β版 開幕！"), React.createElement("span", {
    className: "pic"
  }, React.createElement("img", {
    src: "images/home/facility-success.webp",
    alt: "",
    draggable: false
  })), React.createElement("span", {
    className: "txt"
  }, React.createElement("span", {
    className: "nm"
  }, "モンヒロサクセス"), React.createElement("span", {
    className: "sb"
  }, "育成"))), React.createElement(MonheroSuccessFarmMeal, {
    entryOpen: open
  }), open && React.createElement(MonheroSuccessScreen, {
    onClose: () => setOpen(false),
    callNameOf: callNameOf,
    bondLvOf: bondLvOf
  }));
}
const MSX_HOME_MEAL_CSS = `
.mh-home-meal{position:fixed;inset:0;z-index:1300;background:rgba(8,5,18,.66);display:flex;align-items:flex-end;justify-content:center}
.mh-home-meal .msx{position:relative;width:100%;max-width:430px;height:auto;max-height:94dvh;overflow-y:auto;container-type:normal;border-radius:18px 18px 0 0;background:linear-gradient(180deg,#2a1e56,#151130);box-shadow:0 -6px 30px #000a}
.mh-home-meal .v-meal{position:static;left:auto;right:auto;bottom:auto;background:transparent;border:none;box-shadow:none;padding:10px 10px 6px}
`;
function MonheroSuccessFarmMeal({
  entryOpen
}) {
  const [data, setData] = useState(null);
  const [pickKey, setPickKey] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deferred, setDeferred] = useState(false);
  useEffect(() => {
    if (entryOpen) {
      setData(null);
      setPickKey(null);
      setResult(null);
      setDeferred(false);
      return undefined;
    }
    let live = true;
    (async () => {
      const L = await msxLoad().catch(() => null);
      if (!live || !L) return;
      const d = await msxReadAll(L.SUC).catch(() => null);
      if (live && d) setData(d);
    })();
    return () => {
      live = false;
    };
  }, [entryOpen]);
  const SUC = msxSuc && msxSuc.SUC ? msxSuc.SUC : null;
  const run = data && data.run ? data.run : null;
  const s = run && run.s ? run.s : null;
  if (entryOpen || !SUC || !run || !s) return null;
  if (!result && (deferred || !(s.mealReady && !s.over))) return null;
  const M = SUC.MEALS || {};
  const nm = run.nick || (typeof msxMonName === 'function' ? msxMonName(s.species) : s.species);
  const keys = typeof SUC.mealOpts === 'function' ? SUC.mealOpts(s) : Object.keys(M);
  const can = k => s.mealReady && !s.over && !!M[k] && keys.includes(k);
  const tryMeal = k => {
    try {
      const r = SUC.meal(s, k);
      return r && r.out && r.out.ok ? r.state : null;
    } catch (e) {
      return null;
    }
  };
  const loyOf = x => Math.max(0, Math.min(100, (Number(x.ama) || 0) + (Number(x.fear) || 0)));
  const effOf = k => {
    const m = M[k];
    const t = tryMeal(k);
    if (!m || !t) return null;
    const hp = t.hp - s.hp;
    const ama = (Number(t.ama) || 0) - (Number(s.ama) || 0);
    const fear = (Number(t.fear) || 0) - (Number(s.fear) || 0);
    const st = m.stat ? (t.stats[m.stat] || 0) - (s.stats[m.stat] || 0) : 0;
    const pop = (Number(t.pop) || 0) - (Number(s.pop) || 0);
    const pts = (Number(t.pts) || 0) - (Number(s.pts) || 0);
    return {
      m,
      hp,
      ama,
      fear,
      st,
      pop,
      pts,
      loy0: loyOf(s),
      loy1: loyOf(t)
    };
  };
  const fx = k => {
    const e = effOf(k);
    if (!e) return '';
    const hp = e.hp > 0 ? `体力+${e.hp}` : '体力 満タン';
    const ly = [e.m.ama ? e.ama > 0 ? `甘え+${e.ama}` : '甘え 上限' : '', e.m.fear ? e.fear > 0 ? `恐れ+${e.fear}` : '恐れ 上限' : ''].filter(Boolean).join('・');
    if (e.m.gives) return '持ち物に入る';
    if (e.m.stat) return [`${MSX_STAT_NAME[e.m.stat]}+${e.st}`, ly, e.m.hp ? hp : ''].filter(Boolean).join('・');
    if (e.m.pop || e.m.pts) return [`人気+${e.pop}`, `能力P+${e.pts}`, ly, hp].filter(Boolean).join('・');
    return [ly, e.m.hp ? hp : ''].filter(Boolean).join('・');
  };
  const fxLong = k => {
    const e = effOf(k);
    if (!e) return '';
    const hp = e.hp > 0 ? `体力を上限の${Math.round(e.m.hp * 100)}%回復(+${e.hp}・いま ${s.hp}→${s.hp + e.hp} / ${s.hpMax})` : `体力はもう満タン(上限 ${s.hpMax})`;
    if (e.m.gives) {
      const it = SUC.ITEMS && SUC.ITEMS[e.m.gives];
      return `持ち物に「${it && it.name || e.m.gives}」が1つ入る(使ったターンだけ、人気の上がり ×${SUC.POP_TURN_MULT || 1.5})`;
    }
    const parts = e.m.hp ? [hp] : [];
    if (e.m.stat) parts.push(`${MSX_STAT_NAME[e.m.stat]} +${e.st}(${s.stats[e.m.stat]}→${s.stats[e.m.stat] + e.st})`);
    if (e.m.fear || e.m.ama) {
      const ls = [e.m.ama ? e.ama > 0 ? `甘え度 +${e.ama}` : '甘え度はもう上限(50)' : '', e.m.fear ? e.fear > 0 ? `恐れ度 +${e.fear}` : '恐れ度はもう上限(50)' : ''].filter(Boolean).join('・');
      parts.push(`${ls}(忠誠度 ${e.loy0}→${e.loy1})`);
    }
    if (e.m.pop) parts.push(`人気 +${e.pop}(${s.pop}→${s.pop + e.pop})`);
    if (e.m.pts) parts.push(`能力ポイント +${e.pts}`);
    return parts.join('・');
  };
  const MEAL_ICON = {
    vitamin: '🐍',
    gochiso: '🍰',
    f_life: '🍓',
    f_pow: '🍍',
    f_wise: '🍏',
    f_hit: '🥗',
    f_eva: '🧃',
    f_tough: '🥫',
    prune: '⭐'
  };
  const LY = SUC.LOYAL || {};
  const RT = SUC.RATE || {};
  const loyNote = `忠誠度が高いほど、トレーニングの伸びが上がる(${LY.capBoost || 60}で最大 ×${1 + (LY.capBoost || 60) / 100})。80以上で大成功が少し出やすい(+${Math.round((RT.greatLoyal80 || 0.03) * 100)}%)`;
  const saveMealResult = async (nextS, res) => {
    const next = {
      ...run,
      s: nextS,
      rev: (Number(run.rev) || 0) + 1
    };
    const saved = await msxSaveRun(next);
    if (saved === 'stale') {
      const L = await msxLoad().catch(() => null);
      const d = L ? await msxReadAll(L.SUC).catch(() => null) : null;
      if (d) setData(d);
      return;
    }
    setData({
      ...data,
      run: next
    });
    setResult(res);
  };
  const give = async () => {
    if (busy || !pickKey || !can(pickKey)) return;
    const r = SUC.meal(s, pickKey);
    if (!r || !r.out || !r.out.ok) return;
    setBusy(true);
    await saveMealResult(r.state, {
      key: pickKey,
      before: s,
      after: r.state,
      skipped: false
    });
    setBusy(false);
  };
  const skipMeal = async () => {
    if (busy || typeof SUC.mealSkip !== 'function') return;
    const r = SUC.mealSkip(s);
    if (!r || !r.out || !r.out.ok) return;
    setBusy(true);
    await saveMealResult(r.state, {
      key: null,
      before: s,
      after: r.state,
      skipped: true
    });
    setBusy(false);
  };
  const gainItems = (before, after) => {
    const items = [];
    if ((after.hp || 0) !== (before.hp || 0)) items.push({
      k: 'hp',
      e: '💗',
      name: '体力',
      from: before.hp || 0,
      to: after.hp || 0,
      max: after.hpMax || before.hpMax || 100
    });
    MSX_STATS.forEach(k => {
      const f = (before.stats || {})[k] || 0;
      const t = (after.stats || {})[k] || 0;
      if (t !== f) items.push({
        k,
        e: MSX_STAT_ICON[k],
        name: MSX_STAT_NAME[k],
        from: f,
        to: t,
        max: 999
      });
    });
    if ((after.ama || 0) !== (before.ama || 0)) items.push({
      k: 'ama',
      e: '💞',
      name: '甘え度',
      from: before.ama || 0,
      to: after.ama || 0,
      max: 50
    });
    if ((after.fear || 0) !== (before.fear || 0)) items.push({
      k: 'fear',
      e: '😨',
      name: '恐れ度',
      from: before.fear || 0,
      to: after.fear || 0,
      max: 50
    });
    if ((after.pop || 0) !== (before.pop || 0)) items.push({
      k: 'pop',
      e: '⭐',
      name: '人気',
      from: before.pop || 0,
      to: after.pop || 0,
      max: 100
    });
    if ((after.pts || 0) !== (before.pts || 0)) items.push({
      k: 'pts',
      e: '🔷',
      name: '能力ポイント',
      from: before.pts || 0,
      to: after.pts || 0,
      max: Math.max(after.pts || 0, 1)
    });
    return items;
  };
  const bagNote = (before, after) => {
    const g = Object.keys(after.bag || {}).find(k => ((after.bag || {})[k] || 0) > ((before.bag || {})[k] || 0));
    if (!g) return '';
    const it = SUC.ITEMS && SUC.ITEMS[g];
    return `持ち物に「${it && it.name || g}」が入ったよ`;
  };
  if (result) {
    const items = gainItems(result.before, result.after);
    const bag = bagNote(result.before, result.after);
    return React.createElement("div", {
      className: "mh-home-meal",
      "data-mh-home-meal": true
    }, React.createElement("style", null, MSX_CSS), React.createElement("style", null, MSX_HOME_MEAL_CSS), React.createElement("div", {
      className: "msx"
    }, React.createElement("div", {
      className: "v-meal",
      "data-mh-home-meal-result": true
    }, React.createElement("div", {
      className: "t"
    }, result.skipped ? '🍽 今日は あげなかった' : `🍽 ${M[result.key] ? M[result.key].name : 'ごはん'}を あげたよ!`, React.createElement("small", null, result.skipped ? `恐れ度 +${SUC.MEAL_SKIP_FEAR || 1}` : '変わった分は これだよ')), typeof MsxGaugeFx === 'function' ? React.createElement(MsxGaugeFx, {
      key: `farmmeal-${result.before.turn}-${result.skipped ? 'skip' : result.key}`,
      items: items,
      title: "ごはんの効き目"
    }) : null, !items.length ? React.createElement("div", {
      className: "msx-note",
      style: {
        textAlign: 'center',
        marginTop: 6
      }
    }, "数字は もう上限いっぱいで、変わらなかったよ") : null, bag ? React.createElement("div", {
      className: "msx-note",
      style: {
        textAlign: 'center',
        marginTop: 6
      }
    }, "🎁 ", bag) : null, React.createElement("div", {
      className: "row",
      style: {
        marginTop: 6
      }
    }, React.createElement("img", {
      className: "fc",
      src: msxFace(s.aid, result.skipped ? 'normal' : 'happy'),
      alt: ""
    }), React.createElement("div", {
      className: "bub f1"
    }, result.skipped ? '「また次の優勝で、ごほうびを あげよう!」' : '「おいしそうに 食べてるよ! よく がんばったね」'))), React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => setResult(null),
      "data-mh-home-meal-close": true
    }, "閉じる"))));
  }
  return React.createElement("div", {
    className: "mh-home-meal",
    "data-mh-home-meal": true
  }, React.createElement("style", null, MSX_CSS), React.createElement("style", null, MSX_HOME_MEAL_CSS), React.createElement("div", {
    className: "msx"
  }, React.createElement("div", {
    className: "v-meal"
  }, React.createElement("div", {
    className: "t"
  }, "🍽 がんばったごほうびに、ごはんをあげよう", React.createElement("small", null, "優勝したときだけ あげられる(今日の3品から1回・ただ)", s.freeMeal === true ? `・見守りで効き目 ×${SUC.MEAL_WATCH_MULT || 1.5}` : '')), React.createElement("div", {
    className: "row",
    style: {
      marginTop: 6
    }
  }, React.createElement("img", {
    className: "fc",
    src: msxFace(s.aid, 'excited'),
    alt: ""
  }), React.createElement("div", {
    className: "bub f1",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'normal'
    }
  }, ['「優勝', 'おめでとう!', 'ファームに', '帰ってきたから、', 'ごほうびの', 'ごはんだよ」'].map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? React.createElement("wbr", null) : null, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, x))))), React.createElement("div", {
    className: "ms"
  }, keys.map(k => React.createElement("button", {
    type: "button",
    key: k,
    className: `v-ml ${pickKey === k ? 'sel' : ''}`,
    disabled: !can(k) || busy,
    onClick: () => setPickKey(k),
    style: {
      opacity: can(k) ? 1 : 0.45
    },
    "data-mh-home-meal-pick": k
  }, React.createElement("div", {
    className: "e"
  }, MEAL_ICON[k] || '🍙'), React.createElement("b", {
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'normal'
    }
  }, String(M[k].name).split(/(?=（)/).map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? React.createElement("wbr", null) : null, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, x)))), React.createElement("small", {
    "data-mh-home-meal-fx": k
  }, fx(k).split('・').map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? React.createElement(React.Fragment, null, "・", React.createElement("wbr", null)) : null, React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, x))))))), React.createElement("div", {
    className: "msx-note",
    "data-mh-home-meal-detail": true,
    style: {
      marginTop: 5,
      fontSize: 11,
      lineHeight: 1.5,
      textAlign: 'left',
      color: '#fde68a',
      ...(typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : {})
    }
  }, pickKey && M[pickKey] ? `${M[pickKey].name}: ${fxLong(pickKey)}`.split(/(?<=[・:])/).map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? React.createElement("wbr", null) : null, typeof jaWrap === 'function' ? jaWrap(x) : x)) : 'ごはんを押すと、詳しい効き目が出ます'), React.createElement("div", {
    className: "msx-note",
    "data-mh-home-meal-loynote": true,
    style: {
      marginTop: 4,
      fontSize: 10.5,
      lineHeight: 1.5,
      textAlign: 'left'
    }
  }, "💡 ", loyNote)), React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => setDeferred(true),
    "data-mh-home-meal-later": true,
    style: {
      flex: '0.55'
    }
  }, "あとで"), React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: skipMeal,
    "data-mh-home-meal-skip": true,
    style: {
      flex: '1.25',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      lineHeight: 1.15
    }
  }, React.createElement("span", null, "あげずに 終わる"), React.createElement("span", {
    style: {
      fontSize: 9.5,
      opacity: 0.85
    }
  }, "恐れ度 +", SUC.MEAL_SKIP_FEAR || 1)), React.createElement("button", {
    type: "button",
    className: "go",
    disabled: busy || !(pickKey && can(pickKey)),
    onClick: give,
    "data-mh-home-meal-give": true
  }, pickKey && can(pickKey) ? `${M[pickKey].name}をあげる` : 'ごはんを選んでね'))));
}
function MonheroSuccessDebugEntry({
  callNameOf,
  bondLvOf,
  onOpenChange
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (onOpenChange) onOpenChange(open);
    } catch (e) {}
  }, [open]);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-debug-monhero-success": true,
    onClick: () => {
      msxDebugOpened = true;
      setOpen(true);
    },
    className: "w-full min-h-[58px] rounded-2xl border-2 border-pink-400/60 bg-pink-950/40 text-pink-50 px-3 py-2 text-left text-[12px] font-black active:scale-95"
  }, "🌱 モンヒロサクセス β(試す)", React.createElement("small", {
    className: "mt-0.5 block text-[9px] font-bold leading-relaxed text-pink-200/80"
  }, "公開前の育成の画面(回2)。大会・修行・引退・合体の中身はまだ準備中。保存は新しいキー(mh_monsuc_*)だけ")), open && React.createElement(MonheroSuccessScreen, {
    onClose: () => setOpen(false),
    callNameOf: callNameOf,
    bondLvOf: bondLvOf,
    debug: true
  }));
}
const msxItemNameNode = name => String(name || '').split(/(?<=[の!！])(?=.)|(?<=ブリーダー)(?=ライセンス)|(?<=オイリー)(?=パック|オイル)|(?<=野菜)(?=ジュース)|(?<=スタミナ)(?=だんご)|(?<=キビ)(?=ダンゴ)|(?<=.)(?=（)/).map((x, i) => React.createElement(React.Fragment, {
  key: i
}, i > 0 ? React.createElement("wbr", null) : null, x));
const MSX_STEP_NAMES = Object.freeze(['育てるモンスター', '編成', '助手', '持ちこみ', '名前と染色', '確認']);
const MSX_ITEMS = Object.freeze([{
  id: 'guide',
  name: '博士の導き書',
  desc: 'イッサ博士の大事な書類。1度、イッサ博士が現れる',
  when: 'before',
  e: '📘'
}, {
  id: 'loupe',
  name: '博士のルーペ',
  desc: 'イッサ博士のお気に入り。イッサ博士の実験が成功する',
  when: 'both',
  e: '🔍'
}, {
  id: 'band',
  name: '出会いのミサンガ',
  desc: '交流を増やすミサンガ。ようす「イベントメーカー」が付く',
  when: 'before',
  e: '🧶'
}, {
  id: 'mag',
  name: '週刊!トレーニング',
  desc: 'ハウツー雑誌。ようす「トレーニング得意」が付く',
  when: 'before',
  e: '📰'
}, {
  id: 'hachi',
  name: '修行のハチマキ',
  desc: '気合いが入るハチマキ。ようす「修行得意」が付く',
  when: 'before',
  e: '🎗️'
}, {
  id: 'omamori',
  name: '縁結びのお守り',
  desc: '良縁に恵まれるお守り。ようす「スターの素質○」が付く',
  when: 'before',
  e: '🧧'
}, {
  id: 'dango',
  name: 'モモのキビダンゴ',
  desc: '食べるとスタミナがつく。体力の最大値が 初めから上がる',
  when: 'before',
  e: '🍡'
}, {
  id: 'grass',
  name: '受け継ぎ草',
  desc: '伝授でいい結果が出る草。ようす「受け継ぐ魂」が付く',
  when: 'before',
  e: '🌿'
}, {
  id: 'juice',
  name: 'ガロエ印の野菜ジュース',
  desc: '体力を完全に回復する',
  when: 'both',
  e: '🥤'
}, {
  id: 'powder',
  name: '悪様散',
  desc: '悪いようすを治して、体力を回復する',
  when: 'both',
  e: '💊'
}, {
  id: 'license',
  name: 'ブリーダーライセンス',
  desc: '忠誠度が一定数 上がる',
  when: 'both',
  e: '🪪'
}, {
  id: 'pack',
  name: 'オイリーパック',
  desc: '持ちこむと中身がそのまま持ち物に入る。オイリーオイル（大）2個と夏美草1個のセット',
  when: 'both',
  e: '🧴'
}, {
  id: 'oil',
  name: 'オイリーオイル（小）',
  desc: '体力を上限の20%回復',
  when: 'both',
  e: '🫙'
}, {
  id: 'oilyoil',
  name: 'オイリーオイル（大）',
  desc: '体力を上限の40%回復',
  when: 'both',
  e: '🛢️'
}, {
  id: 'herb',
  name: '夏美草',
  desc: 'ストレスを20下げる',
  when: 'both',
  e: '🌱'
}, {
  id: 'awakeFruit',
  name: '覚醒の実',
  desc: 'モンスターの力を引き出すといわれる果実',
  when: 'both',
  e: '✨'
}, {
  id: 'superAwakeFruit',
  name: '超覚醒の実',
  desc: 'モンスターの力をさらに引き出すといわれる果実',
  when: 'both',
  e: '🌈'
}]);
const msxItemFx = id => {
  const S = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.SUC : null;
  const it = S && S.ITEMS ? S.ITEMS[id] : null;
  if (!it) return '';
  const G = S.GOOD || {};
  const pc = v => `${Math.round(v * 100)}%`;
  if (it.good === 'eventMaker' && G.eventMaker) {
    const b = S.BOND && S.BOND.eventRate || 0.5;
    return `編成のモンスターとの出来事 ${pc(b)}→${pc(b + G.eventMaker.eventRate)}`;
  }
  if (it.good === 'trainGood' && G.trainGood) return `トレーニングの伸び +${pc(G.trainGood.train)}`;
  if (it.good === 'shugyoGood' && G.shugyoGood) return `修行の伸び +${pc(G.shugyoGood.shugyo)}・技を覚える率 +${G.shugyoGood.techRate}`;
  if (it.good === 'star' && G.star) return `人気の上がり ×${G.star.pop}・親密度の上がり ×${G.star.bond}`;
  if (it.good === 'uketsugu' && G.uketsugu) {
    const st = Array.isArray(S.STORY) ? S.STORY : [{}, {
      p: 0.7
    }, {
      p: 0.5
    }];
    const up = G.uketsugu.story;
    return `編成のモンスターとの連続の話が進みやすくなる(2話目 ${pc(st[1].p)}→${pc(Math.min(1, st[1].p + up))}・3話目 ${pc(st[2].p)}→${pc(Math.min(1, st[2].p + up))})。3話目の伝授で、そのモンスターの得意な能力の上がりが${G.uketsugu.teach}倍${G.uketsugu.start ? `。編成から受け継ぐはじめの能力も${G.uketsugu.start}倍(例: ちから500のモンスターなら +${Math.floor(500 / 25)}→+${Math.floor(500 / 25) * G.uketsugu.start})` : ''}`;
  }
  if (it.awake && S.AWAKE) {
    const A = S.AWAKE;
    const a1 = `覚醒(全能力 +${A.add[0]}・間合いの適性 ${A.apt[0]}段)`;
    const a2 = `超覚醒(全能力 +${A.add[1]}・間合いの適性 ${A.apt[1]}段)`;
    if (it.awake === 1) return `育成中に使うと、その場でかならず${a1}。覚醒ずみなら使えない`;
    return `いつ使っても、その場でかならず${a2}。覚醒していなければ、先に${a1}してから超覚醒まで進む(覚醒の実の分も入る)。適性が上がるのは覚醒と合わせて${A.aptMax}段まで`;
  }
  if (it.popTurn) return `使ったターンだけ、人気の上がり ×${S.POP_TURN_MULT || 1.5}`;
  if (it.issaForce) return 'イッサ博士が1度かならず来る';
  if (it.issaSure) return 'その回の博士の実験がかならず成功';
  if (it.hpMax) return `体力の上限 +${it.hpMax}`;
  if (it.hpFull) return '体力を上限まで回復';
  if (it.cure) return `悪いようす(サボりグセ・どんよりなど)を治し、体力を上限の${pc(it.hp || 0)}回復`;
  if (it.loyal) return `忠誠度 +${it.loyal}`;
  if (it.ama || it.fear) return `甘え度 +${it.ama || 0}・恐れ度 +${it.fear || 0}(忠誠度 +${(it.ama || 0) + (it.fear || 0)})`;
  if (it.gives) {
    const g = it.gives;
    return `持ちこむと中身が初めから持ち物に入る(開けなくてよい): ${Object.keys(g).map(k => `${S.ITEMS[k] && S.ITEMS[k].name || k}${g[k]}個(${msxItemFx(k)})`).join('・')}`;
  }
  if (it.hp) return `体力を上限の${pc(it.hp)}回復`;
  if (it.stress) return `ストレス ${it.stress}`;
  return '';
};
const msxItemDesc = id => {
  const t = MSX_ITEM_BY_ID[id];
  const fx = msxItemFx(id);
  if (!fx) return t ? t.desc : '';
  const S = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.SUC : null;
  const it = S && S.ITEMS ? S.ITEMS[id] : null;
  const g = it && it.good && S.GOOD ? S.GOOD[it.good] : null;
  return g ? `ようす「${g.name}」が付く: ${fx}` : fx;
};
const MSX_ITEM_BY_ID = Object.freeze(Object.fromEntries(MSX_ITEMS.map(t => [t.id, t])));
const MSX_NAME_MAX = 8;
const msxNameGuard = raw => {
  const t = String(raw == null ? '' : raw).normalize('NFKC').trim();
  if (!t || /\s|[<>{}\[\]\\`"]/.test(t) || t.length > MSX_NAME_MAX) return null;
  if (typeof ASSISTANT_CALLNAME_BANNED_RE !== 'undefined' && ASSISTANT_CALLNAME_BANNED_RE.test(t)) return null;
  if (typeof ASSISTANT_CALLNAME_PERSONAL_RE !== 'undefined' && ASSISTANT_CALLNAME_PERSONAL_RE.test(t)) return null;
  return t;
};
const msxAptOf = sp => {
  if (typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.aptStr === 'function') return msxSuc.SUC.aptStr(sp).split('');
  const a = typeof AMG_APT !== 'undefined' && AMG_APT && typeof AMG_APT[sp] === 'string' && AMG_APT[sp].length === 6 ? AMG_APT[sp] : 'CCCCCC';
  return a.split('');
};
const msxTeamSrc = (slot, box, own, assist) => {
  if (slot && slot.assist) {
    const a = (assist && assist.mons || []).find(x => x.id === slot.assist);
    if (a) {
      const t = msxTeamSrc({
        box: a.id
      }, {
        mons: [a]
      }, own);
      return {
        ...t,
        boxId: null,
        assistId: a.id
      };
    }
  }
  if (slot && slot.box) {
    const m = box.mons.find(x => x.id === slot.box);
    if (m) return {
      kind: 'raised',
      species: m.species,
      name: m.nick || msxMonName(m.species),
      stats: m.st,
      loy: m.loy,
      pop: m.pop,
      lv: m.lv,
      masteries: m.masteries,
      techs: m.techs,
      ...(m.techFrom ? {
        techFrom: m.techFrom
      } : {}),
      ...(() => {
        const tt = typeof msxTeachRead === 'function' ? msxTeachRead()[m.id] : null;
        return typeof tt === 'string' ? {
          teachTech: tt
        } : typeof m.teachTech === 'string' ? {
          teachTech: m.teachTech
        } : {};
      })(),
      aptUp: m.aptUp,
      aptBase: m.aptBase,
      aptAwake: m.aptAwake,
      assists: m.assists,
      colors: m.colors,
      boxId: m.id
    };
  }
  const sp = slot && slot.base ? slot.base : 'Mocchi';
  return {
    kind: 'base',
    species: sp,
    name: sp === own ? `${msxMonName(sp)}(ベースモン)` : msxMonName(sp)
  };
};
function MsxSteps({
  n
}) {
  return React.createElement("div", {
    className: "v-steps"
  }, MSX_STEP_NAMES.map((s, i) => React.createElement(React.Fragment, {
    key: s
  }, i ? React.createElement("u", null) : null, React.createElement("span", {
    className: i < n ? 'ok' : i === n ? 'on' : ''
  }, i < n ? '✓' : i === n ? `${i + 1} ${s}` : i + 1))));
}
function MsxHd({
  back,
  onBack,
  title = '🌱 モンヒロサクセス',
  sub,
  right
}) {
  return React.createElement("div", {
    className: "v-hd"
  }, back ? React.createElement("button", {
    type: "button",
    className: `bk${back === '中断' ? ' pause' : ''}`,
    "data-mh-back": true,
    onClick: onBack,
    "data-msx-hd-pause": back === '中断' ? '' : undefined
  }, back === '中断' ? '⏸ 中断' : `← ${back}`) : null, sub && title === '🌱 モンヒロサクセス' ? React.createElement("span", {
    className: "ti",
    "data-msx-hd-sc": true
  }, sub) : React.createElement("span", {
    className: "ti"
  }, title, title === '🌱 モンヒロサクセス' && typeof MsxBetaMark === 'function' ? React.createElement(MsxBetaMark, null) : null, sub ? React.createElement("small", null, sub) : null), right != null && React.createElement("span", {
    className: "rt"
  }, right));
}
const msxStartPreview = (SUC, species, type, aptBase, startSt) => {
  const out = {
    peak: '',
    grades: null,
    power: null,
    rank: null
  };
  try {
    if (typeof SUC.newRun !== 'function') return out;
    const s = SUC.newRun({
      id: 'peek',
      species,
      ...(Number.isInteger(type) ? {
        type
      } : {}),
      ...(Array.isArray(aptBase) ? {
        aptBase
      } : {})
    });
    const pk = typeof SUC.peakInfo === 'function' ? SUC.peakInfo(s) : null;
    if (pk && Number.isInteger(pk.from) && typeof SUC.periodOf === 'function') {
      const a = SUC.periodOf(pk.from).name;
      const b = SUC.periodOf(pk.to).name;
      out.peak = a === b ? a : `${a}〜${b}`;
    }
    if (typeof SUC.aptGradesOf === 'function') out.grades = SUC.aptGradesOf(s);
    if (typeof SUC.evaluate === 'function') {
      const e = SUC.evaluate({
        ...s,
        stats: startSt || (typeof SUC.initStats === 'function' ? SUC.initStats(species) : s.stats)
      });
      out.power = e.power;
      out.rank = e.rank;
    }
  } catch (e) {}
  return out;
};
const MSX_SKILL_ICONS = new Set(['images/success/skill/sk-0001.png', 'images/success/skill/sk-0002.png', 'images/success/skill/sk-0003.png', 'images/success/skill/sk-0004.png', 'images/success/skill/sk-0005.png', 'images/success/skill/sk-0008.png', 'images/success/skill/sk-0009.png', 'images/success/skill/sk-0010.png', 'images/success/skill/sk-0015.png', 'images/success/skill/sk-0016.png', 'images/success/skill/sk-0017.png', 'images/success/skill/sk-0018.png', 'images/success/skill/sk-0023.png', 'images/success/skill/sk-0025.png', 'images/success/skill/sk-0026.png', 'images/success/skill/sk-0027.png', 'images/success/skill/sk-0028.png', 'images/success/skill/sk-0035.png', 'images/success/skill/sk-0036.png', 'images/success/skill/sk-0037.png', 'images/success/skill/sk-0039.png', 'images/success/skill/sk-0040.png', 'images/success/skill/sk-0041.png', 'images/success/skill/sk-0042.png', 'images/success/skill/sk-0043.png', 'images/success/skill/sk-0044.png', 'images/success/skill/sk-0045.png', 'images/success/skill/sk-0046.png', 'images/success/skill/sk-0047.png', 'images/success/skill/sk-0048.png', 'images/success/skill/sk-0049.png', 'images/success/skill/sk-0050.png', 'images/success/skill/sk-0051.png', 'images/success/skill/sk-0052.png', 'images/success/skill/sk-0053.png', 'images/success/skill/sk-0054.png', 'images/success/skill/sk-0055.png', 'images/success/skill/sk-0064.png', 'images/success/skill/sk-0065.png', 'images/success/skill/sk-0066.png', 'images/success/skill/sk-0067.png', 'images/success/skill/sk-0068.png', 'images/success/skill/sk-0069.png', 'images/success/skill/sk-0070.png', 'images/success/skill/sk-0071.png', 'images/success/skill/sk-0072.png', 'images/success/skill/sk-0073.png', 'images/success/skill/sk-0074.png', 'images/success/skill/sk-0075.png', 'images/success/skill/sk-0076.png', 'images/success/skill/sk-0077.png', 'images/success/skill/sk-0078.png', 'images/success/skill/sk-0079.png', 'images/success/skill/sk-0080.png', 'images/success/skill/sk-0082.png', 'images/success/skill/sk-0083.png', 'images/success/skill/sk-0084.png', 'images/success/skill/sk-0110.png', 'images/success/skill/sk-0111.png', 'images/success/skill/sk-0112.png', 'images/success/skill/sk-0113.png', 'images/success/skill/sk-0114.png', 'images/success/skill/sk-0115.png', 'images/success/skill/sk-0116.png', 'images/success/skill/sk-0117.png', 'images/success/skill/sk-0118.png', 'images/success/skill/sk-0119.png', 'images/success/skill/sk-0120.png', 'images/success/skill/sk-0121.png', 'images/success/skill/sk-0122.png', 'images/success/skill/sk-0123.png', 'images/success/skill/sk-0124.png', 'images/success/skill/sk-0125.png', 'images/success/skill/sk-0129.png', 'images/success/skill/sk-0258.png', 'images/success/skill/sk-0259.png', 'images/success/skill/sk-0260.png', 'images/success/skill/sk-0261.png', 'images/success/skill/sk-0262.png', 'images/success/skill/sk-0263.png', 'images/success/skill/sk-0264.png', 'images/success/skill/sk-0265.png', 'images/success/skill/sk-0266.png', 'images/success/skill/sk-0267.png', 'images/success/skill/sk-0268.png', 'images/success/skill/sk-0269.png', 'images/success/skill/sk-0270.png', 'images/success/skill/sk-0271.png', 'images/success/skill/sk-0272.png', 'images/success/skill/sk-0273.png', 'images/success/skill/sk-0274.png', 'images/success/skill/sk-0292.png', 'images/success/skill/sk-0293.png', 'images/success/skill/sk-0294.png', 'images/success/skill/sk-0295.png', 'images/success/skill/sk-0296.png', 'images/success/skill/sk-0297.png', 'images/success/skill/sk-0298.png', 'images/success/skill/sk-0299.png', 'images/success/skill/sk-0300.png', 'images/success/skill/sk-0301.png', 'images/success/skill/sk-0302.png', 'images/success/skill/sk-0303.png', 'images/success/skill/sk-0304.png', 'images/success/skill/sk-0305.png', 'images/success/skill/sk-0306.png', 'images/success/skill/sk-0307.png', 'images/success/skill/sk-0338.png', 'images/success/skill/sk-0339.png', 'images/success/skill/sk-0340.png', 'images/success/skill/sk-0341.png', 'images/success/skill/sk-0342.png', 'images/success/skill/sk-0343.png', 'images/success/skill/sk-0344.png', 'images/success/skill/sk-0345.png', 'images/success/skill/sk-0346.png', 'images/success/skill/sk-0347.png', 'images/success/skill/sk-0348.png', 'images/success/skill/sk-0349.png', 'images/success/skill/sk-0350.png', 'images/success/skill/sk-0351.png', 'images/success/skill/sk-0384.png', 'images/success/skill/sk-0385.png', 'images/success/skill/sk-0386.png', 'images/success/skill/sk-0387.png', 'images/success/skill/sk-0388.png', 'images/success/skill/sk-0389.png', 'images/success/skill/sk-0390.png', 'images/success/skill/sk-0391.png', 'images/success/skill/sk-0392.png', 'images/success/skill/sk-0393.png', 'images/success/skill/sk-0394.png', 'images/success/skill/sk-0395.png', 'images/success/skill/sk-0396.png', 'images/success/skill/sk-0397.png', 'images/success/skill/sk-0398.png', 'images/success/skill/sk-0399.png', 'images/success/skill/sk-0400.png', 'images/success/skill/sk-0401.png', 'images/success/skill/sk-0402.png', 'images/success/skill/sk-0403.png', 'images/success/skill/sk-0404.png', 'images/success/skill/sk-0405.png', 'images/success/skill/sk-0406.png', 'images/success/skill/sk-0407.png', 'images/success/skill/sk-0408.png', 'images/success/skill/sk-0409.png', 'images/success/skill/sk-0410.png', 'images/success/skill/sk-0411.png', 'images/success/skill/sk-0412.png', 'images/success/skill/sk-0413.png', 'images/success/skill/sk-0414.png', 'images/success/skill/sk-0415.png', 'images/success/skill/sk-0416.png', 'images/success/skill/sk-0446.png', 'images/success/skill/sk-0447.png', 'images/success/skill/sk-0448.png', 'images/success/skill/sk-0449.png', 'images/success/skill/sk-0450.png', 'images/success/skill/sk-0451.png', 'images/success/skill/sk-0452.png', 'images/success/skill/sk-0453.png', 'images/success/skill/sk-0454.png', 'images/success/skill/sk-0455.png', 'images/success/skill/sk-0456.png', 'images/success/skill/sk-0457.png', 'images/success/skill/sk-0458.png', 'images/success/skill/sk-0459.png', 'images/success/skill/sk-0460.png', 'images/success/skill/sk-0461.png', 'images/success/skill/sk-0462.png', 'images/success/skill/sk-0463.png', 'images/success/skill/sk-0464.png', 'images/success/skill/sk-0465.png', 'images/success/skill/sk-0466.png', 'images/success/skill/sk-0467.png', 'images/success/skill/sk-0468.png', 'images/success/skill/sk-0469.png', 'images/success/skill/sk-0470.png', 'images/success/skill/sk-0471.png', 'images/success/skill/sk-0472.png', 'images/success/skill/sk-0473.png', 'images/success/skill/sk-0474.png', 'images/success/skill/sk-0475.png', 'images/success/skill/sk-0476.png', 'images/success/skill/sk-0477.png', 'images/success/skill/sk-0478.png', 'images/success/skill/sk-0479.png', 'images/success/skill/sk-0480.png', 'images/success/skill/sk-0481.png', 'images/success/skill/sk-0482.png', 'images/success/skill/sk-0483.png', 'images/success/skill/sk-0484.png', 'images/success/skill/sk-0485.png', 'images/success/skill/sk-0486.png', 'images/success/skill/sk-0487.png', 'images/success/skill/sk-0488.png', 'images/success/skill/sk-0489.png', 'images/success/skill/sk-0490.png', 'images/success/skill/sk-0491.png', 'images/success/skill/sk-0496.png', 'images/success/skill/sk-0511.png', 'images/success/skill/sk-0512.png', 'images/success/skill/sk-0513.png', 'images/success/skill/sk-0514.png', 'images/success/skill/sk-0515.png', 'images/success/skill/sk-0516.png', 'images/success/skill/sk-0517.png', 'images/success/skill/sk-0518.png', 'images/success/skill/sk-0519.png', 'images/success/skill/sk-0520.png', 'images/success/skill/sk-0521.png', 'images/success/skill/sk-0522.png', 'images/success/skill/sk-0523.png', 'images/success/skill/sk-0524.png', 'images/success/skill/sk-0525.png', 'images/success/skill/sk-0526.png', 'images/success/skill/sk-0573.png', 'images/success/skill/sk-0574.png', 'images/success/skill/sk-0575.png', 'images/success/skill/sk-0576.png', 'images/success/skill/sk-0577.png', 'images/success/skill/sk-0578.png', 'images/success/skill/sk-0579.png', 'images/success/skill/sk-0580.png', 'images/success/skill/sk-0581.png', 'images/success/skill/sk-0582.png', 'images/success/skill/sk-0583.png', 'images/success/skill/sk-0584.png', 'images/success/skill/sk-0585.png', 'images/success/skill/sk-0586.png', 'images/success/skill/sk-0587.png', 'images/success/skill/sk-0588.png', 'images/success/skill/sk-0589.png', 'images/success/skill/sk-0590.png', 'images/success/skill/sk-0591.png', 'images/success/skill/sk-0592.png', 'images/success/skill/sk-0593.png', 'images/success/skill/sk-0594.png', 'images/success/skill/sk-0595.png', 'images/success/skill/sk-0596.png', 'images/success/skill/sk-0597.png', 'images/success/skill/sk-0598.png', 'images/success/skill/sk-0599.png', 'images/success/skill/sk-0742.png', 'images/success/skill/sk-0743.png', 'images/success/skill/sk-0744.png', 'images/success/skill/sk-0785.png', 'images/success/skill/sk-0787.png', 'images/success/skill/sk-0788.png', 'images/success/skill/sk-0797.png', 'images/success/skill/sk-0798.png', 'images/success/skill/sk-0799.png', 'images/success/skill/sk-0824.png', 'images/success/skill/eiki_o01.png', 'images/success/skill/eiki_o02.png', 'images/success/skill/eiki_o03.png', 'images/success/skill/eiki_o04.png', 'images/success/skill/eiki_o05.png', 'images/success/skill/eiki_o06.png', 'images/success/skill/eiki_o07.png', 'images/success/skill/eiki_o08.png', 'images/success/skill/eiki_o09.png', 'images/success/skill/eiki_o10.png', 'images/success/skill/eiki_o11.png', 'images/success/skill/eiki_o12.png', 'images/success/skill/eiki_o13.png', 'images/success/skill/eiki_o14.png', 'images/success/skill/eiki_o15.png', 'images/success/skill/eiki_o16.png', 'images/success/skill/eiki_o17.png', 'images/success/skill/eiki_o18.png', 'images/success/skill/kenshimocchi_o01.png', 'images/success/skill/kenshimocchi_o02.png', 'images/success/skill/kenshimocchi_o03.png', 'images/success/skill/kenshimocchi_o04.png', 'images/success/skill/kenshimocchi_o05.png', 'images/success/skill/kenshimocchi_o06.png', 'images/success/skill/kenshimocchi_o07.png', 'images/success/skill/kenshimocchi_o08.png', 'images/success/skill/kenshimocchi_o09.png', 'images/success/skill/kenshimocchi_o10.png', 'images/success/skill/kenshimocchi_o11.png', 'images/success/skill/kenshimocchi_o12.png', 'images/success/skill/kenshimocchi_o13.png', 'images/success/skill/kenshimocchi_o14.png', 'images/success/skill/kenshimocchi_o15.png', 'images/success/skill/kenshimocchi_o16.png', 'images/success/skill/kenshimocchi_o17.png', 'images/success/skill/kenshimocchi_o18.png', 'images/success/skill/kuromy_o01.png', 'images/success/skill/kuromy_o02.png', 'images/success/skill/kuromy_o03.png', 'images/success/skill/kuromy_o04.png', 'images/success/skill/kuromy_o05.png', 'images/success/skill/kuromy_o06.png', 'images/success/skill/kuromy_o07.png', 'images/success/skill/kuromy_o08.png', 'images/success/skill/kuromy_o09.png', 'images/success/skill/kuromy_o10.png', 'images/success/skill/kuromy_o11.png', 'images/success/skill/kuromy_o12.png', 'images/success/skill/kuromy_o13.png', 'images/success/skill/kuromy_o14.png', 'images/success/skill/kuromy_o15.png', 'images/success/skill/kuromy_o16.png', 'images/success/skill/kuromy_o17.png', 'images/success/skill/kuromy_o18.png', 'images/success/skill/kuromy_o19.png', 'images/success/skill/kuromy_o20.png', 'images/success/skill/melody_o01.png', 'images/success/skill/melody_o02.png', 'images/success/skill/melody_o03.png', 'images/success/skill/melody_o04.png', 'images/success/skill/melody_o05.png', 'images/success/skill/melody_o06.png', 'images/success/skill/melody_o07.png', 'images/success/skill/melody_o08.png', 'images/success/skill/melody_o09.png', 'images/success/skill/melody_o10.png', 'images/success/skill/melody_o11.png', 'images/success/skill/melody_o12.png', 'images/success/skill/melody_o13.png', 'images/success/skill/melody_o14.png', 'images/success/skill/melody_o15.png', 'images/success/skill/melody_o16.png', 'images/success/skill/melody_o17.png', 'images/success/skill/melody_o18.png', 'images/success/skill/melody_o19.png', 'images/success/skill/melody_o20.png', 'images/success/skill/pandora_o01.png', 'images/success/skill/pandora_o02.png', 'images/success/skill/pandora_o03.png', 'images/success/skill/pandora_o04.png', 'images/success/skill/pandora_o05.png', 'images/success/skill/pandora_o06.png', 'images/success/skill/pandora_o07.png', 'images/success/skill/pandora_o08.png', 'images/success/skill/pandora_o09.png', 'images/success/skill/pandora_o10.png', 'images/success/skill/pandora_o11.png', 'images/success/skill/pandora_o12.png', 'images/success/skill/pandora_o13.png', 'images/success/skill/pandora_o14.png', 'images/success/skill/pandora_o15.png', 'images/success/skill/pandora_o16.png', 'images/success/skill/pandora_o17.png', 'images/success/skill/pandora_o18.png', 'images/success/skill/pandora_o19.png', 'images/success/skill/pandora_o20.png', 'images/success/skill/pandora_o21.png', 'images/success/skill/pandora_o22.png', 'images/success/skill/pandora_o23.png', 'images/success/skill/pandora_o24.png', 'images/success/skill/pandora_o25.png', 'images/success/skill/pandora_o26.png']);
const MSX_TG_RANK_COL = Object.freeze({
  1: ['#e9a46a', '#a95f27'],
  2: ['#f4f7fb', '#aab4c2'],
  3: ['#fff1a6', '#f2b705'],
  4: ['#d9a8ff', '#8a3ffc']
});
const MSX_TG_RANK_NAME = Object.freeze({
  1: '銅',
  2: '銀',
  3: '金',
  4: '紫',
  5: '虹'
});
const MSX_SHADOW_PATHS = Object.freeze({
  pow: [React.createElement("g", {
    key: "p0"
  }, React.createElement("path", {
    d: "M22 38h30a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10z"
  }), React.createElement("path", {
    d: "M66 30l14-8-6 16 16 4-16 8 8 16-16-8z"
  })), React.createElement("g", {
    key: "p1"
  }, React.createElement("path", {
    d: "M16 74Q40 14 82 20Q54 32 44 76z"
  }), React.createElement("path", {
    d: "M30 82Q56 50 88 44Q66 62 56 84z"
  })), React.createElement("g", {
    key: "p2"
  }, React.createElement("path", {
    d: "M26 28Q58 48 26 68",
    fill: "none",
    strokeWidth: "9",
    strokeLinecap: "round"
  }), React.createElement("path", {
    d: "M44 20Q86 48 44 76",
    fill: "none",
    strokeWidth: "9",
    strokeLinecap: "round"
  }), React.createElement("circle", {
    cx: "20",
    cy: "48",
    r: "8"
  })), React.createElement("g", {
    key: "p3"
  }, React.createElement("path", {
    d: "M10 56h46V42l30 20-30 20V68H10z"
  }), React.createElement("path", {
    d: "M14 36h30M20 90h30",
    fill: "none",
    strokeWidth: "6",
    strokeLinecap: "round"
  }))],
  wise: [React.createElement("g", {
    key: "w0"
  }, React.createElement("path", {
    d: "M48 52C48 44 58 44 58 52C58 64 40 64 40 48C40 30 66 30 66 52C66 76 32 76 32 46C32 18 72 18 72 52",
    fill: "none",
    strokeWidth: "7",
    strokeLinecap: "round"
  })), React.createElement("g", {
    key: "w1"
  }, React.createElement("path", {
    d: "M56 10L26 54h20L36 86l34-48H50z"
  })), React.createElement("g", {
    key: "w2"
  }, React.createElement("circle", {
    cx: "48",
    cy: "48",
    r: "30",
    fill: "none",
    strokeWidth: "6"
  }), React.createElement("path", {
    d: "M48 22l6 20 20 6-20 6-6 20-6-20-20-6 20-6z"
  })), React.createElement("g", {
    key: "w3"
  }, React.createElement("circle", {
    cx: "68",
    cy: "30",
    r: "13"
  }), React.createElement("path", {
    d: "M60 40L12 86l24-30-16 8 34-32z"
  }))]
});
const msxSkillIconPath = id => ['images/success/skill', `${id}.png`].join('/');
function MsxSkillArt({
  t,
  uid = ''
}) {
  if (t && MSX_SKILL_ICONS.has(msxSkillIconPath(t.id))) return React.createElement("img", {
    className: "tg-img",
    src: msxSkillIconPath(t.id),
    alt: "",
    draggable: "false",
    loading: "lazy"
  });
  const kind = t && t.kind === 'wise' ? 'wise' : 'pow';
  const d = Math.max(0, Math.min(3, Math.min(...(t && Array.isArray(t.dist) && t.dist.length ? t.dist : [1]))));
  const gid = `tgs-${uid}${t ? t.id : ''}`;
  const fill = kind === 'wise' ? '#34c46a' : '#f5b81b';
  const ink = kind === 'wise' ? '#14653a' : '#8a5a06';
  return React.createElement("svg", {
    className: "tg-img tg-shadow",
    viewBox: "0 0 96 96",
    "aria-hidden": "true",
    focusable: "false",
    "data-tg-shadow": `${kind}${d}`
  }, React.createElement("defs", null, React.createElement("linearGradient", {
    id: gid,
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: "#ecebef"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: "#c3c0c8"
  }))), React.createElement("rect", {
    x: "2",
    y: "2",
    width: "92",
    height: "92",
    rx: "8",
    fill: `url(#${gid})`,
    stroke: "#8e8b95",
    strokeWidth: "2"
  }), React.createElement("path", {
    d: "M2 70h92v16a8 8 0 0 1-8 8H10a8 8 0 0 1-8-8z",
    fill: "#00000014"
  }), React.createElement("g", {
    fill: fill,
    stroke: fill === '#f5b81b' ? ink : ink,
    strokeWidth: "3",
    strokeLinejoin: "round",
    transform: "translate(0 -4)"
  }, MSX_SHADOW_PATHS[kind][d]));
}
const MSX_DIST_NAMES = ['零', '近', '中', '遠'];
const MSX_TG_COLS = Object.freeze([3, 2, 1, 0]);
const msxTechNm = name => String(name == null ? '' : name).replace(/([・ 　])/g, '$1\u200b');
const msxTechNmNode = name => {
  const t = String(name == null ? '' : name);
  const kind = c => /[\u30a0-\u30ff\uff66-\uff9f]/.test(c) ? 'k' : /[\u3040-\u309f]/.test(c) ? 'h' : /[\u4e00-\u9fff\u3005]/.test(c) ? 'j' : /[・ 　]/.test(c) ? 's' : 'o';
  const seg = [];
  let cur = '';
  [...t].forEach((c, i, a) => {
    const k = kind(c);
    if (cur && k !== 's' && kind(a[i - 1]) !== k && !(k === 'h' && kind(a[i - 1]) === 'j')) {
      seg.push(cur);
      cur = '';
    }
    cur += c;
    if (k === 's') {
      seg.push(cur);
      cur = '';
    }
  });
  if (cur) seg.push(cur);
  const split = x => {
    const a = [...x];
    const k0 = kind(a[0]);
    if (a.length <= 6 || k0 !== 'k' && k0 !== 'h') return [x];
    const small = /[ーァィゥェォャュョッンぁぃぅぇぉゃゅょっん]/;
    const after = k0 === 'k' ? /[ーィェォト]/ : /[んの]/;
    let best = -1;
    for (let i = 3; i <= a.length - 2; i += 1) if (after.test(a[i - 1]) && !small.test(a[i]) && !(a[i - 1] === 'ー' && /[トドクス]/.test(a[i])) && (best < 0 || Math.abs(i - a.length / 2) < Math.abs(best - a.length / 2))) best = i;
    return best < 0 ? [x] : [a.slice(0, best).join(''), a.slice(best).join('')];
  };
  const segs = seg.flatMap(split).reduce((o, x) => {
    if (o.length && [...x].length === 1) o[o.length - 1] += x;else o.push(x);
    return o;
  }, []);
  seg.length = 0;
  seg.push(...segs);
  const long = Math.max(1, ...seg.map(x => [...x].length));
  const fs = Math.max(10, Math.min(10.5, Math.floor(70 / long * 2) / 2));
  return React.createElement("span", {
    style: {
      fontSize: fs,
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, seg.map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? React.createElement("wbr", null) : null, x)));
};
const msxTechMoveTxt = t => {
  if (!t || t.moveTo == null || !Number.isInteger(t.moveTo)) return '';
  const to = MSX_DIST_NAMES[t.moveTo] || '';
  const from = Array.isArray(t.dist) && t.dist.length ? Math.min(...t.dist) : t.moveTo;
  return t.moveTo > from ? `相手を\u200b${to}へ\u200b飛ばす` : `${to}へ\u200b移る`;
};
function MsxTechGrid({
  all,
  cell,
  className,
  head
}) {
  const at = (r, d) => all.filter(t => (Number(t.rank) || 1) === r && Array.isArray(t.dist) && t.dist.includes(d));
  return React.createElement("div", {
    className: `msx-md-tg${className ? ` ${className}` : ''}`
  }, MSX_TG_COLS.map(d => {
    const h = typeof head === 'function' ? head(d) : null;
    return React.createElement("span", {
      key: `h${d}`,
      className: `tgh d${d}${h ? ' apt' : ''}`,
      "data-msx-tg-head": d
    }, h ? React.createElement("span", {
      className: "tgn"
    }, MSX_DIST_NAMES[d], h.g ? React.createElement("b", {
      className: "tga"
    }, h.g) : null) : MSX_DIST_NAMES[d], h && Number.isFinite(h.add) ? React.createElement("em", {
      className: `tgp${h.add > 0 ? ' tgp-up' : h.add < 0 ? ' tgp-dn' : ''}`
    }, h.add > 0 ? `+${h.add}` : h.add < 0 ? `${h.add}` : '±0', "%") : null);
  }), [1, 2, 3, 4, 5].map(r => MSX_TG_COLS.map(d => {
    const alts = at(r, d);
    const k = `${r}-${d}`;
    return alts.length ? React.createElement(React.Fragment, {
      key: k
    }, cell(alts, r, d, k)) : React.createElement("span", {
      key: k,
      className: "no",
      "aria-hidden": "true"
    }, "×");
  })));
}
const msxMasteryOf = (mastery, id) => Math.max(0, Math.min(100, Math.round(Number(mastery && mastery[id]) || 0)));
const msxMasteryBoost = (SUC, id, m) => {
  if (!(m > 0) || !SUC || typeof SUC.techBoostOf !== 'function') return null;
  try {
    const o = SUC.techBoostOf({
      techs: [id],
      mastery: {
        [id]: m
      }
    })[id];
    if (!o) return null;
    const pc = v => Math.round((Number(v) || 0) * 1000) / 10;
    return {
      pow: pc(o.pow),
      hit: pc(o.hit)
    };
  } catch (e) {
    return null;
  }
};
const msxTechHow = (t, all = []) => {
  const L = t && t.learn;
  if (!L) return '修行で覚える';
  if (L.start) return '初めから';
  const st = L.st && typeof L.st === 'object' ? Object.entries(L.st).map(([k, v]) => `${MSX_STAT_NAME[k] || k}${v}以上`) : [];
  const nd = L.need && typeof L.need === 'object' ? Object.entries(L.need).map(([id, v]) => `${((Array.isArray(all) ? all : []).find(x => x && x.id === id) || {}).name || '前の技'}の熟練${v}`) : [];
  const parts = [...st, ...nd];
  return parts.length ? `修行で覚える(${parts.join('・')})` : '修行で覚える';
};
const msxLineName = id => id && typeof MONSTER_LINEAGES === 'object' && MONSTER_LINEAGES && MONSTER_LINEAGES[id] ? MONSTER_LINEAGES[id].name : '';
const MSX_STAT_COLOR = Object.freeze({
  life: '#facc15',
  pow: '#f87171',
  wise: '#4ade80',
  hit: '#f472b6',
  eva: '#60a5fa',
  tough: '#818cf8'
});
const msxStatRankOf = v => {
  const n = Number(v) || 0;
  if (n >= 1200) return 'M';
  if (n >= 1000) return 'S+';
  if (n >= 950) return 'S';
  if (n >= 900) return 'A+';
  if (n >= 800) return 'A';
  if (n >= 650) return 'B';
  if (n >= 500) return 'C';
  if (n >= 350) return 'D';
  if (n >= 200) return 'E';
  if (n >= 100) return 'F';
  return 'G';
};
const msxStatRankCls = v => `msx-srk r${msxStatRankOf(v).replace('+', 'p')}`;
function MsxMonDetail({
  species,
  name,
  art,
  st,
  apt,
  type,
  peak,
  grades,
  known,
  power,
  rank,
  sub,
  onClose,
  SUC,
  head = null,
  more = null,
  foot = null,
  grade: gradeLabel = null,
  pick = null,
  mastery = null,
  assists = null,
  info = null,
  initialTab = null,
  supportSummary = null,
  cap = null,
  initialTech = null
}) {
  const [tab, setTab] = useState('base');
  const [btab, setBtab] = useState(() => initialTab === 'assist' && Array.isArray(assists) && assists.length ? 'assist' : 'tech');
  const [pickCell, setPickCell] = useState(null);
  const [legOpen, setLegOpen] = useState(false);
  const line = typeof MONSTER_LINEAGE_MAP === 'object' && MONSTER_LINEAGE_MAP ? MONSTER_LINEAGE_MAP[species] : null;
  const main = line ? msxLineName(line.main) : '';
  const subL = line ? msxLineName(line.sub || line.main) : '';
  const dex = typeof MONSTER_DEX_DESCRIPTIONS === 'object' && MONSTER_DEX_DESCRIPTIONS && MONSTER_DEX_DESCRIPTIONS[species];
  const typeName = type != null && typeof MASMON_CALC !== 'undefined' ? MASMON_CALC.typeOf(type).name : '—';
  const all = typeof SUC.techsOf === 'function' ? SUC.techsOf(species).filter(Boolean) : [];
  const has = t => !!(t.learn && t.learn.start) || Array.isArray(known) && known.includes(t.id);
  const list = all.slice().sort((x, y) => has(y) - has(x) || (Number(x.rank) || 0) - (Number(y.rank) || 0));
  const tgAt = (r, d) => all.filter(t => (Number(t.rank) || 1) === r && Array.isArray(t.dist) && t.dist.includes(d));
  const tgLines = [1, 2, 3, 4, 5];
  const [pickT, setPickT] = useState(() => {
    const ini = initialTech ? all.find(t => t.id === initialTech) : null;
    return (ini || all.find(has) || all[0] || {}).id || null;
  });
  const tech = all.find(t => t.id === pickT) || list[0] || null;
  const grade = (k, v) => (typeof msaTechGradeTxt === 'function' ? msaTechGradeTxt(k, v) : typeof msaTechGrade === 'function' ? msaTechGrade(k, v) : '') || '−';
  const msOf = id => mastery && typeof mastery === 'object' ? msxMasteryOf(mastery, id) : null;
  const capBase = k => SUC && typeof SUC.statCapOf === 'function' ? SUC.statCapOf({
    cap
  }, k) : cap && Number.isFinite(cap[k]) ? Math.max(999, cap[k]) : 999;
  const capK = k => Math.max(capBase(k), Number(st && st[k]) || 0);
  const TOP = grades ? [['base', '基礎'], ['feat', '特徴']] : [['base', '基礎'], ['feat', '特徴'], ['apt', '適性']];
  return (React.createElement("div", {
      className: "msx-ov msx-fade",
      "data-msx-detail": true,
      role: "dialog",
      "aria-modal": "true",
      onClick: onClose
    }, React.createElement("div", {
      className: "msx-sheet msx-dt msx-md",
      onClick: e => e.stopPropagation()
    }, React.createElement("h3", {
      className: "msx-md-ti",
      "data-msx-md-title": true
    }, name || msxMonName(species)), React.createElement("div", {
      className: "msx-md-scroll"
    }, React.createElement("div", {
      className: "msx-md-top"
    }, React.createElement("div", {
      className: "msx-md-art"
    }, React.createElement("div", {
      className: "nm"
    }, head ? React.createElement("span", {
      className: "msx-md-head"
    }, head) : null, (() => {
      const nm0 = name || msxMonName(species);
      const sb = sub && typeof sub === 'string' && sub.endsWith(`・${nm0}`) ? sub.slice(0, -(nm0.length + 1)) : sub;
      return sb ? React.createElement("small", null, sb) : null;
    })()), art || React.createElement("img", {
      src: msxMonImg(species),
      alt: ""
    }), power != null ? React.createElement("div", {
      className: "pw ov",
      "data-msx-md-power": true
    }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(power)), rank ? React.createElement("i", {
      className: msxRankCls(rank)
    }, rank) : null, gradeLabel ? React.createElement("i", {
      className: "msx-md-grade"
    }, gradeLabel) : null) : null), React.createElement("div", {
      className: "msx-md-panel"
    }, React.createElement("div", {
      className: "msx-md-tabs"
    }, TOP.map(([k, n]) => React.createElement("button", {
      type: "button",
      key: k,
      className: tab === k ? 'on' : '',
      "data-msx-detail-tab": k,
      onClick: () => setTab(k)
    }, n))), tab === 'base' ? React.createElement("div", {
      className: "msx-md-box"
    }, React.createElement("div", {
      className: "cap"
    }, "能力", React.createElement("span", null, "素質")), MSX_STATS.map((k, i) => {
      const v = Number(st[k]) || 0;
      const cp = capK(k);
      const over = Math.max(0, v - cp);
      return React.createElement("div", {
        key: k,
        className: "msx-md-st"
      }, React.createElement("span", {
        className: "n"
      }, MSX_STAT_ICON[k], MSX_STAT_NAME[k]), React.createElement("span", {
        className: "v"
      }, React.createElement("b", null, st[k], React.createElement("small", {
        "data-msx-stat-cap": k,
        style: {
          fontSize: 10,
          fontWeight: 700,
          color: '#94a3b8',
          marginLeft: 2
        }
      }, "/", cp)), React.createElement("span", {
        className: `g${over ? ' ov' : ''}`
      }, React.createElement("i", {
        style: {
          width: `${Math.max(2, Math.min(100, v / cp * 100))}%`,
          background: MSX_STAT_COLOR[k]
        }
      }), over ? React.createElement("b", {
        className: "ov",
        "data-msx-stat-over": over,
        style: {
          width: `${Math.min(100, over / cp * 100)}%`
        }
      }) : null)), React.createElement("span", {
        className: `a msx-ap${apt[i]}`
      }, apt[i]));
    })) : null, tab === 'feat' ? React.createElement("div", {
      className: "msx-md-box"
    }, React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "成長の型"), React.createElement("span", {
      className: "yel"
    }, typeName)), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "伸びどき"), React.createElement("span", null, peak || '—')), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "血統"), React.createElement("span", null, main ? `${main}${subL && subL !== main ? ` × ${subL}` : '(純血)'}` : '—')), false && Array.isArray(more) ? more.filter(Boolean).map(([k, v], i) => React.createElement("div", {
      key: `m${i}`,
      className: "msx-md-kv"
    }, React.createElement("b", null, k), React.createElement("span", null, v))) : null, React.createElement("div", {
      className: "msx-md-dex"
    }, dex || 'このモンスターの図鑑は調査中')) : null, tab === 'apt' ? React.createElement("div", {
      className: "msx-md-box"
    }, React.createElement("div", {
      className: "cap"
    }, "間合い適性"), React.createElement("div", {
      className: "msx-dt-dist"
    }, MSX_DIST_NAMES.map((d, i) => [d, i]).reverse().map(([d, i]) => React.createElement("div", {
      key: d
    }, React.createElement("span", null, d), React.createElement("b", null, grades ? grades[i] : '—')))), React.createElement("div", {
      className: "msx-note",
      style: {
        marginTop: 4
      }
    }, "適性が高い間合いほど、その間合いの技がよく当たる")) : null, all.length ? React.createElement("div", {
      className: "msx-md-cap msx-md-tcap",
      "data-msx-md-tcap": true
    }, "技", React.createElement("small", null, Array.isArray(known) ? '覚えた技' : '初めから使える技', " ", all.filter(has).length, "/", all.length), React.createElement("button", {
      type: "button",
      className: "msx-md-legb",
      "aria-expanded": legOpen,
      onClick: () => {
        setLegOpen(!legOpen);
        setBtab('tech');
      },
      "data-msx-detail-legend-open": true
    }, legOpen ? '▲ 閉じる' : 'ⓘ 技の見方')) : null)), React.createElement("div", {
      className: "msx-md-low",
      "data-msx-md-low": true
    }, supportSummary ? React.createElement("div", {
      className: "msx-md-box msx-md-sup",
      "data-msx-detail-support": true
    }, supportSummary) : null, (() => {
      const AT = typeof window !== 'undefined' && window.MONHERO_SUCCESS_ASSIST && window.MONHERO_SUCCESS_ASSIST.VERSION === 3 ? window.MONHERO_SUCCESS_ASSIST : null;
      const infoRows = Array.isArray(info) ? info.filter(Boolean) : [];
      const hasA = Array.isArray(assists) && !!AT;
      const hasI = infoRows.length > 0;
      if (!hasA && !hasI) return null;
      const BT = [['tech', '技'], hasA ? ['assist', 'アシスト'] : null, hasI ? ['info', '育成情報'] : null].filter(Boolean);
      const got = hasA ? assists.filter(a => a && AT.BY_ID[a.id]).map(a => ({
        a: AT.BY_ID[a.id],
        n: AT.fromSaved(a)
      })).filter(x => x.n > 0) : [];
      return React.createElement("div", {
        className: "msx-md-btabs",
        "data-msx-detail-btabs": true
      }, React.createElement("div", {
        className: "msx-md-tabs",
        style: {
          gridTemplateColumns: `repeat(${BT.length},1fr)`
        }
      }, BT.map(([k, n]) => React.createElement("button", {
        type: "button",
        key: k,
        className: btab === k ? 'on' : '',
        "data-msx-detail-btab": k,
        onClick: () => setBtab(k)
      }, n))), btab === 'assist' ? React.createElement("div", {
        className: "msx-md-box msx-md-as",
        "data-msx-detail-assist": true
      }, React.createElement("div", {
        className: "cap"
      }, "取ったアシスト効果", React.createElement("span", {
        "data-msx-assist-count": true
      }, got.length, " / ", AT.MAX_KINDS, "種類")), got.length ? got.map(({
        a,
        n
      }) => typeof MsxAssistCard === 'function' ? React.createElement(MsxAssistCard, {
        key: a.id,
        a: a,
        n: n
      }) : null) : React.createElement("div", {
        className: "msx-note",
        "data-msx-assist-none": true,
        style: {
          padding: 8
        }
      }, "アシスト効果はまだありません")) : null, btab === 'info' ? React.createElement("div", {
        className: "msx-md-box",
        "data-msx-detail-info": true
      }, infoRows.map(([k, v], i) => React.createElement("div", {
        key: `i${i}`,
        className: "msx-md-kv"
      }, React.createElement("b", null, k), React.createElement("span", null, v)))) : null);
    })(), React.createElement("div", {
      className: "msx-md-bot",
      "data-msx-detail-techs": true,
      style: btab !== 'tech' && (Array.isArray(assists) || Array.isArray(info) && info.some(Boolean)) ? {
        display: 'none'
      } : undefined
    }, legOpen ? React.createElement("div", {
      className: "msx-md-leg",
      "data-msx-detail-legend": true
    }, [`列は届く間合い(零はくっついた距離)${grades ? '・上の字は適性' : ''}`, '左上の数字はランク', '右上の✓は覚えた技・暗い絵はまだ覚えていない', '×は技が無い', pick ? '⇄は選べる技の数' : null, mastery ? '左下の丸は熟練' : null].filter(Boolean).map((t, i) => React.createElement("span", {
      key: i,
      style: {
        display: 'block'
      }
    }, "・", t))) : null, React.createElement("div", {
      className: "msx-md-tw"
    }, React.createElement(MsxTechGrid, {
      all: all,
      head: grades ? d => ({
        g: grades[d]
      }) : null,
      cell: (alts, r, d, cellK) => {
        const t = alts.find(has) || alts.find(x => pick && pick.sel && pick.sel[cellK] === x.id) || alts[0];
        const got = has(t);
        const canAlt = !!pick && alts.length > 1;
        return React.createElement("button", {
          type: "button",
          key: `${r}-${d}`,
          className: `tc ${t.kind === 'wise' ? 'wise' : 'pow'}${got ? ' got' : ' tg-not'}${tech && tech.id === t.id ? ' on' : ''}`,
          "data-msx-tech": t.id,
          "data-msx-cell": cellK,
          "aria-label": `${t.name}${got ? '' : '(まだ覚えていない)'}${canAlt ? '(選べる技が' + alts.length + 'つ)' : ''}`,
          onClick: e => {
            setPickT(t.id);
            const box = e.currentTarget.closest('[data-msx-detail-techs]');
            setTimeout(() => {
              const td = box && box.querySelector('.msx-md-td');
              const lo = box && box.closest('.msx-md-low');
              const sc = lo && lo.scrollHeight > lo.clientHeight + 1 && getComputedStyle(lo).overflowY !== 'visible' ? lo : box && box.closest('.msx-md-scroll');
              if (!td || !sc) return;
              const a = td.getBoundingClientRect();
              const c = sc.getBoundingClientRect();
              if (a.bottom > c.bottom + 4) sc.scrollBy({
                top: Math.round(a.bottom - c.bottom + 4)
              });
            }, 30);
          }
        }, React.createElement("span", {
          className: "ti",
          "aria-hidden": "true"
        }, React.createElement(MsxSkillArt, {
          t: t,
          uid: `${r}${d}`
        })), React.createElement("span", {
          className: "tnm",
          "aria-hidden": "true"
        }, msxTechNmNode(t.name)), React.createElement("span", {
          className: `tg-rk rk${Math.max(1, Math.min(5, Number(t.rank) || 1))}`,
          "aria-hidden": "true"
        }, Math.max(1, Math.min(5, Number(t.rank) || 1))), got && msOf(t.id) != null ? React.createElement("span", {
          className: "tg-ms",
          "aria-hidden": "true",
          "data-msx-tech-ms": msOf(t.id)
        }, React.createElement("i", {
          style: {
            width: `${msOf(t.id)}%`
          }
        })) : null, canAlt ? React.createElement("span", {
          className: "tg-alt",
          "aria-hidden": "true",
          "data-msx-alt": cellK,
          "data-msx-alt-n": alts.length
        }, "⇄", alts.length) : null);
      }
    }), tech ? React.createElement("div", {
      className: "msx-md-td"
    }, React.createElement("div", {
      className: "tn"
    }, msxTechNm(tech.name), has(tech) ? null : React.createElement("small", {
      className: "msx-md-not"
    }, "まだ覚えていない")), pick && tgAt(tech.rank, Math.min(...(tech.dist || [1]))).length > 1 ? React.createElement("button", {
      type: "button",
      className: "msx-md-alt top",
      "data-msx-alt-open": true,
      onClick: () => setPickCell(`${tech.rank}-${Math.min(...(tech.dist || [1]))}`)
    }, "⇄ 覚える技を選ぶ") : null, React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "技種"), React.createElement("span", null, tech.kind === 'wise' ? 'かしこさ' : 'ちから')), typeof MsaHabit === 'function' && tech.habit ? React.createElement("div", {
      className: "msx-md-kv",
      "data-msx-tech-habit": true
    }, React.createElement("b", null, "技の型"), React.createElement("span", null, React.createElement(MsaHabit, {
      habit: tech.habit,
      long: true
    }))) : null, React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "消費ガッツ"), React.createElement("span", null, tech.guts)), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "ダメージ"), React.createElement("span", {
      className: "gd"
    }, grade('power', tech.power), Number.isFinite(tech.power) ? React.createElement("small", {
      className: "msx-md-pw",
      "data-msx-tech-power": true
    }, "威力 ", tech.power) : null)), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "命中率"), React.createElement("span", {
      className: "gd"
    }, grade('hit', tech.hit))), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "ガッツダウン"), React.createElement("span", {
      className: "gd"
    }, grade('gd', tech.gd))), React.createElement("div", {
      className: "msx-md-kv"
    }, React.createElement("b", null, "クリティカル率"), React.createElement("span", {
      className: "gd"
    }, grade('crit', tech.crit))), React.createElement("div", {
      className: "msx-md-kv msx-gd-note",
      "data-msx-grade-note": true
    }, "評価は G〜SS(SS が最高)"), msxTechMoveTxt(tech) ? React.createElement("div", {
      className: "msx-md-kv",
      "data-msx-tech-move": true
    }, React.createElement("b", null, "使ったあと"), React.createElement("span", {
      className: "msx-kp"
    }, msxTechMoveTxt(tech))) : null, has(tech) && msOf(tech.id) != null ? (() => {
      const m = msOf(tech.id);
      const b = msxMasteryBoost(SUC, tech.id, m);
      return React.createElement(React.Fragment, null, React.createElement("div", {
        className: "msx-md-kv msx-md-ms",
        "data-msx-detail-ms": m
      }, React.createElement("b", null, "熟練"), React.createElement("span", {
        className: "msx-ms-v"
      }, React.createElement("b", null, m), React.createElement("small", null, "/100"))), React.createElement("div", {
        className: "msx-md-kv"
      }, React.createElement("b", null, "熟練の効き目"), React.createElement("span", {
        className: "msx-ms-ef"
      }, b ? React.createElement(React.Fragment, null, React.createElement("i", null, "威力+", b.pow, "%"), React.createElement("i", null, "命中+", b.hit, "%")) : 'まだ無し')));
    })() : null, React.createElement("div", {
      className: "msx-md-kv msx-md-howrow"
    }, React.createElement("b", null, "覚え方"), React.createElement("span", null, has(tech) ? Array.isArray(known) ? '覚えている' : '初めから' : (() => {
      const how = msxTechHow(tech, all);
      return how.startsWith('修行で覚える(') ? React.createElement(React.Fragment, null, "修行で覚える", React.createElement("small", {
        className: "msx-md-how"
      }, how.slice('修行で覚える'.length))) : how;
    })()))) : null)))), pick && pickCell ? (() => {
      const [pr, pd] = pickCell.split('-').map(Number);
      const alts = tgAt(pr, pd);
      const lock = !!pick.locked(pickCell);
      const cur = alts.find(x => pick.sel && pick.sel[pickCell] === x.id) || alts.find(has) || alts[0];
      return React.createElement("div", {
        className: "msx-ov msx-fade msx-ov-deep",
        "data-msx-techpick": true,
        onClick: e => {
          e.stopPropagation();
          setPickCell(null);
        }
      }, React.createElement("div", {
        className: "msx-sheet msx-dt",
        onClick: e => e.stopPropagation()
      }, React.createElement("h3", null, "覚える技を選ぶ"), React.createElement("div", {
        className: "msx-note msx-kp"
      }, msxPh(`${MSX_DIST_NAMES[pd]}の間合い・ランク${pr}。｜押した技を｜修行で覚えます。｜あとで｜選び直せます。｜覚えた技と｜熟練は｜そのまま残ります`)), React.createElement("div", {
        className: "msx-dt-body"
      }, alts.map(t => {
        const on = cur && cur.id === t.id;
        const how = has(t) ? '覚えている' : msxTechHow(t, all);
        return React.createElement("button", {
          type: "button",
          key: t.id,
          className: `msx-tpk${on ? ' on' : ''}`,
          "data-msx-techpick-opt": t.id,
          onClick: () => {
            pick.onPick(pickCell, t.id);
            setPickT(t.id);
            setPickCell(null);
          }
        }, React.createElement("span", {
          className: `tc ${t.kind === 'wise' ? 'wise' : 'pow'}${has(t) ? ' got' : ' tg-not'}`,
          "data-msx-techpick-icon": true
        }, React.createElement("span", {
          className: "ti",
          "aria-hidden": "true"
        }, React.createElement(MsxSkillArt, {
          t: t,
          uid: "p"
        })), React.createElement("span", {
          className: `tg-rk rk${Math.max(1, Math.min(5, Number(t.rank) || 1))}`,
          "aria-hidden": "true"
        }, Math.max(1, Math.min(5, Number(t.rank) || 1)))), React.createElement("span", {
          className: "tpb"
        }, React.createElement("b", null, msxTechNm(t.name)), React.createElement("small", null, t.kind === 'wise' ? 'かしこさ' : 'ちから', "・消費ガッツ ", t.guts), React.createElement("small", {
          className: "tp-nb",
          "data-msx-techpick-grades": true
        }, typeof MsaHabit === 'function' && t.habit ? React.createElement(MsaHabit, {
          habit: t.habit
        }) : null, React.createElement("i", null, "ダメージ ", grade('power', t.power)), React.createElement("i", null, "命中率 ", grade('hit', t.hit)), React.createElement("i", null, "ガッツダウン ", grade('gd', t.gd)), React.createElement("i", null, "クリティカル率 ", grade('crit', t.crit))), msxTechMoveTxt(t) ? React.createElement("small", {
          className: "tp-nb"
        }, React.createElement("i", null, "使ったあと ", msxTechMoveTxt(t))) : null, React.createElement("small", {
          className: "tp-nb"
        }, how.startsWith('修行で覚える(') ? React.createElement(React.Fragment, null, React.createElement("i", null, "修行で覚える"), React.createElement("i", null, how.slice('修行で覚える'.length))) : React.createElement("i", null, how))), React.createElement("span", {
          className: "tpm"
        }, on ? '✅ 選択中' : '選ぶ'));
      })), React.createElement("button", {
        type: "button",
        className: "msx-dt-close",
        "data-mh-back": true,
        "data-msx-techpick-close": true,
        onClick: () => setPickCell(null)
      }, "やめる")));
    })() : null, foot ? React.createElement("div", {
      className: "msx-md-foot"
    }, foot) : null, React.createElement("button", {
      type: "button",
      className: "msx-dt-close",
      "data-msx-detail-close": true,
      onClick: onClose
    }, "閉じる")))
  );
}
function MsxSlotPicker({
  idx,
  cur,
  own,
  unlocked,
  raised,
  stock = [],
  teamBox,
  teamRaisedN,
  SUC,
  onPick,
  onClose
}) {
  const thumb = {
    width: 34,
    height: 34,
    borderRadius: 9,
    objectFit: 'contain',
    background: '#0f172a'
  };
  const topTxt = src => {
    try {
      const m = SUC.memberOf(src);
      return m.top.slice(0, 2).map(k => `${MSX_STAT_ICON[k]}${MSX_STAT_NAME[k]}`).join(' ');
    } catch (e) {
      return '';
    }
  };
  const boxFull = false;
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-slot-picker": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, idx + 1, "枠目に入れるモンスター"), React.createElement("div", {
    className: "msx-dt-body"
  }, React.createElement("div", {
    className: "msx-dt-cap"
  }, "ベースモン"), React.createElement("div", {
    className: "msx-pick-grid"
  }, unlocked.map(sp => {
    const on = cur && !cur.box && cur.base === sp && !cur.auto;
    return React.createElement("button", {
      type: "button",
      key: sp,
      className: `msx-pick${on ? ' on' : ''}`,
      "data-msx-pick-base": sp,
      onClick: () => onPick({
        base: sp
      })
    }, React.createElement(MsxMonFace, {
      species: sp,
      alt: ""
    }), React.createElement("b", null, msxMonName(sp)), React.createElement("small", {
      style: JA_LABEL_STYLE
    }, sp === own ? jaWrap('育てるモンスターと同じ種') : topTxt({
      kind: 'base',
      species: sp
    })));
  })), React.createElement("div", {
    className: "msx-dt-cap",
    style: {
      marginTop: 8
    }
  }, "マスモンボックスのモンスター"), raised.length ? raised.map(m => {
    const on = cur && cur.box === m.id;
    const used = !on && teamBox.includes(m.id);
    return React.createElement("button", {
      type: "button",
      key: m.id,
      className: `v-item${on ? ' sel' : ''}`,
      disabled: !on && boxFull && !used,
      style: {
        padding: '4px 8px',
        width: '100%'
      },
      onClick: () => onPick({
        box: m.id
      })
    }, React.createElement(MsxMonFace, {
      species: m.species,
      colors: m.colors,
      style: thumb
    }), React.createElement("div", null, m.nick || msxMonName(m.species), " ", m.rank ? React.createElement("i", {
      className: msxRankCls(m.rank)
    }, m.rank) : null, React.createElement("small", null, msxMonName(m.species), used ? '・ほかの枠から移す' : '')), React.createElement("span", {
      className: "pr"
    }, on ? '✅ この枠' : '入れる'));
  }) : React.createElement("div", {
    className: "msx-note"
  }, "まだいません。育て終えたモンスターが入ります"), stock.length ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-dt-cap",
    style: {
      marginTop: 8
    }
  }, "メモリアルモンスター(育成には使えません)"), stock.map(m => {
    const on = cur && cur.assist === m.id;
    return React.createElement("button", {
      type: "button",
      key: m.id,
      className: `v-item${on ? ' sel' : ''}`,
      disabled: !on && boxFull,
      style: {
        padding: '4px 8px',
        width: '100%'
      },
      "data-msx-pick-assist": m.id,
      onClick: () => onPick({
        assist: m.id
      })
    }, React.createElement(MsxMonFace, {
      species: m.species,
      colors: m.colors,
      style: thumb
    }), React.createElement("div", null, m.nick || msxMonName(m.species), " ", m.rank ? React.createElement("i", {
      className: msxRankCls(m.rank)
    }, m.rank) : null, React.createElement("small", null, msxMonName(m.species), "・メモリアルモンスター")), React.createElement("span", {
      className: "pr"
    }, on ? '✅ この枠' : '入れる'));
  })) : null), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-slot-close": true,
    onClick: onClose
  }, "閉じる")));
}
const MSX_AID_POWER = Object.freeze({
  mua: Object.freeze({
    ico: '✨',
    line: () => '遊ぶ・休む・褒めるでエールをため、トレーニング1回を大きく伸ばす'
  }),
  atsu: Object.freeze({
    ico: '🔀',
    line: SUC => `トレーニングで上がる3能力を、好きな3つに入れ替える(育成中${SUC && SUC.ARRANGE && SUC.ARRANGE.max || 3}回)`
  }),
  kiki: Object.freeze({
    ico: '🔥',
    line: () => '体力が多いときの一発で、主の能力を大きく伸ばす'
  })
});
const msxAidTraits = (aid, SUC, on) => {
  if (!on) return null;
  const P = MSX_AID_POWER[aid];
  const name = aid === 'atsu' ? typeof MSX_ARR_NAME === 'string' ? MSX_ARR_NAME : 'あつ流アレンジ' : typeof MSX_AX_NAME !== 'undefined' && MSX_AX_NAME[aid] ? MSX_AX_NAME[aid].name : '';
  const T = SUC && SUC.AX3 && SUC.AX3[aid] && SUC.AX3[aid].train ? SUC.AX3[aid].train : {};
  const v = k => Number.isFinite(Number(T[k])) ? Number(T[k]) : 0;
  const sc = MSX_SCENARIOS.find(x => x.aid === aid);
  return {
    power: P && name ? {
      ico: P.ico,
      name,
      line: P.line(SUC)
    } : null,
    up: MSX_STATS.filter(k => v(k) > 0).sort((a, b) => v(b) - v(a)),
    down: MSX_STATS.filter(k => v(k) < 0).sort((a, b) => v(a) - v(b)),
    tag: sc ? sc.tag : ''
  };
};
const MsxStatTag = ({
  k,
  pre,
  main,
  mark
}) => React.createElement("span", {
  className: `v-ctag${main ? ' main' : ''}`,
  style: main ? {
    borderColor: MSX_STAT_COLOR[k],
    color: MSX_STAT_COLOR[k],
    background: `${MSX_STAT_COLOR[k]}1f`
  } : {
    color: MSX_STAT_COLOR[k]
  }
}, pre ? React.createElement("span", {
  className: "v-cpre"
}, pre) : null, React.createElement("i", {
  className: "v-ci",
  "aria-hidden": "true"
}, MSX_STAT_ICON[k]), React.createElement("span", {
  className: "v-cn"
}, MSX_STAT_NAME[k]), mark ? React.createElement("span", {
  className: "v-cmk"
}, mark) : null);
function MsxAidCompare({
  aids,
  cur,
  SUC,
  on,
  onPick,
  onClose
}) {
  const rows = aids.map(a => ({
    a,
    t: msxAidTraits(a, SUC, on) || {
      power: null,
      up: [],
      down: [],
      tag: (MSX_SCENARIOS.find(x => x.aid === a) || {}).tag || ''
    }
  }));
  const tags = (list, mark) => list.length ? list.map(k => React.createElement(MsxStatTag, {
    key: k,
    k: k,
    mark: mark
  })) : React.createElement("span", {
    className: "v-cmp-none"
  }, "—");
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-aid-compare": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt v-cmp",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, "助手をくらべる"), React.createElement("div", {
    className: "msx-note"
  }, "顔を押すと、その助手を選べます"), React.createElement("div", {
    className: "v-cmp-grid",
    style: {
      gridTemplateColumns: `4.2em repeat(${rows.length}, minmax(0, 1fr))`
    }
  }, React.createElement("span", null), rows.map(({
    a
  }) => React.createElement("button", {
    type: "button",
    key: a,
    className: `v-cmp-face${a === cur ? ' on' : ''}`,
    onClick: () => onPick(a),
    "data-msx-aid-compare-pick": a
  }, React.createElement("img", {
    src: msxFace(a),
    alt: ""
  }), React.createElement("b", null, msxAidName(a)))), React.createElement("b", {
    className: "v-cmp-h"
  }, "難しさ"), rows.map(({
    a,
    t
  }) => React.createElement("span", {
    key: a,
    className: "v-cmp-c"
  }, React.createElement("span", {
    className: "chip on"
  }, t.tag))), on ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "v-cmp-h"
  }, "特別な力"), rows.map(({
    a,
    t
  }) => React.createElement("span", {
    key: a,
    className: "v-cmp-c v-cmp-pw"
  }, t.power ? React.createElement(React.Fragment, null, React.createElement("i", {
    "aria-hidden": "true"
  }, t.power.ico), t.power.name) : '—')), React.createElement("b", {
    className: "v-cmp-h"
  }, "得意"), rows.map(({
    a,
    t
  }) => React.createElement("span", {
    key: a,
    className: "v-cmp-c v-cmp-st"
  }, tags(t.up, '↑'))), React.createElement("b", {
    className: "v-cmp-h"
  }, "苦手"), rows.map(({
    a,
    t
  }) => React.createElement("span", {
    key: a,
    className: "v-cmp-c v-cmp-st"
  }, tags(t.down, '↓')))) : null), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-aid-compare-close": true,
    onClick: onClose
  }, "閉じる")));
}
const msxAidAx = (SUC, aid) => SUC && SUC.AX3 && SUC.AX3[aid] ? SUC.AX3[aid] : {};
const msxAidNum = (v, d) => Number.isFinite(Number(v)) ? Number(v) : d;
const msxArrMax = SUC => msxAidNum(SUC && SUC.ARRANGE && SUC.ARRANGE.max, 3);
const MSX_AID_FEAT = Object.freeze({
  mua: Object.freeze({
    short: SUC => `遊ぶ・休む・褒めるでエールをため、ここぞのトレーニングを${msxAidNum(msxAidAx(SUC, 'mua').gain, 1.5)}倍に`,
    how: SUC => {
      const A = msxAidAx(SUC, 'mua');
      return [`遊ぶ・休む・褒めると「エール」がたまる(遊ぶが1番たまる)。ストレスが${msxAidNum(A.stressStop, 60)}以上のときはたまらない`, `エールが${msxAidNum(A.need, 5)}あると、トレーニングを選ぶ画面の「キラキラ声援」のボタンで、声援の判子を押せる`, `声援のトレーニングは、伸びが${msxAidNum(A.gain, 1.5)}倍・ストレスが増えない・失敗しにくい`, '休む・遊ぶが無駄にならない。気持ちを整えてから、ここぞで使おう'];
    },
    pics: [['images/guide/monsuc-aid-mua-use-v3.jpg', 'トレーニングを選ぶ画面で声援の判子を押す'], ['images/guide/monsuc-aid-mua-cut-v3.jpg', '声援のトレーニング']]
  }),
  atsu: Object.freeze({
    short: SUC => `上がる能力を好きな3つに入れ替え(1育成で${msxArrMax(SUC)}回)`,
    how: SUC => [`1回の育成で${msxArrMax(SUC)}回まで。はじめから使えて、育成中いつ使ってもよい(ためなくてよい)`, 'トレーニングの画面の「あつ流アレンジ」のボタンを押し、伸ばしたい能力を順に3つ押す。1つ目が1番伸びる', '「やめる」を押せば回数は減らない。残りの回数は育成の画面の上の★でいつでも見られる', 'モンスターがたくさん集まったトレーニングで使うと、大きな伸びを狙いの能力へまとめて回せる', 'お話の3話で約束を選ぶと、最後の1回だけ、来ていない編成のモンスターを1人呼べる'],
    pics: [['images/guide/monsuc-aid-atsu-use-v3.jpg', 'あつ流アレンジの窓で、伸ばしたい能力を順に3つ押す'], ['images/guide/monsuc-aid-atsu-cut-v3.jpg', 'あつ流アレンジのトレーニング']]
  }),
  kiki: Object.freeze({
    short: SUC => `体力${msxAidNum(msxAidAx(SUC, 'kiki').hpNeed, 90)}以上のとき、そのトレーニングの伸びが大きく`,
    how: SUC => {
      const A = msxAidAx(SUC, 'kiki');
      return [`体力が${msxAidNum(A.hpNeed, 90)}以上残っているとき、トレーニングを選ぶ画面の「一撃入魂」のボタンで、入魂の判子を押せる`, `そのトレーニングの伸びが${msxAidNum(A.gain, 2.4)}倍になるかわりに、体力を多く使う(ふだんの減りに${msxAidNum(A.hpAdd, 50)}足した分)`, '体力の最大を上げたモンスターほど、何度も使える。体力の減りを抑える・回復するアシスト効果も効く', '休んで体力をためてから一気に伸ばす、メリハリのある育て方'];
    },
    pics: [['images/guide/monsuc-aid-kiki-use-v3.jpg', 'トレーニングを選ぶ画面で入魂の判子を押す'], ['images/guide/monsuc-aid-kiki-cut-v3.jpg', '一撃入魂のトレーニング']]
  })
});
function MsxAidFeat({
  aid,
  SUC,
  tr,
  sc,
  onOpen
}) {
  const F = MSX_AID_FEAT[aid];
  const pw = tr && tr.power;
  return React.createElement("button", {
    type: "button",
    className: "v-aidfeat",
    onClick: onOpen,
    "data-msx-aid-feat": aid,
    "aria-label": `${msxAidName(aid)}の特色を詳しく見る`
  }, React.createElement("span", {
    className: "ic",
    "aria-hidden": "true"
  }, pw ? pw.ico : '💡'), React.createElement("span", {
    className: "tx"
  }, React.createElement("b", null, pw ? pw.name : `${msxAidName(aid)}の特色`), React.createElement("small", null, (() => {
    const t = pw && F ? F.short(SUC) : sc && sc.perk || '';
    return typeof jaWrap === 'function' ? jaWrap(t) : t;
  })())), React.createElement("span", {
    className: "go"
  }, "詳しく", React.createElement("i", {
    "aria-hidden": "true"
  }, "▶")));
}
function MsxAidDetail({
  aid,
  SUC,
  tr,
  sc,
  combo,
  onClose
}) {
  const F = MSX_AID_FEAT[aid];
  const pw = tr && tr.power;
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-aid-detail": aid,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt v-aiddt",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "v-aiddt-hd"
  }, typeof PlateButton === 'function' ? React.createElement(PlateButton, {
    thin: true,
    className: "v-aiddt-back",
    "data-mh-back": true,
    "data-msx-aid-detail-close": true,
    onClick: onClose
  }, "← 戻る") : React.createElement("button", {
    type: "button",
    className: "v-aiddt-back",
    "data-mh-back": true,
    "data-msx-aid-detail-close": true,
    onClick: onClose
  }, "← 戻る"), React.createElement("img", {
    src: msxFace(aid, 'happy'),
    alt: ""
  }), React.createElement("div", {
    className: "v-aiddt-tt"
  }, React.createElement("small", null, msxAidName(aid), "編"), React.createElement("h3", null, pw ? React.createElement(React.Fragment, null, React.createElement("i", {
    "aria-hidden": "true"
  }, pw.ico), pw.name) : `${msxAidName(aid)}の特色`))), React.createElement("div", {
    className: "msx-dt-body"
  }, pw && F ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-dt-cap"
  }, "特別な力の使い方"), React.createElement("ul", {
    className: "v-aiddt-ul"
  }, F.how(SUC).map((t, i) => React.createElement("li", {
    key: i,
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, typeof jaWrap === 'function' ? jaWrap(t) : t))), React.createElement("div", {
    className: "v-aiddt-pics"
  }, F.pics.map(([src, cap]) => React.createElement("figure", {
    key: src
  }, React.createElement("img", {
    src: src,
    alt: cap,
    loading: "lazy"
  }), React.createElement("figcaption", null, cap))))) : null, tr && (tr.up.length || tr.down.length) ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-dt-cap"
  }, "得意・苦手"), React.createElement("div", {
    className: "v-aidrow"
  }, React.createElement("span", {
    className: "v-aidh"
  }, "得意"), React.createElement("span", {
    className: "v-aidv v-aidst"
  }, tr.up.length ? tr.up.map(k => React.createElement(MsxStatTag, {
    key: k,
    k: k,
    mark: "↑"
  })) : '—')), React.createElement("div", {
    className: "v-aidrow"
  }, React.createElement("span", {
    className: "v-aidh"
  }, "苦手"), React.createElement("span", {
    className: "v-aidv v-aidst"
  }, tr.down.length ? tr.down.map(k => React.createElement(MsxStatTag, {
    key: k,
    k: k,
    mark: "↓"
  })) : '—'))) : null, React.createElement("div", {
    className: "msx-dt-cap"
  }, "助手の効き・性格"), React.createElement("div", {
    className: "v-aiddt-p",
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, sc && sc.perk ? typeof jaWrap === 'function' ? jaWrap(sc.perk) : sc.perk : '—'), React.createElement("div", {
    className: "v-aiddt-p sub"
  }, "甘え度は褒めると、恐れ度は叱ると上がる。甘え度が高いほどトレーニングがよく伸び、恐れ度が高いと失敗が少し減る"), combo ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-dt-cap"
  }, "トレーニングの組み合わせ"), React.createElement("div", {
    className: "v-combo"
  }, MSX_STATS.map(k => React.createElement("div", {
    key: k,
    className: "v-combo-r"
  }, React.createElement(MsxStatTag, {
    k: k,
    main: true
  }), React.createElement("span", {
    className: "v-combo-a"
  }, "→"), (Array.isArray(combo[k]) ? combo[k] : []).map(c => React.createElement(MsxStatTag, {
    key: c,
    k: c,
    pre: "+"
  })))))) : null)));
}
function MsxGatherTable({
  members,
  SUC,
  onClose
}) {
  const RANK = ['1位', '2位', '3位'];
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-gather": true,
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, "集まりやすいトレーニング"), React.createElement("div", {
    className: "msx-note"
  }, "編成のモンスターは、得意な能力(1位〜3位)のトレーニングに来やすい。来ると、そのトレーニングの伸びが上がる"), React.createElement("div", {
    className: "msx-dt-body"
  }, MSX_STATS.map(k => {
    const rows = members.map(m => ({
      m,
      j: Array.isArray(m.top) ? m.top.indexOf(k) : -1
    })).filter(x => x.j >= 0 && x.j < 3).sort((a, b) => a.j - b.j);
    return React.createElement("div", {
      key: k,
      className: "msx-gt-row",
      "data-msx-gather-row": k
    }, React.createElement("div", {
      className: "hd"
    }, React.createElement("span", {
      className: "ic"
    }, msxTrainIcon(k, 1)), React.createElement("b", null, MSX_STAT_ICON[k], MSX_STAT_NAME[k]), React.createElement("span", {
      className: "st"
    }, msxTrainName(k, 1)), React.createElement("span", {
      className: "n"
    }, rows.length, "体")), rows.length ? React.createElement("div", {
      className: "msx-gt-cols",
      "aria-hidden": "true"
    }, React.createElement("span", null), React.createElement("span", null), React.createElement("span", null, "得意"), React.createElement("span", null, "来やすさ"), React.createElement("span", null, "伸び")) : null, rows.length ? rows.map(({
      m,
      j
    }, i) => {
      const ch = typeof SUC.gatherChanceOf === 'function' ? SUC.gatherChanceOf(m)[k] : null;
      return React.createElement("div", {
        key: i,
        className: "msx-gt-tr",
        "aria-label": `${m.name} 得意${RANK[j]}${ch != null ? `・来やすさ${Math.round(ch * 100)}%` : ''}・伸び+${Math.round(m.bonus[k] || 0)}%`
      }, React.createElement(MsxMonFace, {
        species: m.species,
        colors: m.colors
      }), React.createElement("span", {
        className: "nm"
      }, m.name), React.createElement("b", null, RANK[j]), React.createElement("b", null, ch != null ? `${Math.round(ch * 100)}%` : '—'), React.createElement("b", {
        className: "msx-gt-g"
      }, "+", Math.round(m.bonus[k] || 0), "%"));
    }) : React.createElement("div", {
      className: "msx-gt-none"
    }, "集まりやすいモンスターなし"));
  })), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-gather-close": true,
    onClick: onClose
  }, "閉じる")));
}
const msxAptCls = g => ['A', 'B', 'C', 'D', 'E'].includes(g) ? `ap${g}` : 'apC';
const MSX_PERIOD_WHEN = Object.freeze({
  'デビュー期': 'はじめ',
  'ジュニア期': '前半',
  'ミドル期': '中ごろ',
  'プロ期': '後半',
  '最後の期': '終わりごろ'
});
const msxPeakWords = peak => {
  const ps = String(peak || '').split('〜');
  const w = ps.map(p => MSX_PERIOD_WHEN[p]).filter(Boolean);
  return [peak, `(育成の${w.length > 1 && w[0] !== w[1] ? `${w[0]}〜${w[1]}` : w[0] || '中ごろ'})`, 'に', '1番', '伸びる'];
};
function MsxStart({
  data,
  SUC,
  onCancel,
  onStart,
  bondLvOf,
  callNameOf,
  onOpenShop,
  debug = false
}) {
  const {
    box,
    meta,
    unlocked
  } = data;
  const stock = data.assist && Array.isArray(data.assist.mons) ? data.assist.mons : [];
  const unraised = box.mons.filter(m => !m.raised);
  const raised = box.mons.filter(m => m.raised);
  const [step, setStep] = useState(0);
  const [scn, setScn] = useState(null);
  const [tab, setTab] = useState('base');
  const [pickQ, setPickQ] = useState('');
  const [pickSort, setPickSort] = useState('std');
  const [pickRev, setPickRev] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [look, setLook] = useState(null);
  useEffect(() => {
    if (!look || typeof document === 'undefined') return;
    const el = document.querySelector('[data-msx-carry-look]');
    if (!el) return;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if (!(oy === 'auto' || oy === 'scroll') || p.scrollHeight <= p.clientHeight + 1) continue;
      const r = el.getBoundingClientRect();
      const pr = p.getBoundingClientRect();
      if (r.bottom > pr.bottom) p.scrollTop += Math.min(r.bottom - pr.bottom + 8, r.top - pr.top);else if (r.top < pr.top) p.scrollTop -= pr.top - r.top + 8;
    }
  }, [look]);
  const [pick, setPick] = useState(() => ({
    base: unlocked[0] || 'Mocchi'
  }));
  const species = pick.box ? (box.mons.find(m => m.id === pick.box) || {}).species || 'Mocchi' : pick.base;
  const [teamSlotsSt, setTeamSlotsSt] = useState(() => {
    const own0 = unlocked[0] || 'Mocchi';
    const seen = new Set();
    const o = (meta.team || []).slice(0, 6).map(t => {
      if (t && t.box && raised.some(m => m.id === t.box) && !seen.has(`b${t.box}`)) {
        seen.add(`b${t.box}`);
        return {
          box: t.box
        };
      }
      if (t && t.assist && stock.some(m => m.id === t.assist) && !seen.has(`a${t.assist}`)) {
        seen.add(`a${t.assist}`);
        return {
          assist: t.assist
        };
      }
      return t && t.base && unlocked.includes(t.base) && t.base !== own0 ? {
        base: t.base
      } : null;
    });
    while (o.length < 6) o.push(null);
    return o;
  });
  const [slotPick, setSlotPick] = useState(null);
  const [gatherOpen, setGatherOpen] = useState(false);
  const [friendOpen, setFriendOpen] = useState(false);
  const [effectsOpen, setEffectsOpen] = useState(false);
  const teamBox = teamSlotsSt.filter(t => t && t.box).map(t => t.box);
  const teamAssist = teamSlotsSt.filter(t => t && t.assist).map(t => t.assist);
  const teamRaisedN = teamBox.length + teamAssist.length;
  const [friend, setFriend] = useState(null);
  const [friendAt, setFriendAt] = useState(5);
  const [lendList, setLendList] = useState(null);
  const autoBases = useMemo(() => {
    const o = unlocked.filter(id => id !== species);
    return o.length ? o : [species];
  }, [unlocked, species]);
  const fill = (slots, loan, at) => {
    let ai = 0;
    return slots.slice(0, 6).map((t, i) => loan && i === at ? {
      friend: loan
    } : t || {
      base: autoBases[ai++ % autoBases.length],
      auto: true
    });
  };
  const team = useMemo(() => fill(teamSlotsSt, friend, friendAt), [teamSlotsSt, autoBases, friend, friendAt]);
  const fitPrev = useMemo(() => (typeof msxBeta3Rel === 'function' && msxBeta3Rel() || debug === true && typeof msxDbgFitRead === 'function' && msxDbgFitRead()) && typeof SUC.aptTop3 === 'function' ? {
    apt: SUC.aptTop3(species),
    ...(typeof msxBeta4Rel === 'function' && msxBeta4Rel() ? {
      rankBeta: 4
    } : {})
  } : null, [SUC, species, debug]);
  const membersOf = filled => filled.map(t => {
    const src = t.friend ? t.friend : msxTeamSrc(t, box, species, data.assist);
    const m = SUC.memberOf(src, fitPrev);
    return {
      ...m,
      name: src.name,
      boxId: src.boxId || null,
      assistId: src.assistId || null,
      friend: t.friend ? t.friend.friend : null,
      auto: !!t.auto
    };
  });
  const members = useMemo(() => membersOf(team), [team, box, SUC, species, data.assist, fitPrev]);
  const openLend = async () => {
    if (typeof monsucLendFriends !== 'function') return;
    setLendList('loading');
    try {
      const r = await monsucLendFriends();
      setLendList(r && typeof r === 'object' ? r : {
        ok: false,
        reason: 'server',
        rows: []
      });
    } catch (e) {
      setLendList({
        ok: false,
        reason: 'network',
        rows: []
      });
    }
  };
  const [aid, setAid] = useState('mua');
  const msxAidOpen = a => typeof msxBetaAidOk !== 'function' || msxBetaAidOk(a, debug === true);
  const [lockTalk, setLockTalk] = useState(0);
  const [aidCmp, setAidCmp] = useState(false);
  const [aidDt, setAidDt] = useState(false);
  const aidBoxRef = useRef(null);
  useEffect(() => {
    if (aidBoxRef.current) aidBoxRef.current.scrollTop = 0;
  }, [aid, step]);
  const betaCtx = {
    callName: callNameOf ? callNameOf('mua') : '',
    bond: Math.max(1, Number(bondLvOf && bondLvOf('mua')) || 1),
    mon: msxMonName(species)
  };
  const [items, setItems] = useState([]);
  const [dsc, setDsc] = useState(null);
  const [nick, setNick] = useState('');
  const [colors, setColors] = useState([]);
  const [nameErr, setNameErr] = useState('');
  const aidLv = Math.max(1, Math.min(10, Number(bondLvOf && bondLvOf(aid)) || 1));
  const sc0 = MSX_SCENARIOS.find(x => x.aid === aid) || MSX_SCENARIOS[0];
  const b3Rel = typeof msxBeta3Rel === 'function' && msxBeta3Rel();
  const sc1 = sc0.aid === 'mua' && (b3Rel || debug === true && typeof msxDbgMua05Read === 'function' && msxDbgMua05Read()) ? {
    ...sc0,
    perk: '遊ぶ・休むで、ストレスが1.3倍よく減る。褒めると甘え度と恐れ度が0.5ずつ上がる'
  } : sc0;
  const sc2 = sc1.aid === 'kiki' && (b3Rel || debug === true && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead()) ? {
    ...sc1,
    perk: sc1.perk.replace('トレーニングの疲れが15%少ない', 'トレーニングの失敗率 −5')
  } : sc1;
  const sc = sc2.aid === 'atsu' && (b3Rel || debug === true && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead()) ? {
    ...sc2,
    perk: `${sc2.perk}。${typeof MSX_DSC_TEXT !== 'undefined' ? `${MSX_DSC_TEXT.morning}。${MSX_DSC_TEXT.perk}` : '同じトレーニングを3回目からやると、トレーニングレベルが2倍の速さで上がる'}`
  } : sc2;
  const atsuB3 = sc !== sc2;
  const next = () => setStep(n => Math.min(5, n + 1));
  const back = () => step === 0 ? typeof MsxScenarioSelect === 'function' ? setScn(null) : onCancel() : setStep(n => n - 1);
  const start = oma => {
    const omakase = oma && typeof oma === 'object' && typeof oma.policy === 'string' && oma.plan ? {
      policy: oma.policy,
      plan: oma.plan
    } : null;
    const name = msxNameGuard(nick || msxMonName(species).slice(0, MSX_NAME_MAX));
    if (!name) {
      setStep(4);
      setNameErr('その名前は使えません。ほかの名前にしてね');
      return;
    }
    onStart({
      scn: typeof msxScenarioId === 'function' ? msxScenarioId(scn) : 'hero',
      species,
      techPick: tpSel,
      from: pick.box ? {
        box: pick.box
      } : {
        base: species
      },
      team: team.map(t => t.friend ? t.friend : msxTeamSrc(t, box, species, data.assist)),
      teamSlots: team.filter(t => !t.friend).map(t => t.box ? {
        box: t.box
      } : t.assist ? {
        assist: t.assist
      } : {
        base: t.base
      }),
      aid,
      aidBondLv: aidLv,
      items,
      nick: name,
      colors,
      ...(atsuB3 && Number.isInteger(dsc) ? {
        disciple: dsc
      } : {}),
      friendId: friend && friend.friend ? friend.friend.id : null,
      baseFill: autoBases[0] || species,
      omakase
    });
  };
  const apt = msxAptOf(species);
  const [detail, setDetail] = useState(false);
  const [tpAll, setTpAll] = useState(null);
  useEffect(() => {
    let on = true;
    msxReadTechPick().then(t => {
      if (on) setTpAll(t);
    }).catch(() => {
      if (on) setTpAll(msxNormTechPick(null));
    });
    return () => {
      on = false;
    };
  }, []);
  const lastBase = useRef(null);
  const fromMon = pick.box ? box.mons.find(m => m.id === pick.box) || null : null;
  useEffect(() => {
    setNick(fromMon && typeof fromMon.nick === 'string' ? fromMon.nick.slice(0, MSX_NAME_MAX) : '');
    setNameErr('');
  }, [pick.box]);
  const growType = fromMon && Number.isInteger(fromMon.gt) ? fromMon.gt : typeof SUC.speciesType === 'function' ? SUC.speciesType(species) : null;
  const tpKind = fromMon ? 'mon' : 'base';
  const tpKey = fromMon ? fromMon.id : species;
  const tpSel = typeof SUC.techPickNorm === 'function' ? SUC.techPickNorm(tpAll && tpAll[tpKind] ? tpAll[tpKind][tpKey] : null, species) : {};
  const onTechPick = async (cell, id) => {
    const next = {
      ...tpSel,
      [cell]: id
    };
    try {
      setTpAll(await msxWriteTechPick(tpKind, tpKey, next));
    } catch (e) {}
    setTpAll(cur => {
      const c = cur || msxNormTechPick(null);
      return {
        ...c,
        [tpKind]: {
          ...c[tpKind],
          [tpKey]: next
        }
      };
    });
  };
  const growName = growType != null && typeof MASMON_CALC !== 'undefined' ? MASMON_CALC.typeOf(growType).name : '—';
  const startSt = useMemo(() => fromMon && fromMon.st && typeof fromMon.st === 'object' && typeof SUC.normStats === 'function' ? SUC.normStats(fromMon.st, species) : typeof SUC.initStats === 'function' ? SUC.initStats(species) : {}, [SUC, species, fromMon]);
  const preview = useMemo(() => msxStartPreview(SUC, species, growType, fromMon && fromMon.aptBase, startSt), [SUC, species, growType, fromMon, startSt]);
  const peakText = preview.peak;
  const heat = MSX_STATS.map(k => members.filter(m => Array.isArray(m.top) && m.top.includes(k)).length);
  const scene = (style, inner, sm) => React.createElement("div", {
    className: `v-scene${sm ? ' sm' : ''}`
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(1).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      bottom: `calc(${style.mb} - 5px)`
    }
  }), colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement("span", {
    className: "mon",
    style: {
      bottom: style.mb,
      height: style.h
    }
  }, React.createElement(DyedMonsterImage, {
    baseId: species,
    src: msxMonImg(species),
    masuColors: colors,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  })) : React.createElement("img", {
    className: "mon",
    src: msxMonImg(species),
    alt: "",
    style: {
      bottom: style.mb,
      height: style.h
    }
  }), inner);
  if (scn == null && typeof MsxScenarioSelect === 'function') return React.createElement(MsxScenarioSelect, {
    value: scn,
    ctx: betaCtx,
    onBack: onCancel,
    onNext: id => {
      setScn(id);
      setStep(0);
    }
  });
  let p1few = false;
  let body = null;
  let go = null;
  let full = null;
  let ftPre = null;
  if (step === 0) {
    const listAll = tab === 'base' ? unlocked.map(id => ({
      key: id,
      sp: id,
      nm: msxMonName(id),
      on: !pick.box && pick.base === id,
      pick: {
        base: id
      }
    })) : unraised.map(m => ({
      key: m.id,
      sp: m.species,
      nm: m.nick || msxMonName(m.species),
      colors: Array.isArray(m.colors) ? m.colors : null,
      awake: m.awake || 0,
      on: pick.box === m.id,
      pick: {
        box: m.id
      }
    }));
    const listF = pickQ.trim() && typeof msxMatchQ === 'function' ? listAll.filter(x => msxMatchQ(pickQ, x.nm, msxMonName(x.sp))) : listAll;
    const listS = pickSort === 'name' ? listF.slice().sort((a, b) => String(a.nm).localeCompare(String(b.nm), 'ja')) : pickSort === 'species' ? listF.slice().sort((a, b) => String(msxMonName(a.sp)).localeCompare(String(msxMonName(b.sp)), 'ja')) : listF;
    const list = pickRev ? listS.slice().reverse() : listS;
    const few = listAll.length <= 12 && !pickQ;
    p1few = few;
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-p1main"
    }, React.createElement("div", {
      className: "v-h"
    }, "だれを育てる?", React.createElement("small", null, "ベースモンか、合体で生まれた未育成のモンスターから1体")), React.createElement("div", {
      className: "v-p1bar"
    }, React.createElement("div", {
      className: "v-tabs"
    }, React.createElement("button", {
      type: "button",
      className: tab === 'base' ? 'on' : '',
      onClick: () => {
        setTab('base');
        if (pick.box && unlocked.length) setPick({
          base: unlocked.includes(lastBase.current) ? lastBase.current : unlocked[0]
        });
      }
    }, "🌱 ベースモン ", unlocked.length), React.createElement("button", {
      type: "button",
      className: tab === 'fuse' ? 'on' : '',
      "data-msx-tab-fuse": true,
      onClick: () => {
        setTab('fuse');
        if (!pick.box && unraised.length) {
          lastBase.current = pick.base || lastBase.current;
          setPick({
            box: unraised[0].id
          });
        }
      }
    }, "🧬 合体", React.createElement("i", {
      className: "v-p1lg"
    }, "で生まれたモンスター"), " ", unraised.length)), typeof MsxPickTools === 'function' && !few ? React.createElement(MsxPickTools, {
      q: pickQ,
      onQ: setPickQ,
      sorts: [['std', '標準'], ['name', '名前'], ['species', '種族']],
      sort: pickSort,
      onSort: setPickSort,
      rev: pickRev,
      onRev: setPickRev,
      count: list.length,
      total: listAll.length
    }) : null), React.createElement("div", {
      className: "v-gridw",
      "data-msx-pick-list": true
    }, list.length ? typeof MonsucMonCard === 'function' ? React.createElement(MonsucCardGrid, {
      size: "s"
    }, list.map(x => React.createElement(MonsucMonCard, {
      key: x.key,
      size: "s",
      m: {
        species: x.sp,
        nick: x.nm,
        colors: x.colors || null,
        awake: x.awake || 0
      },
      on: x.on,
      onClick: () => setPick(x.pick),
      attrs: {
        'data-msx-pick-mon': x.sp,
        'aria-label': x.nm,
        'aria-pressed': x.on
      }
    }))) : null : React.createElement("span", {
      className: "msx-note"
    }, listAll.length ? '検索に当てはまるモンスターがいません' : 'まだいません(合体はこれから作ります)'))), React.createElement("div", {
      className: "v-card sel v-p1sel",
      "data-msx-start-sel": true
    }, React.createElement("div", {
      className: "v-p1art"
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(1).bg,
      alt: ""
    }), colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement("span", {
      className: "mon"
    }, React.createElement(DyedMonsterImage, {
      baseId: species,
      src: msxMonImg(species),
      masuColors: colors,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      }
    })) : React.createElement("img", {
      className: "mon",
      src: msxMonImg(species),
      alt: ""
    })), React.createElement("div", {
      className: "v-p1info"
    }, React.createElement("div", {
      className: "v-p1hd"
    }, React.createElement("b", {
      className: "nm"
    }, fromMon && fromMon.nick ? fromMon.nick : msxMonName(species)), React.createElement("button", {
      type: "button",
      className: "msx-dt-more",
      "data-msx-detail-open": true,
      onClick: () => setDetail(true)
    }, "🔍 詳しく")), React.createElement("div", {
      className: "v-p1grow",
      "data-msx-start-type": true
    }, React.createElement("span", {
      className: "k"
    }, "成長の型"), React.createElement("b", {
      className: "yel"
    }, growName), peakText ? React.createElement("span", {
      className: "v"
    }, msxPeakWords(peakText).map((w, i) => React.createElement("span", {
      key: i,
      className: "w"
    }, w))) : null), React.createElement("div", {
      className: "v-p1st",
      "data-msx-start-stats": true
    }, MSX_STATS.map((k, i) => {
      const v = Number(startSt[k]) || 0;
      const top = Math.max(300, ...MSX_STATS.map(q => Number(startSt[q]) || 0));
      return React.createElement("div", {
        key: k,
        className: "r"
      }, React.createElement("span", {
        className: "n"
      }, MSX_STAT_NAME[k]), React.createElement("b", null, v), React.createElement("i", {
        className: `g g${msxAptCls(apt[i])}`,
        title: "伸びやすさ"
      }, apt[i]), React.createElement("span", {
        className: "bar"
      }, React.createElement("span", {
        style: {
          width: `${Math.max(4, Math.min(100, v / top * 100))}%`,
          background: MSX_STAT_COLOR && MSX_STAT_COLOR[k] ? MSX_STAT_COLOR[k] : '#94a3b8'
        }
      })));
    })), React.createElement("div", {
      className: "v-p1note"
    }, "右の字は", React.createElement("b", null, "伸びやすさ"), "(A が1番伸びる → E)"))), detail && React.createElement(MsxMonDetail, {
      pick: {
        sel: tpSel,
        locked: () => false,
        onPick: onTechPick
      },
      species: species,
      name: fromMon && fromMon.nick ? fromMon.nick : msxMonName(species),
      sub: fromMon ? '合体で生まれたモンスター' : 'ベースモン',
      st: startSt,
      apt: apt,
      type: growType,
      grades: preview.grades,
      peak: peakText,
      power: preview.power,
      rank: preview.rank,
      onClose: () => setDetail(false),
      SUC: SUC
    }));
    go = 'このモンスターにする ▶';
  } else if (step === 1) {
    const withSlot = (cur, i, v) => {
      const n = cur.slice();
      if (v && v.box) {
        const at = n.findIndex(t => t && t.box === v.box);
        if (at >= 0) n[at] = null;
      }
      if (v && v.assist) {
        const at = n.findIndex(t => t && t.assist === v.assist);
        if (at >= 0) n[at] = null;
      }
      n[i] = v;
      return n;
    };
    const previewSlot = v => membersOf(fill(withSlot(teamSlotsSt, slotPick, v), slotPick === friendAt ? null : friend, friendAt));
    const previewFriend = m => membersOf(fill(m ? withSlot(teamSlotsSt, friendOpen, null) : teamSlotsSt, m, friendOpen));
    const putSlot = (i, v) => {
      if (friend && i === friendAt) setFriend(null);
      setTeamSlotsSt(cur => withSlot(cur, i, v));
    };
    const putFriend = (i, m) => {
      if (!m) {
        setFriend(null);
        return;
      }
      setFriend(m);
      setFriendAt(i);
      setTeamSlotsSt(cur => withSlot(cur, i, null));
    };
    const lendOn = typeof MsxFriendPick === 'function' && typeof monsucLendFriends === 'function';
    const openSlot = i => friend && i === friendAt && lendOn ? setFriendOpen(i) : setSlotPick(i);
    const sameBond = members.every(m => m.bond0 === members[0].bond0 && m.tag === members[0].tag);
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "編成の6体", React.createElement("small", {
      style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
    }, (typeof jaWrap === 'function' ? jaWrap : t => t)('6枠のどこにも自分のモンスターを入れられ、フレンドは1体まで。強いモンスターほどよく伸びる'))), React.createElement("div", {
      className: "msx-team6 msx-team6c",
      "data-msx-team6": true
    }, React.createElement(MonsucCardGrid, {
      size: "m"
    }, members.map((m, i) => {
      const rec = m.boxId && box && Array.isArray(box.mons) ? box.mons.find(x => x.id === m.boxId) : m.assistId && data.assist && Array.isArray(data.assist.mons) ? data.assist.mons.find(x => x.id === m.assistId) : null;
      const role = m.friend ? {
        text: 'フレンド',
        kind: 'friend'
      } : m.kind === 'base' ? {
        text: 'ベースモン',
        kind: 'base'
      } : m.assistId ? {
        text: 'メモモン',
        kind: 'memo'
      } : {
        text: 'マスモン',
        kind: 'box'
      };
      return React.createElement("div", {
        key: i,
        className: "msx-t6w"
      }, React.createElement(MonsucMonCard, {
        m: {
          ...msxTpCardM(rec, m, m.species),
          fav: []
        },
        size: "m",
        tag: role,
        num: msxTpBonusText(m),
        onClick: () => openSlot(i),
        attrs: {
          'aria-label': `${i + 1}枠目 ${m.name}(押して変える)`,
          'data-msx-slot': i,
          ...(m.assistId ? {
            'data-msx-team-slot-assist': m.assistId
          } : {}),
          ...(m.boxId ? {
            'data-msx-team-slot-box': m.boxId
          } : {})
        }
      }), !sameBond ? React.createElement("small", {
        className: "msx-t6b"
      }, React.createElement("span", {
        style: {
          whiteSpace: 'nowrap'
        }
      }, "親密度 ", m.bond0), "・", '\u200b', React.createElement("span", {
        style: {
          whiteSpace: 'nowrap'
        }
      }, "タッグ +", m.tag, "%")) : null);
    }))), React.createElement("div", {
      className: "msx-note msx-sl-legend",
      "data-msx-slot-legend": true
    }, sameBond ? `どの枠も 初めの親密度 ${members[0].bond0}・友情タッグ +${members[0].tag}%。` : '', "カードの下は、そのモンスターといっしょにトレーニングしたときに伸びが上がる能力と割合(%)。", '\u200b', "効果が3つのモンスターは絵と数だけ(❤️ライフ・🏋️ちから・📖かしこさ・🎯命中・👣回避・🛡️丈夫さ)。", '\u200b', "カードを押すと入れ替え"), React.createElement("button", {
      type: "button",
      className: "v-card msx-heat-btn",
      "data-msx-gather-open": true,
      onClick: () => setGatherOpen(true)
    }, React.createElement("div", {
      className: "sub",
      style: {
        color: '#f9a8d4',
        fontWeight: 900
      }
    }, "この編成が集まりやすいトレーニング", React.createElement("span", {
      className: "msx-dt-sm"
    }, " 押すと内訳を見る ▶")), React.createElement("div", {
      className: "msx-dt-sm",
      style: {
        color: '#cbd5e1',
        marginTop: 1
      },
      "data-msx-heat-legend": true
    }, "集まる体数。色は ", React.createElement("span", {
      style: {
        background: '#7c2d5e',
        color: '#fff',
        borderRadius: 6,
        padding: '0 5px'
      }
    }, "2体"), " ", React.createElement("span", {
      style: {
        background: '#be185d',
        color: '#fff',
        borderRadius: 6,
        padding: '0 5px'
      }
    }, "3体以上")), React.createElement("div", {
      className: "v-heat"
    }, MSX_STATS.map((k, i) => React.createElement("div", {
      key: k,
      className: heat[i] >= 3 ? 'x3' : heat[i] === 2 ? 'x2' : ''
    }, React.createElement("span", {
      className: "hi",
      "aria-hidden": "true"
    }, MSX_STAT_ICON[k]), MSX_STAT_NAME[k], React.createElement("b", null, heat[i], "体"))))));
    ftPre = React.createElement(React.Fragment, null, React.createElement("button", {
      type: "button",
      disabled: !(raised.length || stock.length) || typeof msxTeamAuto !== 'function',
      onClick: () => setTeamSlotsSt(cur => msxTeamAuto(cur, raised, stock, SUC, box, species, data.assist, friend ? friendAt : null)),
      "data-msx-team-auto": true
    }, "おまかせ"), React.createElement("button", {
      type: "button",
      disabled: typeof MsxTeamEffects !== 'function',
      onClick: () => setEffectsOpen(true),
      "data-msx-team-effects-open": true
    }, "効果一覧"));
    go = 'この編成でいく ▶';
    if (slotPick != null && typeof MsxTeamPick === 'function') full = React.createElement(MsxTeamPick, {
      preview: previewSlot,
      fit: fitPrev,
      idx: slotPick,
      slots: teamSlotsSt,
      members: members,
      own: species,
      unlocked: unlocked,
      raised: raised,
      stock: stock,
      SUC: SUC,
      box: box,
      assistData: data.assist,
      friendAt: friend ? friendAt : null,
      onFriend: lendOn ? () => {
        const i = slotPick;
        setSlotPick(null);
        setFriendOpen(i);
      } : null,
      onDone: v => {
        putSlot(slotPick, v);
        setSlotPick(null);
      },
      onClose: () => setSlotPick(null)
    });else if (slotPick != null) body = React.createElement(React.Fragment, null, body, React.createElement(MsxSlotPicker, {
      idx: slotPick,
      cur: team[slotPick],
      own: species,
      unlocked: unlocked,
      raised: raised,
      stock: stock,
      teamBox: teamBox,
      teamRaisedN: teamRaisedN,
      SUC: SUC,
      onPick: v => {
        putSlot(slotPick, v);
        setSlotPick(null);
      },
      onClose: () => setSlotPick(null)
    }));
    if (friendOpen !== false && friendOpen != null) full = React.createElement(MsxFriendPick, {
      preview: previewFriend,
      fit: fitPrev,
      idx: friendOpen,
      friendAt: friend ? friendAt : null,
      lendList: lendList,
      onLoad: openLend,
      friend: friend,
      members: members,
      SUC: SUC,
      onPick: m => {
        putFriend(friendOpen, m);
        setFriendOpen(false);
      },
      onOwn: () => {
        const i = friendOpen;
        setFriendOpen(false);
        setSlotPick(i);
      },
      onClose: () => setFriendOpen(false)
    });
    if (effectsOpen) body = React.createElement(React.Fragment, null, body, React.createElement(MsxTeamEffects, {
      members: members,
      onClose: () => setEffectsOpen(false)
    }));
    if (gatherOpen) body = React.createElement(React.Fragment, null, body, React.createElement(MsxGatherTable, {
      members: members,
      SUC: SUC,
      onClose: () => setGatherOpen(false)
    }));
  } else if (step === 2) {
    const aidList = MSX_SCENARIOS.filter(x => msxAidOpen(x.aid)).map(x => x.aid);
    const aidB3 = b3Rel || debug === true && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead();
    const combo = typeof SUC.trainComboOf === 'function' ? SUC.trainComboOf(aid, aidB3) : SUC.TRAIN_COMBO && SUC.TRAIN_COMBO[aid];
    const aidTr = msxAidTraits(aid, SUC, aidB3);
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "どの助手と育てる?", React.createElement("small", null, "助手ごとに、筋書き・出来事・トレーニングの組み合わせが変わる")), React.createElement("div", {
      className: "v-faces"
    }, MSX_SCENARIOS.filter(x => msxAidOpen(x.aid)).map(x => React.createElement("button", {
      type: "button",
      key: x.aid,
      className: aid === x.aid ? 'on' : '',
      onClick: () => {
        setAid(x.aid);
        if (aidBoxRef.current) aidBoxRef.current.scrollTop = 0;
      }
    }, React.createElement("img", {
      src: msxFace(x.aid),
      alt: msxAidName(x.aid)
    }))), (() => {
      const soon = [...MSX_SCENARIOS.filter(x => !msxAidOpen(x.aid)).map(x => x.aid), ...MSX_SOON_AIDS];
      return soon.length ? React.createElement("span", {
        className: "lk soon v-soon1",
        role: "button",
        tabIndex: 0,
        "aria-label": "ほかの助手は準備中",
        "data-msx-soon": soon[0],
        onClick: () => setLockTalk(n => n + 1)
      }, React.createElement("span", {
        className: "fs"
      }, soon.slice(0, 3).map(a => React.createElement("img", {
        key: a,
        src: msxFace(a),
        alt: ""
      }))), React.createElement("b", null, "ほかの助手 ", soon.length, "人は準備中")) : null;
    })()), React.createElement(MsxAidFeat, {
      aid: aid,
      SUC: SUC,
      tr: aidTr,
      sc: sc,
      onOpen: () => setAidDt(true)
    }), React.createElement("div", {
      ref: aidBoxRef,
      className: "v-card sel v-aidbox",
      style: {
        flex: '1 1 0',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        overflowY: 'auto'
      },
      "data-msx-aid-box": aid
    }, React.createElement("div", {
      className: "v-sc v-sc-aid"
    }, React.createElement("div", {
      className: "pic"
    }, React.createElement("img", {
      src: msxBody(aid, 'happy'),
      alt: ""
    })), React.createElement("div", {
      className: "tx"
    }, React.createElement("small", {
      className: "v-scby"
    }, msxAidName(aid), "編"), React.createElement("h4", {
      style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
    }, String(sc.title).split('ヒーローズファイナル').map((t, i) => React.createElement(React.Fragment, {
      key: i
    }, i ? React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, "ヒーローズファイナル") : null, typeof jaWrap === 'function' ? jaWrap(t) : t))), React.createElement("div", {
      className: "v-sclead",
      style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
    }, typeof jaWrap === 'function' ? jaWrap(sc.lead) : sc.lead), React.createElement("div", {
      className: "v-sctag"
    }, React.createElement("span", {
      className: "v-sctagh"
    }, "難しさ"), React.createElement("span", {
      className: "chip on"
    }, sc.tag)))), aidTr ? React.createElement("div", {
      className: "v-kv v-kvst v-aidsum",
      "data-msx-aid-traits": aid
    }, React.createElement("div", {
      className: "v-aidsum-h"
    }, React.createElement("b", null, "助手ごとの違い"), aidList.length > 1 ? React.createElement("button", {
      type: "button",
      className: "v-cmp-go",
      onClick: () => setAidCmp(true),
      "data-msx-aid-compare-open": true
    }, "くらべる") : null), React.createElement("div", {
      className: "v-aidrow"
    }, React.createElement("span", {
      className: "v-aidh"
    }, "得意"), React.createElement("span", {
      className: "v-aidv v-aidst"
    }, aidTr.up.length ? aidTr.up.map(k => React.createElement(MsxStatTag, {
      key: k,
      k: k,
      mark: "↑"
    })) : '—')), React.createElement("div", {
      className: "v-aidrow"
    }, React.createElement("span", {
      className: "v-aidh"
    }, "苦手"), React.createElement("span", {
      className: "v-aidv v-aidst"
    }, aidTr.down.length ? aidTr.down.map(k => React.createElement(MsxStatTag, {
      key: k,
      k: k,
      mark: "↓"
    })) : '—'))) : null, React.createElement("div", {
      className: "v-kv v-kvst"
    }, React.createElement("b", null, "助手の効き"), React.createElement("span", {
      className: "v-kvperk",
      style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
    }, typeof jaWrap === 'function' ? jaWrap(sc.perk) : sc.perk, React.createElement("small", {
      className: "v-kvsub"
    }, "甘え度は褒めると上がり、高いほどトレーニングがよく伸びる"))), combo && React.createElement("div", {
      className: "v-kv v-kvst"
    }, React.createElement("b", null, "トレーニングの組み合わせ"), React.createElement("div", {
      className: "v-combo",
      "data-msx-train-combo": true
    }, MSX_STATS.map(k => React.createElement("div", {
      key: k,
      className: "v-combo-r"
    }, React.createElement(MsxStatTag, {
      k: k,
      main: true
    }), React.createElement("span", {
      className: "v-combo-a"
    }, "→"), combo[k].map(c => React.createElement(MsxStatTag, {
      key: c,
      k: c,
      pre: "+"
    })))))), React.createElement("div", {
      className: "v-kv v-kvst"
    }, React.createElement("b", null, "初めの親密度"), React.createElement("span", null, React.createElement("b", {
      className: "v-kvnum"
    }, Math.min(SUC.BOND && SUC.BOND.aidStartMax || 40, aidLv * (SUC.BOND && SUC.BOND.aidPerLv || 4))), " / ", SUC.BOND && SUC.BOND.max || 100, React.createElement("small", {
      className: "v-kvsub"
    }, `ふだんの${msxAidName(aid)}との仲良し度 Lv${aidLv} × ${SUC.BOND && SUC.BOND.aidPerLv || 4} で決まる(最大${SUC.BOND && SUC.BOND.aidStartMax || 40})。助手もトレーニングに来て、タッグになる`))), React.createElement("div", {
      className: "v-eps"
    }, sc.eps.map((t, i) => React.createElement("div", {
      key: i
    }, React.createElement("b", null, i + 1, "話"), t)), React.createElement("div", {
      className: "lk"
    }, React.createElement("b", null, "4話"), "🔒 ？？？")), React.createElement("div", {
      className: "row",
      style: {
        marginTop: 'auto'
      }
    }, React.createElement("img", {
      className: "fc",
      src: msxFace(aid, 'wink'),
      alt: ""
    }), React.createElement("div", {
      className: "bub f1"
    }, "「", sc.hello || (aid === 'atsu' ? 'よし、いっちょ仕上げてくか。よろしくな笑' : 'いっしょに ヒーローズファイナル めざそ! まぢで楽しいから!'), "」"))));
    if (aidDt) body = React.createElement(React.Fragment, null, body, React.createElement(MsxAidDetail, {
      aid: aid,
      SUC: SUC,
      tr: aidTr,
      sc: sc,
      combo: combo,
      onClose: () => setAidDt(false)
    }));
    if (aidCmp) body = React.createElement(React.Fragment, null, body, React.createElement(MsxAidCompare, {
      aids: aidList,
      cur: aid,
      SUC: SUC,
      on: aidB3,
      onPick: a => {
        setAid(a);
        setAidCmp(false);
      },
      onClose: () => setAidCmp(false)
    }));
    go = `${msxAidName(aid)}編にする ▶`;
  } else if (step === 3) {
    const has = id => meta.items && meta.items[id] || 0;
    const toggle = id => setItems(cur => cur.includes(id) ? cur.filter(x => x !== id) : cur.length >= 2 || has(id) <= 0 ? cur : [...cur, id]);
    const coreItems = id => !!(SUC.ITEMS && SUC.ITEMS[id]);
    const ownN = MSX_ITEMS.filter(t => has(t.id) > 0 || items.includes(t.id)).length;
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "持ちこみ(2つまで)", React.createElement("small", null, "手に入れた物を、育成に持っていける。持っていかなくてもよい")), React.createElement("div", {
      className: "v-bag"
    }, [0, 1].map(i => items[i] ? React.createElement("div", {
      key: i,
      className: "in"
    }, React.createElement("span", {
      style: {
        fontSize: 24
      }
    }, MSX_ITEM_BY_ID[items[i]].e), React.createElement("small", null, MSX_ITEM_BY_ID[items[i]].name)) : React.createElement("div", {
      key: i
    }, "＋", React.createElement("small", {
      style: {
        color: '#94a3b8'
      }
    }, "空き")))), !ownN ? React.createElement("div", {
      className: "v-card v-nobring",
      "data-msx-carry-none": true
    }, "まだ持ちこめる物がありません。", React.createElement("b", null, "ビートP交換所"), "で手に入れると、ここで選べます(持っていかなくても始められます)") : null, onOpenShop ? React.createElement("button", {
      type: "button",
      className: "v-shopgo",
      onClick: onOpenShop,
      "data-msx-carry-shop-open": true
    }, "🛒 ビートP交換所で手に入れる") : null, React.createElement("div", {
      className: "v-igrid"
    }, MSX_ITEMS.filter(t => showAll || has(t.id) > 0 || items.includes(t.id)).map(t => React.createElement("button", {
      type: "button",
      key: t.id,
      className: `${items.includes(t.id) ? 'in' : ''}${t.when === 'both' ? ' bo' : ''}${!has(t.id) && !items.includes(t.id) ? ' none' : ''}${look === t.id ? ' look' : ''}`,
      onClick: () => {
        setLook(t.id);
        toggle(t.id);
      },
      "data-msx-carry-item": t.id
    }, React.createElement("span", {
      style: {
        fontSize: 22,
        lineHeight: 1
      }
    }, t.e), React.createElement("i", null, "×", has(t.id)), React.createElement("small", {
      style: JA_LABEL_STYLE
    }, msxItemNameNode(t.name)), items.includes(t.id) ? React.createElement("u", null, "✔") : null))), MSX_ITEMS.length > ownN ? React.createElement("button", {
      type: "button",
      className: "v-allgo",
      onClick: () => setShowAll(v => !v),
      "aria-pressed": showAll,
      "data-msx-carry-all": true
    }, showAll ? '▲ 持っていない物を隠す' : `▼ 持っていない物も見る(${MSX_ITEMS.length - ownN}個)`) : null, React.createElement("div", {
      className: "v-ileg"
    }, React.createElement("span", null, React.createElement("b", {
      className: "sw1"
    }), "始める前に効く物"), React.createElement("span", null, React.createElement("b", {
      className: "sw2"
    }), "育成中にも使える物(1ターン1個まで)")), React.createElement("div", {
      style: {
        flex: '1 0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      },
      "data-msx-carry-list": true
    }, look && MSX_ITEM_BY_ID[look] ? (() => {
      const t = MSX_ITEM_BY_ID[look];
      const n = has(look);
      return React.createElement("div", {
        className: "v-bsel",
        style: {
          marginBottom: 6
        },
        "data-msx-carry-look": look
      }, React.createElement("span", {
        className: "e",
        style: {
          fontSize: 30
        }
      }, t.e), React.createElement("div", {
        style: {
          minWidth: 0
        }
      }, React.createElement("b", null, t.name, React.createElement("span", {
        className: "yel"
      }, " ×", n)), React.createElement("small", {
        style: JA_WRAP_STYLE
      }, jaWrap(msxItemDesc(look))), React.createElement("small", {
        style: {
          ...JA_WRAP_STYLE,
          color: '#7dd3fc'
        }
      }, jaWrap(t.when === 'before' ? 'いつ: 育成を始める前に効き、その育成のあいだ続く' : look === 'pack' ? 'いつ: 持ちこんだ時点で中身が持ち物に入っている。中身は育成中の自分のターンに使う(1ターン1個まで・ターンは進まない)' : 'いつ: 育成中の自分のターンに使う(1ターン1個まで・ターンは進まない)')), React.createElement("small", {
        style: {
          ...JA_WRAP_STYLE,
          color: '#fcd34d'
        }
      }, jaWrap(n > 0 ? items.includes(look) ? '持っていく物に入っている(もう1度押すと外す)' : items.length >= 2 ? '持っていけるのは2つまで(ほかを外すと選べる)' : '押すと持っていく物に入る' : '手に入れ方: マーケットのビートP交換所・助手ライフの拾い物や贈り物'))));
    })() : React.createElement("div", {
      className: "msx-note",
      style: {
        marginBottom: 6
      }
    }, "アイテムを押すと、効き目と手に入れ方が出ます"), items.map(id => React.createElement("div", {
      key: id,
      className: "v-item sel"
    }, React.createElement("span", {
      style: {
        fontSize: 22
      }
    }, MSX_ITEM_BY_ID[id].e), React.createElement("div", null, MSX_ITEM_BY_ID[id].name, React.createElement("small", null, msxItemDesc(id))), React.createElement("span", {
      className: "pr"
    }, "✅ 持っていく・あと", has(id) - 1))), MSX_ITEMS.filter(t => has(t.id) > 0 && !items.includes(t.id)).map(t => React.createElement("div", {
      key: t.id,
      className: "v-item",
      style: {
        opacity: .85
      }
    }, React.createElement("span", {
      style: {
        fontSize: 22
      }
    }, t.e), React.createElement("div", null, t.name, React.createElement("small", null, msxItemDesc(t.id))), React.createElement("span", {
      className: "pr",
      style: {
        color: '#cbd5e1'
      }
    }, "×", has(t.id)))), items.some(id => !coreItems(id)) && React.createElement("div", {
      className: "msx-note",
      style: {
        marginTop: 6
      }
    }, "まだ効き目が入っていない物があります(その物は持っていっても数は減りません)")));
    go = '次へ ▶';
  } else if (step === 4) {
    const onDye = (idx, colorId) => setColors(cur => {
      const n = cur.slice();
      while (n.length <= idx) n.push(null);
      n[idx] = colorId;
      return n;
    });
    const onCustom = idx => {
      const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(colors[idx]) : null;
      const h = p ? (p.h + 40) % 360 : 200;
      if (typeof _encodeCustomColorId === 'function') onDye(idx, _encodeCustomColorId(h, 0.7, 0.85));
    };
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "名前と染色", React.createElement("small", null, "あとからいつでも変えられる")), scene({
      mb: '14%',
      h: '72%'
    }, React.createElement("div", {
      className: "v-chips"
    }, React.createElement("span", {
      className: "v-chip"
    }, "成長の型: ", growName))), React.createElement("div", {
      className: "v-lmain"
    }, React.createElement("label", {
      className: "v-inp",
      style: {
        display: 'flex'
      }
    }, React.createElement("input", {
      type: "text",
      value: nick,
      maxLength: MSX_NAME_MAX,
      placeholder: msxMonName(species).slice(0, MSX_NAME_MAX),
      onChange: e => {
        setNick(e.target.value.slice(0, MSX_NAME_MAX));
        setNameErr('');
      },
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
    }), React.createElement("small", null, (nick || '').length, " / ", MSX_NAME_MAX, "文字")), nameErr && React.createElement("div", {
      className: "msx-note",
      style: {
        color: '#fca5a5'
      }
    }, nameErr), React.createElement("div", {
      className: "v-card",
      style: {
        maxHeight: '34%',
        overflowY: 'auto'
      }
    }, typeof DyeRegionColorControls === 'function' ? React.createElement(DyeRegionColorControls, {
      baseId: species,
      count: typeof monsucDyeRegionCount === 'function' ? monsucDyeRegionCount(species) : null,
      colors: colors,
      onChange: onDye,
      onCustom: onCustom,
      big: true,
      tone: "yellow",
      names: typeof ASSISTANT_MASMON_DYE_PARTS !== 'undefined' && ASSISTANT_MASMON_DYE_PARTS[species] ? ASSISTANT_MASMON_DYE_PARTS[species].map(x => x[0]) : null
    }) : React.createElement("div", {
      className: "msx-note"
    }, "染色はこの端末では使えません"))));
    go = '次へ ▶';
  } else {
    const startMul = items.some(id => SUC.ITEMS && SUC.ITEMS[id] && SUC.ITEMS[id].good === 'uketsugu') ? SUC.GOOD && SUC.GOOD.uketsugu && SUC.GOOD.uketsugu.start || 2 : 1;
    const startAdd = {};
    members.forEach(m => {
      if (m.startAdd && m.startAdd.v > 0) startAdd[m.startAdd.stat] = (startAdd[m.startAdd.stat] || 0) + m.startAdd.v * startMul;
    });
    const name = nick || msxMonName(species).slice(0, MSX_NAME_MAX);
    const capUp = typeof SUC.capOfTeam === 'function' ? Object.entries(SUC.capOfTeam(members, fitPrev)).filter(([, v]) => v > 999) : [];
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "これで 始める?", React.createElement("small", null, "全46ターン・1回 約8〜15分。いつでも中断して続きから")), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(1).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        left: '36%',
        bottom: 'calc(16% - 5px)'
      }
    }), colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement("span", {
      className: "mon",
      style: {
        left: '36%',
        bottom: '16%',
        height: '62%'
      }
    }, React.createElement(DyedMonsterImage, {
      baseId: species,
      src: msxMonImg(species),
      masuColors: colors,
      alt: "",
      draggable: false,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'contain'
      }
    })) : React.createElement("img", {
      className: "mon",
      src: msxMonImg(species),
      alt: "",
      style: {
        left: '36%',
        bottom: '16%',
        height: '62%'
      }
    }), React.createElement("span", {
      className: "v-nm",
      style: {
        left: '36%',
        bottom: 6
      }
    }, name, name !== msxMonName(species) ? React.createElement("small", null, msxMonName(species)) : null), React.createElement("img", {
      src: msxBody(aid, 'happy'),
      alt: "",
      style: {
        position: 'absolute',
        right: '-4%',
        bottom: 0,
        width: '50%',
        height: '78%',
        objectFit: 'contain',
        objectPosition: 'right bottom'
      }
    })), React.createElement("div", {
      className: "v-lmain"
    }, React.createElement("div", {
      className: "v-sum v-s6team",
      "data-msx-s6-team": true
    }, React.createElement("div", {
      className: "v-s6hd"
    }, React.createElement("span", {
      className: "k"
    }, "編成"), React.createElement("button", {
      type: "button",
      className: "v-edhit",
      onClick: () => setStep(1)
    }, React.createElement("span", {
      className: "ed"
    }, "変える"))), typeof MonsucMonCard === 'function' ? React.createElement(MonsucCardGrid, {
      size: "s"
    }, members.map((m, i) => React.createElement(MonsucMonCard, {
      key: i,
      size: "s",
      m: {
        species: m.species,
        nick: m.name || null,
        colors: m.colors || null,
        grade: m.rank && m.rank !== 'base' ? m.rank : ''
      },
      tag: m.friend ? {
        text: 'フレンド',
        kind: 'friend'
      } : null
    }))) : null), typeof msxScenarioOf === 'function' ? React.createElement("button", {
      type: "button",
      className: "v-sum",
      onClick: () => setScn(null)
    }, React.createElement("span", {
      className: "k"
    }, "ストーリー"), React.createElement("span", null, msxScenarioOf(scn).name), React.createElement("span", {
      className: "ed"
    }, "変える")) : null, React.createElement("button", {
      type: "button",
      className: "v-sum",
      onClick: () => setStep(2)
    }, React.createElement("span", {
      className: "k"
    }, "助手"), React.createElement("span", null, msxAidName(aid)), React.createElement("span", {
      className: "ed"
    }, "変える")), atsuB3 && typeof MsxDscPickRow === 'function' ? React.createElement(MsxDscPickRow, {
      SUC: SUC,
      members: members,
      species: species,
      value: dsc,
      onChange: setDsc
    }) : null, React.createElement("button", {
      type: "button",
      className: "v-sum",
      onClick: () => setStep(3)
    }, React.createElement("span", {
      className: "k"
    }, "持ちこみ"), React.createElement("span", {
      style: JA_LABEL_STYLE
    }, jaWrap(items.length ? items.map(id => `${MSX_ITEM_BY_ID[id].e}${MSX_ITEM_BY_ID[id].name}`).join('・') : 'なし')), React.createElement("span", {
      className: "ed"
    }, "変える")), React.createElement("div", {
      className: "v-sum v-s6add",
      "data-msx-s6-add": true
    }, React.createElement("span", {
      className: "k"
    }, "初めの能力に足す分"), React.createElement("span", null, Object.keys(startAdd).length ? React.createElement(React.Fragment, null, Object.entries(startAdd).map(([k, v]) => `${MSX_STAT_NAME[k]} +${v}`).join('・'), React.createElement("small", {
      className: "v-sumsub"
    }, `${fitPrev && fitPrev.rankBeta === 4 ? '各アシモンの最高能力は、相性を反映して250を超えた分を半分にし、その値の1/25を足します' : '編成の6体それぞれの、1番高い能力の 1/25 を、その能力に足します'}${startMul > 1 ? `(受け継ぎ草で ×${startMul})` : ""}`), React.createElement("details", {
      className: "v-s6det"
    }, React.createElement("summary", null, "内訳を見る"), members.map((m, i) => m.startAdd && m.startAdd.v > 0 ? React.createElement("span", {
      key: i,
      className: "v-s6row"
    }, React.createElement("b", null, m.name || msxMonName(m.species)), `${MSX_STAT_NAME[m.startAdd.stat]} +${m.startAdd.v * startMul}`) : null))) : '編成のモンスターからの足し分はありません')), capUp.length ? React.createElement("div", {
      className: "v-sum",
      "data-msx-start-cap": true
    }, React.createElement("span", {
      className: "k"
    }, "能力の上限"), React.createElement("span", null, capUp.map(([k, v]) => `${MSX_STAT_NAME[k]} ${v.toLocaleString()}`).join('・'))) : null, React.createElement("button", {
      type: "button",
      className: "v-big",
      onClick: () => start()
    }, "🌱 育成を始める"), typeof MsxOmaStartBtn === 'function' ? React.createElement(MsxOmaStartBtn, {
      species: species,
      SUC: SUC,
      onGo: oma => start(oma)
    }) : null));
  }
  if (full) return full;
  return React.createElement(React.Fragment, null, React.createElement(MsxHd, {
    back: "戻る",
    onBack: back
  }), React.createElement("div", {
    className: `v-body st${step === 0 ? ` p1${p1few ? ' few' : ''}` : step === 2 || step === 3 ? ' one' : step >= 4 ? ' lg3' : ''}`
  }, React.createElement(MsxSteps, {
    n: step
  }), body), go && React.createElement("div", {
    className: `v-ft${ftPre ? ' msx-ft3' : ''}`
  }, ftPre, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: next
  }, go)), typeof MsxBetaTalk === 'function' ? lockTalk ? React.createElement(MsxBetaTalk, {
    key: `lock${lockTalk}`,
    keys: ['lock'],
    always: true,
    ctx: betaCtx,
    onDone: () => setLockTalk(0)
  }) : slotPick != null || gatherOpen || friendOpen !== false || effectsOpen ? null : React.createElement(MsxBetaTalk, {
    keys: [step === 0 ? 'prep' : step === 1 ? 'team' : step === 3 ? 'bring' : null],
    ctx: betaCtx
  }) : null);
}
const MSX_TP_SORTS = Object.freeze([['power', '総合力'], ['lv', 'Lv'], ['name', '名前'], ['species', '種族'], ['new', '入手']]);
const msxNormQ = s => String(s == null ? '' : s).normalize('NFKC').toLowerCase();
const msxMatchQ = (q, ...texts) => {
  const n = msxNormQ(q).trim();
  if (!n) return true;
  return texts.some(t => msxNormQ(t).includes(n));
};
function MsxPickTools({
  q,
  onQ,
  sorts = null,
  sort,
  onSort,
  rev,
  onRev,
  count,
  total,
  hideFull = false,
  compact = false
}) {
  return React.createElement("div", {
    className: "msx-pt",
    "data-msx-pick-tools": true
  }, React.createElement("input", {
    type: "search",
    className: "msx-pt-q",
    value: q,
    onChange: e => onQ(e.target.value),
    placeholder: "名前・種族で検索",
    "aria-label": "名前・種族で検索",
    "data-msx-pt-q": true
  }), sorts ? React.createElement("label", {
    className: "msx-pt-s"
  }, React.createElement("select", {
    value: sort,
    onChange: e => onSort(e.target.value),
    "aria-label": "並べ替え",
    "data-msx-pt-sort": true
  }, sorts.map(([k, n]) => React.createElement("option", {
    key: k,
    value: k
  }, compact ? '⇅ ' : '並べ替え: ', n)))) : null, onRev ? React.createElement("button", {
    type: "button",
    className: `msx-pt-r${rev ? ' on' : ''}`,
    onClick: () => onRev(!rev),
    "aria-pressed": !!rev,
    "data-msx-pt-rev": true
  }, "逆順") : null, hideFull && (total == null || total === count) ? null : React.createElement("span", {
    className: "msx-pt-c",
    "data-msx-pt-count": true
  }, count, total != null && total !== count ? ` / ${total}` : '', "件"));
}
const msxTpAT = () => typeof window !== 'undefined' && window.MONHERO_SUCCESS_ASSIST && window.MONHERO_SUCCESS_ASSIST.VERSION === 3 ? window.MONHERO_SUCCESS_ASSIST : null;
const msxTpSame = (a, b) => !!(a && b && !a.auto && !b.auto && (a.box && a.box === b.box || a.assist && a.assist === b.assist || !a.box && !a.assist && !b.box && !b.assist && a.base && a.base === b.base));
const msxTpAssistVal = (AT, a) => {
  try {
    return Number(AT.valueOf(a.id, AT.fromSaved(a) || a.lv)) || 0;
  } catch (e) {
    return 0;
  }
};
const msxTpAssistText = (AT, a) => {
  try {
    return AT.valueText(a.id, AT.fromSaved(a) || a.lv);
  } catch (e) {
    return '';
  }
};
const msxTpAssistDesc = (AT, a) => {
  try {
    const n = AT.fromSaved(a);
    return n > 0 ? AT.describe(a.id, n) : AT.valueText(a.id, n);
  } catch (e) {
    return '';
  }
};
const msxTpOneOnly = (AT, id) => {
  const d = AT && AT.BY_ID ? AT.BY_ID[id] : null;
  if (!d) return false;
  const oo = AT.ONE_ONLY;
  if (oo) return Array.isArray(oo) ? oo.includes(id) : typeof oo.has === 'function' ? oo.has(id) : !!oo[id];
  const c = AT.CAP && AT.CAP[id];
  if (c) return c.one === true;
  return d.type === 'stay' || d.type === 'battle';
};
const msxTpDupOf = (m, others) => {
  const AT = msxTpAT();
  if (!AT || !m || !Array.isArray(m.assists)) return [];
  return m.assists.filter(a => {
    if (!msxTpOneOnly(AT, a.id)) return false;
    const v = msxTpAssistVal(AT, a);
    return others.some(o => o && Array.isArray(o.assists) && o.assists.some(b => b.id === a.id && msxTpAssistVal(AT, b) >= v));
  });
};
const msxTpCardM = (rec, mem, species) => ({
  species: rec && rec.species || mem && mem.species || species,
  nick: rec ? rec.nick || '' : mem && mem.kind !== 'base' ? mem.name : '',
  colors: rec && rec.colors || mem && mem.colors || [],
  awake: rec ? rec.awake : undefined,
  lv: rec ? rec.lv : mem && mem.kind !== 'base' ? mem.lv : null,
  grade: rec && rec.grade ? rec.grade : mem && mem.kind !== 'base' && mem.rank && mem.rank !== 'base' ? mem.rank : '',
  fav: mem && Array.isArray(mem.top) ? mem.top.slice(0, 2) : []
});
const msxTpPow = (rec, mem) => rec && Number.isFinite(rec.score) ? rec.score : mem && mem.kind !== 'base' && Number.isFinite(mem.power) ? mem.power : null;
const msxTpBonusText = mem => {
  if (!(mem && Array.isArray(mem.top) && mem.top.length)) return '';
  const ic = mem.top.length > 2;
  return mem.top.map((k, i) => React.createElement(React.Fragment, {
    key: k
  }, i ? ' ' : null, React.createElement("span", {
    className: ic ? 'msx-tp-bn ic' : 'msx-tp-bn',
    title: `${MSX_STAT_NAME[k]}+${Math.round(mem.bonus && mem.bonus[k] || 0)}%`,
    "data-msx-tp-bn": k
  }, MSX_STAT_ICON[k], React.createElement("span", {
    className: "n"
  }, MSX_STAT_NAME[k]), "+", Math.round(mem.bonus && mem.bonus[k] || 0), "%")));
};
function msxTeamAuto(slots, raised, stock, SUC, box, own, assistData, skip = null) {
  const n = slots.slice();
  while (n.length < 6) n.push(null);
  const pow = slot => {
    try {
      return SUC.memberOf(msxTeamSrc(slot, box, own, assistData)).power || 0;
    } catch (e) {
      return 0;
    }
  };
  const cand = [...raised.map(m => ({
    box: m.id
  })), ...stock.map(m => ({
    assist: m.id
  }))].map(s => ({
    s,
    p: pow(s)
  })).sort((a, b) => b.p - a.p);
  let k = 0;
  for (let i = 0; i < 6; i += 1) {
    if (i === skip) {
      n[i] = null;
      continue;
    }
    n[i] = cand[k] ? cand[k].s : null;
    k += 1;
  }
  return n;
}
function msxTpSupport(mem, SUC) {
  if (!mem) return null;
  const ch = typeof SUC.gatherChanceOf === 'function' ? (() => {
    try {
      return SUC.gatherChanceOf(mem);
    } catch (e) {
      return {};
    }
  })() : {};
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "cap"
  }, "サポート情報", React.createElement("span", null, "基本値")), React.createElement("div", {
    className: "msx-md-kv"
  }, React.createElement("b", null, "親密度(はじめ)"), React.createElement("span", null, mem.bond0)), React.createElement("div", {
    className: "msx-md-kv"
  }, React.createElement("b", null, "友情タッグの強さ"), React.createElement("span", null, "+", Math.round(Number(mem.tag) || 0), "%")), React.createElement("div", {
    className: "msx-md-kv"
  }, React.createElement("b", null, "得意率"), React.createElement("span", null, "+", Math.round((Number(mem.fav) || 0) * 100), "%", Array.isArray(mem.top) && mem.top[0] ? `(${MSX_STAT_ICON[mem.top[0]] || ''}${MSX_STAT_NAME[mem.top[0]] || ''})` : '')), (Array.isArray(mem.top) ? mem.top : []).slice(0, 3).map(k => React.createElement("div", {
    key: k,
    className: "msx-md-kv"
  }, React.createElement("b", null, MSX_STAT_ICON[k], MSX_STAT_NAME[k]), React.createElement("span", null, ch[k] != null ? `来やすさ ${Math.round(ch[k] * 100)}%・` : '', "伸び +", Math.round(mem.bonus && mem.bonus[k] || 0), "%"))), React.createElement("div", {
    className: "msx-note"
  }, "基本値です。実際の効果は発動条件などで変わります"));
}
function MsxTpDetail({
  it,
  SUC,
  onClose
}) {
  const [more, setMore] = useState(false);
  if (!it || typeof MsxMonDetail !== 'function') return null;
  if (!more && it.mem && typeof MsxAssistDetail === 'function') {
    const m0 = it.rec;
    const fr = it.kind === 'friend';
    return React.createElement(MsxAssistDetail, {
      rec: m0,
      mem: it.mem,
      kind: it.kind,
      name: fr ? it.name : m0 ? m0.nick || msxMonName(m0.species) : msxMonName(it.species),
      sub: fr ? `${it.friendName}さん・Lv.${Math.round(Number(it.mem.lv) || 1)}` : m0 ? `Lv.${Math.round(Number(m0.lv) || 1)}・${msxMonName(m0.species)}` : 'ベースモン',
      dropped: fr ? it.dropped || 0 : 0,
      droppedNames: fr ? it.droppedNames || [] : [],
      onMore: () => setMore(true),
      onClose: onClose
    });
  }
  if (it.kind === 'friend' && it.mem) {
    const mem = it.mem;
    const fm = it.m || {};
    const fst = MSX_STATS.reduce((o, k) => ({
      ...o,
      [k]: Math.round(mem.stats && mem.stats[k] || 0)
    }), {});
    const fgrades = typeof SUC.aptGradesOf === 'function' ? (() => {
      try {
        return SUC.aptGradesOf(mem);
      } catch (e) {
        return null;
      }
    })() : null;
    return React.createElement(MsxMonDetail, {
      species: mem.species,
      name: it.name,
      sub: `${it.friendName}さん・Lv.${mem.lv}・${msxMonName(mem.species)}`,
      art: Array.isArray(mem.colors) && mem.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
        baseId: mem.species,
        src: msxMonImg(mem.species),
        masuColors: mem.colors,
        alt: "",
        draggable: false
      }) : null,
      st: fst,
      apt: msxAptOf(mem.species),
      type: fm.type != null ? fm.type : null,
      grades: fgrades,
      known: Array.isArray(mem.techs) ? mem.techs : [],
      power: mem.power,
      rank: mem.rank,
      SUC: SUC,
      onClose: onClose,
      assists: Array.isArray(mem.assists) && mem.assists.length ? mem.assists : null,
      initialTab: null,
      supportSummary: null
    });
  }
  const m = it.rec;
  const assists = it.mem && Array.isArray(it.mem.assists) && it.mem.assists.length ? it.mem.assists : m && Array.isArray(m.assists) && m.assists.length ? m.assists : null;
  const support = it.mem ? msxTpSupport(it.mem, SUC) : null;
  if (!m) {
    const sp = it.species;
    const st = typeof SUC.initStats === 'function' ? SUC.initStats(sp) : {};
    const gt = typeof SUC.speciesType === 'function' ? SUC.speciesType(sp) : null;
    const pv = typeof msxStartPreview === 'function' ? (() => {
      try {
        return msxStartPreview(SUC, sp, gt, null, st);
      } catch (e) {
        return {};
      }
    })() : {};
    return React.createElement(MsxMonDetail, {
      species: sp,
      name: msxMonName(sp),
      sub: "ベースモン",
      st: st,
      apt: msxAptOf(sp),
      type: gt,
      grades: pv.grades || null,
      peak: pv.peak,
      SUC: SUC,
      onClose: onClose,
      supportSummary: support
    });
  }
  const st = MSX_STATS.reduce((o, k) => ({
    ...o,
    [k]: Math.round(m.st && m.st[k] || 0)
  }), {});
  const grades = typeof SUC.aptGradesOf === 'function' ? (() => {
    try {
      return SUC.aptGradesOf(m);
    } catch (e) {
      return null;
    }
  })() : null;
  return React.createElement(MsxMonDetail, {
    species: m.species,
    name: m.nick || msxMonName(m.species),
    sub: `Lv.${Math.round(Number(m.lv) || 1)}・${msxMonName(m.species)}${it.kind === 'memo' ? '・メモリアルモンスター' : ''}`,
    art: typeof MsxMmArt === 'function' ? React.createElement(MsxMmArt, {
      m: m,
      size: "100%"
    }) : null,
    st: st,
    apt: msxAptOf(m.species),
    type: m.gt,
    grades: grades,
    known: Array.isArray(m.techs) ? m.techs : [],
    power: it.mem ? it.mem.power : null,
    rank: m.grade ? null : m.rank,
    grade: m.grade,
    SUC: SUC,
    onClose: onClose,
    assists: assists,
    initialTab: assists ? 'assist' : null,
    supportSummary: support
  });
}
const msxTpAssistIcons = (AT, mem) => {
  const as = AT && mem && Array.isArray(mem.assists) ? mem.assists.filter(a => a && AT.BY_ID[a.id]) : [];
  return as.length ? React.createElement("span", {
    className: "msx-fp-as",
    "data-msx-card-assists": as.length
  }, as.slice(0, 4).map(a => React.createElement("i", {
    key: a.id
  }, cardIconNode(AT.BY_ID[a.id].icon, 13))), as.length > 4 ? React.createElement("small", null, "+", as.length - 4) : null) : null;
};
function MsxTeamDiff({
  before,
  after
}) {
  const total = (team, k) => Math.round(team.reduce((n, m) => n + (m.bonus[k] || 0), 0) * 10) / 10;
  return React.createElement("div", {
    className: "msx-tp-diff",
    "data-msx-tp-diff": true,
    "aria-live": "polite"
  }, React.createElement("b", null, "6体の得意補正(%)\u3000今 → 変更後"), React.createElement("div", null, MSX_STATS.map(k => {
    const a = total(before, k);
    const b = total(after, k);
    return React.createElement("span", {
      key: k,
      "data-msx-tp-diff-stat": k,
      className: a < b ? 'tp-rise' : a > b ? 'tp-fall' : ''
    }, MSX_STAT_NAME[k], " ", React.createElement("strong", null, a === b ? a : `${a}→${b}`));
  })), "練習に集まった仲間の分だけ有効");
}
function MsxTeamPick({
  preview,
  fit,
  idx,
  slots,
  members,
  own,
  unlocked,
  raised,
  stock,
  SUC,
  box,
  assistData,
  friendAt = null,
  onFriend = null,
  onDone,
  onClose
}) {
  const [tab, setTab] = useState(raised.length ? 'box' : stock.length ? 'memo' : 'base');
  const [sort, setSort] = useState('power');
  const [q, setQ] = useState('');
  const [rev, setRev] = useState(false);
  const [only, setOnly] = useState('all');
  const [cand, setCand] = useState(slots[idx] || null);
  const [look, setLook] = useState(null);
  const memOf = slot => {
    try {
      return SUC.memberOf(msxTeamSrc(slot, box, own, assistData), fit);
    } catch (e) {
      return null;
    }
  };
  const lists = useMemo(() => ({
    box: raised.map((m, i) => ({
      key: m.id,
      kind: 'box',
      i,
      rec: m,
      species: m.species,
      slot: {
        box: m.id
      }
    })),
    memo: stock.map((m, i) => ({
      key: m.id,
      kind: 'memo',
      i,
      rec: m,
      species: m.species,
      slot: {
        assist: m.id
      }
    })),
    base: unlocked.map((sp, i) => ({
      key: sp,
      kind: 'base',
      i,
      rec: null,
      species: sp,
      slot: {
        base: sp
      }
    }))
  }), [raised, stock, unlocked]);
  const items = useMemo(() => {
    const l = lists[tab].map(x => ({
      ...x,
      mem: memOf(x.slot)
    }));
    const f0 = only === 'all' ? l : l.filter(x => x.mem && Array.isArray(x.mem.top) && x.mem.top.slice(0, 2).includes(only));
    const f = q.trim() ? f0.filter(x => msxMatchQ(q, x.rec ? x.rec.nick || '' : '', msxMonName(x.species))) : f0;
    const by = {
      power: (a, b) => (b.mem && b.mem.power || 0) - (a.mem && a.mem.power || 0) || a.i - b.i,
      lv: (a, b) => (b.mem && b.mem.lv || 0) - (a.mem && a.mem.lv || 0) || a.i - b.i,
      name: (a, b) => String(a.rec && a.rec.nick || msxMonName(a.species)).localeCompare(String(b.rec && b.rec.nick || msxMonName(b.species)), 'ja') || a.i - b.i,
      species: (a, b) => String(msxMonName(a.species)).localeCompare(String(msxMonName(b.species)), 'ja') || a.i - b.i,
      new: (a, b) => a.kind === 'base' ? a.i - b.i : b.i - a.i
    }[sort];
    const sorted = f.sort(by);
    return rev ? sorted.reverse() : sorted;
  }, [lists, tab, sort, only, q, rev, fit]);
  const candItem = cand ? items.find(x => msxTpSame(x.slot, cand)) || [...lists.box, ...lists.memo, ...lists.base].map(x => ({
    ...x,
    mem: memOf(x.slot)
  })).find(x => msxTpSame(x.slot, cand)) || null : null;
  const changed = preview ? preview(cand) : null;
  const view = slots.map((s, i) => i === idx ? cand : cand && (cand.box || cand.assist) && msxTpSame(s, cand) ? null : s);
  const raisedN = view.filter(s => s && (s.box || s.assist)).length;
  const otherIdx = slot => view.findIndex((s, i) => i !== idx && msxTpSame(s, slot));
  const markOf = x => {
    if (msxTpSame(cand, x.slot)) return null;
    const at = otherIdx(x.slot);
    if (at >= 0) return {
      t: `編成中(${at + 1}枠目)`,
      c: 'in'
    };
    if (x.species === own) return {
      t: '育てる種と同じ',
      n: '育てる種',
      c: 'own'
    };
    if (members.some((m, i) => i !== idx && m && m.species === x.species)) return {
      t: '同じ種類',
      n: '同じ種類',
      c: 'sp'
    };
    return null;
  };
  const recOf = slot => (slot && slot.box ? raised.find(m => m.id === slot.box) : slot && slot.assist ? stock.find(m => m.id === slot.assist) : null) || null;
  const tabs = [['box', 'マスモンボックス', raised.length], ['memo', 'メモモン', stock.length], ['base', 'ベースモン', unlocked.length]].filter(([k,, n]) => k !== 'memo' || n);
  const frOf = i => i === friendAt && i !== idx && members[i] && members[i].friend;
  const curName = (s, i) => {
    if (frOf(i)) return members[i].name;
    const m = s ? memOf(s) : null;
    return m ? m.name : Array.isArray(members) && members[i] ? members[i].name : 'おまかせ';
  };
  return React.createElement("div", {
    className: "msx-ov msx-fade msx-tp-ov",
    "data-msx-team-pick": idx
  }, React.createElement("div", {
    className: "msx-tp"
  }, React.createElement("div", {
    className: "msx-tp-hd"
  }, React.createElement("button", {
    type: "button",
    className: "bk",
    onClick: onClose,
    "data-mh-back": true,
    "data-msx-tp-back": true
  }, "← 戻る"), React.createElement("b", null, idx + 1, "枠目を選ぶ"), React.createElement("small", null, tab === 'base' ? '選んで「効果・詳細」で中身を見る' : `自分のモンスター ${raisedN}/6体`)), React.createElement("div", {
    className: "msx-tp-team",
    "data-msx-tp-team": true
  }, view.map((s, i) => {
    const fr = frOf(i);
    const mm = changed ? changed[i] : fr ? members[i] : s ? memOf(s) : Array.isArray(members) && members[i] || null;
    const rec = s && !fr ? recOf(s) : null;
    return (React.createElement("div", {
        key: i,
        className: `msx-tp-tm${i === idx ? ' on' : ''}${mm ? '' : ' em'}`,
        "aria-label": fr ? 'フレンド' : mm ? mm.name : curName(s, i)
      }, React.createElement(MonsucMonCard, {
        m: mm ? msxTpCardM(rec, mm) : null,
        size: "s",
        empty: String(i + 1),
        on: i === idx && !!mm
      }), fr ? React.createElement("b", {
        className: "fr"
      }, "🤝") : null)
    );
  })), React.createElement("div", {
    className: "msx-tp-tabs",
    "data-msx-tp-tabs": true
  }, tabs.map(([k, name, n]) => React.createElement("button", {
    type: "button",
    key: k,
    className: tab === k ? 'on' : '',
    onClick: () => setTab(k),
    "data-msx-tp-tab": k
  }, name, React.createElement("small", null, n))), onFriend ? React.createElement("button", {
    type: "button",
    className: "fr",
    onClick: onFriend,
    "data-msx-tp-tab": "friend"
  }, "🤝 フレンド", React.createElement("small", null, friendAt != null && friendAt !== idx ? `${friendAt + 1}枠目にいる` : '1体まで')) : null), React.createElement("div", {
    className: "msx-tp-bar"
  }, React.createElement(MsxPickTools, {
    compact: true,
    q: q,
    onQ: setQ,
    sorts: MSX_TP_SORTS,
    sort: sort,
    onSort: setSort,
    rev: rev,
    onRev: setRev,
    count: items.length,
    total: lists[tab].length
  }), React.createElement("label", {
    className: "msx-tp-sel"
  }, React.createElement("select", {
    value: only,
    onChange: e => setOnly(e.target.value),
    "aria-label": "得意な能力で絞る",
    "data-msx-tp-only": true
  }, React.createElement("option", {
    value: "all"
  }, "得意: 全て"), MSX_STATS.map(k => React.createElement("option", {
    key: k,
    value: k
  }, MSX_STAT_ICON[k], MSX_STAT_NAME[k]))))), items.some(x => {
    const mk = markOf(x);
    return mk && mk.c !== 'in';
  }) ? React.createElement("div", {
    className: "msx-tp-note msx-kp",
    "data-msx-tp-marknote": true
  }, "「同じ種類」は編成にもういる種類、", '\u200b', "「育てる種」は育てるモンスターと同じ種類の印です。", '\u200b', "どちらも入れられます") : null, tab !== 'base' && items.some(x => msxTpCardM(x.rec, x.mem, x.species).grade) ? React.createElement("div", {
    className: "msx-tp-note msx-kp",
    "data-msx-tp-ranknote": true
  }, "右上のバッジはランク。", '\u200b', "英字は総合力の大きさ・数字はその中の段(500ごと)で、", '\u200b', "枠の色もランクの色です") : null, tab === 'memo' ? React.createElement("div", {
    className: "msx-tp-note",
    "data-msx-assist-head": true
  }, "メモリアルモンスターは育成には使えません。アシスト効果と得意な能力だけ効きます") : null, React.createElement("div", {
    className: "msx-tp-list",
    "data-msx-tp-list": true
  }, items.length ? React.createElement(MonsucCardGrid, {
    size: "s"
  }, items.map(x => {
    const mk = markOf(x);
    const on = msxTpSame(cand, x.slot);
    const m = x.mem;
    const at = mk && mk.c === 'in' ? otherIdx(x.slot) : -1;
    const pw = msxTpPow(x.rec, m);
    return React.createElement(MonsucMonCard, {
      key: x.key,
      m: msxTpCardM(x.rec, m, x.species),
      size: "s",
      on: on,
      slot: on ? idx + 1 : at >= 0 ? at + 1 : null,
      note: mk && mk.c !== 'in' || msxTpAssistIcons(msxTpAT(), m) ? React.createElement(React.Fragment, null, mk && mk.c !== 'in' ? React.createElement("b", {
        className: "msx-fp-dup"
      }, mk.n) : null, msxTpAssistIcons(msxTpAT(), m)) : null,
      num: (() => {
        const bn = msxTpBonusText(m);
        const pwEl = x.kind !== 'base' && pw != null ? React.createElement("span", {
          className: "msx-tp-pw"
        }, "総合力 ", msxFmt(pw)) : null;
        return bn || pwEl ? React.createElement(React.Fragment, null, bn, pwEl) : '';
      })(),
      attrs: {
        'data-msx-tp-item': x.key,
        ...(x.kind === 'base' ? {
          'data-msx-pick-base': x.species
        } : {})
      },
      onClick: () => setCand(on ? null : x.slot)
    });
  })) : React.createElement("div", {
    className: "msx-tp-none"
  }, tab === 'box' && !raised.length ? 'マスモンボックスはまだ空です。育て終えたモンスターが入ります' : q.trim() ? '検索に当てはまるモンスターがいません' : '当てはまるモンスターがいません')), changed ? React.createElement(MsxTeamDiff, {
    before: members,
    after: changed
  }) : null, React.createElement("div", {
    className: "v-ft msx-tp-ft"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setCand(null),
    disabled: !cand,
    className: cand ? '' : 'off',
    "data-msx-tp-clear": true
  }, "外す"), React.createElement("button", {
    type: "button",
    onClick: () => {
      if (candItem) setLook(candItem);
    },
    disabled: !candItem,
    className: candItem ? '' : 'off',
    "data-msx-tp-detail": candItem ? candItem.key : ''
  }, "効果・詳細"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => onDone(cand),
    "data-msx-tp-ok": true
  }, "決定"))), look ? React.createElement(MsxTpDetail, {
    it: look,
    SUC: SUC,
    onClose: () => setLook(null)
  }) : null);
}
function MsxFriendPick({
  preview,
  fit,
  idx = 5,
  friendAt = null,
  lendList,
  onLoad,
  friend,
  members,
  SUC,
  onPick,
  onOwn,
  onClose
}) {
  const [only, setOnly] = useState('all');
  const [look, setLook] = useState(null);
  const [fq, setFq] = useState('');
  const [fsort, setFsort] = useState('power');
  const [frev, setFrev] = useState(false);
  const curId = friend && friend.friend ? friend.friend.id : null;
  const [cand, setCand] = useState(curId);
  useEffect(() => {
    if (lendList === null && typeof onLoad === 'function') onLoad();
  }, []);
  const AT = msxTpAT();
  const others = members.filter((m, i) => m && !m.friend && i !== idx);
  const rows = lendList && lendList !== 'loading' && lendList.ok ? lendList.rows : [];
  const list0 = rows.map(row => {
    let m = null;
    try {
      m = typeof monsucLendMember === 'function' ? monsucLendMember(row, SUC) : null;
    } catch (e) {
      m = null;
    }
    const mem = m ? (() => {
      try {
        return SUC.memberOf(m, fit);
      } catch (e) {
        return null;
      }
    })() : null;
    const sent = row.lend && Array.isArray(row.lend.assists) ? row.lend.assists.length : 0;
    const dropped = Math.max(0, sent - (m && Array.isArray(m.assists) ? m.assists.length : 0));
    const droppedNames = dropped && row.lend && Array.isArray(row.lend.assists) ? row.lend.assists.map(a => a && msxTpAT() && msxTpAT().BY_ID[a.id] ? msxTpAT().BY_ID[a.id].name : null).filter(Boolean) : [];
    return {
      row,
      m,
      mem,
      dropped,
      droppedNames,
      dup: mem ? msxTpDupOf(mem, others) : []
    };
  }).filter(x => only === 'all' || x.mem && Array.isArray(x.mem.top) && x.mem.top.slice(0, 2).includes(only));
  const listF = fq.trim() ? list0.filter(x => msxMatchQ(fq, x.row.lend && x.row.lend.name || x.m && x.m.name || '', msxMonName(x.m ? x.m.species : x.row.lend && x.row.lend.species))) : list0;
  const fby = {
    power: (a, b) => (b.mem && b.mem.power || -1) - (a.mem && a.mem.power || -1),
    lv: (a, b) => (b.mem && b.mem.lv || -1) - (a.mem && a.mem.lv || -1),
    name: (a, b) => String(a.row.lend && a.row.lend.name || a.m && a.m.name || '').localeCompare(String(b.row.lend && b.row.lend.name || b.m && b.m.name || ''), 'ja')
  }[fsort];
  const list = listF.slice().sort(fby);
  if (frev) list.reverse();
  const candX = cand ? list0.find(x => x.row.friendId === cand) || null : null;
  const changed = preview && cand !== curId && (!cand || candX && candX.m) ? preview(cand ? candX.m : null) : members;
  const asIcons = mem => msxTpAssistIcons(AT, mem);
  const seenOf = row => {
    const t = row.lastSeenAt && typeof friendsLastSeenText === 'function' ? friendsLastSeenText(row.lastSeenAt, Date.now()) : null;
    if (t) return t;
    const d = row.lend && row.lend.updatedAt ? Math.floor(Math.max(0, Date.now() - row.lend.updatedAt) / 86400000) : null;
    return d != null ? `貸し出し更新 ${d === 0 ? '今日' : `${d}日前`}` : '';
  };
  const anyMark = list.some(x => x.dup.length || !x.m);
  return React.createElement("div", {
    className: "msx-ov msx-fade msx-tp-ov",
    "data-msx-friend-pick": true
  }, React.createElement("div", {
    className: "msx-tp"
  }, React.createElement("div", {
    className: "msx-tp-hd"
  }, React.createElement("button", {
    type: "button",
    className: "bk",
    onClick: onClose,
    "data-mh-back": true,
    "data-msx-fp-back": true
  }, "← 戻る"), React.createElement("b", null, idx + 1, "枠目を選ぶ"), React.createElement("small", null, rows.length ? `貸し出し中のフレンド ${rows.length}人` : 'フレンドのモンスター')), React.createElement("div", {
    className: "msx-tp-team",
    "data-msx-tp-team": true
  }, changed.map((mm, i) => React.createElement("div", {
    key: i,
    className: `msx-tp-tm${i === idx ? ' on' : ''}${mm ? '' : ' em'}`
  }, React.createElement(MonsucMonCard, {
    m: mm ? msxTpCardM(null, mm) : null,
    size: "s",
    empty: String(i + 1),
    on: i === idx && !!mm
  }), mm && mm.friend ? React.createElement("b", {
    className: "fr"
  }, "🤝") : null))), React.createElement("div", {
    className: "msx-tp-tabs",
    "data-msx-tp-tabs": true
  }, React.createElement("button", {
    type: "button",
    onClick: onOwn,
    "data-msx-fp-own": true
  }, "自分のモンスター", React.createElement("small", null, "ボックス・ベースモン")), React.createElement("button", {
    type: "button",
    className: "fr on",
    "data-msx-tp-tab": "friend"
  }, "🤝 フレンド", React.createElement("small", null, friendAt != null && friendAt !== idx ? `${friendAt + 1}枠目にいる` : '1体まで'))), lendList && lendList !== 'loading' && lendList.ok ? React.createElement("div", {
    className: "msx-tp-bar"
  }, React.createElement(MsxPickTools, {
    compact: true,
    q: fq,
    onQ: setFq,
    sorts: [['power', '総合力'], ['lv', 'Lv'], ['name', '名前']],
    sort: fsort,
    onSort: setFsort,
    rev: frev,
    onRev: setFrev,
    count: list.length,
    total: rows.length
  }), React.createElement("label", {
    className: "msx-tp-sel"
  }, React.createElement("select", {
    value: only,
    onChange: e => setOnly(e.target.value),
    "aria-label": "得意な能力で絞る",
    "data-msx-fp-only": true
  }, React.createElement("option", {
    value: "all"
  }, "得意: 全て"), MSX_STATS.map(k => React.createElement("option", {
    key: k,
    value: k
  }, MSX_STAT_ICON[k], MSX_STAT_NAME[k]))))) : null, friendAt != null && friendAt !== idx ? React.createElement("div", {
    className: "msx-tp-note",
    "data-msx-fp-move": true
  }, "フレンドは1体まで。選ぶと、", friendAt + 1, "枠目のフレンドがこの枠へ移ります") : null, anyMark ? React.createElement("div", {
    className: "msx-tp-note",
    "data-msx-fp-marknote": true
  }, "「重複」… 1体だけ効く効果が、編成のほかのモンスターと重なっている") : null, React.createElement("div", {
    className: "msx-tp-list",
    "data-msx-fp-list": true
  }, lendList === null || lendList === 'loading' ? React.createElement("div", {
    className: "msx-tp-none"
  }, "探しています…") : !lendList.ok ? React.createElement("div", {
    className: "msx-tp-none"
  }, typeof monsucLendReasonText === 'function' ? monsucLendReasonText(lendList.reason) : '今は借りられません') : !list.length ? React.createElement("div", {
    className: "msx-tp-none"
  }, rows.length ? fq.trim() ? '検索に当てはまるモンスターがいません' : '当てはまるモンスターがいません' : '貸し出しているフレンドはいません') : React.createElement(MonsucCardGrid, {
    size: "s"
  }, list.map(({
    row,
    m,
    mem,
    dup
  }) => {
    const on = cand === row.friendId;
    const sp = m ? m.species : row.lend && row.lend.species;
    const cm = mem ? {
      ...msxTpCardM(null, mem, sp),
      nick: row.lend && row.lend.name || m && m.name || ''
    } : {
      species: sp,
      nick: row.lend && row.lend.name || ''
    };
    return React.createElement(MonsucMonCard, {
      key: row.friendId,
      m: sp ? cm : null,
      size: "s",
      on: on,
      slot: on ? idx + 1 : null,
      lock: m ? null : '編成不可',
      note: m ? React.createElement(React.Fragment, null, dup.length ? React.createElement("b", {
        className: "msx-fp-dup",
        "data-msx-fp-dup": true
      }, "重複") : null, asIcons(mem)) : null,
      num: mem ? msxFmt(mem.power) : '',
      attrs: {
        'data-msx-fp-row': row.friendId
      },
      onClick: m ? () => setCand(on ? null : row.friendId) : null
    });
  }))), preview ? React.createElement(MsxTeamDiff, {
    before: members,
    after: changed
  }) : null, candX ? React.createElement("div", {
    className: "msx-tp-note",
    "data-msx-fp-who": true
  }, candX.row.name || 'フレンド', "さんの", candX.row.lend && candX.row.lend.name || '', seenOf(candX.row) ? `・${seenOf(candX.row)}` : '') : null, React.createElement("div", {
    className: "v-ft msx-tp-ft"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setCand(null),
    disabled: !cand,
    className: cand ? '' : 'off',
    "data-msx-fp-clear": true
  }, "外す"), React.createElement("button", {
    type: "button",
    onClick: () => {
      if (candX && candX.m && candX.mem) setLook(candX);
    },
    disabled: !(candX && candX.m && candX.mem),
    className: candX && candX.m && candX.mem ? '' : 'off',
    "data-msx-fp-detail": candX && candX.m && candX.mem ? candX.row.friendId : ''
  }, "効果・詳細"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => {
      if (!cand) {
        if (curId) onPick(null);else onClose();
        return;
      }
      if (cand === curId) {
        onClose();
        return;
      }
      if (candX && candX.m) onPick(candX.m);
    },
    "data-msx-fp-ok": true
  }, "決定"))), look ? React.createElement(MsxTpDetail, {
    it: {
      kind: 'friend',
      rec: null,
      species: look.m.species,
      mem: look.mem,
      name: look.row.lend && look.row.lend.name || look.m.name,
      friendName: look.row.name || 'フレンド',
      dropped: look.dropped,
      droppedNames: look.droppedNames,
      m: look.m
    },
    SUC: SUC,
    onClose: () => setLook(null)
  }) : null);
}
const msxEfNum = (AT, id, x) => {
  const a = AT.BY_ID[id];
  return a && a.k === 'mul' && a.u === '倍' ? (x - 1) * 100 : x;
};
const msxEfText = (AT, id, x) => {
  const a = AT.BY_ID[id];
  if (!a) return '';
  if (a.k === 'on') return 'あり';
  const n = Math.round(x * 100) / 100;
  const t = AT.valueText(id, 1);
  return /[0-9]/.test(t) ? t.replace(/[0-9]+(\.[0-9]+)?/, String(n)) : `+${n}`;
};
const msxEfSentence = (AT, id, total, n, one) => {
  const a = AT.BY_ID[id];
  if (!a) return '';
  const note = typeof AT.capNote === 'function' ? AT.capNote(id) : '';
  const strip = t => note && t.endsWith(note) ? t.slice(0, t.length - note.length) : t;
  if (one || /\{start\}|\{mv\}/.test(String(a.text || ''))) return strip(AT.describe(id, n));
  const f = v => String(Math.round(v * 100) / 100);
  const vt = a.k === 'cnt' && a.cu === 'Lv' ? `+${f(total)}` : a.k === 'rate' || a.k === 'hard' ? `+${f(total)}%` : a.k === 'rateDown' ? `−${f(total)}%` : a.k ? msxEfText(AT, id, total) : f(total);
  return String(a.text || '').replace('{v}', `\u0001${vt}\u0001`);
};
const msxEfSentenceNode = t => String(t).split('\u0001').map((x, i) => i % 2 ? React.createElement("b", {
  key: i,
  className: "nw"
}, x) : x);
function MsxTeamEffects({
  members,
  onClose
}) {
  const AT = msxTpAT();
  const [view, setView] = useState('eff');
  const [open, setOpen] = useState(null);
  const groups = {};
  members.forEach((m, mi) => (m && Array.isArray(m.assists) ? m.assists : []).forEach(a => {
    const d = AT && AT.BY_ID[a.id];
    if (!d) return;
    (groups[a.id] = groups[a.id] || {
      d,
      rows: []
    }).rows.push({
      mi,
      name: m.name,
      n: AT.fromSaved(a) || a.lv,
      v: msxTpAssistVal(AT, a),
      text: msxTpAssistText(AT, a)
    });
  }));
  const list = Object.keys(groups).map(id => {
    const g = groups[id];
    const one = msxTpOneOnly(AT, id);
    const best = Math.max(...g.rows.map(r => r.v));
    let used = false;
    const rows = g.rows.slice().sort((x, y) => y.v - x.v).map(r => {
      const live = !one || !used && r.v === best && (used = true);
      return {
        ...r,
        live
      };
    });
    const total = one ? msxEfNum(AT, id, best) : rows.reduce((t, r) => t + msxEfNum(AT, id, r.v), 0);
    return {
      id,
      d: g.d,
      one,
      rows,
      total
    };
  }).sort((x, y) => y.rows.length - x.rows.length || String(x.d.name).localeCompare(String(y.d.name), 'ja'));
  const capOf = id => {
    const c = AT && AT.CAP ? AT.CAP[id] : null;
    return c && Number.isFinite(c.v) ? c : null;
  };
  const groupTotal = grp => list.filter(e => {
    const c = capOf(e.id);
    return c && c.group === grp;
  }).reduce((t, e) => t + e.total, 0);
  const face = (mi, dim) => {
    const m = members[mi];
    return React.createElement("span", {
      key: mi,
      className: `msx-ef-fc${dim ? ' dim' : ''}`
    }, React.createElement(MsxMonFace, {
      species: m.species,
      colors: m.colors
    }));
  };
  return React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-team-effects": true,
    role: "dialog",
    "aria-modal": "true",
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-dt msx-ef",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, "編成の効果", React.createElement("small", null, list.length, "種類")), React.createElement("div", {
    className: "msx-ef-tabs",
    role: "tablist"
  }, [['eff', '効果ごと'], ['mon', 'モンスターごと']].map(([k, n]) => React.createElement("button", {
    type: "button",
    key: k,
    role: "tab",
    "aria-selected": view === k,
    className: view === k ? 'on' : '',
    onClick: () => setView(k),
    "data-msx-ef-view": k
  }, n))), React.createElement("div", {
    className: "msx-dt-body"
  }, view === 'eff' ? list.length ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-ef-how"
  }, React.createElement("span", null, "数字は編成の合計(上限まで効く)"), React.createElement("span", null, React.createElement("b", {
    className: "one"
  }, "1体だけ"), " 1番大きい1体の分だけ効く"), React.createElement("span", null, "行を押すと1体ずつの値")), (() => {
    const seenGrp = {};
    return list.map(e => {
      const c = capOf(e.id);
      const grpFirst = !!(c && c.group && !seenGrp[c.group] && (seenGrp[c.group] = true));
      const tot = c && c.group ? groupTotal(c.group) : e.total;
      const pct = c ? Math.min(100, tot / c.v * 100) : null;
      const u = AT.BY_ID[e.id] && AT.BY_ID[e.id].u === '%' ? '%' : '';
      const on = open === e.id;
      return React.createElement("div", {
        key: e.id,
        className: `msx-ef-row${on ? ' on' : ''}${c && c.group ? ' grp' : ''}`
      }, React.createElement("button", {
        type: "button",
        className: "msx-ef-hd",
        onClick: () => setOpen(on ? null : e.id),
        "aria-expanded": on,
        "data-msx-effect": e.id,
        "data-msx-assist-type": e.d.type || ''
      }, React.createElement("span", {
        className: "ic"
      }, cardIconNode(e.d.icon, 18)), React.createElement("span", {
        className: "tx"
      }, React.createElement("b", {
        className: "nm"
      }, e.d.name, e.one ? React.createElement("i", {
        className: "one"
      }, "1体だけ") : null), React.createElement("small", {
        className: "ds",
        "data-msx-effect-desc": true
      }, msxEfSentenceNode(msxEfSentence(AT, e.id, e.total, e.rows[0].n, e.one))), c || !e.one ? React.createElement("small", {
        className: "cap"
      }, c ? c.group ? grpFirst ? React.createElement(React.Fragment, null, React.createElement("span", null, "橙の線の5つを合わせて ", Math.round(tot * 100) / 100, u), React.createElement("span", null, "(上限", c.v, u, ")")) : React.createElement("span", null, "上限は橙の線の行と分け合う") : `上限 ${c.v}${u}` : '何体ぶんでも足し合わせ') : null), React.createElement("span", {
        className: "fcs"
      }, e.rows.slice(0, 4).map(r => face(r.mi, !r.live)), e.rows.length > 4 ? React.createElement("small", null, "+", e.rows.length - 4) : null)), on ? React.createElement("div", {
        className: "msx-ef-ex",
        "data-msx-effect-ex": e.id
      }, (() => {
        const nt = typeof AT.capNote === 'function' ? AT.capNote(e.id) : '';
        return nt ? React.createElement("p", {
          className: "capn"
        }, "上限: ", nt.replace(/^[(（]|[)）]$/g, '')) : null;
      })(), /体力/.test(msxEfSentence(AT, e.id, e.total, e.rows[0].n, e.one)) ? React.createElement("p", {
        className: "capn"
      }, "体力 … トレーニングで減り、休むと戻る(6つの能力のライフとは別)") : null, e.rows.map((r, i) => React.createElement("div", {
        key: i,
        className: `msx-ef-mon${r.live ? '' : ' dim'}`
      }, face(r.mi, !r.live), React.createElement("span", {
        className: "nm"
      }, r.name), React.createElement("span", {
        className: "v"
      }, r.text, r.live ? '' : '(効かない: ほかのモンスターの方が大きい)')))) : null);
    });
  })()) : React.createElement("div", {
    className: "msx-gt-none"
  }, "編成にアシスト効果を持つモンスターがいません。育て終えたモンスターが持っています") : members.map((m, mi) => {
    const own = list.filter(e => e.rows.some(r => r.mi === mi));
    return React.createElement("div", {
      key: mi,
      className: "msx-ef-mrow",
      "data-msx-ef-mon": mi
    }, React.createElement("div", {
      className: "hd"
    }, face(mi, false), React.createElement("b", null, m.name), React.createElement("small", null, m.friend ? 'フレンド' : m.kind === 'base' ? 'ベースモン' : m.assistId ? 'メモモン' : 'マスモン', "・親密度 ", m.bond0, "・タッグ +", m.tag, "%")), React.createElement("div", {
      className: "chips"
    }, own.length ? own.map(e => {
      const r = e.rows.find(x => x.mi === mi);
      const lv = r.live ? null : e.rows.find(x => x.live);
      return React.createElement("span", {
        key: e.id,
        className: r.live ? '' : 'dim',
        "data-msx-ef-chip-off": r.live ? undefined : e.id
      }, cardIconNode(e.d.icon, 13), " ", e.d.name, " ", React.createElement("b", null, r.text), lv ? React.createElement("small", {
        className: "why"
      }, "効かない(大きい方だけ効く)") : null);
    }) : React.createElement("span", {
      className: "none"
    }, "アシスト効果なし(伸びが上がる能力: ", (Array.isArray(m.top) ? m.top.slice(0, 2) : []).map(k => `${MSX_STAT_NAME[k]} +${Math.round(m.bonus && m.bonus[k] || 0)}%`).join('・'), ")")));
  })), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-effects-close": true,
    onClick: onClose
  }, "閉じる")));
}
const MSX_BMF_CSS = `
.msx .v-body>.bmf{position:relative;flex:1 1 150px;min-height:150px;margin:8px 0 0;border-radius:14px;overflow:hidden;border:2px solid #e7d3a8;box-shadow:0 4px 0 #5b4321;background:#3f6b3a}
.msx .bmf>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%}
.msx .bmf .who{position:absolute;object-fit:contain;pointer-events:none;filter:drop-shadow(0 3px 3px #1a2e05aa)}
.msx .bmf .who.c{left:50%;transform:translateX(-50%);bottom:6%;height:62%;max-height:260px;z-index:2}
.msx .bmf .who.l{left:4%;bottom:14%;height:44%;max-height:180px;z-index:1}
.msx .bmf .who.r{right:4%;bottom:14%;height:44%;max-height:180px;z-index:1}
.msx .v-body>.msx-scroll.bmf-list{flex:0 1 auto;margin-top:6px}
.msx .bmf-list .msx-bm-grid{margin-top:4px}
`;
function MsxBaseMons({
  data,
  onClose
}) {
  const SUC = msxSuc.SUC;
  const unlocked = Array.isArray(data.unlocked) ? data.unlocked : [];
  const [sp, setSp] = useState(null);
  const [tpAll, setTpAll] = useState(null);
  useEffect(() => {
    let on = true;
    msxReadTechPick().then(t => {
      if (on) setTpAll(t);
    }).catch(() => {
      if (on) setTpAll(msxNormTechPick(null));
    });
    return () => {
      on = false;
    };
  }, []);
  const picked = data.meta && data.meta.picked || {};
  let detail = null;
  if (sp) {
    const growType = typeof SUC.speciesType === 'function' ? SUC.speciesType(sp) : null;
    const startSt = typeof SUC.initStats === 'function' ? SUC.initStats(sp) : {};
    const preview = msxStartPreview(SUC, sp, growType, null, startSt);
    const apt = typeof msxAptOf === 'function' ? msxAptOf(sp) : ['C', 'C', 'C', 'C', 'C', 'C'];
    const tpSel = typeof SUC.techPickNorm === 'function' ? SUC.techPickNorm(tpAll && tpAll.base ? tpAll.base[sp] : null, sp) : {};
    const onTechPick = async (cell, id) => {
      const next = {
        ...tpSel,
        [cell]: id
      };
      try {
        setTpAll(await msxWriteTechPick('base', sp, next));
      } catch (e) {}
    };
    detail = React.createElement(MsxMonDetail, {
      pick: {
        sel: tpSel,
        locked: () => false,
        onPick: onTechPick
      },
      species: sp,
      name: msxMonName(sp),
      sub: "ベースモン",
      st: startSt,
      apt: apt,
      type: growType,
      grades: preview.grades,
      peak: preview.peak,
      power: preview.power,
      rank: preview.rank,
      onClose: () => setSp(null),
      SUC: SUC
    });
  }
  const mon = mid => typeof msxMonImg === 'function' ? msxMonImg(mid) : '';
  const stand = unlocked.slice().sort((x, y) => (Number(picked[y]) || 0) - (Number(picked[x]) || 0)).slice(0, 3);
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_BMF_CSS), React.createElement(MsxHd, {
    back: "戻る",
    onBack: onClose,
    title: "ベースモン",
    right: `${unlocked.length}体`
  }), React.createElement("div", {
    className: "v-body"
  }, React.createElement("div", {
    className: "bmf",
    "data-msx-basemon-farm": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monsuc_farm.webp",
    alt: ""
  }), stand[1] ? React.createElement("img", {
    className: "who l",
    src: mon(stand[1]),
    alt: ""
  }) : null, stand[2] ? React.createElement("img", {
    className: "who r",
    src: mon(stand[2]),
    alt: ""
  }) : null, stand[0] ? React.createElement("img", {
    className: "who c",
    src: mon(stand[0]),
    alt: ""
  }) : null), React.createElement("div", {
    className: "msx-scroll bmf-list",
    "data-msx-basemon-scroll": true
  }, React.createElement("div", {
    className: "msx-bm-grid",
    "data-msx-basemon-list": true
  }, unlocked.map(id => React.createElement("button", {
    type: "button",
    key: id,
    className: "msx-bm",
    onClick: () => setSp(id),
    "data-msx-basemon": id
  }, React.createElement(MsxMonFace, {
    species: id,
    alt: ""
  }), React.createElement("b", null, msxMonName(id)), picked[id] ? React.createElement("small", null, "育成 ", picked[id], "回") : React.createElement("small", null, "まだ育てていない")))))), detail);
}
