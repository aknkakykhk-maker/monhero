const RHYTHM_BUDDY_STORE = (() => {
  let state = rhythmBuddyNormalize(null);
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  const api = {
    get: () => state,
    load() {
      chain = chain.then(async () => {
        try {
          state = rhythmBuddyNormalize(await storeGet(RHYTHM_BUDDY_KEY, null));
        } catch (_) {}
        loaded = true;
        emit();
      });
      return chain;
    },
    update(fn) {
      let out = null;
      chain = chain.then(async () => {
        if (!loaded) {
          try {
            state = rhythmBuddyNormalize(await storeGet(RHYTHM_BUDDY_KEY, null));
          } catch (_) {}
          loaded = true;
        }
        const next = fn(state);
        if (!next) return;
        out = rhythmBuddyNormalize(next);
        state = out;
        try {
          await storeSet(RHYTHM_BUDDY_KEY, state);
        } catch (_) {}
        emit();
      });
      return chain.then(() => out);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
  return api;
})();
const RHYTHM_BUDDY_LOAD_ID = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const rhythmBuddyCallId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const RHYTHM_BUDDY_REFUND_NOTE = (() => {
  let note = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(note);
    } catch (_) {}
  });
  return {
    get: () => note && Date.now() < note.until ? note : null,
    add(paid, n = 1) {
      if (paid !== 'free' && paid !== 'ticket') return;
      const live = note && Date.now() < note.until ? note : {
        free: 0,
        tickets: 0
      };
      note = {
        free: live.free + (paid === 'free' ? n : 0),
        tickets: live.tickets + (paid === 'ticket' ? n : 0),
        until: Date.now() + 6000
      };
      emit();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
const useRhythmBuddyRefundNote = () => {
  const [note, setNote] = React.useState(() => RHYTHM_BUDDY_REFUND_NOTE.get());
  React.useEffect(() => RHYTHM_BUDDY_REFUND_NOTE.subscribe(setNote), []);
  React.useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(RHYTHM_BUDDY_REFUND_NOTE.get()), Math.max(0, note.until - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [note]);
  return note ? rhythmBuddyRefundText(note.free, note.tickets) : '';
};
const rhythmBuddySettle = async (callId, how, refundTicket) => {
  if (!callId) return '';
  let r = null;
  await RHYTHM_BUDDY_STORE.update(st => {
    r = rhythmBuddySettleCall(st, callId, how, rhythmBuddyDayKey(Date.now()));
    return r ? r.next : null;
  });
  if (!r || !r.refund) return '';
  if (r.refund === 'ticket') {
    if (!refundTicket) return '';
    try {
      await refundTicket();
    } catch (_) {
      return '';
    }
  }
  return r.refund;
};
let rhythmBuddyLeftoversDone = false;
const rhythmBuddySettleLeftoversOnce = async refundTicket => {
  if (rhythmBuddyLeftoversDone) return;
  rhythmBuddyLeftoversDone = true;
  let r = null;
  await RHYTHM_BUDDY_STORE.update(st => {
    r = rhythmBuddySettleLeftovers(st, RHYTHM_BUDDY_LOAD_ID, rhythmBuddyDayKey(Date.now()));
    return r ? r.next : null;
  });
  if (!r) return;
  let tickets = 0;
  for (let i = 0; i < r.tickets; i += 1) {
    if (!refundTicket) break;
    try {
      await refundTicket();
      tickets += 1;
    } catch (_) {
      break;
    }
  }
  if (r.free) RHYTHM_BUDDY_REFUND_NOTE.add('free', r.free);
  if (tickets) RHYTHM_BUDDY_REFUND_NOTE.add('ticket', tickets);
};
const useRhythmBuddyState = () => {
  const [state, setState] = React.useState(() => RHYTHM_BUDDY_STORE.get());
  React.useEffect(() => {
    const off = RHYTHM_BUDDY_STORE.subscribe(setState);
    void RHYTHM_BUDDY_STORE.load();
    return off;
  }, []);
  return state;
};
const useRhythmBuddyDayKey = () => {
  const [day, setDay] = React.useState(() => rhythmBuddyDayKey(Date.now()));
  React.useEffect(() => {
    const timer = setInterval(() => setDay(rhythmBuddyDayKey(Date.now())), 60000);
    return () => clearInterval(timer);
  }, []);
  return day;
};
const rhythmBuddyLeanOf = baseId => {
  const all = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? Object.values(ALL_PLAYER_MONSTERS) : [];
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[baseId] : null;
  return rhythmBuddySpeciesLean(base, all);
};
const rhythmBuddyBornOf = (masuId, baseId, mon) => {
  const m = mon ? rhythmBuddyNormalizeMon(mon) : null;
  if (m && m.born) return m.born;
  const all = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? Object.values(ALL_PLAYER_MONSTERS) : [];
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[baseId] : null;
  return rhythmBuddyBornTrait(masuId, base, all);
};
const rhythmBuddyMasuName = masu => {
  const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  return String(masu && masu.name || base && base.name || 'マスモン').slice(0, 12);
};
const rhythmBuddyTalkRecent = new Map();
const rhythmSoloPartnerLine = ({
  masu,
  song,
  diffId,
  score = 0,
  fullCombo = false,
  cleared = true,
  who = ''
}) => {
  if (!masu || masu.id == null || !who) return '';
  try {
    const brain = rhythmBuddyMakeBrain(song ? [song] : []);
    const base = {
      masuId: String(masu.id),
      baseId: masu.baseId || null,
      songId: song?.songId || '',
      score,
      diffId,
      who
    };
    let text = cleared === false ? brain.talk({
      ...base,
      kind: 'hLow'
    }) : brain.talk({
      ...base,
      kind: 'reactResult',
      fc: fullCombo ? 1 : 0,
      quit: false,
      missRate: 0
    });
    if (!text && cleared !== false) text = brain.talk({
      ...base,
      kind: 'hMid'
    });
    return typeof text === 'string' ? text : '';
  } catch (e) {
    return '';
  }
};
const rhythmBuddyMakeBrain = songs => ({
  play({
    songId,
    diffId,
    masuId,
    humans = 1
  }) {
    const song = (songs || []).find(x => x.songId === songId);
    const chart = song && song.difficulties ? song.difficulties[diffId] : null;
    const totalNotes = chart ? Number(chart.totalNotes) > 0 ? Number(chart.totalNotes) : Array.isArray(chart.notes) ? chart.notes.length : 300 : 300;
    const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === diffId);
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const mood = rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon);
    return rhythmBuddyPlay({
      mon,
      songId,
      diffId,
      totalNotes,
      maxScore: diffDef ? diffDef.maxScore : 1000000,
      durationMs: chart && Number(chart.durationMs) || (song ? Number(song.playDurationMs) || 0 : 0),
      mood,
      rand: Math.random,
      chartLevel: chart ? typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart.level) || 0 : 0,
      humans,
      nowMs: Date.now()
    });
  },
  talk({
    masuId,
    baseId = null,
    kind,
    songId = '',
    score = 0,
    diffId = '',
    mvp = false,
    me = '',
    who = '',
    mate = '',
    fc = 0,
    quit = false,
    missRate = 0,
    topicKind = '',
    topicSongId = ''
  }) {
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const norm = rhythmBuddyNormalizeMon(mon);
    const mood = rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon);
    let scene = kind;
    if (kind === 'result') {
      const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === diffId);
      const ratio = Number(score) / (diffDef && diffDef.maxScore || 1000000);
      scene = mvp ? 'mvp' : ratio >= 0.9 ? 'high' : ratio >= 0.7 ? 'mid' : 'low';
    }
    if (kind === 'reactResult') {
      const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === diffId);
      const ratio = Number(score) / (diffDef && diffDef.maxScore || 1000000);
      scene = quit ? 'hQuit' : Number(fc) > 0 ? 'hFull' : mvp ? 'hMvp' : ratio >= 0.9 ? 'hHigh' : ratio < 0.6 ? Number(missRate) >= 0.15 && Math.random() < 0.5 ? 'hMiss' : 'hLow' : '';
      if (!scene) return '';
    }
    if (kind === 'join' && Math.random() < 0.35) {
      const hour = new Date().getHours();
      scene = hour >= 5 && hour < 11 ? 'timeMorning' : hour >= 11 && hour < 17 ? 'timeNoon' : hour >= 17 && hour < 22 ? 'timeEvening' : 'timeNight';
    }
    if ((kind === 'join' || kind === 'replyHello') && norm.lives >= 5 && Math.random() < 0.4) scene = kind === 'join' ? 'bondJoin' : 'bondHello';
    const nameOf = id => {
      const song = id ? (songs || []).find(x => x.songId === id) : null;
      if (!song) return '';
      const full = rhythmSongFullName(song);
      return full.length <= 14 ? full : String(song.displayName || full);
    };
    const top = rhythmBuddyTopSongs(mon, 1)[0];
    const lastScore = norm.recent[0] ? norm.recent[0].score : 0;
    const traitDef = norm.trait ? rhythmBuddyTraitOf(norm.trait) : null;
    const vars = {
      song: nameOf(songId),
      fav: top ? nameOf(top.songId) : '',
      me: String(me || '').slice(0, 12),
      who: String(who || '').slice(0, 12),
      mate: String(mate || '').slice(0, 12),
      lv: String(rhythmBuddyLevelInfo(norm.exp).level),
      mood: mood && mood.label ? mood.label : '',
      trait: traitDef ? traitDef.label : '',
      sprout: (() => {
        const sp = norm.trait ? null : rhythmBuddyTraitOf(rhythmBuddyTraitSprout(norm, rhythmBuddyBornOf(masuId, baseId, mon)));
        return sp ? sp.label : '';
      })(),
      plays: norm.lives > 0 ? String(norm.lives) : '',
      days: norm.streakDays > 0 ? String(norm.streakDays) : '',
      topic: topicSongId ? nameOf(topicSongId) : RHYTHM_BUDDY_CONVO_TOPIC[topicKind] || '',
      score: lastScore > 0 ? `${Math.round(lastScore / 10000)}万点` : ''
    };
    const key = String(masuId);
    const recent = rhythmBuddyTalkRecent.get(key) || [];
    const persona = rhythmBuddyPersona(masuId, norm.trait, baseId);
    const favs = rhythmBuddyPersonaSongs(norm);
    Object.assign(vars, {
      self: persona.self,
      female: persona.gender === 'female',
      call: persona.call.call || '',
      food: persona.food,
      hobby: persona.hobby,
      like: favs.like ? nameOf(favs.like) : '',
      dislike: favs.dislike ? nameOf(favs.dislike) : '',
      hg: persona.habit.good,
      hb: persona.habit.bad,
      ht: persona.habit.talk
    });
    vars.hon = typeof persona.call.suf === 'string' ? persona.call.suf : rhythmBuddyHonorific(norm.trait);
    const calm = !(mood && mood.id === 'awful');
    const base = scene;
    const r = Math.random();
    if ((kind === 'join' || kind === 'idle') && rhythmBuddyIsBirthday(persona, Date.now()) && r < 0.6) scene = 'pBday';else if (calm && scene === kind && kind === 'join' && r < 0.3) scene = 'pJoin';else if (calm && kind === 'idle' && r < 0.45) scene = ['pFood', 'pHobby', 'pHabit'][Math.floor(r / 0.15)] || 'pFood';else if (calm && kind === 'pick' && songId && songId === favs.like && r < 0.5) scene = 'pLike';else if (calm && kind === 'song' && songId && songId === favs.dislike && r < 0.6) scene = 'pSongDis';else if (calm && scene === 'low' && songId && songId === favs.dislike && r < 0.6) scene = 'pDislike';else if (calm && scene === 'low' && r < 0.3) scene = 'pLow';else if (calm && scene === 'high' && r < 0.3) scene = 'pHigh';
    const pickArgs = {
      trait: norm.trait,
      moodId: mood && mood.id ? mood.id : 'normal',
      vars,
      recent,
      rand: Math.random
    };
    let text = rhythmBuddyTalkPick({
      kind: scene,
      ...pickArgs
    });
    if (!text && scene !== base) text = rhythmBuddyTalkPick({
      kind: base,
      ...pickArgs
    });
    let quirked = false;
    if (text && calm && Math.random() < 0.33) {
      const q = rhythmBuddyApplyQuirk(text, persona.quirk, RHYTHM_BUDDY_TALK_MAX);
      quirked = q !== text;
      text = q;
    }
    const callName = vars.call || `${vars.who}${vars.hon}`;
    if (text && vars.who && !(quirked && persona.quirk.pre) && RHYTHM_BUDDY_CONVO_CALLABLE.indexOf(scene) >= 0 && text.indexOf(vars.who) < 0 && text.indexOf(callName) < 0 && Math.random() < 0.3) {
      const call = `${callName}、`;
      if ((call + text).length <= RHYTHM_BUDDY_TALK_MAX) text = call + text;
    }
    const style = RHYTHM_BUDDY_TRAIT_STYLE[norm.trait];
    if (text && style && style.emoji.length && Math.random() < 0.25 && (text + '😆').length <= RHYTHM_BUDDY_TALK_MAX) text += style.emoji[Math.floor(Math.random() * style.emoji.length)];
    if (text) rhythmBuddyTalkRecent.set(key, [text, ...recent].slice(0, 8));
    return text;
  },
  style(masuId) {
    const norm = rhythmBuddyNormalizeMon(RHYTHM_BUDDY_STORE.get().mons[masuId]);
    const st = RHYTHM_BUDDY_TRAIT_STYLE[norm.trait];
    return st ? {
      ask: st.ask,
      starter: st.starter
    } : {
      ask: 0.6,
      starter: [1, 1, 1]
    };
  },
  pair(masuIdA, masuIdB) {
    const mons = RHYTHM_BUDDY_STORE.get().mons;
    const a = rhythmBuddyNormalizeMon(mons[masuIdA]).trait;
    const b = rhythmBuddyNormalizeMon(mons[masuIdB]).trait;
    return a && b ? rhythmBuddyPairKind(a, b) : 'banter';
  },
  understand({
    text,
    names = [],
    awaiting = ''
  }) {
    const list = [];
    (songs || []).forEach(song => {
      if (!song || !song.songId) return;
      if (song.displayName) list.push({
        id: song.songId,
        name: String(song.displayName)
      });
      const full = rhythmSongFullName(song);
      if (full && full !== song.displayName) list.push({
        id: song.songId,
        name: full
      });
    });
    const parsed = rhythmBuddyConvoParse({
      text,
      names,
      songs: list,
      awaiting
    });
    return {
      ...parsed,
      songId: parsed.song ? parsed.song.id : ''
    };
  },
  pick(catalog, masuId) {
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const info = id => {
      const song = (songs || []).find(x => x.songId === id);
      const levels = song && song.difficulties ? Object.values(song.difficulties).map(d => Number(d && d.level) || 0) : [];
      return {
        level: levels.length ? Math.max(...levels) : 0,
        durationMs: song ? Number(song.playDurationMs) || 0 : 0
      };
    };
    return rhythmBuddyChooseSong(mon, catalog, {
      mood: rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon),
      info
    });
  }
});
function RhythmBuddyFace({
  masu,
  sizeClass = 'h-10 w-10'
}) {
  const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  const src = masuDisplayImageUrl(base);
  return React.createElement("span", {
    className: `relative block shrink-0 overflow-hidden rounded-full border-2 border-lime-300/70 bg-slate-800 ${sizeClass}`
  }, src ? React.createElement(DyedMonsterImage, {
    baseId: masu.baseId,
    src: src,
    alt: "",
    masuColors: getMasuColors(masu),
    draggable: false,
    className: "h-full w-full object-contain p-0.5"
  }) : React.createElement("span", {
    "aria-hidden": "true",
    className: "flex h-full w-full items-center justify-center text-lg"
  }, "🎵"));
}
const RHYTHM_BUDDY_MOOD_FACE_COLORS = Object.freeze({
  great: ['#fbcfe8', '#ec4899'],
  good: ['#fca5a5', '#dc2626'],
  normal: ['#fde68a', '#f59e0b'],
  bad: ['#bae6fd', '#3b82f6'],
  awful: ['#ddd6fe', '#7c3aed']
});
function RhythmBuddyMoodFace({
  moodId,
  size = 24
}) {
  const [light, dark] = RHYTHM_BUDDY_MOOD_FACE_COLORS[moodId] || RHYTHM_BUDDY_MOOD_FACE_COLORS.normal;
  const gid = `mh-mood-${moodId}`;
  const ink = '#1f2937';
  const sad = moodId === 'bad' || moodId === 'awful';
  return React.createElement("svg", {
    "data-rhythm-buddy-mood-face": moodId,
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    "aria-hidden": "true",
    className: "inline-block shrink-0 align-middle"
  }, React.createElement("defs", null, React.createElement("radialGradient", {
    id: gid,
    cx: "35%",
    cy: "30%",
    r: "75%"
  }, React.createElement("stop", {
    offset: "0%",
    stopColor: light
  }), React.createElement("stop", {
    offset: "100%",
    stopColor: dark
  }))), React.createElement("circle", {
    cx: "20",
    cy: "20",
    r: "18.5",
    fill: `url(#${gid})`
  }), React.createElement("ellipse", {
    cx: "14",
    cy: "11",
    rx: "6",
    ry: "3.2",
    fill: "#ffffff",
    opacity: "0.35"
  }), sad ? React.createElement(React.Fragment, null, React.createElement("path", {
    d: "M10 15 L16 13",
    stroke: ink,
    strokeWidth: "2.2",
    strokeLinecap: "round"
  }), React.createElement("path", {
    d: "M30 15 L24 13",
    stroke: ink,
    strokeWidth: "2.2",
    strokeLinecap: "round"
  })) : React.createElement(React.Fragment, null, React.createElement("rect", {
    x: "13",
    y: "11",
    width: "2.6",
    height: "7",
    rx: "1.3",
    fill: ink
  }), React.createElement("rect", {
    x: "24.4",
    y: "11",
    width: "2.6",
    height: "7",
    rx: "1.3",
    fill: ink
  })), moodId === 'great' && React.createElement(React.Fragment, null, React.createElement("path", {
    d: "M11 22 Q20 36 29 22 Z",
    fill: ink
  }), React.createElement("rect", {
    x: "16",
    y: "22.5",
    width: "8",
    height: "2.6",
    rx: "1",
    fill: "#ffffff"
  }), React.createElement("rect", {
    x: "18.8",
    y: "27",
    width: "2.4",
    height: "4",
    rx: "1.2",
    fill: "#f97316"
  })), moodId === 'good' && React.createElement("path", {
    d: "M11 23 Q20 32 29 23",
    fill: "none",
    stroke: ink,
    strokeWidth: "2.6",
    strokeLinecap: "round"
  }), moodId === 'normal' && React.createElement("path", {
    d: "M13 26 L27 26",
    stroke: ink,
    strokeWidth: "2.6",
    strokeLinecap: "round"
  }), moodId === 'bad' && React.createElement("path", {
    d: "M13 29 Q20 22 27 29",
    fill: "none",
    stroke: ink,
    strokeWidth: "2.6",
    strokeLinecap: "round"
  }), moodId === 'awful' && React.createElement("ellipse", {
    cx: "20",
    cy: "28",
    rx: "5",
    ry: "4",
    fill: ink
  }));
}
function RhythmBuddyStars({
  stars
}) {
  return React.createElement("span", {
    "aria-label": `得意度${stars}`,
    className: "shrink-0 text-[11px] leading-none tracking-tight text-amber-300"
  }, '★'.repeat(stars), React.createElement("span", {
    className: "text-slate-600"
  }, '★'.repeat(Math.max(0, 5 - stars))));
}
function RhythmBuddyAllowance({
  freeLeft,
  tickets,
  className = '',
  compact = false
}) {
  return React.createElement("p", {
    "data-rhythm-buddy-allowance": true,
    className: `font-black ${compact ? 'text-[10px] leading-none' : 'text-[11px] leading-snug'} ${className}`
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "今日の無料 ", React.createElement("b", {
    className: freeLeft > 0 ? 'text-lime-300' : 'text-slate-400'
  }, "あと", freeLeft, "回")), React.createElement("span", {
    className: "mx-1 text-slate-500"
  }, "/"), React.createElement("span", {
    className: "whitespace-nowrap"
  }, "セッション券 ", React.createElement("b", {
    className: "text-amber-200"
  }, tickets, "枚")));
}
const rhythmBuddyDiffShort = Object.freeze({
  EASY: 'EASY',
  NORMAL: 'NORMAL',
  HARD: 'HARD',
  EXPERT: 'EXPERT',
  MASTER: 'MASTER',
  HELL: 'HELL'
});
function RhythmBuddyScoreChart({
  recent,
  songName
}) {
  const list = (Array.isArray(recent) ? recent : []).slice().reverse();
  const [sel, setSel] = React.useState(-1);
  const [table, setTable] = React.useState(false);
  if (list.length === 0) return React.createElement("p", {
    className: "text-[11px] font-bold text-slate-500"
  }, "まだ記録がありません。一緒にライブをすると、ここにスコアが並びます");
  const pct = x => Math.round(x.score / x.max * 1000) / 10;
  const vals = list.map(pct);
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 5) / 10) * 10);
  const W = 300;
  const H = 120;
  const L = 30;
  const R = 8;
  const T = 8;
  const B = 18;
  const xAt = i => list.length === 1 ? L + (W - L - R) / 2 : L + (W - L - R) * i / (list.length - 1);
  const yAt = v => T + (H - T - B) * (1 - (v - lo) / Math.max(1, 100 - lo));
  const grid = [];
  for (let v = lo; v <= 100; v += lo >= 60 ? 10 : 20) grid.push(v);
  const pts = list.map((x, i) => `${xAt(i).toFixed(1)},${yAt(vals[i]).toFixed(1)}`).join(' ');
  const picked = sel >= 0 && sel < list.length ? list[sel] : list[list.length - 1];
  const pickedIndex = sel >= 0 && sel < list.length ? sel : list.length - 1;
  return React.createElement("div", {
    "data-rhythm-buddy-chart": true
  }, React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    className: "block h-auto w-full",
    role: "img",
    "aria-label": `最近${list.length}回のスコア。いちばん新しい回は満点の${vals[vals.length - 1]}%`
  }, grid.map(v => React.createElement("g", {
    key: v
  }, React.createElement("line", {
    x1: L,
    x2: W - R,
    y1: yAt(v),
    y2: yAt(v),
    stroke: "rgba(148,163,184,.18)",
    strokeWidth: "1"
  }), React.createElement("text", {
    x: L - 4,
    y: yAt(v) + 3,
    textAnchor: "end",
    fontSize: "9",
    fontWeight: "700",
    fill: "rgb(148,163,184)"
  }, v, "%"))), React.createElement("text", {
    x: L,
    y: H - 4,
    fontSize: "9",
    fontWeight: "700",
    fill: "rgb(148,163,184)"
  }, "古い"), React.createElement("text", {
    x: W - R,
    y: H - 4,
    textAnchor: "end",
    fontSize: "9",
    fontWeight: "700",
    fill: "rgb(148,163,184)"
  }, "新しい"), list.length > 1 && React.createElement("polyline", {
    points: pts,
    fill: "none",
    stroke: "rgb(163,230,53)",
    strokeWidth: "2",
    strokeLinejoin: "round",
    strokeLinecap: "round"
  }), list.map((x, i) => React.createElement("g", {
    key: i,
    onClick: () => setSel(i),
    style: {
      cursor: 'pointer'
    }
  }, React.createElement("circle", {
    cx: xAt(i),
    cy: yAt(vals[i]),
    r: "11",
    fill: "transparent"
  }), React.createElement("circle", {
    cx: xAt(i),
    cy: yAt(vals[i]),
    r: i === pickedIndex ? 5 : 4,
    fill: i === pickedIndex ? 'rgb(253,224,71)' : 'rgb(163,230,53)',
    stroke: "rgb(15,23,42)",
    strokeWidth: "2"
  })))), React.createElement("p", {
    "data-rhythm-buddy-chart-pick": true,
    className: "mt-1 text-[11px] font-black leading-snug text-slate-200"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, list.length - pickedIndex === 1 ? '1番新しい回' : `${list.length - pickedIndex}回前`, ": "), songName(picked.songId), " ", picked.diffId ? rhythmBuddyDiffShort[picked.diffId] : '', " ", React.createElement("b", {
    className: "text-lime-200"
  }, picked.score.toLocaleString(), "点"), React.createElement("span", {
    className: "text-slate-400"
  }, "(満点の", pct(picked), "%)")), React.createElement("button", {
    type: "button",
    onClick: () => setTable(v => !v),
    className: "mt-1 min-h-[36px] rounded-lg bg-slate-800 px-2 text-[10px] font-black text-slate-200"
  }, table ? '数字の一覧を閉じる' : '数字の一覧で見る'), table && React.createElement("ol", {
    "data-rhythm-buddy-chart-table": true,
    className: "mt-1 space-y-0.5"
  }, list.slice().reverse().map((x, i) => React.createElement("li", {
    key: i,
    className: "flex items-center gap-2 text-[10px] font-bold"
  }, React.createElement("span", {
    className: "w-12 shrink-0 text-slate-500"
  }, i === 0 ? '最新' : `${i + 1}回前`), React.createElement("span", {
    className: "min-w-0 flex-1 truncate"
  }, songName(x.songId)), React.createElement("span", {
    className: "shrink-0 text-slate-400"
  }, x.diffId), React.createElement("span", {
    className: "w-[4.8rem] shrink-0 text-right tabular-nums"
  }, x.score.toLocaleString())))));
}
const rhythmBuddyCallText = (call, name) => {
  if (!call) return '';
  if (call.call) return call.call;
  const n = String(name || '').trim();
  return n && typeof call.suf === 'string' ? `${n}${call.suf}` : call.label;
};
function RhythmBuddyDetail({
  masu,
  mon,
  dayKey,
  songName,
  onBack,
  ownerName = '',
  seeds = 0,
  onUseSeed = null
}) {
  const m = rhythmBuddyNormalizeMon(mon);
  const info = rhythmBuddyLevelInfo(m.exp);
  const mood = rhythmBuddyMood(masu.id, dayKey, m);
  const trait = rhythmBuddyTraitOf(m.trait);
  const bornId = rhythmBuddyBornOf(masu.id, masu.baseId, m);
  const lean = rhythmBuddyTraitOf(bornId);
  const sprout = rhythmBuddyTraitOf(rhythmBuddyTraitSprout(m, bornId));
  const [seedOpen, setSeedOpen] = React.useState(false);
  const [seedPick, setSeedPick] = React.useState('');
  const [seedBusy, setSeedBusy] = React.useState(false);
  const comfort = rhythmBuddyComfortLevelOf(m);
  const [allSongs, setAllSongs] = React.useState(false);
  const [traitsOpen, setTraitsOpen] = React.useState(false);
  const songs = rhythmBuddyTopSongs(m, allSongs ? RHYTHM_BUDDY_SONG_KEEP : 5);
  const songCount = Object.keys(m.songs).length;
  const persona = rhythmBuddyPersona(masu.id, m.trait, masu.baseId);
  const favs = rhythmBuddyPersonaSongs(m);
  const bdayToday = rhythmBuddyIsBirthday(persona, Date.now());
  const profile = [...(persona.gender === 'female' ? [['gender', '性別', '女の子']] : []), ['self', '一人称', persona.self], ['call', '呼び方', rhythmBuddyCallText(persona.call, ownerName)], ['quirk', '口ぐせ', persona.quirk.label], ['food', '好物', persona.food], ['hobby', '趣味', persona.hobby], ['birthday', '誕生日', `${persona.birthday.month}月${persona.birthday.day}日`], ['habit', '叩き方のくせ', persona.habit.label], ['like', '好きな曲', favs.like ? songName(favs.like) : 'まだない'], ['dislike', '苦手な曲', favs.dislike ? songName(favs.dislike) : 'まだない']];
  return React.createElement("div", {
    "data-rhythm-buddy-detail": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "flex items-center gap-3 rounded-2xl border border-lime-300/30 bg-slate-950/70 p-3"
  }, React.createElement(RhythmBuddyFace, {
    masu: masu,
    sizeClass: "h-16 w-16"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-base font-black"
  }, rhythmBuddyMasuName(masu)), React.createElement("small", {
    className: "block text-[12px] font-black text-lime-200"
  }, "ビートLv.", info.level, info.level >= RHYTHM_BUDDY_LEVEL_MAX ? '(最大)' : ''), info.need > 0 && React.createElement("span", {
    className: "mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("span", {
    className: "block h-full rounded-full bg-lime-400",
    style: {
      width: `${Math.round(info.into / info.need * 100)}%`
    }
  })), React.createElement("small", {
    className: "mt-0.5 block text-[10px] font-bold text-slate-400"
  }, "一緒に遊んだライブ ", m.lives, "回"))), React.createElement("section", {
    "data-rhythm-buddy-comfort": true,
    className: "rounded-xl border border-cyan-300/30 bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-slate-400"
  }, "叩ける譜面の目安"), React.createElement("p", {
    className: "text-sm font-black text-cyan-100"
  }, "譜面Lv.", comfort, "まで 無理なく叩けます"), React.createElement("small", {
    className: "block text-[9px] font-bold leading-snug text-slate-400"
  }, "よく一緒に遊んだ曲は、Lv.", comfort + 5, "くらいまで届きます。それより上の譜面ほど、スコアが落ちます")), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("section", {
    className: "rounded-xl bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-slate-400"
  }, "今日の調子"), React.createElement("p", {
    "data-rhythm-buddy-mood": mood.id,
    className: "flex items-center gap-1 text-sm font-black"
  }, React.createElement(RhythmBuddyMoodFace, {
    moodId: mood.id,
    size: 22
  }), mood.label), React.createElement("small", {
    className: "block text-[9px] font-bold leading-snug text-slate-500"
  }, "朝4:00に変わります。育つ早さは経験値×", rhythmBuddyMoodExpScale(mood.id, m.trait))), React.createElement("section", {
    className: "rounded-xl bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-slate-400"
  }, "性格"), trait ? React.createElement(React.Fragment, null, React.createElement("p", {
    "data-rhythm-buddy-trait": trait.id,
    className: "text-sm font-black text-amber-200"
  }, trait.label, m.traitLock && React.createElement("span", {
    "data-rhythm-buddy-trait-locked": true,
    className: "ml-1 text-[10px] text-lime-200"
  }, "🌱たねで選んだ")), React.createElement("small", {
    className: "block text-[9px] font-bold leading-snug text-slate-400"
  }, trait.note)) : sprout ? React.createElement(React.Fragment, null, React.createElement("p", {
    "data-rhythm-buddy-sprout": sprout.id,
    className: "text-sm font-black text-lime-200"
  }, "🌱 ", sprout.label, "っぽい?"), React.createElement("small", {
    className: "block break-keep text-[9px] font-bold leading-snug text-slate-500"
  }, "性格の芽です。ビートLv.", RHYTHM_BUDDY_TRAIT_LEVEL, "で決まるまで、遊び方で入れかわります")) : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-sm font-black text-slate-400"
  }, "まだ見えない"), React.createElement("small", {
    className: "block break-keep text-[9px] font-bold leading-snug text-slate-500"
  }, "ビートLv.", RHYTHM_BUDDY_SPROUT_LEVEL, "で芽が出て、Lv.", RHYTHM_BUDDY_TRAIT_LEVEL, "で決まります。", lean ? `生まれつき${lean.label}になりやすいモンスターです` : '')))), React.createElement("section", {
    "data-rhythm-buddy-profile": true,
    className: "rounded-xl border border-pink-300/30 bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-slate-400"
  }, "プロフィール"), bdayToday && React.createElement("p", {
    "data-rhythm-buddy-birthday-today": true,
    className: "mt-1 rounded-lg bg-pink-900/50 px-2 py-1 text-[12px] font-black text-pink-100"
  }, "🎂 今日は", rhythmBuddyMasuName(masu), "の誕生日です!"), React.createElement("dl", {
    className: "mt-1 grid grid-cols-2 gap-x-2 gap-y-1"
  }, profile.map(([id, label, value]) => React.createElement("div", {
    key: id,
    "data-rhythm-buddy-profile-item": id,
    className: `min-w-0 ${id === 'like' || id === 'dislike' || id === 'habit' ? 'col-span-2' : ''}`
  }, React.createElement("dt", {
    className: "text-[9px] font-black text-slate-500"
  }, label), React.createElement("dd", {
    className: `truncate text-[12px] font-black ${value === 'まだない' ? 'text-slate-500' : 'text-pink-100'}`
  }, value)))), React.createElement("small", {
    className: "mt-1 block break-keep text-[9px] font-bold leading-snug text-slate-500"
  }, "話し方や好みは1体ずつ違います。", m.trait ? '' : `性格が決まると、一人称・呼び方・口ぐせが性格に合ったものへ変わることがあります。`, "叩き方のくせは話すことだけで、スコアには関係しません。好きな曲・苦手な曲は一緒に遊ぶと決まります")), React.createElement("button", {
    "data-rhythm-buddy-traits-toggle": true,
    type: "button",
    onClick: () => setTraitsOpen(v => !v),
    className: "min-h-[36px] w-full rounded-lg bg-slate-800 text-[11px] font-black text-slate-200"
  }, traitsOpen ? '性格の一覧を閉じる' : `性格の一覧を見る(${RHYTHM_BUDDY_TRAITS.length}つ)`), onUseSeed && React.createElement("section", {
    "data-rhythm-buddy-seed": true,
    className: "rounded-xl border border-lime-300/30 bg-slate-950/60 p-2"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("small", {
    className: "text-[11px] font-black text-lime-100"
  }, "🌱 性格の種 ", React.createElement("b", {
    "data-rhythm-buddy-seed-count": true,
    className: "text-amber-200"
  }, seeds, "個")), React.createElement("button", {
    "data-rhythm-buddy-seed-open": true,
    type: "button",
    disabled: seeds <= 0,
    onClick: () => {
      setSeedOpen(v => !v);
      setSeedPick('');
    },
    className: `min-h-[34px] rounded-lg px-3 text-[11px] font-black ${seeds > 0 ? 'bg-lime-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`
  }, seedOpen ? 'キャンセル' : '性格を選び直す')), React.createElement("small", {
    className: "mt-0.5 block break-keep text-[9px] font-bold leading-snug text-slate-400"
  }, "1個使うと、性格を全部の中から選び直せます。選んだ性格は遊び方では変わりません(もう1度たねを使えば変えられます)"), seedOpen && React.createElement("div", {
    className: "mt-1 space-y-1"
  }, React.createElement("ul", {
    "data-rhythm-buddy-seed-list": true,
    className: "grid grid-cols-2 gap-1"
  }, RHYTHM_BUDDY_TRAITS.map(t => React.createElement("li", {
    key: t.id
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-buddy-seed-pick": t.id,
    disabled: trait && trait.id === t.id && m.traitLock,
    onClick: () => setSeedPick(t.id),
    className: `min-h-[34px] w-full rounded-lg px-1 text-[11px] font-black ${seedPick === t.id ? 'bg-amber-300 text-slate-950' : trait && trait.id === t.id ? 'bg-slate-800 text-slate-500' : 'bg-slate-800 text-amber-100'}`
  }, t.label)))), seedPick && React.createElement("button", {
    "data-rhythm-buddy-seed-use": true,
    type: "button",
    disabled: seedBusy,
    onClick: async () => {
      setSeedBusy(true);
      try {
        if (await onUseSeed(masu.id, seedPick)) {
          setSeedOpen(false);
          setSeedPick('');
        }
      } finally {
        setSeedBusy(false);
      }
    },
    className: "min-h-[38px] w-full rounded-lg bg-lime-400 text-[12px] font-black text-slate-950"
  }, "たねを1個使って「", (rhythmBuddyTraitOf(seedPick) || {}).label, "」にする"))), traitsOpen && React.createElement("ul", {
    "data-rhythm-buddy-traits": true,
    className: "space-y-1 rounded-xl bg-slate-950/60 p-2"
  }, RHYTHM_BUDDY_TRAITS.map(t => React.createElement("li", {
    key: t.id,
    className: `rounded-lg px-2 py-1 ${trait && trait.id === t.id ? 'bg-amber-900/40 ring-1 ring-amber-300/60' : ''}`
  }, React.createElement("b", {
    className: "text-[12px] font-black text-amber-200"
  }, t.label), React.createElement("small", {
    className: "block text-[10px] font-bold leading-snug text-slate-300"
  }, t.note), React.createElement("small", {
    className: "block text-[9px] font-bold leading-snug text-slate-500"
  }, "なりやすい育て方: ", t.how)))), React.createElement("section", {
    className: "rounded-xl bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "mb-1 text-[10px] font-black text-slate-400"
  }, "スコアの伸び(最近", RHYTHM_BUDDY_RECENT_KEEP, "回)"), React.createElement(RhythmBuddyScoreChart, {
    recent: m.recent,
    songName: songName
  })), React.createElement("section", {
    className: "rounded-xl bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "mb-1 text-[10px] font-black text-slate-400"
  }, "難易度の慣れ"), rhythmBuddyShownDiffIds().map(id => {
    const v = rhythmBuddyMastery(m.diffs[id]);
    return React.createElement("div", {
      key: id,
      className: "flex items-center gap-2 py-0.5"
    }, React.createElement("span", {
      className: "w-16 shrink-0 text-[10px] font-black"
    }, id), React.createElement("span", {
      className: "h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-700"
    }, React.createElement("span", {
      className: "block h-full rounded-full bg-cyan-400",
      style: {
        width: `${Math.round(v * 100)}%`
      }
    })), React.createElement("small", {
      className: "w-10 shrink-0 text-right text-[10px] font-bold tabular-nums text-slate-400"
    }, m.diffs[id], "回"));
  })), React.createElement("section", {
    "data-rhythm-buddy-songs": true,
    className: "rounded-xl bg-slate-950/60 p-2"
  }, React.createElement("h4", {
    className: "mb-1 text-[10px] font-black text-slate-400"
  }, "得意な曲", allSongs ? `(${songCount}曲)` : ''), songs.length === 0 && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-500"
  }, "まだありません。一緒に遊んだ曲ほど得意になります"), songs.map(x => React.createElement("div", {
    key: x.songId,
    className: "flex items-center gap-2 py-0.5"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[11px] font-black"
  }, songName(x.songId)), allSongs && React.createElement("small", {
    className: "shrink-0 text-[10px] font-bold tabular-nums text-slate-400"
  }, x.plays, "回"), React.createElement(RhythmBuddyStars, {
    stars: x.stars
  }))), songCount > 5 && React.createElement("button", {
    "data-rhythm-buddy-songs-all": true,
    type: "button",
    onClick: () => setAllSongs(v => !v),
    className: "mt-1 min-h-[36px] w-full rounded-lg bg-slate-800 text-[11px] font-black text-slate-200"
  }, allSongs ? '上位5曲だけにする' : `遊んだ曲を全て見る(${songCount}曲)`)), onBack && React.createElement("button", {
    type: "button",
    onClick: onBack,
    className: "min-h-[44px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "一覧へ戻る"));
}
const RHYTHM_BUDDY_LIST_KEY = 'mh_masu_beat_list_v1';
const RHYTHM_BUDDY_SORTS = Object.freeze([Object.freeze({
  key: 'level',
  label: 'ビートLv',
  firstDir: 'desc'
}), Object.freeze({
  key: 'lives',
  label: '遊んだ回数',
  firstDir: 'desc'
}), Object.freeze({
  key: 'mood',
  label: '今日の調子',
  firstDir: 'desc'
}), Object.freeze({
  key: 'recent',
  label: '最近遊んだ順',
  firstDir: 'desc'
}), Object.freeze({
  key: 'name',
  label: '名前',
  firstDir: 'asc'
}), Object.freeze({
  key: 'created',
  label: '登録した順',
  firstDir: 'asc'
})]);
const RHYTHM_BUDDY_MOOD_RANK = Object.freeze({
  great: 5,
  good: 4,
  normal: 3,
  bad: 2,
  awful: 1
});
const rhythmBuddyListDefaults = () => ({
  sort: 'level',
  dir: 'desc',
  lineage: 'all',
  played: 'all',
  traits: [],
  moods: [],
  view: 'list'
});
const rhythmBuddyNormalizeListSettings = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const d = rhythmBuddyListDefaults();
  const traitIds = [...RHYTHM_BUDDY_TRAIT_IDS, 'none'];
  return {
    sort: RHYTHM_BUDDY_SORTS.some(x => x.key === o.sort) ? o.sort : d.sort,
    dir: o.dir === 'asc' || o.dir === 'desc' ? o.dir : d.dir,
    lineage: typeof o.lineage === 'string' && o.lineage ? o.lineage.slice(0, 40) : 'all',
    played: ['all', 'yes', 'no'].includes(o.played) ? o.played : 'all',
    traits: Array.isArray(o.traits) ? o.traits.filter(t => traitIds.includes(t)) : [],
    moods: Array.isArray(o.moods) ? o.moods.filter(m => RHYTHM_BUDDY_MOOD_RANK[m]) : [],
    view: o.view === 'card' ? 'card' : 'list'
  };
};
const useRhythmBuddyListSettings = () => {
  const [settings, setSettings] = React.useState(rhythmBuddyListDefaults);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const v = await storeGet(RHYTHM_BUDDY_LIST_KEY, null);
        if (alive) setSettings(rhythmBuddyNormalizeListSettings(v));
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const update = patch => setSettings(prev => {
    const next = rhythmBuddyNormalizeListSettings({
      ...prev,
      ...patch
    });
    void storeSet(RHYTHM_BUDDY_LIST_KEY, next).catch(() => {});
    return next;
  });
  return [settings, update];
};
const rhythmBuddyLineageId = baseId => {
  try {
    return typeof monsterLineageOf === 'function' ? monsterLineageOf(baseId).main.id : '';
  } catch (_) {
    return '';
  }
};
const rhythmBuddyListRows = (masuMons, state, dayKey, settings) => {
  const st = settings || rhythmBuddyListDefaults();
  const rows = (Array.isArray(masuMons) ? masuMons : []).filter(x => x && x.id && x.baseId).map((masu, index) => {
    const mon = state.mons[masu.id] || null;
    const m = rhythmBuddyNormalizeMon(mon);
    return {
      masu,
      mon,
      index,
      played: !!mon && m.lives > 0,
      exp: mon ? m.exp : -1,
      lives: m.lives,
      mood: rhythmBuddyMood(masu.id, dayKey, mon),
      trait: mon ? m.trait : '',
      recent: m.recent.length ? m.recent[0].at : 0,
      name: rhythmBuddyMasuName(masu),
      created: Number(masu.createdAt) || index
    };
  }).filter(r => (st.lineage === 'all' || rhythmBuddyLineageId(r.masu.baseId) === st.lineage) && (st.played === 'all' || st.played === 'yes' === r.played) && (!st.traits.length || st.traits.includes(r.trait || 'none')) && (!st.moods.length || st.moods.includes(r.mood.id)));
  const val = r => st.sort === 'level' ? r.exp : st.sort === 'lives' ? r.lives : st.sort === 'mood' ? RHYTHM_BUDDY_MOOD_RANK[r.mood.id] || 0 : st.sort === 'recent' ? r.recent : st.sort === 'created' ? r.created : 0;
  const sign = st.dir === 'asc' ? 1 : -1;
  return rows.sort((a, b) => (st.sort === 'name' ? a.name.localeCompare(b.name, 'ja') * sign : (val(a) - val(b)) * sign) || a.index - b.index);
};
function RhythmBuddyListBar({
  settings,
  onOpen,
  onChange
}) {
  const sortOpt = RHYTHM_BUDDY_SORTS.find(x => x.key === settings.sort) || RHYTHM_BUDDY_SORTS[0];
  const filterCount = (settings.played !== 'all' ? 1 : 0) + settings.traits.length + settings.moods.length;
  const lineage = settings.lineage !== 'all' && typeof lineageById === 'function' ? lineageById(settings.lineage) : null;
  const btn = 'min-h-[44px] flex items-center gap-1.5 rounded-xl border px-2.5 py-1 active:scale-95';
  return React.createElement("div", {
    "data-rhythm-buddy-list-bar": true,
    className: "flex flex-wrap gap-1.5 portrait:flex-nowrap"
  }, React.createElement("button", {
    type: "button",
    onClick: () => onOpen('sort'),
    "aria-label": `並べ替え: ${sortOpt.label}${settings.dir === 'asc' ? '▲' : '▼'}`,
    className: `${btn} min-w-0 flex-1 justify-between border-white/10 bg-slate-900 landscape:basis-full`
  }, React.createElement("span", {
    className: "min-w-0 text-left leading-tight"
  }, React.createElement("small", {
    className: "block text-[10px] font-black text-slate-400"
  }, "並べ替え"), React.createElement("b", {
    className: "block truncate text-[11px] font-black text-white"
  }, sortOpt.label, settings.dir === 'asc' ? '▲' : '▼')), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-slate-400"
  }, "›")), React.createElement("button", {
    type: "button",
    onClick: () => onOpen('lineage'),
    className: `${btn} shrink-0 ${lineage ? 'border-indigo-400 bg-indigo-900' : 'border-white/10 bg-slate-900'}`
  }, React.createElement("span", {
    className: "truncate text-[11px] font-black text-white"
  }, lineage ? `${lineage.name}種` : '種族')), React.createElement("button", {
    type: "button",
    onClick: () => onOpen('filter'),
    className: `${btn} shrink-0 ${filterCount ? 'border-lime-400 bg-lime-950' : 'border-white/10 bg-slate-900'}`
  }, React.createElement("span", {
    className: "text-[11px] font-black text-white"
  }, "絞り込み"), filterCount > 0 && React.createElement("span", {
    className: "text-[10px] font-black text-lime-300"
  }, filterCount)), React.createElement("button", {
    "data-rhythm-buddy-view-toggle": settings.view,
    type: "button",
    onClick: () => onChange({
      view: settings.view === 'card' ? 'list' : 'card'
    }),
    "aria-label": settings.view === 'card' ? '1行の表示にする' : 'カードの表示にする',
    className: `${btn} shrink-0 justify-center border-white/10 bg-slate-900`
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-sm font-black text-white"
  }, settings.view === 'card' ? '☰' : '▦')));
}
function RhythmBuddyListSheet({
  tab,
  settings,
  onChange,
  onTab,
  onClose
}) {
  const chip = on => `min-h-[48px] rounded-2xl text-sm font-black flex items-center justify-center gap-1 active:scale-95 ${on ? 'bg-lime-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;
  const toggle = (list, id) => list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  const lineages = typeof dexMainLineages === 'function' ? dexMainLineages() : [];
  return React.createElement("div", {
    "data-rhythm-buddy-list-sheet": true,
    className: "fixed inset-0 z-[87000] flex flex-col",
    style: {
      backgroundColor: 'rgba(2,6,23,0.98)',
      paddingTop: 'var(--mh-sa-top)'
    }
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2 border-b border-white/10 p-4"
  }, React.createElement("h3", {
    className: "flex-1 text-base font-black text-white"
  }, "並べ替え・絞り込み"), React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    onClick: onClose,
    className: "min-h-[44px] min-w-[44px] rounded-full bg-white/5 text-lg font-black"
  }, "✕")), React.createElement("div", {
    className: "flex shrink-0 gap-2 px-4 pt-3"
  }, [{
    key: 'sort',
    label: '並べ替え'
  }, {
    key: 'lineage',
    label: '種族'
  }, {
    key: 'filter',
    label: '絞り込み'
  }].map(t => React.createElement("button", {
    key: t.key,
    type: "button",
    onClick: () => onTab(t.key),
    className: `min-h-[44px] flex-1 rounded-xl text-xs font-black active:scale-95 ${tab === t.key ? 'bg-lime-500 text-slate-950' : 'border border-slate-800 bg-slate-900 text-slate-400'}`
  }, t.label))), React.createElement("div", {
    className: "mh-scroll min-h-0 flex-1 overflow-y-auto p-4",
    style: {
      paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
    }
  }, tab === 'sort' && React.createElement("div", {
    className: "grid grid-cols-2 gap-2.5"
  }, RHYTHM_BUDDY_SORTS.map(opt => {
    const active = settings.sort === opt.key;
    return React.createElement("button", {
      key: opt.key,
      type: "button",
      onClick: () => onChange(active ? {
        dir: settings.dir === 'asc' ? 'desc' : 'asc'
      } : {
        sort: opt.key,
        dir: opt.firstDir
      }),
      className: chip(active)
    }, opt.label, active && React.createElement("span", null, settings.dir === 'asc' ? '▲' : '▼'));
  })), tab === 'lineage' && React.createElement("div", null, React.createElement("p", {
    className: "mb-2.5 text-[10px] leading-relaxed text-slate-400"
  }, "選んだ種族だけを表示します。並べ替え・絞り込みはそのまま効きます。"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2.5"
  }, [{
    id: 'all',
    label: '全て'
  }, ...lineages.map(l => ({
    id: l.id,
    label: `${l.name}種`
  }))].map(opt => React.createElement("button", {
    key: opt.id,
    type: "button",
    onClick: () => onChange({
      lineage: opt.id
    }),
    className: chip(settings.lineage === opt.id)
  }, opt.label)))), tab === 'filter' && React.createElement("div", {
    className: "space-y-4"
  }, React.createElement("section", null, React.createElement("h4", {
    className: "mb-1.5 text-[11px] font-black text-slate-300"
  }, "一緒に遊んだか"), React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, [{
    id: 'all',
    label: '全て'
  }, {
    id: 'yes',
    label: '遊んだモンスター'
  }, {
    id: 'no',
    label: 'まだのモンスター'
  }].map(opt => React.createElement("button", {
    key: opt.id,
    type: "button",
    onClick: () => onChange({
      played: opt.id
    }),
    className: chip(settings.played === opt.id)
  }, opt.label)))), React.createElement("section", null, React.createElement("h4", {
    className: "mb-1.5 text-[11px] font-black text-slate-300"
  }, "性格", React.createElement("small", {
    className: "ml-1 font-bold text-slate-500"
  }, "(何も選ばなければ全て)")), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, [...RHYTHM_BUDDY_TRAITS.map(t => ({
    id: t.id,
    label: t.label
  })), {
    id: 'none',
    label: 'まだ見えない'
  }].map(opt => React.createElement("button", {
    key: opt.id,
    type: "button",
    onClick: () => onChange({
      traits: toggle(settings.traits, opt.id)
    }),
    className: chip(settings.traits.includes(opt.id))
  }, opt.label)))), React.createElement("section", null, React.createElement("h4", {
    className: "mb-1.5 text-[11px] font-black text-slate-300"
  }, "今日の調子", React.createElement("small", {
    className: "ml-1 font-bold text-slate-500"
  }, "(何も選ばなければ全て)")), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, RHYTHM_BUDDY_MOODS.map(mood => React.createElement("button", {
    key: mood.id,
    type: "button",
    onClick: () => onChange({
      moods: toggle(settings.moods, mood.id)
    }),
    className: chip(settings.moods.includes(mood.id))
  }, React.createElement(RhythmBuddyMoodFace, {
    moodId: mood.id,
    size: 20
  }), mood.label)))), React.createElement("button", {
    type: "button",
    onClick: () => onChange({
      lineage: 'all',
      played: 'all',
      traits: [],
      moods: []
    }),
    className: "min-h-[44px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "絞り込みを全て外す"))));
}
const useRhythmBuddyListControls = () => {
  const [settings, update] = useRhythmBuddyListSettings();
  const [tab, setTab] = React.useState('');
  const bar = React.createElement(RhythmBuddyListBar, {
    settings: settings,
    onOpen: setTab,
    onChange: update
  });
  const sheet = tab ? React.createElement(RhythmBuddyListSheet, {
    tab: tab,
    settings: settings,
    onChange: update,
    onTab: setTab,
    onClose: () => setTab('')
  }) : null;
  return {
    settings,
    bar,
    sheet
  };
};
function RhythmBuddyList({
  masuMons,
  state,
  dayKey,
  onOpen,
  onPick = null,
  busy = false,
  canPay = true,
  calledIds = [],
  settings = null
}) {
  const list = rhythmBuddyListRows(masuMons, state, dayKey, settings);
  if (list.length === 0) return React.createElement(ScreenEmpty, {
    emoji: React.createElement("img", {
      src: "images/monster-icons/face/mocchi.png",
      alt: "",
      draggable: false,
      className: "mx-auto block h-24 w-24 rounded-full border border-white/15 bg-slate-800/60 object-cover opacity-70"
    }),
    lines: (masuMons || []).length ? ['絞り込みに当てはまるマスモンがいません。'] : ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。']
  });
  if (settings && settings.view === 'card') {
    return React.createElement("div", {
      "data-rhythm-buddy-cards": true,
      className: "grid grid-cols-3 gap-2.5 pb-4"
    }, list.map(({
      masu,
      mon
    }) => {
      const mood = rhythmBuddyMood(masu.id, dayKey, mon);
      const level = mon ? rhythmBuddyLevelInfo(mon.exp).level : 0;
      const called = calledIds.includes(masu.id);
      return React.createElement("div", {
        key: masu.id,
        "data-rhythm-buddy-card": true,
        className: "flex flex-col gap-1"
      }, React.createElement("button", {
        type: "button",
        onClick: () => onOpen(masu.id),
        style: {
          minHeight: '112px'
        },
        className: "mh-mb-card is-tap relative flex w-full select-none flex-col items-center gap-1 rounded-2xl border p-2"
      }, React.createElement("span", {
        className: "absolute right-1.5 top-1.5",
        "aria-label": `今日の調子 ${mood.label}`
      }, React.createElement(RhythmBuddyMoodFace, {
        moodId: mood.id,
        size: 18
      })), React.createElement(RhythmBuddyFace, {
        masu: masu,
        sizeClass: "h-12 w-12"
      }), React.createElement("b", {
        className: "w-full truncate text-center text-[11px] font-black"
      }, rhythmBuddyMasuName(masu)), React.createElement("small", {
        className: "text-[10px] font-black text-lime-200"
      }, mon ? `ビートLv.${level}` : '未プレイ')), onPick && (called ? React.createElement("span", {
        "data-rhythm-buddy-called": true,
        className: "rounded-xl border border-lime-300/50 py-2 text-center text-[10px] font-black text-lime-200"
      }, "呼んでいる") : React.createElement("button", {
        "data-rhythm-buddy-call": true,
        type: "button",
        disabled: busy || !canPay,
        onClick: () => onPick(masu),
        className: "min-h-[40px] rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 text-xs font-black text-slate-950 disabled:opacity-40"
      }, "呼ぶ")));
    }));
  }
  return React.createElement("ul", {
    className: "space-y-1.5"
  }, list.map(({
    masu,
    mon
  }) => {
    const mood = rhythmBuddyMood(masu.id, dayKey, mon);
    const trait = mon ? rhythmBuddyTraitOf(mon.trait) : null;
    const level = mon ? rhythmBuddyLevelInfo(mon.exp).level : 1;
    return React.createElement("li", {
      key: masu.id,
      "data-rhythm-buddy-row": true,
      className: "mh-mb-card is-tap flex items-center gap-2 rounded-xl border p-1.5"
    }, React.createElement("button", {
      type: "button",
      onClick: () => onOpen(masu.id),
      className: "flex min-w-0 flex-1 items-center gap-2 text-left"
    }, React.createElement(RhythmBuddyFace, {
      masu: masu,
      sizeClass: "h-11 w-11"
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black"
    }, rhythmBuddyMasuName(masu)), React.createElement("small", {
      className: "block truncate text-[11px] font-bold text-slate-400"
    }, mon ? `ビートLv.${level}` : 'まだ一緒に遊んでいない', trait ? ` ・ ${trait.label}` : ''), React.createElement("small", {
      className: "block truncate text-[10px] font-bold text-cyan-200/80"
    }, "譜面Lv.", rhythmBuddyComfortLevelOf(mon), "まで")), React.createElement("span", {
      "aria-label": `今日の調子 ${mood.label}`,
      className: "shrink-0 text-center"
    }, React.createElement("span", {
      className: "flex justify-center"
    }, React.createElement(RhythmBuddyMoodFace, {
      moodId: mood.id,
      size: 24
    })), React.createElement("small", {
      className: "block text-[10px] font-black text-slate-400"
    }, mood.label))), onPick && (calledIds.includes(masu.id) ? React.createElement("span", {
      "data-rhythm-buddy-called": true,
      className: "min-h-[44px] shrink-0 rounded-xl border border-lime-300/50 px-2 py-3 text-[10px] font-black text-lime-200"
    }, "呼んでいる") : React.createElement("button", {
      "data-rhythm-buddy-call": true,
      type: "button",
      disabled: busy || !canPay,
      onClick: () => onPick(masu),
      className: "min-h-[44px] shrink-0 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 px-3 text-xs font-black text-slate-950 disabled:opacity-40"
    }, "呼ぶ")));
  }));
}
function RhythmBuddySheet({
  masuMons = [],
  masuPicker = null,
  songName,
  tickets = 0,
  pick,
  onClose,
  calledIds = [],
  breederName = '',
  assistants = [],
  pickAssistant = null,
  guideAssistantId = '',
  freeSeats = 4,
  refused = null,
  onCallStart = null,
  preselectAssistant = ''
}) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  const [detailId, setDetailId] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const freeLeft = rhythmBuddyFreeLeft(state, dayKey);
  const detail = detailId ? (masuMons || []).find(x => x && x.id === detailId) : null;
  const canPay = freeLeft > 0 || tickets > 0;
  const listControls = useRhythmBuddyListControls();
  const [picks, setPicks] = React.useState(() => preselectAssistant && (assistants || []).some(a => a && a.id === preselectAssistant) && !calledIds.includes(rhythmAssistSessionKey(preselectAssistant)) && freeSeats > 0 ? [{
    kind: 'assistant',
    id: preselectAssistant
  }] : []);
  const [pickNote, setPickNote] = React.useState('');
  const roomyNow = () => typeof window !== 'undefined' && window.innerWidth >= 900 && window.innerHeight >= 600;
  const [roomy, setRoomy] = React.useState(roomyNow);
  React.useEffect(() => {
    const on = () => setRoomy(roomyNow());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const isPicked = (kind, id) => picks.some(p => p.kind === kind && p.id === id);
  const togglePick = (kind, id) => {
    const key = kind === 'assistant' ? rhythmAssistSessionKey(id) : id;
    if (calledIds.includes(key)) return;
    if (isPicked(kind, id)) {
      setPicks(picks.filter(p => !(p.kind === kind && p.id === id)));
      setPickNote('');
      return;
    }
    if (picks.length >= freeSeats) {
      setPickNote(`部屋の空き席は ${freeSeats} つです。ほかを外してから選んでください`);
      return;
    }
    setPicks([...picks, {
      kind,
      id
    }]);
    setPickNote('');
  };
  const assistOn = rhythmAssistSessionEnabled() && typeof pickAssistant === 'function' && (assistants || []).length > 0;
  const [tab, setTab] = React.useState(() => (masuMons || []).length && !refused && !preselectAssistant ? 'masu' : 'assistant');
  const tabNow = assistOn ? tab : 'masu';
  const masuPicks = picks.filter(p => p.kind === 'masu');
  const singleMasu = masuPicks.length === 1 && picks.length === 1 ? (masuMons || []).find(x => x && x.id === masuPicks[0].id) : null;
  const visitPicks = picks.filter(p => p.kind === 'assistant' && rhythmAssistSessionVisitFree(p.id)).length;
  const paidPicks = picks.length - visitPicks;
  const asleepPicks = picks.filter(p => p.kind === 'assistant' && !rhythmAssistSessionVisitFree(p.id) && rhythmAssistSessionAsleep(p.id)).length;
  const useFree = Math.min(freeLeft, paidPicks);
  const useTickets = paidPicks - useFree;
  const shortTickets = Math.max(0, useTickets - tickets);
  const pickedAssistantIds = picks.filter(p => p.kind === 'assistant').map(p => p.id);
  const duoNow = assistOn && pickedAssistantIds.length && typeof rhythmAssistSessionDuosNow === 'function' ? rhythmAssistSessionDuosNow([...calledIds.map(c => rhythmAssistSessionIdOf(c)).filter(Boolean), ...pickedAssistantIds]).filter(d => pickedAssistantIds.includes(d.a) || pickedAssistantIds.includes(d.b)) : [];
  const callAll = async () => {
    if (busy || !picks.length || shortTickets > 0) return;
    setBusy(true);
    if (typeof onCallStart === 'function') {
      try {
        onCallStart();
      } catch (_) {}
    }
    const list = picks.slice();
    try {
      for (const p of list) {
        if (p.kind === 'masu') {
          const masu = (masuMons || []).find(x => x && x.id === p.id);
          if (masu) await pick(masu);
        } else {
          const who = (assistants || []).find(x => x && x.id === p.id);
          if (who && pickAssistant) await pickAssistant(who);
        }
      }
    } finally {
      setBusy(false);
      setPicks([]);
    }
  };
  const choose = async masu => {
    if (busy || !canPay) return;
    setBusy(true);
    try {
      await pick(masu);
    } finally {
      setBusy(false);
    }
  };
  const showMultiBar = !!(masuPicker || assistOn) && !detail;
  const multiBar = React.createElement("div", {
    "data-rhythm-buddy-multi": true,
    className: `mt-2 shrink-0 rounded-2xl border border-lime-300/40 bg-slate-950/85 p-2 ${roomy ? 'landscape:flex landscape:items-center landscape:gap-2' : ''}`
  }, React.createElement("div", {
    className: `min-w-0 ${roomy ? 'landscape:flex-1' : ''}`
  }, picks.length === 0 ? React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400 landscape:self-center",
    style: JA_WRAP_STYLE
  }, jaWrap('呼びたい相手をタップしてください(何人でも選べます)')) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mb-1 flex flex-wrap items-center gap-1"
  }, picks.map(p => {
    const masu = p.kind === 'masu' ? (masuMons || []).find(x => x && x.id === p.id) : null;
    const who = p.kind === 'assistant' && typeof rhythmAssistSessionWho === 'function' ? rhythmAssistSessionWho(p.id) : null;
    const name = masu ? rhythmBuddyMasuName(masu) : who ? who.name : '';
    return React.createElement("button", {
      key: `${p.kind}:${p.id}`,
      type: "button",
      "data-rhythm-buddy-picked": p.id,
      onClick: () => togglePick(p.kind, p.id),
      className: "rounded-full border border-white/20 bg-slate-800 px-2 py-0.5 text-[10px] font-black"
    }, name, " ✕");
  })), React.createElement("p", {
    "data-rhythm-buddy-multi-cost": true,
    className: "text-[10px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(`空き席 ${freeSeats}。${paidPicks ? `無料 ${useFree}回${useTickets ? `・セッション券 ${useTickets}枚` : ''}を使います` : '回数は使いません'}${visitPicks ? `(モンヒロビートにいる助手 ${visitPicks}人は回数なし)` : ''}`)), asleepPicks > 0 && React.createElement("p", {
    "data-rhythm-buddy-multi-asleep": true,
    className: "text-[10px] font-bold text-indigo-200",
    style: JA_WRAP_STYLE
  }, jaWrap('💤 寝ている助手は、来ないこともあります(来なければ回数は使いません)')), shortTickets > 0 && React.createElement("p", {
    "data-rhythm-buddy-multi-short": true,
    className: "text-[10px] font-black text-rose-300",
    style: JA_WRAP_STYLE
  }, jaWrap(`セッション券が ${shortTickets}枚 足りません。選ぶ数を減らすと呼べます`)), duoNow.length > 0 && React.createElement("p", {
    "data-rhythm-buddy-multi-duo": true,
    className: "text-[10px] font-black text-pink-200"
  }, "🎤 デュオ: ", duoNow.map(d => `${rhythmAssistSessionName(d.a)}×${rhythmAssistSessionName(d.b)}`).join('・'))), pickNote && React.createElement("p", {
    "data-rhythm-buddy-multi-note": true,
    className: "text-[10px] font-black text-amber-200"
  }, pickNote)), React.createElement("div", {
    className: `mt-1 flex gap-1.5 ${roomy ? 'landscape:mt-0 landscape:w-[40%] landscape:shrink-0' : ''}`
  }, singleMasu && React.createElement("button", {
    type: "button",
    onClick: () => setDetailId(singleMasu.id),
    className: "min-h-[44px] shrink-0 rounded-xl bg-slate-700 px-2 text-[11px] font-black"
  }, "詳しく"), React.createElement("button", {
    "data-rhythm-buddy-call-all": true,
    type: "button",
    disabled: busy || !picks.length || shortTickets > 0,
    onClick: callAll,
    className: "min-h-[44px] flex-1 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 px-3 text-sm font-black text-slate-950 disabled:opacity-40"
  }, picks.length > 1 ? `まとめて呼ぶ(${picks.length}人)` : '呼ぶ')));
  return React.createElement("div", {
    className: "absolute inset-0 z-[86000] flex items-end justify-center landscape:items-center"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-slate-950/75",
    onClick: onClose
  }), React.createElement("section", {
    "data-rhythm-buddy-sheet": true,
    className: "relative flex max-h-[88%] w-full max-w-md flex-col rounded-t-3xl border border-lime-300/30 bg-slate-900 p-3 shadow-2xl landscape:max-h-[92%] landscape:max-w-3xl landscape:rounded-3xl",
    style: {
      paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col landscape:flex-row landscape:gap-3"
  }, React.createElement("div", {
    className: "shrink-0 landscape:flex landscape:w-[34%] landscape:flex-col landscape:overflow-y-auto"
  }, React.createElement("header", {
    className: "mb-2 flex items-center gap-2"
  }, React.createElement("h3", {
    className: "min-w-0 flex-1 text-base font-black text-lime-200",
    style: JA_WRAP_STYLE
  }, jaWrap(assistOn ? '🎵 一緒に遊ぶ相手を呼ぶ' : '🎵 マスモンを呼ぶ')), React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    onClick: onClose,
    className: "min-h-[40px] min-w-[40px] rounded-full bg-slate-800 text-lg font-black"
  }, "✕")), assistOn && React.createElement("div", {
    "data-rhythm-buddy-tabs": true,
    role: "tablist",
    className: "mb-2 flex gap-1.5"
  }, [['masu', '🎵 マスモン'], ['assistant', '🎤 助手']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "tab",
    "aria-selected": tabNow === id,
    "data-rhythm-buddy-tab": id,
    onClick: () => setTab(id),
    className: `min-h-[40px] flex-1 rounded-xl text-[13px] font-black ${tabNow === id ? 'border-2 border-pink-300 bg-pink-500/25 text-pink-100' : 'border border-white/10 bg-slate-800 text-slate-300'}`
  }, label))), React.createElement(RhythmBuddyAllowance, {
    freeLeft: freeLeft,
    tickets: tickets,
    className: "mb-1 text-slate-200"
  }), tabNow === 'assistant' ? React.createElement("p", {
    "data-rhythm-assist-note": true,
    className: `mb-2 text-[10px] font-bold leading-relaxed text-slate-400 ${picks.length ? 'landscape:hidden' : ''}`,
    style: JA_WRAP_STYLE
  }, jaWrap('助手をえらんで、CPUとしてこの部屋に呼べます。回数はマスモンと同じです(1日3回までは無料、そのあとはセッション券を1枚使います)。')) : React.createElement("p", {
    className: `mb-2 text-[10px] font-bold leading-relaxed text-slate-400 ${picks.length ? 'landscape:hidden' : ''}`,
    style: JA_WRAP_STYLE
  }, jaWrap(`マスモンをえらんで、CPUとしてこの部屋に呼べます。部屋に空きがあるだけ、何体でも呼べます(1体につき1回)。部屋にいるあいだは何曲でも一緒に遊びます。1日${RHYTHM_BUDDY_FREE_PER_DAY}回までは無料、そのあとはセッション券を1枚使います。`)), showMultiBar && !roomy && React.createElement("div", {
    className: "hidden landscape:mt-auto landscape:block"
  }, multiBar)), tabNow === 'assistant' ? React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col"
  }, refused && refused.id && React.createElement("p", {
    "data-rhythm-assist-refused": refused.id,
    className: "mb-2 shrink-0 rounded-xl border border-indigo-300/50 bg-indigo-950/70 px-2 py-1 text-[11px] font-black leading-snug text-indigo-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`💤 ${rhythmAssistSessionName(refused.id)}${refused.line ? `「${refused.line}」……来てくれませんでした` : 'は起きませんでした'}(回数は使っていません)。もう1度呼ぶと、起きやすくなります`)), React.createElement(RhythmAssistSessionPicker, {
    assistants: assistants,
    calledIds: calledIds,
    guideAssistantId: guideAssistantId,
    picked: pickedAssistantIds,
    onToggle: id => togglePick('assistant', id),
    roomy: roomy
  })) : React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col"
  }, React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto"
  }, detail ? React.createElement(RhythmBuddyDetail, {
    masu: detail,
    mon: state.mons[detail.id],
    dayKey: dayKey,
    songName: songName,
    ownerName: breederName,
    onBack: () => setDetailId('')
  }) : masuPicker ? React.createElement("div", {
    "data-rhythm-buddy-picker": true
  }, masuPicker.renderSortFilterBar({
    singleType: true
  }), masuPicker.entries.length === 0 ? React.createElement("p", {
    className: "py-6 text-center text-[12px] font-bold text-slate-400"
  }, helpWrap((masuMons || []).length ? '表示設定に当てはまるマスモンがいません' : 'マスモンがまだいません。モンヒロバトルのランを終えて、勇者モンをマスモンに登録すると、ここに並びます')) : React.createElement("div", {
    className: "grid grid-cols-3 gap-2.5 pb-4"
  }, masuPicker.entries.map(e => React.createElement("button", {
    key: e.key,
    type: "button",
    "data-rhythm-buddy-card": true,
    "data-picked": isPicked('masu', e.masu.id) ? '1' : undefined,
    onClick: () => togglePick('masu', e.masu.id),
    style: masuPicker.cardStyle,
    className: `relative ${masuPicker.cardClass} ${isPicked('masu', e.masu.id) ? 'border-lime-300 bg-slate-800' : 'border-white/10 bg-slate-900'}`
  }, isPicked('masu', e.masu.id) && React.createElement("b", {
    className: "absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-lime-400 text-[12px] font-black text-slate-950"
  }, "✓"), masuPicker.renderCardBody({
    masu: e.masu,
    base: e.base,
    nameBand: true,
    status: calledIds.includes(e.masu.id) ? React.createElement("span", {
      className: "rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950"
    }, "呼んでいる") : null
  }))))) : React.createElement("div", {
    className: "space-y-2"
  }, listControls.bar, React.createElement(RhythmBuddyList, {
    masuMons: masuMons,
    state: state,
    dayKey: dayKey,
    onOpen: setDetailId,
    onPick: choose,
    busy: busy,
    canPay: canPay,
    calledIds: calledIds,
    settings: listControls.settings
  }))), listControls.sheet, !masuPicker && !canPay && React.createElement("p", {
    "data-rhythm-buddy-empty": true,
    className: "mt-2 break-keep text-[11px] font-black text-rose-300"
  }, "今日の無料ぶんを使い切りました。セッション券があれば呼べます"))), showMultiBar && React.createElement("div", {
    className: roomy ? '' : 'landscape:hidden'
  }, multiBar)));
}
function MasuBeatScreen({
  masuMons = [],
  songs = [],
  tickets = 0,
  onBack,
  backLabel = 'M/B管理へ戻る',
  breederName = '',
  seeds = 0,
  onUseTraitSeed = null
}) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  const [detailId, setDetailId] = React.useState('');
  const freeLeft = rhythmBuddyFreeLeft(state, dayKey);
  const detail = detailId ? (masuMons || []).find(x => x && x.id === detailId) : null;
  const songName = id => {
    const song = (songs || []).find(x => x.songId === id);
    return song ? rhythmSongFullName(song) : '(曲)';
  };
  const listControls = useRhythmBuddyListControls();
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-masu-beat": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "マスモン一覧",
    accent: "text-lime-300",
    note: "モンヒロビート",
    onBack: detail ? () => setDetailId('') : onBack,
    backLabel: detail ? '一覧へ戻る' : backLabel
  }), !detail && React.createElement(MbBand, {
    plate: React.createElement("span", {
      className: "mh-mb-plate-ink"
    }, React.createElement(RhythmBuddyAllowance, {
      freeLeft: freeLeft,
      tickets: tickets
    }))
  }), !detail && React.createElement(ScreenLead, null, "マルチに呼ぶと一緒に演奏し、ビートLvが育ちます"), !detail && React.createElement("div", {
    className: "mb-2 shrink-0"
  }, listControls.bar), React.createElement("div", {
    className: `w-full ${SCREEN_LIST_CLASS}`
  }, detail ? React.createElement(RhythmBuddyDetail, {
    masu: detail,
    mon: state.mons[detail.id],
    dayKey: dayKey,
    songName: songName,
    ownerName: breederName,
    onBack: () => setDetailId(''),
    seeds: seeds,
    onUseSeed: onUseTraitSeed
  }) : React.createElement(RhythmBuddyList, {
    masuMons: masuMons,
    state: state,
    dayKey: dayKey,
    onOpen: setDetailId,
    settings: listControls.settings
  })), listControls.sheet);
}
function RhythmBuddyGrowth({
  masu,
  round,
  songId,
  diffId,
  durationMs,
  teamRank,
  score = 0,
  maxScore = 0,
  chartLevel = 0,
  humans = 1
}) {
  const [shown, setShown] = React.useState(null);
  React.useEffect(() => {
    if (!masu || !round) return undefined;
    let alive = true;
    let outcome = null;
    const dayKey = rhythmBuddyDayKey(Date.now());
    RHYTHM_BUDDY_STORE.update(st => {
      const moodId = rhythmBuddyMood(masu.id, dayKey, st.mons[masu.id]).id;
      const r = rhythmBuddyApplyLive(st.mons[masu.id], {
        round,
        songId,
        diffId,
        durationMs,
        teamRank,
        dayKey,
        lean: rhythmBuddyBornOf(masu.id, masu.baseId, st.mons[masu.id]),
        nowMs: Date.now(),
        score,
        maxScore,
        chartLevel,
        humans,
        moodId
      });
      if (!r.gain) return null;
      outcome = r;
      return {
        ...st,
        mons: {
          ...st.mons,
          [masu.id]: r.mon
        }
      };
    }).then(() => {
      if (alive && outcome) {
        setShown(outcome);
        if (typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.noteBuddyGrowth) RHYTHM_MULTI.noteBuddyGrowth(masu.id, outcome);
      }
    });
    return () => {
      alive = false;
    };
  }, [masu && masu.id, round]);
  if (!shown || !masu) return null;
  const level = rhythmBuddyLevelInfo(shown.mon.exp).level;
  const trait = shown.traitNew ? rhythmBuddyTraitOf(shown.traitNew) : null;
  return (React.createElement("p", {
      "data-rhythm-buddy-growth": true,
      className: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-lime-300/40 bg-lime-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-lime-100 [@media(orientation:portrait)_and_(min-height:700px)]:px-2.5 [@media(orientation:portrait)_and_(min-height:700px)]:py-1.5 [@media(orientation:portrait)_and_(min-height:700px)]:text-[12px] [[data-mh-view-rotation=true]_&]:px-2 [[data-mh-view-rotation=true]_&]:py-0.5 [[data-mh-view-rotation=true]_&]:text-[10px]"
    }, React.createElement("span", {
      className: "max-w-full truncate"
    }, "🎵 ", rhythmBuddyMasuName(masu), "に"), React.createElement("span", {
      className: "text-lime-300"
    }, "経験値+", shown.gain), shown.levelUp > 0 && React.createElement("span", {
      "data-rhythm-buddy-levelup": true,
      className: "rounded bg-amber-300 px-1 text-slate-950"
    }, "ビートLv.UP! Lv.", level), shown.familiarUp && React.createElement("span", {
      className: "text-amber-200"
    }, "この曲の得意度+1"), trait && React.createElement("span", {
      className: "text-pink-200"
    }, "性格が「", trait.label, "」になった!"))
  );
}
const RHYTHM_BUDDY_RANK_CACHE_MS = 20000;
const rhythmBuddyRankCache = new Map();
function RhythmBuddyRankDetail({
  entry,
  onClose,
  renderBreederIcon = null,
  songName
}) {
  const base = ALL_PLAYER_MONSTERS[entry.monsterId];
  return React.createElement("div", {
    "data-rhythm-buddy-rank-detail": true,
    className: "absolute inset-0 z-20 flex flex-col gap-2 overflow-y-auto bg-slate-950 p-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("button", {
    "data-rhythm-buddy-rank-detail-back": true,
    type: "button",
    "aria-label": "一覧へ戻る",
    onClick: onClose,
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300"
  }, "←"), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-base font-black text-lime-100"
  }, entry.monName)), React.createElement("div", {
    className: "flex flex-col items-center gap-3 landscape:flex-row landscape:items-start"
  }, React.createElement("span", {
    className: "relative block h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-lime-300/40 bg-slate-900 landscape:h-36 landscape:w-36"
  }, React.createElement(DyedMonsterImage, {
    baseId: entry.monsterId,
    src: masuDisplayImageUrl(base),
    alt: "",
    masuColors: entry.colors,
    draggable: false,
    className: "h-full w-full object-contain"
  })), React.createElement("div", {
    className: "min-w-0 flex-1 space-y-2 self-stretch"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, renderBreederIcon ? renderBreederIcon({
    userName: entry.userName,
    icon: entry.icon,
    profileFrame: entry.profileFrame,
    breederId: entry.breederId
  }) : null, React.createElement("span", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "ブリーダー"), React.createElement("b", {
    className: "block truncate text-sm font-black text-white"
  }, entry.userName))), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5 text-center"
  }, [['ビートLv', `Lv.${entry.beatLevel}`], ['経験値', entry.beatExp.toLocaleString()], ['ライブ', `${entry.lives}回`]].map(([k, v]) => React.createElement("div", {
    key: k,
    className: "rounded-xl border border-white/10 bg-slate-900 px-1 py-1.5"
  }, React.createElement("small", {
    className: "block text-[9px] font-bold text-slate-400"
  }, k), React.createElement("b", {
    className: "block text-sm font-black text-lime-200"
  }, v)))))), React.createElement("section", {
    "data-rhythm-buddy-rank-detail-scores": true,
    className: "rounded-2xl border border-lime-300/25 bg-slate-900/80 p-2"
  }, React.createElement("b", {
    className: "mb-1 block text-[12px] font-black text-lime-100"
  }, "難易度別の最高スコア"), React.createElement("ul", {
    className: "space-y-1"
  }, rhythmBuddyShownDiffIds().map(id => React.createElement("li", {
    key: id,
    className: "flex items-center gap-2 text-[11px] font-bold"
  }, React.createElement("span", {
    className: "w-16 shrink-0 text-slate-400"
  }, rhythmBuddyDiffShort[id]), entry.scores[id] ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "shrink-0 font-black text-lime-200"
  }, entry.scores[id].toLocaleString(), "点"), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-slate-400"
  }, songName(entry.songs[id]) || '')) : React.createElement("span", {
    className: "text-slate-600"
  }, "まだ記録がありません"))))));
}
function RhythmBuddyRankingBoard({
  renderBreederIcon = null,
  selfName = '',
  onClose = null,
  friendIds = null
}) {
  const [kind, setKind] = React.useState('level');
  const [diffId, setDiffId] = React.useState('MASTER');
  const [state, setState] = React.useState({
    status: 'loading',
    entries: []
  });
  const [selfId, setSelfId] = React.useState('');
  const [retry, setRetry] = React.useState(0);
  const [detail, setDetail] = React.useState(null);
  const [friendOnly, setFriendOnly] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    ensureBreederId().then(id => {
      if (alive && typeof id === 'string') setSelfId(id);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const cacheKey = kind === 'score' ? `score:${diffId}` : 'level';
  React.useEffect(() => {
    let alive = true;
    const hit = rhythmBuddyRankCache.get(cacheKey);
    if (hit) setState({
      status: 'ready',
      entries: hit.entries
    });else setState({
      status: 'loading',
      entries: []
    });
    if (hit && Date.now() - hit.at < RHYTHM_BUDDY_RANK_CACHE_MS) return () => {
      alive = false;
    };
    sbFetchRhythmBuddyRanks(kind, diffId).then(entries => {
      if (!alive) return;
      if (entries == null) {
        setState({
          status: 'missing',
          entries: []
        });
        return;
      }
      rhythmBuddyRankCache.set(cacheKey, {
        at: Date.now(),
        entries
      });
      setState({
        status: 'ready',
        entries
      });
    }).catch(() => {
      if (alive && !hit) setState({
        status: 'error',
        entries: []
      });
    });
    return () => {
      alive = false;
    };
  }, [cacheKey, retry]);
  const songName = id => {
    const song = (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : []).find(x => x.songId === id);
    return song ? rhythmSongFullName(song) : '';
  };
  const friendSet = new Set(Array.isArray(friendIds) ? friendIds : []);
  const shown = (friendOnly ? state.entries.filter(e => e.breederId && (friendSet.has(e.breederId) || e.breederId === selfId) || !e.breederId && e.userName === selfName) : state.entries).slice(0, RHYTHM_BUDDY_RANK_SHOW_LIMIT);
  const chip = on => `min-h-[36px] shrink-0 rounded-full border px-3 text-[11px] font-black ${on ? 'border-lime-300 bg-lime-500/25 text-lime-100' : 'border-white/10 bg-slate-900 text-slate-400'}`;
  const medal = i => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
  return React.createElement("div", {
    "data-rhythm-buddy-ranking": true,
    className: "relative flex min-h-0 flex-1 flex-col gap-2 p-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, onClose && React.createElement("button", {
    "data-rhythm-buddy-ranking-back": true,
    type: "button",
    "aria-label": "戻る",
    onClick: onClose,
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300"
  }, "←"), React.createElement("div", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("b", {
    className: "block truncate text-base font-black text-white"
  }, "マスモンランキング"), React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "モンヒロビートで育てたマスモンの順位です"))), React.createElement("div", {
    className: "flex gap-1.5 overflow-x-auto"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-buddy-ranking-tab": "level",
    onClick: () => setKind('level'),
    className: chip(kind === 'level')
  }, "ビートLv"), React.createElement("button", {
    type: "button",
    "data-rhythm-buddy-ranking-tab": "score",
    onClick: () => setKind('score'),
    className: chip(kind === 'score')
  }, "最高スコア")), Array.isArray(friendIds) && friendIds.length > 0 && React.createElement("div", {
    className: "flex gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-buddy-ranking-friends": true,
    "aria-pressed": friendOnly,
    onClick: () => setFriendOnly(v => !v),
    className: chip(friendOnly)
  }, "フレンドだけ")), kind === 'score' && React.createElement("div", {
    "data-rhythm-buddy-ranking-diffs": true,
    className: "flex gap-1.5 overflow-x-auto"
  }, rhythmBuddyShownDiffIds().map(id => React.createElement("button", {
    key: id,
    type: "button",
    onClick: () => setDiffId(id),
    className: chip(diffId === id)
  }, rhythmBuddyDiffShort[id]))), React.createElement("div", {
    className: "min-h-0 flex-1 space-y-1.5 overflow-y-auto"
  }, state.status === 'loading' && React.createElement("p", {
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, "読み込み中…"), state.status === 'missing' && React.createElement("p", {
    "data-rhythm-buddy-ranking-missing": true,
    className: "py-8 text-center text-sm font-bold text-amber-200"
  }, "マスモンランキングは準備中です"), state.status === 'error' && React.createElement("div", {
    className: "py-8 text-center"
  }, React.createElement("p", {
    className: "text-sm font-bold text-amber-200"
  }, "ランキングを読み込めませんでした"), React.createElement("button", {
    type: "button",
    onClick: () => {
      rhythmBuddyRankCache.delete(cacheKey);
      setRetry(n => n + 1);
    },
    className: "mt-2 min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm font-black"
  }, "もう1度読み込む")), state.status === 'ready' && shown.length === 0 && React.createElement("p", {
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, helpWrap(friendOnly ? 'フレンドのマスモンは、まだ載っていません' : 'まだ記録がありません。マルチの部屋でマスモンを呼んで、育ててみましょう')), state.status === 'ready' && shown.map((e, i) => {
    const base = ALL_PLAYER_MONSTERS[e.monsterId];
    const mine = selfId && e.breederId === selfId || !e.breederId && !!selfName && e.userName === selfName;
    const score = e.scores[diffId] || 0;
    const sub = kind === 'score' ? songName(e.songs[diffId]) || '' : `${e.lives}ライブ`;
    return React.createElement("article", {
      key: `${e.breederId || e.userName}-${e.individualId}`,
      "data-rhythm-buddy-ranking-row": i + 1,
      "data-mine": mine ? '1' : undefined,
      role: "button",
      tabIndex: 0,
      "aria-label": `${e.monName}の詳しい画面を開く`,
      onClick: () => setDetail(e),
      onKeyDown: ev => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          setDetail(e);
        }
      },
      className: `grid cursor-pointer grid-cols-[28px_32px_44px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 active:scale-[.99] ${mine ? 'border-lime-300/70 bg-lime-500/10' : i === 0 ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/5 bg-slate-900'}`
    }, React.createElement("b", {
      className: "text-center text-sm font-black text-slate-200"
    }, medal(i)), renderBreederIcon ? renderBreederIcon({
      userName: e.userName,
      icon: e.icon,
      profileFrame: e.profileFrame,
      breederId: e.breederId
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg"
    }, "👤"), React.createElement("span", {
      className: "relative block h-11 w-11 overflow-hidden rounded-lg bg-slate-800"
    }, React.createElement(DyedMonsterImage, {
      baseId: e.monsterId,
      src: masuDisplayImageUrl(base),
      alt: "",
      masuColors: e.colors,
      draggable: false,
      className: "h-full w-full object-contain"
    })), React.createElement("span", {
      className: "min-w-0 leading-tight"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black text-white"
    }, e.monName), React.createElement("small", {
      className: "block truncate text-[10px] font-bold text-slate-400"
    }, e.userName, mine ? '(あなた)' : ''), sub && React.createElement("small", {
      className: "block truncate text-[10px] font-bold text-slate-500"
    }, sub)), React.createElement("b", {
      className: "text-right text-base font-black leading-tight text-lime-200"
    }, kind === 'score' ? React.createElement(React.Fragment, null, score.toLocaleString(), React.createElement("small", {
      className: "block text-[9px] font-bold text-slate-400"
    }, "点")) : React.createElement(React.Fragment, null, "Lv.", e.beatLevel, React.createElement("small", {
      className: "block text-[9px] font-bold text-slate-400"
    }, e.beatExp.toLocaleString(), "EXP"))));
  })), detail && React.createElement(RhythmBuddyRankDetail, {
    entry: detail,
    onClose: () => setDetail(null),
    renderBreederIcon: renderBreederIcon,
    songName: songName
  }));
}
const RHYTHM_DUNGEON_INTRO_SEEN_KEY = 'mh_rhythm_dungeon_intro_seen_v1';
const RHYTHM_DUNGEON_PREVIEW_KEY = 'mh_rhythm_dungeon_preview_proto';
const rhythmDungeonPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(RHYTHM_DUNGEON_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
};
const rhythmDungeonOpen = () => RHYTHM_DUNGEON_PUBLIC_RELEASE || rhythmDungeonPreviewOn();
const RHYTHM_DUNGEON_STORY_PREVIEW_KEY = 'mh_rhythm_dungeon_story_preview_proto';
const rhythmDungeonStoryPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(RHYTHM_DUNGEON_STORY_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
};
const rhythmDungeonStoryOpen = () => RHYTHM_DUNGEON_STORY_PUBLIC_RELEASE || rhythmDungeonStoryPreviewOn();
const RHYTHM_DUNGEON_V2_PREVIEW_KEY = 'mh_rhythm_dungeon_v2_preview_proto';
const rhythmDungeonV2PreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(RHYTHM_DUNGEON_V2_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
};
const rhythmDungeonV2On = () => rhythmDungeonV2Released() || rhythmDungeonV2PreviewOn();
function RhythmDungeonV2PreviewSwitch() {
  const [on, setOn] = React.useState(() => rhythmDungeonV2PreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_DUNGEON_V2_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_DUNGEON_V2_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
  };
  return React.createElement("div", {
    "data-rhythm-dungeon-v2-preview": true,
    className: "mt-3 border-t border-violet-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-violet-200/90"
  }, "ダンジョンの違う遊びを見る(公開の前・この端末だけ)。入にしてから潜り始めると、分かれ道・呪いの階・新しい強化が出ます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-v2-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "切"), React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-v2-preview-pick": "on",
    "aria-pressed": on,
    onClick: () => set(true),
    className: `min-h-[44px] rounded-xl text-xs font-black ${on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "入")));
}
const RHYTHM_DUNGEON_CODEX_RELEASE = false;
const RHYTHM_DUNGEON_HS_PREVIEW_KEY = 'mh_rhythm_dungeon_hs_preview_proto';
const rhythmDungeonHsPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(RHYTHM_DUNGEON_HS_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
};
const rhythmDungeonCodexOn = () => RHYTHM_DUNGEON_CODEX_RELEASE === true || rhythmDungeonHsPreviewOn();
const RHYTHM_DUNGEON_NAMES_RELEASE = false;
const rhythmDungeonNamesOn = () => RHYTHM_DUNGEON_NAMES_RELEASE === true || rhythmDungeonHsPreviewOn();
const rhythmDungeonShownName = it => rhythmDungeonItemName(it, rhythmDungeonNamesOn());
const RHYTHM_DUNGEON_COMPARE_RELEASE = false;
const rhythmDungeonCompareOn = () => RHYTHM_DUNGEON_COMPARE_RELEASE === true || rhythmDungeonHsPreviewOn();
const RhythmDungeonCompareRows = ({
  next,
  now,
  slotName
}) => {
  const rows = rhythmDungeonCompareItems(next, now);
  const head = now ? `いまの${slotName}「${rhythmDungeonShownName(now)}」と比べて` : `${slotName}の枠はあいている`;
  return React.createElement("div", {
    className: "mhdg-cmp",
    "data-rhythm-dungeon-compare": true
  }, React.createElement("p", {
    className: "hd"
  }, head), rows.length ? rows.slice(0, 4).map((r, i) => React.createElement("p", {
    key: i,
    className: r.up ? 'up' : 'dn',
    "data-up": r.up ? '1' : '0'
  }, React.createElement("b", null, r.up ? '▲' : '▼'), React.createElement("span", null, r.text))) : React.createElement("p", {
    className: "eq"
  }, "効果は同じ"), rows.length > 4 ? React.createElement("p", {
    className: "more"
  }, "ほか ", rows.length - 4) : null);
};
function RhythmDungeonHsPreviewSwitch() {
  const [on, setOn] = React.useState(() => rhythmDungeonHsPreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_DUNGEON_HS_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_DUNGEON_HS_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
  };
  return React.createElement("div", {
    "data-rhythm-dungeon-hs-preview": true,
    className: "mt-3 border-t border-violet-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-violet-200/90"
  }, "ダンジョンのハクスラの追加を見る(公開の前・この端末だけ)。入にすると、装備の画面に図鑑が出ます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-hs-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "切"), React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-hs-preview-pick": "on",
    "aria-pressed": on,
    onClick: () => set(true),
    className: `min-h-[44px] rounded-xl text-xs font-black ${on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "入")));
}
function RhythmDungeonStoryPreviewSwitch({
  onChange
}) {
  const [on, setOn] = React.useState(() => rhythmDungeonStoryPreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_DUNGEON_STORY_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_DUNGEON_STORY_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
    onChange && onChange();
  };
  return React.createElement("div", {
    "data-rhythm-dungeon-story-preview": true,
    className: "mt-3 border-t border-violet-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-violet-200/90"
  }, "ビートダンジョンのお話を見る(公開の前・この端末だけ)。入にすると、HOME に着いたときにお話が届き、ダンジョンの中にひとことの帯が出ます(回想にも並びます)。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-story-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "切"), React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-story-preview-pick": "on",
    "aria-pressed": on,
    onClick: () => set(true),
    className: `min-h-[44px] rounded-xl text-xs font-black ${on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "入")));
}
function RhythmDungeonPreviewSwitch({
  onChange
}) {
  const [on, setOn] = React.useState(() => rhythmDungeonPreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_DUNGEON_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_DUNGEON_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
    onChange && onChange();
  };
  return React.createElement("div", {
    "data-rhythm-dungeon-preview": true,
    className: "mt-3 border-t border-violet-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-violet-200/90"
  }, "ビートダンジョンを見る(公開の前・この端末だけ)。入にするとモード選びに入口が出ます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "切"), React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-preview-pick": "on",
    "aria-pressed": on,
    onClick: () => set(true),
    className: `min-h-[44px] rounded-xl text-xs font-black ${on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "入")), !rhythmDungeonV2Released() && React.createElement(RhythmDungeonV2PreviewSwitch, null), !RHYTHM_DUNGEON_CODEX_RELEASE && React.createElement(RhythmDungeonHsPreviewSwitch, null));
}
const RhythmDungeonModeTiles = ({
  onDungeon,
  onEndless
}) => {
  const st = useRhythmDungeonStore();
  const week = rhythmDungeonWeekKey(Date.now());
  const left = RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), id), 0);
  const e = st.best.endless;
  const depth = e && e.week === week ? e.weekDepth : 0;
  const tile = 'mhms-card mhms-in flex min-h-[64px] min-w-0 flex-col items-start justify-center gap-0.5 px-3 text-left text-white active:scale-[.97] portrait:min-h-[36px] portrait:flex-row portrait:items-center portrait:gap-1.5 portrait:py-0.5';
  return React.createElement(React.Fragment, null, React.createElement("button", {
    "data-rhythm-mode-dungeon": true,
    type: "button",
    onClick: onDungeon,
    className: tile,
    style: {
      background: 'linear-gradient(135deg,#4c1d95,#312e81 55%,#1e1b4b)',
      boxShadow: 'inset 0 0 0 2px #a78bfa,inset 0 1px 0 rgba(255,255,255,.35)'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mhms-mark",
    style: {
      color: 'rgba(196,181,253,.2)'
    }
  }, "DUNGEON"), React.createElement("b", {
    className: "relative block whitespace-nowrap text-[18px] font-black italic leading-tight text-amber-200 portrait:text-[15px]"
  }, "ダンジョン"), React.createElement("small", {
    className: "relative block whitespace-nowrap text-[10px] font-black leading-tight text-violet-200 portrait:text-[9px]"
  }, "今日あと ", left, "回")), React.createElement("button", {
    "data-rhythm-mode-endless": true,
    type: "button",
    onClick: onEndless,
    className: tile,
    style: {
      background: 'linear-gradient(135deg,#134e4a,#0f3d3e 55%,#042f2e)',
      boxShadow: 'inset 0 0 0 2px #2dd4bf,inset 0 1px 0 rgba(255,255,255,.3)'
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mhms-mark",
    style: {
      color: 'rgba(94,234,212,.18)'
    }
  }, "ENDLESS"), React.createElement("b", {
    className: "relative block whitespace-nowrap text-[18px] font-black italic leading-tight text-teal-200 portrait:text-[15px]"
  }, "無限回廊"), React.createElement("small", {
    className: "relative block whitespace-nowrap text-[10px] font-black leading-tight text-teal-100 portrait:text-[9px]"
  }, depth > 0 ? `今週の最深 B${depth}` : 'どこまでも潜る')));
};
const RHYTHM_DUNGEON_STORE = (() => {
  let state = {
    best: rhythmDungeonNormalizeBest(null),
    run: null,
    titles: rhythmDungeonNormalizeTitles(null),
    daily: rhythmDungeonNormalizeDaily(null, ''),
    last: null,
    gear: rhythmDungeonNormalizeGear(null),
    loadout: {},
    codex: rhythmDungeonNormalizeCodex(null)
  };
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  let submitter = null;
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  const today = () => typeof rhythmBuddyDayKey === 'function' ? rhythmBuddyDayKey(Date.now()) : '';
  const readAll = async () => {
    const [best, run, titles, daily, gearRaw, loadoutRaw, codexRaw] = await Promise.all([storeGet(RHYTHM_DUNGEON_BEST_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_RUN_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_TITLES_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_DAILY_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_GEAR_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_LOADOUT_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_CODEX_KEY, null).catch(() => null)]);
    const gear = rhythmDungeonNormalizeGear(gearRaw);
    return {
      best: rhythmDungeonNormalizeBest(best),
      run: rhythmDungeonNormalizeRun(run, today()),
      titles: rhythmDungeonNormalizeTitles(titles),
      daily: rhythmDungeonNormalizeDaily(daily, today()),
      last: state.last,
      gear,
      loadout: rhythmDungeonNormalizeLoadout(loadoutRaw, gear),
      codex: rhythmDungeonNormalizeCodex(codexRaw, gear)
    };
  };
  const api = {
    get: () => state,
    today,
    load() {
      chain = chain.then(async () => {
        try {
          state = await readAll();
        } catch (_) {}
        loaded = true;
        emit();
      });
      return chain;
    },
    update(fn) {
      let out = null;
      chain = chain.then(async () => {
        if (!loaded) {
          try {
            state = await readAll();
          } catch (_) {}
          loaded = true;
        }
        const patch = fn(state);
        if (!patch) return;
        const next = {
          ...state,
          ...patch
        };
        const runVal = 'run' in patch ? patch.run && !patch.run.ended ? patch.run : null : undefined;
        if (runVal) await storeSet(RHYTHM_DUNGEON_RUN_KEY, runVal);
        if ('best' in patch) await storeSet(RHYTHM_DUNGEON_BEST_KEY, patch.best);
        if ('titles' in patch) await storeSet(RHYTHM_DUNGEON_TITLES_KEY, patch.titles);
        if ('daily' in patch) await storeSet(RHYTHM_DUNGEON_DAILY_KEY, patch.daily);
        if ('gear' in patch) await storeSet(RHYTHM_DUNGEON_GEAR_KEY, patch.gear);
        if ('loadout' in patch) await storeSet(RHYTHM_DUNGEON_LOADOUT_KEY, patch.loadout);
        if ('codex' in patch) await storeSet(RHYTHM_DUNGEON_CODEX_KEY, patch.codex);
        if (runVal === null) await storeSet(RHYTHM_DUNGEON_RUN_KEY, null);
        state = next;
        out = patch;
        emit();
        if (patch.last && patch.last.course === 'endless' && !patch.last.assisted && !patch.last.preview && !patch.last.crossed && submitter) {
          const snap = state;
          Promise.resolve().then(() => submitter(snap)).catch(() => {});
        }
        if (patch.last && patch.last.course === 'endless' && typeof beatQuestEndlessKeeper === 'function') void beatQuestEndlessKeeper(patch.last).catch(() => {});
      });
      return chain.then(() => out);
    },
    buy(cost, fn) {
      let out = {
        ok: false,
        reason: 'shop'
      };
      chain = chain.then(async () => {
        if (!loaded) {
          try {
            state = await readAll();
          } catch (_) {}
          loaded = true;
        }
        const run = fn(state);
        if (!run) return;
        const price = Math.max(0, Math.floor(Number(cost) || 0));
        const pay = rhythmEventPointsQueue.then(async () => {
          const before = await loadRhythmEventPoints();
          if (before < price) return {
            ok: false,
            reason: 'points',
            points: before
          };
          if (!(await storeSet(RHYTHM_EVENT_POINTS_KEY, before - price, false))) {
            try {
              await storeSet(RHYTHM_EVENT_POINTS_KEY, before, false);
            } catch (_) {}
            return {
              ok: false,
              reason: 'save'
            };
          }
          return {
            ok: true,
            points: before - price
          };
        });
        rhythmEventPointsQueue = pay.catch(() => {});
        let paid;
        try {
          paid = await pay;
        } catch (_) {
          out = {
            ok: false,
            reason: 'save'
          };
          return;
        }
        if (!paid.ok) {
          out = paid;
          return;
        }
        let saved = false;
        try {
          saved = (await storeSet(RHYTHM_DUNGEON_RUN_KEY, run)) !== false;
        } catch (_) {
          saved = false;
        }
        if (!saved) {
          try {
            await storeSet(RHYTHM_DUNGEON_RUN_KEY, state.run || null);
          } catch (_) {}
          try {
            await addRhythmEventPoints(price);
          } catch (_) {}
          out = {
            ok: false,
            reason: 'save'
          };
          return;
        }
        state = {
          ...state,
          run
        };
        out = paid;
        emit();
      });
      return chain.then(() => out);
    },
    setSubmitter(fn) {
      submitter = typeof fn === 'function' ? fn : null;
    },
    async ensureKey() {
      let k = state.best && state.best.k;
      if (k) return k;
      await api.update(s => {
        if (s.best.k) return null;
        k = (typeof beatRankNewKey === 'function' ? beatRankNewKey() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '');
        return {
          best: {
            ...s.best,
            k
          }
        };
      });
      return state.best && state.best.k || k;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
  return api;
})();
const useRhythmDungeonStore = () => {
  const [s, setS] = React.useState(RHYTHM_DUNGEON_STORE.get());
  React.useEffect(() => {
    const off = RHYTHM_DUNGEON_STORE.subscribe(setS);
    RHYTHM_DUNGEON_STORE.load();
    return off;
  }, []);
  const [, setDay] = React.useState(() => RHYTHM_DUNGEON_STORE.today());
  React.useEffect(() => {
    const check = () => {
      const d = RHYTHM_DUNGEON_STORE.today();
      setDay(d0 => d0 === d ? d0 : d);
    };
    const t = setInterval(check, 30000);
    const onVis = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') check();
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(t);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  return s;
};
const rhythmDungeonDailyToday = daily => {
  const day = RHYTHM_DUNGEON_STORE.today();
  return daily && daily.day === day ? daily : rhythmDungeonNormalizeDaily(null, day);
};
const rhythmDungeonPickableIds = () => {
  const ids = (typeof rhythmDemoSongs === 'function' ? rhythmDemoSongs(RHYTHM_SONGS) : []).map(s => s.songId);
  if (typeof rhythmSongLocked !== 'function' || typeof RHYTHM_SONG_OWNED === 'undefined') return ids;
  const owned = RHYTHM_SONG_OWNED.get();
  return ids.filter(id => !rhythmSongLocked(id, owned));
};
const rhythmDungeonUnlockedFn = bestRecords => (songId, diffId) => typeof rhythmDifficultyUnlocked === 'function' ? rhythmDifficultyUnlocked(songId, diffId, bestRecords) : true;
const rhythmDungeonSongOf = songId => (RHYTHM_SONGS || []).find(s => s && s.songId === songId) || null;
const rhythmDungeonDiffOf = diffId => (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : RHYTHM_DIFFICULTIES).find(d => d.id === diffId) || null;
const rhythmDungeonCloseRun = (st, run0) => {
  const run = run0 && rhythmDungeonCrossedV2Start(run0, Date.now()) ? {
    ...run0,
    crossed: true
  } : run0;
  const best = rhythmDungeonMergeBest(st.best, run, Date.now());
  const newMarks = rhythmDungeonNewTitles(st.titles, run);
  const titles = newMarks.length ? {
    ...st.titles,
    [run.course]: [...st.titles[run.course], ...newMarks]
  } : st.titles;
  if (run && run.v2) {
    const home = rhythmDungeonBringHome(st.gear, run);
    return {
      run: null,
      best,
      titles,
      gear: home.gear,
      codex: rhythmDungeonNormalizeCodex(rhythmDungeonCodexAddRun(st.codex, run), home.gear),
      last: {
        ...run,
        newMarks,
        brought: home.brought,
        overflow: home.overflow
      }
    };
  }
  return {
    run: null,
    best,
    titles,
    last: {
      ...run,
      newMarks
    }
  };
};
const rhythmDungeonFinishFloor = async result => {
  let reward = 0;
  await RHYTHM_DUNGEON_STORE.update(st => {
    const run = st.run;
    if (!run || !run.next) return null;
    const endLife = Number.isFinite(Number(result && result.dungeonEndLife)) ? Number(result.dungeonEndLife) : result && result.cleared === false ? 0 : RHYTHM_DUNGEON_LIFE;
    const out = rhythmDungeonAfterFloor(run, result, endLife, run.next);
    reward = out.reward;
    if (out.state.ended) return rhythmDungeonCloseRun(st, out.state);
    return {
      run: out.state
    };
  });
  if (reward > 0 && typeof addRhythmEventPoints === 'function') {
    try {
      await addRhythmEventPoints(reward);
    } catch (_) {}
  }
  return reward;
};
const rhythmDungeonAbandonFloor = () => RHYTHM_DUNGEON_STORE.update(st => st.run && st.run.next ? rhythmDungeonCloseRun(st, rhythmDungeonRetreat({
  ...st.run,
  next: null
})) : null);
const RHYTHM_DUNGEON_CSS = `
.mhdg-sty{flex-shrink:0;display:flex;flex-direction:column;gap:6px;width:100%;text-align:left;margin-bottom:8px;padding:8px 12px;border-radius:14px;border:1px solid #f0abfc88;background:rgba(40,12,70,.92);color:#f1f5f9;font-family:inherit}
.mhdg-sty.milestone{border-color:#38bdf8;background:linear-gradient(90deg,rgba(8,47,73,.95),rgba(30,27,75,.95))}
.mhdg-sty .k{font-size:11px;font-weight:900;letter-spacing:.12em;color:#7dd3fc}
.mhdg-sty .d{display:flex;gap:10px;align-items:center}
.mhdg-sty img{width:44px;height:44px;border-radius:999px;object-fit:cover;object-position:50% 14%;border:2px solid #f9a8d4;background:#2a1450;flex-shrink:0}
.mhdg-sty.milestone img{border-color:#7dd3fc}
.mhdg-sty .p{display:flex;flex-direction:column;min-width:0}
.mhdg-sty .nm{font-size:11px;font-weight:900;color:#f9a8d4}
.mhdg-sty.milestone .nm{color:#7dd3fc}
.mhdg-sty .t{font-size:14px;font-weight:700;line-height:1.45}
.mhdg{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#f1f5f9;background:radial-gradient(120% 60% at 50% 0%,rgba(168,85,247,.32),transparent 60%),#0b0620}
.mhdg-hd{display:flex;align-items:center;gap:8px;min-height:52px;padding:4px 12px 0;flex-shrink:0}
.mhdg-back{display:flex;align-items:center;gap:4px;min-height:44px;padding:0 4px;font-size:13px;font-weight:900;white-space:nowrap}
.mhdg-ey{font-size:10px;font-weight:900;letter-spacing:.18em;color:#f0abfc;margin-left:auto;white-space:nowrap}
.mhdg-h1{font-size:20px;font-weight:900;font-style:italic;color:#fde68a;line-height:1.2;white-space:nowrap}
.mhdg-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:0 12px;overflow-y:auto}
.mhdg-col{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}
.mhdg-foot{display:flex;gap:8px;padding:8px 12px 12px;flex-shrink:0}
.mhdg-foot>.mhg-plate{flex:1;min-width:0}
.mhdg-foot>.mhg-plate.thin{flex:0 0 38%}
.mhdg-gate{position:relative;flex:1;min-height:150px;border-radius:16px;overflow:hidden;border:1px solid rgba(167,139,250,.5);background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 22px),radial-gradient(60% 70% at 50% 100%,#000 0,#1e1b4b 60%,#2e1065 100%)}
.mhdg-door{position:absolute;left:50%;bottom:0;width:52%;height:78%;transform:translateX(-50%);border-radius:999px 999px 0 0;border:3px solid #7c3aed;background:radial-gradient(80% 90% at 50% 100%,#000 30%,#1e1b4b 100%)}
.mhdg-rec{position:absolute;top:10px;font-size:10px;font-weight:700;color:#c4b5fd}
.mhdg-rec b{display:block;font-size:20px;font-weight:900;font-style:italic;color:#fff;line-height:1.2}
.mhdg-face{position:absolute;right:8px;bottom:8px;width:64px;height:64px;border-radius:999px;border:2px solid #f472b6;object-fit:cover;background:#1e1b4b}
.mhdg-say{position:absolute;right:78px;bottom:14px;max-width:52%;padding:5px 8px;border-radius:12px;border:2px solid #f472b6;background:rgba(15,10,35,.92);font-size:11px;font-weight:900;line-height:1.4}
.mhdg-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.mhdg-seg button{min-height:56px;border-radius:12px;border:1px solid #475569;background:linear-gradient(#334155 0 50%,#1e293b 50% 100%);box-shadow:0 2px 0 #0f172a;line-height:1.3}
.mhdg-seg button b{display:block;font-size:13px;font-weight:900}
.mhdg-seg button small{display:block;font-size:11px;font-weight:700;color:#94a3b8}
.mhdg-seg button.on{border:2px solid #fde047;background:#3b0764;box-shadow:inset 0 2px 4px rgba(0,0,0,.5);transform:translateY(2px)}
.mhdg-seg button:disabled{opacity:.45}
.mhdg-rule{display:flex;gap:6px}
.mhdg-rule span{flex:1;min-width:0;text-align:center;padding:5px 2px;border-radius:12px;background:rgba(18,10,44,.72);border:1px solid rgba(255,255,255,.12);font-size:10px;font-weight:700;color:#cbd5e1;line-height:1.35}
.mhdg-rule span b{display:block;font-size:13px;font-weight:900;color:#fff}
.mhdg-note{font-size:11px;font-weight:700;color:#cbd5e1;text-align:center}
.mhdg-life{display:flex;align-items:center;gap:8px}
.mhdg-bar{position:relative;flex:1;height:12px;border-radius:999px;background:#1e1b3a;border:1px solid rgba(255,255,255,.15);overflow:hidden}
.mhdg-bar i{position:absolute;left:0;top:0;bottom:0;background:#f472b6}
.mhdg-top{display:flex;gap:8px}
.mhdg-hero{flex:1;min-width:0;padding:8px 10px;border-radius:16px;border:2px solid #fde047;background:rgba(66,32,6,.55)}
.mhdg-hero small{display:block;font-size:11px;font-weight:700;color:#fde68a}
.mhdg-hero b{font-size:28px;font-weight:900;font-style:italic;line-height:1.1;font-variant-numeric:tabular-nums}
.mhdg-hero b small{display:inline;font-size:13px;color:#fda4af;font-style:normal;margin-left:6px}
.mhdg-next{width:108px;flex-shrink:0;border-radius:16px;border:1px solid #7c3aed;background:rgba(46,16,101,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px;text-align:center}
.mhdg-next.boss{border-color:#be123c;background:rgba(76,5,25,.6)}
.mhdg-next .q{width:56px;height:56px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:900;color:#c4b5fd;background:repeating-linear-gradient(45deg,#1e1b4b 0 6px,#2e1065 6px 12px)}
.mhdg-next b{font-size:11px;font-weight:900;white-space:nowrap}
.mhdg-next small{font-size:10px;font-weight:700;color:#fda4af;white-space:nowrap}
.mhdg-boons{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:11px;font-weight:700;color:#94a3b8}
.mhdg-boon{display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:28px;padding:0 6px;border-radius:8px;font-size:11px;font-weight:900;white-space:nowrap;border:1px solid}
.mhdg-boon.life200{color:#fecdd3;border-color:#fb7185;background:#4c0519}
.mhdg-boon.heal80{color:#bbf7d0;border-color:#34d399;background:#064e3b}
.mhdg-boon.wide{color:#bae6fd;border-color:#38bdf8;background:#082f49}
.mhdg-boon.x2{color:#fde68a;border-color:#f59e0b;background:#451a03}
.mhdg-boon.combo{color:#f5d0fe;border-color:#d946ef;background:#3b0764}
.mhdg-boon.redraw{color:#e2e8f0;border-color:#94a3b8;background:#1e293b}
.mhdg-boon.bossguard{color:#fecdd3;border-color:#be123c;background:#3f0a1f}
.mhdg-boon.foresight{color:#c7d2fe;border-color:#818cf8;background:#1e1b4b}
.mhdg-boon.cursebreak{color:#fbcfe8;border-color:#db2777;background:#500724}
.mhdg-boon.perfect{color:#fef9c3;border-color:#eab308;background:#422006}
.mhdg-doors{flex:1;min-height:200px;display:grid;grid-template-rows:minmax(0,1fr);gap:8px;align-items:end;padding-top:4px}
.mhdg-dr{position:relative;height:100%;max-height:300px;min-height:180px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 4px 8px;border-radius:999px 999px 12px 12px;border:2px solid #6d28d9;background:linear-gradient(#2e1065 0 60%,#1e0a46 60%);box-shadow:0 4px 0 rgba(0,0,0,.5);text-align:center;color:#f1f5f9;font-family:inherit}
.mhdg-dr .in{position:absolute;left:12%;right:12%;top:8%;bottom:36%;border-radius:999px 999px 6px 6px;background:radial-gradient(80% 90% at 50% 100%,#000 25%,rgba(0,0,0,.4) 100%)}
.mhdg-dr .st{position:absolute;left:50%;top:27%;transform:translate(-50%,-50%) rotate(-8deg);width:52px;height:52px;border-radius:999px;border:3px solid #a78bfa;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#ddd6fe;font-family:"Noto Serif JP","Hiragino Mincho ProN",serif;background:rgba(0,0,0,.35)}
.mhdg-dr b{position:relative;font-size:13px;font-weight:900;white-space:nowrap;line-height:1.3}
.mhdg-dr small{position:relative;display:block;font-size:10px;font-weight:700;line-height:1.4;color:#e2e8f0;min-height:28px}
.mhdg-dr .gain{position:relative;margin-top:4px;font-size:10px;font-weight:900;line-height:16px;padding:0 6px;border-radius:6px;white-space:nowrap;background:#4c1d95;color:#ede9fe}
.mhdg-dr.curse{border-color:#be123c;background:linear-gradient(#4c0519 0 60%,#2a0410 60%)}
.mhdg-dr.curse .st{border-color:#fb7185;color:#fecdd3}
.mhdg-dr.curse .gain{background:#9f1239;color:#fff}
.mhdg-dr.rest{border-color:#047857;background:linear-gradient(#022c22 0 60%,#011c16 60%)}
.mhdg-dr.rest .st{border-color:#34d399;color:#a7f3d0}
.mhdg-dr.rest .gain{background:#065f46;color:#a7f3d0}
.mhdg-dr.ante{border-color:#b45309;background:linear-gradient(#451a03 0 60%,#2a1002 60%)}
.mhdg-dr.ante .st{border-color:#fbbf24;color:#fde68a}
.mhdg-dr.ante .gain{background:#78350f;color:#fde68a}
.mhdg-dr.mystery{border-color:#64748b;background:linear-gradient(#1e293b 0 60%,#0f172a 60%)}
.mhdg-dr.mystery .st{border-color:#94a3b8;color:#e2e8f0}
.mhdg-dr.mystery .gain{background:#334155;color:#e2e8f0}
.mhdg-dr.on{border-color:#fde047;border-width:3px;transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.5),0 0 18px rgba(253,224,71,.35)}
.mhdg-curse{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:14px;border:2px solid #fde047;background:rgba(76,5,25,.7);text-align:left;width:100%}
.mhdg-curse .k{flex-shrink:0;font-size:11px;font-weight:900;padding:2px 6px;border-radius:6px;background:#be123c;color:#fff}
.mhdg-curse p{flex:1;min-width:0;font-size:13px;font-weight:900;line-height:1.4}
.mhdg-curse p small{display:block;font-size:11px;font-weight:700;color:#fecdd3}
.mhdg-sayrow{display:flex;align-items:center;gap:8px}
.mhdg-sayrow img{width:44px;height:44px;border-radius:999px;border:2px solid #f472b6;object-fit:cover;object-position:50% 18%;background:#1e1b4b;flex-shrink:0}
.mhdg-sayrow p{flex:1;min-width:0;padding:6px 10px;border-radius:14px;border:2px solid #f472b6;background:rgba(15,10,35,.92);font-size:11px;font-weight:900;line-height:1.5;word-break:auto-phrase}
.mhdg-swap{display:flex;flex-direction:column;gap:8px}
.mhdg-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhdg-slot{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(18,10,44,.78);color:#f1f5f9;font-family:inherit;min-height:44px}
.mhdg-slot.on{border:2px solid #fde047;background:rgba(66,32,6,.6)}
.mhdg-slot .lb{font-size:10px;font-weight:700;color:#94a3b8}
.mhdg-slot .nm,.mhdg-it .nm{display:block;max-width:100%;font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:16px;line-height:16px}
.mhdg-tabs4{grid-template-columns:repeat(4,minmax(0,1fr))}
.mhdg-tabs4 button{min-height:44px}
.mhdg-tabs5{grid-template-columns:repeat(5,minmax(0,1fr))}
.mhdg-tabs5 button{min-height:44px}
.mhdg-cdx{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:6px}
.mhdg-cdx-n{display:flex;align-items:baseline;gap:4px;font-size:13px;font-weight:900;color:#e2e8f0}
.mhdg-cdx-n b{font-size:20px;color:#fde047;font-variant-numeric:tabular-nums}
.mhdg-cdx-n span{font-size:13px;color:#c4b5fd}
.mhdg-cdx-n em{margin-left:auto;font-style:normal;font-size:11px;padding:0 8px;line-height:20px;border-radius:8px;background:#064e3b;color:#a7f3d0;border:1px solid #34d399}
.mhdg-it.unk .nm{color:#64748b}
.mhdg-gic.unk{opacity:.55}
.mhdg-gic.unk b{position:relative;z-index:1;font-size:16px;font-weight:900;color:#94a3b8}
.mhdg-inv{flex:1 1 0;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:min-content;align-content:start;gap:6px;padding-bottom:4px}
.mhdg-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(18,10,44,.7);color:#e2e8f0;font-family:inherit;min-height:72px}
.mhdg-it.on{border:2px solid #fde047}
.mhdg-it .nm{font-size:10px;font-weight:700}
.mhdg-it .eq,.mhdg-it .nw{position:absolute;top:2px;z-index:3;font-size:10px;font-weight:900;line-height:14px;padding:0 4px;border-radius:5px}
.mhdg-it .eq{left:2px;background:#065f46;color:#a7f3d0}
.mhdg-it .nw{right:2px;background:#dc2626;color:#fff}
.mhdg-dt{border-radius:16px;border:1px solid rgba(255,255,255,.16);background:rgba(18,10,44,.85);padding:8px 10px;min-height:88px}
.mhdg-dt h3{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:900;white-space:nowrap}
.mhdg-dt h3 .t{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mhdg-dt h3 em{font-style:normal;font-size:10px;padding:0 6px;line-height:16px;border-radius:6px;flex-shrink:0}
.mhdg-dt h3 em.r-N{background:#334155;color:#e2e8f0}.mhdg-dt h3 em.r-U{background:#0c4a6e;color:#bae6fd}.mhdg-dt h3 em.r-R{background:#3b0764;color:#f5d0fe}.mhdg-dt h3 em.r-L{background:#422006;color:#fde68a}
.mhdg-dt h3 em.lk{background:#1e293b;color:#cbd5e1}
.mhdg-dt p{font-size:11px;font-weight:700;line-height:1.55;color:#e2e8f0}
.mhdg-dt p.cmp{color:#c4b5fd}
.mhdg-cmp{margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,.12)}
.mhdg-cmp p{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.55;color:#e2e8f0}
.mhdg-cmp p.hd{color:#c4b5fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.mhdg-cmp p b{width:14px;flex-shrink:0;text-align:center}
.mhdg-cmp p.up b,.mhdg-cmp p.up span{color:#fde047}
.mhdg-cmp p.dn b,.mhdg-cmp p.dn span{color:#f87171}
.mhdg-cmp p.eq,.mhdg-cmp p.more{color:#cbd5e1}
.mhdg-found .mhdg-cmp{border:1px solid rgba(255,255,255,.16);border-radius:12px;background:rgba(18,10,44,.85);padding:4px 10px;margin:6px 0 2px}
.mhdg-foot3>.mhg-plate.thin{flex:1 1 0}
.mhdg-foot3>.mhg-plate:not(.thin){flex:1.3 1 0}
.mhdg-dr.treasure{border-color:#b45309;background:linear-gradient(#451a03 0 60%,#2a1002 60%)}
.mhdg-dr.treasure .st{border-color:#fbbf24;color:#fde68a}
.mhdg-dr.treasure .gain{background:#78350f;color:#fde68a}
.mhdg-dr.altar{border-color:#7e22ce;background:linear-gradient(#3b0764 0 60%,#240440 60%)}
.mhdg-dr.altar .st{border-color:#e879f9;color:#f5d0fe}
.mhdg-dr.altar .gain{background:#86198f;color:#fff}
.mhdg-boon.shield{color:#e2e8f0;border-color:#a8a29e;background:#292524}
.mhdg-boon.revive{color:#fed7aa;border-color:#f97316;background:#431407}
.mhdg-gic{position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;clip-path:polygon(50% 0,100% 14%,100% 62%,50% 100%,0 62%,0 14%);background:#475569}
.mhdg-gic::after{content:"";position:absolute;inset:3px;clip-path:inherit;background:#1c1917}
.mhdg-gic img{position:relative;z-index:1;width:64%;height:64%;object-fit:contain}
.mhdg-gic img.face{border-radius:999px;object-fit:cover;object-position:50% 18%}
.mhdg-gic.empty{background:#334155;opacity:.6}
.mhdg-gic.r-N{background:#94a3b8}.mhdg-gic.r-U{background:#38bdf8}.mhdg-gic.r-R{background:#c084fc}.mhdg-gic.r-L{background:#facc15}
.mhdg-gic .pl{position:absolute;z-index:2;right:12%;bottom:14%;font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 0 #000}
.mhdg-loot-art{position:relative;flex:1 1 0;min-height:132px;width:100%;display:flex;align-items:center;justify-content:center}
.mhdg-loot-art::before{content:"";position:absolute;width:200px;height:200px;border-radius:999px;background:radial-gradient(closest-side,rgba(192,132,252,.5),rgba(192,132,252,0))}
.mhdg-rar{position:absolute;left:calc(50% + 40px);top:4px;transform:rotate(10deg);z-index:2;padding:2px 10px;border-radius:8px;border:2px solid;font-size:16px;font-weight:900;white-space:nowrap}
.mhdg-rar.r-N{border-color:#94a3b8;background:#1e293b;color:#e2e8f0}.mhdg-rar.r-U{border-color:#38bdf8;background:#082f49;color:#bae6fd}
.mhdg-rar.r-R{border-color:#c084fc;background:#3b0764;color:#f5d0fe}.mhdg-rar.r-L{border-color:#facc15;background:#422006;color:#fde68a}
.mhdg-loot-nm{font-size:20px;font-weight:900;line-height:1.2;text-align:center;white-space:nowrap}
.mhdg-loot-nm{max-width:100%;overflow:hidden;text-overflow:ellipsis}.mhdg-loot-nm.s16{font-size:16px}.mhdg-loot-nm.s13{font-size:13px}
.mhdg-loot-art.shine-R::before{width:220px;height:220px;background:radial-gradient(closest-side,rgba(192,132,252,.75),rgba(192,132,252,0))}
.mhdg-loot-art.shine-L::before{width:240px;height:240px;background:radial-gradient(closest-side,rgba(250,204,21,.8),rgba(250,204,21,0))}
.mhdg-loot-art.shine-L::after{content:"";position:absolute;width:250px;height:250px;border-radius:999px;background:repeating-conic-gradient(rgba(253,224,71,.35) 0 8deg,rgba(253,224,71,0) 8deg 30deg);-webkit-mask:radial-gradient(closest-side,#000 40%,transparent);mask:radial-gradient(closest-side,#000 40%,transparent);animation:mhdg-rays 9s linear infinite}
@keyframes mhdg-rays{to{transform:rotate(360deg)}}
.mhdg-loot-art.shine-L::after{z-index:0}.mhdg-loot-art.shine-L .mhdg-gic{z-index:1}
@media (prefers-reduced-motion:reduce){.mhdg-loot-art.shine-L::after{animation:none}}
.mhdg-it.rf-R{border-color:#c084fc}
.mhdg-it.rf-L{border-color:#facc15;background:linear-gradient(180deg,rgba(66,32,6,.85),rgba(18,10,44,.7))}
.mhdg-it.rf-L.on,.mhdg-it.rf-R.on{border:2px solid #fde047}
.mhdg-loot-sl{font-size:11px;font-weight:700;color:#c4b5fd}
.mhdg-fx{width:100%;border-radius:16px;border:2px solid #c084fc;background:rgba(18,10,44,.85);padding:8px 12px;display:flex;flex-direction:column;gap:4px}
.mhdg-fx.r-N{border-color:#94a3b8}.mhdg-fx.r-U{border-color:#38bdf8}.mhdg-fx.r-L{border-color:#facc15}
.mhdg-fx .r{display:grid;grid-template-columns:44px minmax(0,1fr);gap:6px;align-items:center;font-size:13px;font-weight:900;line-height:1.4}
.mhdg-fx .r .t{font-size:10px;font-weight:900;text-align:center;border-radius:6px;line-height:16px}
.mhdg-fx .main .t{background:#c084fc;color:#2e1065}
.mhdg-fx .sub .t{background:#334155;color:#e2e8f0}
.mhdg-reveal .mhdg-curse{width:calc(100% - 24px);max-width:420px}
.mhdg-reveal .mhdg-sayrow{width:calc(100% - 24px);max-width:420px;text-align:left}
.mhdg-reveal .mhdg-sayrow img{width:40px;height:40px;aspect-ratio:auto;border-radius:999px;border:2px solid #22d3ee;object-fit:cover;object-position:50% 14%}
.mhdg-curse.boss{border-color:#fb7185;background:rgba(66,32,6,.7)}
.mhdg-curse.boss .k{background:#b45309}
.mhdg-boon.marvheal{color:#fbcfe8;border-color:#f472b6;background:#500724}
.mhdg-boon.chainheal{color:#fde68a;border-color:#f59e0b;background:#422006}
.mhdg-boon.drain{color:#a7f3d0;border-color:#10b981;background:#022c22}
.mhdg-boon.buddy{color:#cffafe;border-color:#22d3ee;background:#083344}
.mhdg-dr.shop{border-color:#ca8a04;background:linear-gradient(#422006 0 60%,#2a1503 60%)}
.mhdg-dr.shop .st{border-color:#facc15;color:#fef08a}
.mhdg-dr.shop .gain{background:#854d0e;color:#fef9c3}
.mhdg-dr.helper{border-color:#0891b2;background:linear-gradient(#083344 0 60%,#04202b 60%)}
.mhdg-dr.helper .st{border-color:#22d3ee;color:#cffafe}
.mhdg-dr.helper .gain{background:#155e75;color:#cffafe}
.mhdg-shop{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:8px}
.mhdg-shop>*{flex-shrink:0}
.mhdg-shop .mhdg-card{min-height:56px}
.mhdg-shop .mhdg-card .mhdg-boon{width:44px;height:44px;font-size:15px}
.mhdg-shop .mhdg-card .mhdg-boon.long{font-size:12px}
.mhdg-shop .mhdg-card[disabled]{opacity:.45}
.mhdg-shop .mhdg-card .pr{margin-left:auto;flex-shrink:0;font-size:13px;font-weight:900;color:#fde68a;white-space:nowrap}
.mhdg-shop .mhdg-card .pr.done{color:#94a3b8}
.mhdg-wallet{display:flex;align-items:baseline;gap:6px;font-size:12px;font-weight:700;color:#cbd5e1}
.mhdg-wallet b{font-size:20px;font-weight:900;color:#fde68a}
.mhdg-boon.backwater{color:#fecaca;border-color:#ef4444;background:#450a0a}
.mhdg-floors{display:flex;flex-direction:column;gap:4px}
.mhdg-fl{display:flex;align-items:center;gap:8px;height:30px;padding:0 10px;border-radius:8px;font-size:13px;font-weight:900;border:1px solid rgba(255,255,255,.1);background:rgba(30,27,58,.7);color:#64748b}
.mhdg-fl .n{width:40px;font-style:italic;flex-shrink:0}
.mhdg-fl .s{flex:1;min-width:0;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhdg-fl img{width:22px;height:22px;border-radius:4px;object-fit:cover;flex-shrink:0}
.mhdg-fl .tag{font-size:10px;font-weight:900;padding:0 5px;border-radius:6px;line-height:16px;background:#be123c;color:#fff;white-space:nowrap}
.mhdg-fl.done{color:#a7f3d0;border-color:#065f46;background:#022c22}
.mhdg-fl.now{color:#0f172a;border:2px solid #fde047;background:linear-gradient(#fef08a 0 50%,#facc15 50% 100%)}
.mhdg-reveal{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}
.mhdg-reveal img{width:min(56vw,200px);aspect-ratio:1;border-radius:12px;object-fit:cover;border:2px solid #fde047}
.mhdg-reveal b{font-size:16px;font-weight:900}
.mhdg-reveal .d{font-size:13px;font-weight:900;color:#fde68a}
.mhdg-cards{flex:1;min-height:0;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:8px}
.mhdg-card{position:relative;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(18,10,44,.78);box-shadow:0 3px 0 rgba(0,0,0,.45);text-align:left;min-height:64px}
.mhdg-card::after{content:"";position:absolute;right:0;bottom:0;width:14px;height:14px;background:linear-gradient(135deg,transparent 50%,#fbbf24 50%)}
.mhdg-card:active{transform:translateY(3px);box-shadow:none}
.mhdg-card.on{border:2px solid #fde047;background:rgba(66,32,6,.7);transform:translateY(3px);box-shadow:none}
.mhdg-card .mhdg-boon{width:64px;height:64px;font-size:20px;font-style:italic;border-width:2px;border-radius:12px;flex-shrink:0}
.mhdg-card .mhdg-boon.long{font-size:15px}
.mhdg-card b{display:block;font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap}
.mhdg-card small{display:block;font-size:11px;font-weight:700;color:#cbd5e1;line-height:1.45}
.mhdg-card .kind{position:absolute;right:8px;top:6px;font-size:10px;font-weight:900;padding:0 5px;line-height:15px;border-radius:5px;background:#065f46;color:#a7f3d0}
.mhdg-band{text-align:center;padding:6px 0;background:#1e1b4b;border-top:2px solid #7c3aed;border-bottom:2px solid #7c3aed;margin-top:12px;flex-shrink:0}
.mhdg-band b{font-size:20px;font-weight:900;font-style:italic;color:#fde68a}
.mhdg-band.down{background:#3f0a1f;border-color:#be123c}
.mhdg-band.down b{color:#fecdd3}
.mhdg-depth{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.mhdg-depth-n{display:flex;flex-direction:column;align-items:center;flex-shrink:0}
.mhdg-depth small{font-size:11px;font-weight:700;color:#c4b5fd}
.mhdg-depth b{font-size:64px;font-weight:900;font-style:italic;line-height:1;text-shadow:0 4px 0 #4c1d95}
.mhdg-stand{flex:1 1 0;height:0;min-height:0;max-height:260px;width:100%;object-fit:contain;object-position:50% 100%;margin-top:4px}
.mhdg.inf{background:radial-gradient(120% 60% at 50% 0%,rgba(20,184,166,.28),transparent 60%),#04131a}
.mhdg.inf .mhdg-h1{color:#99f6e4}
.mhdg.inf .mhdg-gate{border-color:rgba(45,212,191,.5);background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 22px),radial-gradient(60% 70% at 50% 100%,#000 0,#042f2e 60%,#134e4a 100%)}
.mhdg.inf .mhdg-door{border-color:#14b8a6}
.mhdg.inf .mhdg-rec{color:#99f6e4}
.mhdg-tiers{display:flex;flex-direction:column;gap:6px}
.mhdg-tier{display:flex;align-items:center;gap:8px;min-height:52px;padding:0 10px;border-radius:12px;border:1px solid #475569;background:linear-gradient(#334155 0 50%,#1e293b 50% 100%);box-shadow:0 2px 0 #0f172a;text-align:left}
.mhdg-tier.on{border:2px solid #fde047;background:#3b0764;box-shadow:inset 0 2px 4px rgba(0,0,0,.5);transform:translateY(2px)}
.mhdg-tier:disabled{opacity:.5}
.mhdg-tier .nm{min-width:0;flex:1}
.mhdg-tier .nm b{display:block;font-size:13px;font-weight:900}
.mhdg-tier .nm small{display:block;font-size:11px;font-weight:700;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhdg-tier.on .nm small{color:#e9d5ff}
.mhdg-tier .fl2{font-size:16px;font-weight:900;font-style:italic;white-space:nowrap}
.mhdg-tier .left{display:flex;gap:3px}
.mhdg-tier .left i{width:10px;height:10px;border-radius:999px;background:#fde047;box-shadow:0 0 0 1px #713f12}
.mhdg-tier .left i.off{background:#334155;box-shadow:0 0 0 1px #475569}
.mhdg-tier .clr{font-size:10px;font-weight:900;padding:0 5px;line-height:15px;border-radius:5px;background:#065f46;color:#a7f3d0;white-space:nowrap}
.mhdg-band.clear{background:#422006;border-color:#f59e0b}
.mhdg-band.clear b{color:#fde68a}
.mhdg.inf .mhdg-band{background:#042f2e;border-color:#14b8a6}
.mhdg.inf .mhdg-band b{color:#99f6e4}
.mhdg-stamp{display:inline-block;margin-bottom:6px;padding:2px 12px;border:3px solid #f59e0b;border-radius:10px;color:#fde68a;font-size:20px;font-weight:900;transform:rotate(-6deg);background:rgba(66,32,6,.6)}
.mhdg-rank{list-style:none;display:flex;flex-direction:column;gap:4px;padding-bottom:12px}
.mhdg-rank li{display:flex;align-items:center;gap:8px;min-height:36px;padding:0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(4,47,46,.6)}
.mhdg-rank li.top{border-color:#fde047}
.mhdg-rank .p{width:28px;font-size:13px;font-weight:900;font-style:italic;text-align:right;color:#99f6e4;flex-shrink:0}
.mhdg-rank .nm{flex:1;min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhdg-rank b{font-size:16px;font-weight:900;font-style:italic;white-space:nowrap}
.mhdg-rank small{width:84px;text-align:right;font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhdg-sum{border:2px solid #fde047;border-radius:16px;background:rgba(66,32,6,.45);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;padding:8px 4px}
.mhdg-sum small{display:block;font-size:11px;font-weight:700;color:#fde68a}
.mhdg-sum b{display:block;font-size:20px;font-weight:900;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
@media (orientation:landscape){
  .mhdg-body{flex-direction:row;overflow:hidden}
  .mhdg-body>.mhdg-col{flex:1}
  .mhdg-body>.mhdg-col:first-child{flex:0 0 42%}
  .mhdg-foot{padding:6px 12px 8px}
  .mhdg-body .mhdg-foot{padding:6px 0 8px}
  .mhdg-floors{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(4,auto);gap:4px 6px}
  .mhdg-fl{height:26px}
  .mhdg-cards{grid-template-rows:none;grid-template-columns:repeat(3,minmax(0,1fr))}
  .mhdg-card{flex-direction:column;align-items:flex-start;justify-content:center}
  .mhdg-card .mhdg-boon{width:56px;height:56px}
  .mhdg-reveal img{width:min(30vh,160px)}
  .mhdg-dr{min-height:0}
  .mhdg-doors{min-height:0;padding-bottom:12px}
  .mhdg-swap{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .mhdg-band{margin-top:6px}
  .mhdg-shop .mhdg-card{flex-direction:row;align-items:center;min-height:52px;padding:6px 12px}
  .mhdg-shop .mhdg-card .mhdg-boon{width:40px;height:40px}
  .mhdg-depth b{font-size:56px}
  .mhdg-depth{flex-direction:row;gap:12px}
  .mhdg-stand{max-height:300px;height:100%;width:auto}
}
`;
const RhythmDungeonBoonChip = ({
  id
}) => {
  const b = RHYTHM_DUNGEON_BOON_BY_ID[id];
  return b ? React.createElement("span", {
    className: `mhdg-boon ${id}${b.mark.length >= 3 ? ' long' : ''}`
  }, b.mark) : null;
};
const rhythmDungeonAssistant = assistantId => typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find(a => a.id === assistantId) || ASSISTANTS[0] : null;
const rhythmDungeonFaceSrc = (assistantId, mood = 'happy') => {
  const who = rhythmDungeonAssistant(assistantId);
  return who && typeof assistantFaceImage === 'function' ? assistantFaceImage(who, mood) : '';
};
const rhythmDungeonStandSrc = (assistantId, mood) => {
  const who = rhythmDungeonAssistant(assistantId);
  return who && typeof assistantStandArt === 'function' && assistantStandArt(who, mood) || '';
};
const rhythmDungeonNum = n => (Number(n) || 0).toLocaleString('ja-JP');
const RHYTHM_DUNGEON_PLAYFX_CSS = '@keyframes mhdgDark{0%{transform:translateX(0)}50%{transform:translateX(100%)}}@keyframes mhdgRoar{0%,68%{opacity:0}73%,90%{opacity:1}95%,100%{opacity:0}}';
const RhythmDungeonPlayFx = ({
  fx = [],
  line,
  buddyLane = null,
  buddyFace = ''
}) => {
  const L = Math.max(40, Math.min(95, Math.round((Number(line) || 0.82) * 100)));
  const base = {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 7
  };
  const edge = x => {
    const r = Number(line) || 0.82;
    const v = typeof rhythmProjectBoundary === 'function' ? Number(rhythmProjectBoundary(x, r)) : x / 6;
    return Math.max(0, Math.min(1, Number.isFinite(v) ? v : x / 6)) * 100;
  };
  const bl = Number.isInteger(buddyLane) ? edge(buddyLane) : 0,
    br = Number.isInteger(buddyLane) ? edge(buddyLane + 1) : 0;
  return React.createElement(React.Fragment, null, Number.isInteger(buddyLane) && React.createElement("div", {
    "data-rhythm-dungeon-fx": "buddy",
    "aria-hidden": "true",
    style: {
      ...base,
      left: `${bl}%`,
      width: `${Math.max(1, br - bl)}%`,
      top: `${L - 6}%`,
      height: '9%',
      borderRadius: 8,
      background: 'linear-gradient(rgba(34,211,238,0),rgba(34,211,238,.28))',
      borderBottom: '3px solid rgba(34,211,238,.85)'
    }
  }), Number.isInteger(buddyLane) && buddyFace ? React.createElement("img", {
    "data-rhythm-dungeon-fx": "buddy-face",
    "aria-hidden": "true",
    alt: "",
    src: buddyFace,
    style: {
      ...base,
      left: `calc(${(bl + br) / 2}% - 18px)`,
      top: `calc(${L}% + 8px)`,
      width: 36,
      height: 36,
      borderRadius: 999,
      objectFit: 'cover',
      objectPosition: '50% 14%',
      border: '2px solid #22d3ee',
      background: '#083344'
    }
  }) : null, React.createElement("style", null, RHYTHM_DUNGEON_PLAYFX_CSS), fx.includes('hidden') && React.createElement("div", {
    "data-rhythm-dungeon-fx": "hidden",
    "aria-hidden": "true",
    style: {
      ...base,
      left: '8%',
      right: '8%',
      top: `${L - 30}%`,
      height: '24%',
      background: 'linear-gradient(rgba(7,3,26,0),rgba(7,3,26,.97) 22%,rgba(7,3,26,.97) 82%,rgba(7,3,26,0))'
    }
  }), fx.includes('dark') && React.createElement("div", {
    "data-rhythm-dungeon-fx": "dark",
    "aria-hidden": "true",
    style: {
      ...base,
      left: 0,
      top: 0,
      bottom: 0,
      width: '50%',
      background: 'rgba(2,0,8,.8)',
      animation: 'mhdgDark 16s steps(1,end) infinite'
    }
  }), fx.includes('roar') && React.createElement("div", {
    "data-rhythm-dungeon-fx": "roar",
    "aria-hidden": "true",
    style: {
      ...base,
      left: 0,
      right: 0,
      top: 0,
      height: `${Math.max(10, L - 32)}%`,
      background: 'linear-gradient(#2a0410,#4c0519 85%,rgba(76,5,25,0))',
      opacity: 0,
      animation: 'mhdgRoar 12s linear infinite'
    }
  }));
};
const rhythmDungeonGearArtSrc = it => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return '';
  return b.art.src || (b.art.assistant ? rhythmDungeonFaceSrc(b.art.assistant, 'happy') : '');
};
const RhythmDungeonGearArt = ({
  item,
  size = 52
}) => {
  const b = item && RHYTHM_DUNGEON_GEAR_BY_ID[item.base];
  if (!b) return React.createElement("span", {
    className: "mhdg-gic empty",
    style: {
      width: size,
      height: size
    }
  });
  const src = rhythmDungeonGearArtSrc(item);
  return React.createElement("span", {
    className: `mhdg-gic r-${item.rarity}`,
    style: {
      width: size,
      height: size
    }
  }, src ? React.createElement("img", {
    src: src,
    alt: "",
    className: b.art.assistant ? 'face' : ''
  }) : null, item.plus > 0 ? React.createElement("span", {
    className: "pl"
  }, "+", item.plus) : null);
};
const RhythmDungeonCodexGrid = ({
  codex,
  pick,
  onPick
}) => {
  const bases = rhythmDungeonCodexBases();
  const c = rhythmDungeonCodexCount(codex);
  return React.createElement("div", {
    className: "mhdg-cdx"
  }, React.createElement("p", {
    className: "mhdg-cdx-n"
  }, "集めた ", React.createElement("b", null, c.have), React.createElement("span", null, "/", c.all), c.have >= c.all ? React.createElement("em", null, "全部そろった") : null), React.createElement("div", {
    className: "mhdg-inv"
  }, bases.map(b => {
    const got = codex.seen[b.id] > 0;
    return React.createElement("button", {
      key: b.id,
      type: "button",
      "data-rhythm-dungeon-codex": b.id,
      "data-got": got ? '1' : '0',
      className: `mhdg-it${pick === b.id ? ' on' : ''}${got ? '' : ' unk'}`,
      onClick: () => onPick(b.id)
    }, got ? React.createElement(RhythmDungeonGearArt, {
      item: {
        base: b.id,
        rarity: b.rarity,
        plus: 0
      },
      size: 44
    }) : React.createElement("span", {
      className: `mhdg-gic r-${b.rarity} unk`,
      style: {
        width: 44,
        height: 44
      }
    }, React.createElement("b", null, "?")), React.createElement("span", {
      className: "nm"
    }, got ? b.name : '？？？'));
  })));
};
const RhythmDungeonCodexDetail = ({
  codex,
  baseId
}) => {
  const b = RHYTHM_DUNGEON_GEAR_BY_ID[baseId];
  if (!b) return React.createElement("div", {
    className: "mhdg-dt"
  }, React.createElement("p", {
    className: "mhdg-note"
  }, "図鑑の物を選ぶと中身が出る"));
  const n = codex.seen[b.id] || 0;
  const slot = RHYTHM_DUNGEON_SLOTS.find(x => x.id === b.slot);
  return React.createElement("div", {
    className: "mhdg-dt",
    "data-rhythm-dungeon-codex-detail": b.id
  }, React.createElement("h3", null, React.createElement("span", {
    className: "t"
  }, n ? b.name : '？？？'), React.createElement("em", {
    className: `r-${b.rarity}`
  }, RHYTHM_DUNGEON_RARITY_BY_ID[b.rarity].name), React.createElement("em", {
    className: "lk"
  }, slot ? slot.name : '')), n ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "main"
  }, b.desc), React.createElement("p", {
    className: "cmp"
  }, "拾った数 ", rhythmDungeonNum(n))) : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "main"
  }, "まだ拾っていない"), React.createElement("p", {
    className: "cmp"
  }, rhythmDungeonCodexHint(b))));
};
const RhythmDungeonGearScreen = ({
  st,
  onBack,
  css,
  endless = false
}) => {
  const [tab, setTab] = React.useState('all');
  const [pick, setPick] = React.useState('');
  const [salvageArm, setSalvageArm] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [codexPick, setCodexPick] = React.useState('');
  const codexOn = rhythmDungeonCodexOn();
  const gear = st.gear || rhythmDungeonNormalizeGear(null);
  const lo = st.loadout || {};
  const codex = rhythmDungeonNormalizeCodex(st.codex, gear);
  const items = gear.items.filter(it => tab === 'all' || RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot === tab).sort((a, b) => RHYTHM_DUNGEON_RARITY_ORDER.indexOf(b.rarity) - RHYTHM_DUNGEON_RARITY_ORDER.indexOf(a.rarity) || b.plus - a.plus || a.base.localeCompare(b.base));
  const sel = gear.items.find(x => x.uid === pick) || null;
  const selBase = sel && RHYTHM_DUNGEON_GEAR_BY_ID[sel.base];
  const worn = sel && lo[selBase.slot] === sel.uid;
  const nowIt = sel && !worn && lo[selBase.slot] ? gear.items.find(x => x.uid === lo[selBase.slot]) : null;
  const cost = rhythmDungeonForgeCost(sel);
  const run = fn => async () => {
    if (busy) return;
    setBusy(true);
    try {
      await RHYTHM_DUNGEON_STORE.update(fn);
    } finally {
      setBusy(false);
    }
  };
  const choose = uid => {
    setPick(uid);
    setSalvageArm('');
    const it = gear.items.find(x => x.uid === uid);
    if (it && it.isNew) RHYTHM_DUNGEON_STORE.update(s0 => ({
      gear: rhythmDungeonSeeItem(s0.gear, uid)
    }));
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-rhythm-dungeon": "gear",
    className: `mhdg${endless ? ' inf' : ''}`
  }, css, React.createElement("div", {
    className: "mhdg-hd"
  }, React.createElement("button", {
    type: "button",
    className: "mhdg-back",
    onClick: onBack
  }, "← 入口へ戻る"), React.createElement("span", {
    className: "mhdg-h1"
  }, "装備"), React.createElement("span", {
    className: "mhdg-ey",
    style: {
      letterSpacing: 0
    }
  }, "音のかけら ", rhythmDungeonNum(gear.shards), " ・ ", gear.items.length, "/", RHYTHM_DUNGEON_BAG_MAX)), React.createElement("div", {
    className: "mhdg-body"
  }, React.createElement("div", {
    className: "mhdg-col",
    style: {
      flex: 1
    }
  }, React.createElement("div", {
    className: "mhdg-slots"
  }, RHYTHM_DUNGEON_SLOTS.map(sl => {
    const it = lo[sl.id] ? gear.items.find(x => x.uid === lo[sl.id]) : null;
    return React.createElement("button", {
      key: sl.id,
      type: "button",
      "data-rhythm-dungeon-slot": sl.id,
      className: `mhdg-slot${tab === sl.id ? ' on' : ''}`,
      onClick: () => {
        setTab(sl.id);
        if (it) choose(it.uid);
      }
    }, React.createElement("span", {
      className: "lb"
    }, sl.name), React.createElement(RhythmDungeonGearArt, {
      item: it,
      size: 48
    }), React.createElement("span", {
      className: "nm"
    }, it ? RHYTHM_DUNGEON_GEAR_BY_ID[it.base].name : 'なし'));
  })), React.createElement("div", {
    className: `mhdg-seg ${codexOn ? 'mhdg-tabs5' : 'mhdg-tabs4'}`
  }, [['all', '全部'], ...RHYTHM_DUNGEON_SLOTS.map(x => [x.id, x.name]), ...(codexOn ? [['codex', '図鑑']] : [])].map(([id, lb]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-rhythm-dungeon-gear-tab": id,
    className: tab === id ? 'on' : '',
    onClick: () => setTab(id)
  }, React.createElement("b", null, lb)))), tab === 'codex' ? React.createElement(RhythmDungeonCodexGrid, {
    codex: codex,
    pick: codexPick,
    onPick: setCodexPick
  }) : items.length ? React.createElement("div", {
    className: "mhdg-inv"
  }, items.map(it => React.createElement("button", {
    key: it.uid,
    type: "button",
    "data-rhythm-dungeon-item": it.uid,
    className: `mhdg-it${pick === it.uid ? ' on' : ''}${rhythmDungeonNamesOn() ? ` rf-${it.rarity}` : ''}`,
    onClick: () => choose(it.uid)
  }, Object.values(lo).includes(it.uid) ? React.createElement("span", {
    className: "eq"
  }, "付") : null, it.isNew ? React.createElement("span", {
    className: "nw"
  }, "NEW") : null, React.createElement(RhythmDungeonGearArt, {
    item: it,
    size: 44
  }), React.createElement("span", {
    className: "nm"
  }, RHYTHM_DUNGEON_GEAR_BY_ID[it.base].name)))) : React.createElement("p", {
    className: "mhdg-note",
    style: {
      padding: '16px 0'
    }
  }, gear.items.length ? 'この枠の物はまだ無い' : 'ダンジョンで拾った物がここに並ぶ')), tab === 'codex' ? React.createElement("div", {
    className: "mhdg-col"
  }, React.createElement(RhythmDungeonCodexDetail, {
    codex: codex,
    baseId: codexPick
  })) : React.createElement("div", {
    className: "mhdg-col"
  }, React.createElement("div", {
    className: "mhdg-dt"
  }, sel ? React.createElement(React.Fragment, null, React.createElement("h3", null, React.createElement("span", {
    className: "t",
    "data-rhythm-dungeon-item-name": true
  }, rhythmDungeonShownName(sel), sel.plus > 0 ? ` +${sel.plus}` : ''), React.createElement("em", {
    className: `r-${sel.rarity}`
  }, RHYTHM_DUNGEON_RARITY_BY_ID[sel.rarity].name), sel.lock ? React.createElement("em", {
    className: "lk"
  }, "鍵") : null), rhythmDungeonItemLines(sel).map((l, i) => React.createElement("p", {
    key: i,
    className: l.kind
  }, l.kind === 'sub' ? '刻印: ' : '', l.text)), rhythmDungeonCompareOn() && !worn ? React.createElement(RhythmDungeonCompareRows, {
    next: sel,
    now: nowIt,
    slotName: RHYTHM_DUNGEON_SLOTS.find(x => x.id === selBase.slot).name
  }) : nowIt ? React.createElement("p", {
    className: "cmp"
  }, "いまの", RHYTHM_DUNGEON_SLOTS.find(x => x.id === selBase.slot).name, ": ", RHYTHM_DUNGEON_GEAR_BY_ID[nowIt.base].name) : null, endless ? React.createElement("p", {
    className: "cmp"
  }, "素潜りで潜ると持ち込まない") : null) : React.createElement("p", {
    className: "mhdg-note"
  }, "持ち物を選ぶと中身が出る")), React.createElement("div", {
    className: "mhdg-foot mhdg-foot3",
    style: {
      paddingLeft: 0,
      paddingRight: 0
    }
  }, React.createElement(PlateButton, {
    thin: true,
    "data-rhythm-dungeon-salvage": true,
    disabled: !sel || worn || sel.lock || busy,
    onClick: salvageArm === pick ? run(s0 => {
      setPick('');
      setSalvageArm('');
      return {
        gear: rhythmDungeonSalvage(s0.gear, s0.loadout, pick)
      };
    }) : () => setSalvageArm(pick)
  }, sel && salvageArm === pick ? `かけら +${RHYTHM_DUNGEON_SHARD_GAIN[sel.rarity]}` : '分解'), React.createElement(PlateButton, {
    thin: true,
    "data-rhythm-dungeon-forge": true,
    disabled: !sel || !cost || gear.shards < cost || busy,
    onClick: run(s0 => ({
      gear: rhythmDungeonForge(s0.gear, pick)
    }))
  }, sel && cost ? `鍛える ${cost}` : '鍛える'), React.createElement(PlateButton, {
    "data-rhythm-dungeon-wear": true,
    disabled: !sel || busy,
    onClick: run(s0 => ({
      loadout: rhythmDungeonSetLoadout(s0.gear, s0.loadout, pick)
    }))
  }, worn ? '外す' : '付ける')))));
};
const RhythmDungeonScreen = ({
  kind = 'dungeon',
  onBack,
  onPlayFloor,
  bestRecords,
  assistantId = 'mua',
  rank = null
}) => {
  const [rankPlace, setRankPlace] = React.useState(null);
  const [rankList, setRankList] = React.useState(null);
  const weekNow = rhythmDungeonWeekKey(Date.now());
  const [introSeen, setIntroSeen] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(storeGet(RHYTHM_DUNGEON_INTRO_SEEN_KEY, false)).then(v => {
      if (alive) setIntroSeen(v === true);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const markIntro = () => {
    if (!introSeen) {
      setIntroSeen(true);
      Promise.resolve(storeSet(RHYTHM_DUNGEON_INTRO_SEEN_KEY, true)).catch(() => {});
    }
  };
  const st = useRhythmDungeonStore();
  const [course, setCourse] = React.useState(kind === 'endless' ? 'endless' : 'middle');
  React.useEffect(() => {
    setCourse(kind === 'endless' ? 'endless' : c0 => c0 === 'endless' ? 'middle' : c0);
  }, [kind]);
  const [chosen, setChosen] = React.useState('');
  const v2 = rhythmDungeonV2On();
  const [bareDive, setBareDive] = React.useState(false);
  const [gearOpen, setGearOpen] = React.useState(false);
  const [rankGeared, setRankGeared] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [storyBandOff, setStoryBandOff] = React.useState('');
  const run = st.run;
  const unlocked = React.useMemo(() => rhythmDungeonUnlockedFn(bestRecords), [bestRecords]);
  const pickable = React.useMemo(() => rhythmDungeonPickableIds(), []);
  const ready = React.useMemo(() => Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map(id => [id, rhythmDungeonCourseReady(RHYTHM_SONGS, pickable, id, unlocked)])), [pickable, unlocked]);
  const act = fn => async () => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  React.useEffect(() => {
    if (run && run.picksLeft > 0 && !(run.offer && run.offer.length)) {
      RHYTHM_DUNGEON_STORE.update(s => s.run && s.run.picksLeft > 0 && !(s.run.offer && s.run.offer.length) ? {
        run: {
          ...s.run,
          offer: rhythmDungeonBoonChoices(s.run)
        }
      } : null);
    }
  }, [run]);
  React.useEffect(() => {
    setChosen('');
  }, [run && run.picksLeft, run && run.floor]);
  const start = act(async () => {
    if (!ready[course]) return;
    markIntro();
    await RHYTHM_DUNGEON_STORE.update(s => {
      const day = RHYTHM_DUNGEON_STORE.today();
      const daily = s.daily && s.daily.day === day ? s.daily : rhythmDungeonNormalizeDaily(null, day);
      if (rhythmDungeonLeft(daily, course) <= 0) return null;
      const fresh = rhythmDungeonNewRun(course, Date.now(), day, rhythmDungeonV2On());
      return {
        run: fresh.v2 ? rhythmDungeonCarryIn(fresh, s.gear, s.loadout, course === 'endless' && bareDive) : fresh,
        daily: rhythmDungeonUseOne(daily, course),
        last: null
      };
    });
  });
  const reveal = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => {
      if (!s.run || s.run.next) return null;
      const p = rhythmDungeonPickSong({
        songs: RHYTHM_SONGS,
        pickableIds: pickable,
        courseId: s.run.course,
        floor: s.run.floor,
        usedOwners: s.run.used,
        unlocked
      });
      const bossRoom = s.run.v2 && !s.run.room ? rhythmDungeonBossRoom(s.run) : null;
      return p ? {
        run: {
          ...s.run,
          next: p,
          used: [...s.run.used, p.owner],
          ...(bossRoom ? {
            room: bossRoom
          } : {})
        }
      } : null;
    });
  });
  const redraw = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => {
      if (!s.run || !s.run.next || rhythmDungeonBoonCount(s.run.boons, 'redraw') < 1) return null;
      const r = rhythmDungeonUseRedraw(s.run);
      const p = rhythmDungeonPickSong({
        songs: RHYTHM_SONGS,
        pickableIds: pickable,
        courseId: r.course,
        floor: r.floor,
        usedOwners: r.used,
        unlocked,
        short: !!(r.room && r.room.short)
      });
      return p ? {
        run: {
          ...r,
          next: p,
          used: [...r.used, p.owner]
        }
      } : null;
    });
  });
  const [doorsOpen, setDoorsOpen] = React.useState(false);
  const [doorPick, setDoorPick] = React.useState(-1);
  const [swapPick, setSwapPick] = React.useState('');
  const [shopPick, setShopPick] = React.useState('');
  const [shopPoints, setShopPoints] = React.useState(null);
  const [shopMsg, setShopMsg] = React.useState('');
  const inShop = !!(run && run.shop);
  React.useEffect(() => {
    let alive = true;
    if (!inShop) {
      setShopPick('');
      setShopMsg('');
      return undefined;
    }
    Promise.resolve(typeof loadRhythmEventPoints === 'function' ? loadRhythmEventPoints() : 0).then(v => {
      if (alive) setShopPoints(Number(v) || 0);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [inShop]);
  const shopWhat = pick => pick === 'heal' || pick === 'item' ? pick : pick ? 'boon' : '';
  const shopBuy = act(async () => {
    const what = shopWhat(shopPick);
    if (!what) return;
    const boonId = what === 'boon' ? shopPick : '';
    const r = await RHYTHM_DUNGEON_STORE.buy(RHYTHM_DUNGEON_SHOP_PRICES[what], s => s.run && rhythmDungeonShopCan(s.run, what, boonId) ? rhythmDungeonShopBuy(s.run, what, boonId) : null);
    if (r && r.ok) {
      setShopPoints(r.points);
      setShopPick('');
      setShopMsg('');
    } else {
      if (r && Number.isFinite(r.points)) setShopPoints(r.points);
      setShopMsg(r && r.reason === 'points' ? 'ビートPが足りません' : r && r.reason === 'save' ? '買えませんでした(ビートPはそのまま)' : '');
    }
  });
  const shopLeave = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => s.run && s.run.shop ? {
      run: rhythmDungeonShopLeave(s.run)
    } : null);
  });
  const pickFor = (s, short = false) => rhythmDungeonPickSong({
    songs: RHYTHM_SONGS,
    pickableIds: pickable,
    courseId: s.course,
    floor: s.floor,
    usedOwners: s.used,
    unlocked,
    short
  });
  const openDoors = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => s.run && rhythmDungeonNeedsDoors(s.run) && !(s.run.doors && s.run.doors.length) ? {
      run: {
        ...s.run,
        doors: rhythmDungeonDoorChoices(s.run, Math.random, pickFor),
        note: ''
      }
    } : null);
    setDoorPick(-1);
    setDoorsOpen(true);
  });
  const enterDoor = act(async () => {
    if (doorPick < 0) return;
    await RHYTHM_DUNGEON_STORE.update(s => {
      if (!s.run || !rhythmDungeonNeedsDoors(s.run)) return null;
      const out = rhythmDungeonChooseDoor(s.run, doorPick);
      let r = {
        ...out.state,
        note: out.note || ''
      };
      if (r.room && !r.next) {
        const p = pickFor(r, r.room.short === true);
        if (p) r = {
          ...r,
          next: p,
          used: [...r.used, p.owner]
        };
      }
      return {
        run: r
      };
    });
    setDoorsOpen(false);
    setDoorPick(-1);
  });
  const doSwap = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => s.run && s.run.swap ? {
      run: swapPick ? rhythmDungeonSwapBoon(s.run, swapPick) : rhythmDungeonSkipSwap(s.run)
    } : null);
    setSwapPick('');
  });
  React.useEffect(() => {
    if (!run || !rhythmDungeonNeedsDoors(run)) setDoorsOpen(false);
  }, [run]);
  const closeFound = equip => act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => {
      if (!s.run || !s.run.found) return null;
      const uid = s.run.found.uid;
      const r = {
        ...s.run,
        found: null
      };
      return {
        run: equip ? rhythmDungeonEquip(r, uid) : r
      };
    });
  });
  const play = () => {
    if (!run || !run.next) return;
    const song = rhythmDungeonSongOf(run.next.songId),
      diff = rhythmDungeonDiffOf(run.next.diffId);
    if (!song || !diff) return;
    const cfg = rhythmDungeonPlayConfig(run);
    onPlayFloor(song, diff, cfg && Number.isInteger(cfg.buddyLane) ? {
      ...cfg,
      buddyFace: rhythmDungeonFaceSrc(assistantId, 'happy')
    } : cfg);
  };
  const take = act(async () => {
    if (chosen) await RHYTHM_DUNGEON_STORE.update(s => s.run ? {
      run: rhythmDungeonTakeBoon(s.run, chosen)
    } : null);
  });
  const retreat = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(s => s.run ? rhythmDungeonCloseRun(s, rhythmDungeonRetreat({
      ...s.run,
      next: null
    })) : null);
  });
  const closeLast = act(async () => {
    await RHYTHM_DUNGEON_STORE.update(() => ({
      last: null
    }));
  });
  const lastKey = st.last ? `${st.last.course}:${st.last.cleared}:${st.last.score}` : '';
  React.useEffect(() => {
    let alive = true;
    if (!rank || kind !== 'endless') return undefined;
    const geared = st.last ? !!st.last.geared : v2 && !bareDive && Object.keys(st.loadout || {}).length > 0;
    const t = setTimeout(() => {
      Promise.resolve(rank.place(weekNow, geared)).then(p => {
        if (alive) setRankPlace(Number.isFinite(p) ? p : null);
      }).catch(() => {});
    }, st.last ? 1500 : 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [rank, kind, weekNow, lastKey, bareDive, v2, Object.keys(st.loadout || {}).length]);
  const rankReq = React.useRef(0);
  const openRank = async (geared = rankGeared) => {
    if (!rank) return;
    const my = ++rankReq.current;
    setRankGeared(geared);
    setRankList('loading');
    let rows = 'error';
    try {
      const got = await rank.list(weekNow, geared);
      rows = Array.isArray(got) ? got : [];
    } catch (_) {
      rows = 'error';
    }
    if (rankReq.current === my) setRankList(rows);
  };
  const c = run ? rhythmDungeonCourse(run.course) : rhythmDungeonCourse(course);
  const css = React.createElement("style", null, RHYTHM_DUNGEON_CSS);
  if (gearOpen && !run && v2) return React.createElement(RhythmDungeonGearScreen, {
    st: st,
    css: css,
    endless: kind === 'endless',
    onBack: () => setGearOpen(false)
  });
  if (rankList !== null && !run) {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "ranking",
      className: "mhdg inf"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("button", {
      type: "button",
      className: "mhdg-back",
      onClick: () => setRankList(null)
    }, "← 無限回廊へ戻る"), React.createElement("span", {
      className: "mhdg-ey"
    }, "今週 ", weekNow.slice(5).replace('-', '/'), "〜")), React.createElement("div", {
      className: "mhdg-body",
      style: {
        flexDirection: 'column',
        overflowY: 'auto'
      }
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "今週の深さ"), v2 && React.createElement("div", {
      className: "mhdg-seg",
      "data-rhythm-dungeon-rank-kind": true
    }, [[false, '素潜り'], [true, '装備あり']].map(([g, lb]) => React.createElement("button", {
      key: lb,
      type: "button",
      className: rankGeared === g ? 'on' : '',
      onClick: () => openRank(g)
    }, React.createElement("b", null, lb)))), rankList === 'loading' ? React.createElement("p", {
      className: "mhdg-note"
    }, "読み込み中…") : rankList === 'error' ? React.createElement("div", {
      className: "mhdg-note"
    }, "読み込めませんでした ", React.createElement("button", {
      type: "button",
      "data-rhythm-dungeon-rank-retry": true,
      className: "underline",
      onClick: () => openRank(rankGeared)
    }, "もう一度")) : rankList.length === 0 ? React.createElement("p", {
      className: "mhdg-note"
    }, "まだだれも潜っていません") : React.createElement("ol", {
      className: "mhdg-rank"
    }, rankList.map((r, i) => React.createElement("li", {
      key: `${r.breederId}-${i}`,
      className: i < 3 ? 'top' : ''
    }, React.createElement("span", {
      className: "p"
    }, i + 1), React.createElement("span", {
      className: "nm"
    }, r.name), React.createElement("b", null, "B", r.depth), React.createElement("small", null, rhythmDungeonNum(r.score)))))));
  }
  if (!run && st.last) {
    const last = st.last;
    const down = !!last.down;
    const lc = rhythmDungeonCourse(last.course);
    const endless = lc.floors === 0;
    const band = last.conquered ? `${lc.label} 踏破！` : down ? `B${last.floor} で力尽きた…` : last.cleared > 0 ? `帰還！ B${last.cleared} まで到達` : '潜らずに帰還';
    const playedOnly = endless && last.v2;
    const depthText = playedOnly ? last.played > 0 ? `${last.played}階` : '—' : last.cleared > 0 ? `B${last.cleared}` : '—';
    const lb = st.best[last.course] || rhythmDungeonNormalizeBestRow(null);
    const third = endless ? React.createElement("div", null, React.createElement("small", null, "今週の順位"), React.createElement("b", null, rankPlace ? `${rankPlace}位` : '—')) : React.createElement("div", null, React.createElement("small", null, "今日の残り"), React.createElement("b", null, rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), last.course), "回"));
    const note = last.newMarks && last.newMarks.length ? last.newMarks.includes('clear') ? `${lc.label}を初めて踏破しました` : `B${last.newMarks[last.newMarks.length - 1]} を初めて越えました` : last.assisted ? 'アシストを使った回は記録とランキングに入りません' : last.preview ? '公開前の見る印の回は記録とランキングに入りません' : last.crossed ? '週の区切り(月曜4時)をまたいだ回は記録とランキングに入りません' : last.v2 && last.brought > 0 ? `拾った物を ${last.brought}個 持ち帰った${last.overflow ? `(入りきらない ${last.overflow}個は音のかけらに)` : ''}` : '越えた階のビートPは全部もらえます';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "result",
      className: `mhdg${endless ? ' inf' : ''}`
    }, css, React.createElement("div", {
      className: `mhdg-band${last.conquered ? ' clear' : down ? ' down' : ''}`
    }, React.createElement("b", null, band)), React.createElement("div", {
      className: "mhdg-body",
      style: {
        paddingTop: 8
      }
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      className: "mhdg-depth"
    }, React.createElement("span", {
      className: "mhdg-depth-n"
    }, last.conquered && React.createElement("span", {
      className: "mhdg-stamp"
    }, "踏破"), React.createElement("small", null, playedOnly ? `演奏した階(B${last.cleared || 0} まで)` : endless ? '到達した階' : lc.label), React.createElement("b", null, depthText)), rhythmDungeonStandSrc(assistantId, down ? 'troubled' : 'excited') ? React.createElement("img", {
      className: "mhdg-stand",
      src: rhythmDungeonStandSrc(assistantId, down ? 'troubled' : 'excited'),
      alt: ""
    }) : null)), React.createElement("div", {
      className: "mhdg-col"
    }, React.createElement("div", {
      className: "mhdg-sum"
    }, React.createElement("div", null, React.createElement("small", null, "合計の点数"), React.createElement("b", null, rhythmDungeonNum(last.score))), React.createElement("div", null, React.createElement("small", null, "ビートP"), React.createElement("b", null, "+", rhythmDungeonNum(last.points))), third), React.createElement("p", {
      className: "mhdg-note"
    }, note), endless && typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() ? React.createElement(BeatQuestKeeperNote, {
      last: last
    }) : null, React.createElement("div", {
      className: "mhdg-foot",
      style: {
        paddingLeft: 0,
        paddingRight: 0
      }
    }, React.createElement(PlateButton, {
      thin: true,
      onClick: act(async () => {
        await RHYTHM_DUNGEON_STORE.update(() => ({
          last: null
        }));
        onBack();
      })
    }, "モード選び"), React.createElement(PlateButton, {
      onClick: closeLast
    }, endless ? '入口へ ▶' : 'ほかの段へ ▶')))));
  }
  if (!run && kind === 'endless') {
    const gearedNow = v2 && !bareDive && Object.keys(st.loadout || {}).length > 0;
    const b = (gearedNow ? st.best.endlessGear : st.best.endless) || rhythmDungeonNormalizeBestRow(null);
    const week = rhythmDungeonWeekKey(Date.now());
    const left = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), 'endless');
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "entry-endless",
      className: "mhdg inf"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("button", {
      type: "button",
      className: "mhdg-back",
      onClick: onBack
    }, "← モード選びへ戻る")), React.createElement("div", {
      className: "mhdg-body"
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "無限回廊"), React.createElement("div", {
      className: "mhdg-gate"
    }, React.createElement("div", {
      className: "mhdg-rec",
      style: {
        left: 10
      }
    }, "今週の最深", React.createElement("b", null, b.week === week && b.weekDepth > 0 ? `B${b.weekDepth}` : '—')), React.createElement("div", {
      className: "mhdg-rec",
      style: {
        right: 10,
        textAlign: 'right'
      }
    }, "今週の順位", React.createElement("b", null, rankPlace ? `${rankPlace}位` : '—')), React.createElement("div", {
      className: "mhdg-door"
    }), React.createElement("div", {
      className: "mhdg-say"
    }, introSeen ? 'どこまで潜れるかな？' : 'クリアごとに強化を選んで潜るよ！'), rhythmDungeonFaceSrc(assistantId) ? React.createElement("img", {
      className: "mhdg-face",
      src: rhythmDungeonFaceSrc(assistantId),
      alt: ""
    }) : null)), React.createElement("div", {
      className: "mhdg-col"
    }, React.createElement("div", {
      className: "mhdg-rule"
    }, React.createElement("span", null, React.createElement("b", null, "終わりなし"), "5階ごとにボス"), React.createElement("span", null, React.createElement("b", null, "難しくなる"), "HARD→MASTER"), React.createElement("span", null, React.createElement("b", null, "1日1回"), "4時に戻る")), v2 ? React.createElement("div", {
      className: "mhdg-seg",
      "data-rhythm-dungeon-dive-kind": true
    }, [[false, '装備で潜る', `${Object.keys(st.loadout || {}).length}つ持ち込む`], [true, '素潜り', '何も持ち込まない']].map(([bare, lb, sm]) => React.createElement("button", {
      key: lb,
      type: "button",
      "data-rhythm-dungeon-bare": bare ? '1' : '0',
      className: bareDive === bare ? 'on' : '',
      onClick: () => setBareDive(bare)
    }, React.createElement("b", null, lb), React.createElement("small", null, sm)))) : React.createElement("p", {
      className: "mhdg-note"
    }, "これまでの最深 ", b.depth > 0 ? `B${b.depth}` : '—', "・週間順位は月曜4時に交代"), React.createElement("div", {
      className: `mhdg-foot${v2 ? ' mhdg-foot3' : ''}`,
      style: {
        paddingLeft: 0,
        paddingRight: 0
      }
    }, v2 && React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-gear-open": true,
      onClick: () => setGearOpen(true)
    }, "装備"), rank && React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-ranking": true,
      onClick: () => openRank(v2 && !bareDive && Object.keys(st.loadout || {}).length > 0)
    }, "ランキング"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-start": true,
      disabled: !ready.endless || left <= 0 || busy,
      onClick: start
    }, left > 0 ? '潜る ▶' : '今日は潜りました')))));
  }
  if (!run) {
    const b = st.best[course] || rhythmDungeonNormalizeBestRow(null);
    const cc = rhythmDungeonCourse(course);
    const leftNow = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), course);
    const say = !introSeen ? 'クリアごとに強化を選んで潜るよ！' : b.clears > 0 ? `${cc.label}は踏破ずみ！` : b.depth > 0 ? `あと${cc.floors - b.depth}階で踏破！` : 'どの段に潜る？';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "entry",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("button", {
      type: "button",
      className: "mhdg-back",
      onClick: onBack
    }, "← モード選びへ戻る")), React.createElement("div", {
      className: "mhdg-body"
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "ダンジョン"), React.createElement("div", {
      className: "mhdg-gate",
      style: {
        minHeight: 110
      }
    }, React.createElement("div", {
      className: "mhdg-rec",
      style: {
        left: 10
      }
    }, cc.label, "の最深", React.createElement("b", null, b.depth > 0 ? `B${b.depth}` : '—', " / ", cc.floors)), React.createElement("div", {
      className: "mhdg-door"
    }), React.createElement("div", {
      className: "mhdg-say"
    }, say), rhythmDungeonFaceSrc(assistantId) ? React.createElement("img", {
      className: "mhdg-face",
      src: rhythmDungeonFaceSrc(assistantId),
      alt: ""
    }) : null)), React.createElement("div", {
      className: "mhdg-col"
    }, React.createElement("div", {
      className: "mhdg-tiers"
    }, RHYTHM_DUNGEON_TIER_IDS.map(id => {
      const k = RHYTHM_DUNGEON_COURSES[id];
      const left = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), id);
      const row = st.best[id] || {};
      return React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-dungeon-course": id,
        className: `mhdg-tier${course === id ? ' on' : ''}`,
        disabled: !ready[id],
        onClick: () => setCourse(id)
      }, React.createElement("span", {
        className: "nm"
      }, React.createElement("b", null, k.label), React.createElement("small", null, ready[id] ? k.range : `${k.need} が開いた曲 ${RHYTHM_DUNGEON_MIN_SONGS}曲から`)), row.clears > 0 && React.createElement("span", {
        className: "clr"
      }, "踏破"), React.createElement("span", {
        className: "fl2"
      }, k.floors, "階"), React.createElement("span", {
        className: "left",
        "aria-label": `今日あと${left}回`
      }, Array.from({
        length: k.perDay
      }, (_, i) => React.createElement("i", {
        key: i,
        className: i < left ? '' : 'off'
      }))));
    })), React.createElement("p", {
      className: "mhdg-note"
    }, "1日に各", cc.perDay, "回(4時に戻る)・ボスは5階ごと"), React.createElement("div", {
      className: "mhdg-foot",
      style: {
        paddingLeft: 0,
        paddingRight: 0
      }
    }, v2 && React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-gear-open": true,
      onClick: () => setGearOpen(true)
    }, "装備"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-start": true,
      disabled: !ready[course] || leftNow <= 0 || busy,
      onClick: start
    }, leftNow > 0 ? `${cc.label}に潜る ▶` : '今日の回数は終わり')))));
  }
  if (run.found) {
    const it = run.found;
    const b = RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
    const rr = RHYTHM_DUNGEON_RARITY_BY_ID[it.rarity];
    const slot = RHYTHM_DUNGEON_SLOTS.find(x => x.id === b.slot);
    const nowUid = run.gear && run.gear[b.slot];
    const now = nowUid ? (run.loot || []).find(x => x.uid === nowUid) : null;
    const nowName = now ? RHYTHM_DUNGEON_GEAR_BY_ID[now.base].name : '';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "found",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-band"
    }, React.createElement("b", null, "落とし物を拾った")), React.createElement("div", {
      className: "mhdg-body mhdg-found"
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1,
        alignItems: 'center'
      }
    }, React.createElement("div", {
      className: `mhdg-loot-art${rhythmDungeonNamesOn() ? ` shine-${it.rarity}` : ''}`
    }, React.createElement(RhythmDungeonGearArt, {
      item: it,
      size: 132
    }), React.createElement("span", {
      className: `mhdg-rar r-${it.rarity}`
    }, rr.name)), (() => {
      const nm = rhythmDungeonShownName(it);
      return React.createElement("h2", {
        className: `mhdg-loot-nm${nm.length > 18 ? ' s13' : nm.length > 13 ? ' s16' : ''}`,
        "data-rhythm-dungeon-item-name": true
      }, nm);
    })(), React.createElement("span", {
      className: "mhdg-loot-sl"
    }, slot.name, "の枠 ・ B", it.floor, " で拾った")), React.createElement("div", {
      className: "mhdg-col",
      style: {
        justifyContent: 'center'
      }
    }, React.createElement("div", {
      className: `mhdg-fx r-${it.rarity}`
    }, rhythmDungeonItemLines(it).map((l, i) => React.createElement("div", {
      key: i,
      className: `r ${l.kind}`
    }, React.createElement("span", {
      className: "t"
    }, l.kind === 'main' ? '効果' : '刻印'), React.createElement("span", null, l.text)))), rhythmDungeonCompareOn() ? React.createElement(React.Fragment, null, React.createElement(RhythmDungeonCompareRows, {
      next: it,
      now: now,
      slotName: slot.name
    }), React.createElement("p", {
      className: "mhdg-note"
    }, "拾った物 ", (run.loot || []).length)) : React.createElement("p", {
      className: "mhdg-note"
    }, now ? `いま付けている「${nowName}」と入れ替えられる` : `${slot.name}の枠はあいている`, " ・ 拾った物 ", (run.loot || []).length))), React.createElement("div", {
      className: "mhdg-foot"
    }, React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-found-equip": true,
      disabled: busy,
      onClick: closeFound(true)
    }, "すぐ付ける"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-found-next": true,
      disabled: busy,
      onClick: closeFound(false)
    }, "次へ ▶")));
  }
  if (run.picksLeft > 0) {
    const offer = run.offer || [];
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "pick",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "強化を1つ選ぶ"), React.createElement("span", {
      className: "mhdg-ey"
    }, "B", run.cleared, " 突破", run.picksLeft > 1 ? ` · あと${run.picksLeft}つ` : '')), React.createElement("div", {
      className: "mhdg-body",
      style: {
        flexDirection: 'column'
      }
    }, React.createElement("div", {
      className: "mhdg-life"
    }, React.createElement("small", {
      className: "mhdg-note"
    }, "ライフ"), React.createElement("div", {
      className: "mhdg-bar"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(run.life / run.maxLife * 100)}%`
      }
    })), React.createElement("b", {
      style: {
        fontSize: 13
      }
    }, run.life, React.createElement("small", {
      style: {
        fontSize: 11,
        color: '#94a3b8'
      }
    }, " / ", run.maxLife))), React.createElement("div", {
      className: "mhdg-cards"
    }, offer.map(id => {
      const bo = RHYTHM_DUNGEON_BOON_BY_ID[id];
      return React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-dungeon-boon": id,
        className: `mhdg-card${chosen === id ? ' on' : ''}`,
        onClick: () => setChosen(id)
      }, bo.heal && React.createElement("span", {
        className: "kind"
      }, "回復"), React.createElement(RhythmDungeonBoonChip, {
        id: id
      }), React.createElement("span", {
        style: {
          minWidth: 0
        }
      }, React.createElement("b", null, bo.name), React.createElement("small", null, bo.desc)));
    }))), React.createElement("div", {
      className: "mhdg-foot"
    }, React.createElement(PlateButton, {
      "data-rhythm-dungeon-take": true,
      disabled: !chosen || busy,
      onClick: take
    }, run.picksLeft > 1 ? 'これにする ▶' : `これで B${run.floor} へ ▶`)));
  }
  if (run.shop) {
    const sh = run.shop;
    const bought = sh.bought || [];
    const P = RHYTHM_DUNGEON_SHOP_PRICES;
    const what = shopWhat(shopPick);
    const can = what ? rhythmDungeonShopCan(run, what, what === 'boon' ? shopPick : '') : false;
    const price = w => bought.includes(w) ? React.createElement("span", {
      className: "pr done"
    }, "買った") : React.createElement("span", {
      className: "pr"
    }, P[w], " P");
    const it = sh.item;
    const ib = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
    const ir = it && RHYTHM_DUNGEON_RARITY_BY_ID[it.rarity];
    const say = shopMsg || (what === 'heal' ? `ライフが ${RHYTHM_DUNGEON_SHOP_HEAL} 戻るよ` : what === 'item' ? 'これ、なかなかの品ぢゃん！' : what === 'boon' ? 'その強化、買っちゃう？' : 'いらっしゃい！ 何を買う？');
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "shop",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "ビートPの店"), React.createElement("span", {
      className: "mhdg-ey"
    }, "B", run.cleared, " 通過")), React.createElement("div", {
      className: "mhdg-body"
    }, React.createElement("div", {
      className: "mhdg-col"
    }, React.createElement("div", {
      className: "mhdg-wallet",
      "data-rhythm-dungeon-wallet": true
    }, "持っているビートP", React.createElement("b", null, shopPoints === null ? '…' : rhythmDungeonNum(shopPoints))), React.createElement("div", {
      className: "mhdg-life"
    }, React.createElement("small", {
      className: "mhdg-note"
    }, "ライフ"), React.createElement("div", {
      className: "mhdg-bar"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(run.life / run.maxLife * 100)}%`
      }
    })), React.createElement("b", {
      style: {
        fontSize: 13
      }
    }, run.life, React.createElement("small", {
      style: {
        fontSize: 11,
        color: '#94a3b8'
      }
    }, " / ", run.maxLife))), React.createElement("div", {
      className: "mhdg-sayrow"
    }, rhythmDungeonFaceSrc(assistantId, 'happy') ? React.createElement("img", {
      src: rhythmDungeonFaceSrc(assistantId, 'happy'),
      alt: ""
    }) : null, React.createElement("p", null, say))), React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      className: "mhdg-shop"
    }, React.createElement("button", {
      type: "button",
      "data-rhythm-dungeon-shop": "heal",
      className: `mhdg-card${shopPick === 'heal' ? ' on' : ''}`,
      disabled: !rhythmDungeonShopCan(run, 'heal'),
      onClick: () => setShopPick('heal')
    }, React.createElement("span", {
      className: "mhdg-boon heal80"
    }, "回復"), React.createElement("span", {
      style: {
        minWidth: 0
      }
    }, React.createElement("b", null, "ライフ +", RHYTHM_DUNGEON_SHOP_HEAL), React.createElement("small", null, "いまのライフに足す")), price('heal')), (sh.offer || []).map(id => {
      const bo = RHYTHM_DUNGEON_BOON_BY_ID[id];
      return bo ? React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-dungeon-shop": `boon:${id}`,
        className: `mhdg-card${shopPick === id ? ' on' : ''}`,
        disabled: !rhythmDungeonShopCan(run, 'boon', id),
        onClick: () => setShopPick(id)
      }, React.createElement(RhythmDungeonBoonChip, {
        id: id
      }), React.createElement("span", {
        style: {
          minWidth: 0
        }
      }, React.createElement("b", null, bo.name), React.createElement("small", null, bo.desc)), price('boon')) : null;
    }), it && ib ? React.createElement("button", {
      type: "button",
      "data-rhythm-dungeon-shop": "item",
      className: `mhdg-card${shopPick === 'item' ? ' on' : ''}`,
      disabled: !rhythmDungeonShopCan(run, 'item'),
      onClick: () => setShopPick('item')
    }, React.createElement(RhythmDungeonGearArt, {
      item: it,
      size: 40
    }), React.createElement("span", {
      style: {
        minWidth: 0
      }
    }, React.createElement("b", null, rhythmDungeonShownName(it)), React.createElement("small", null, ir ? ir.name : '', " ・ ", ib.desc)), price('item')) : null), React.createElement("div", {
      className: "mhdg-foot",
      style: {
        paddingLeft: 0,
        paddingRight: 0
      }
    }, React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-shop-leave": true,
      disabled: busy,
      onClick: shopLeave
    }, "店を出る"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-shop-buy": true,
      disabled: !can || busy || shopPoints !== null && shopPoints < (P[what] || 0),
      onClick: shopBuy
    }, what ? `${P[what]} P で買う ▶` : '買う物を選ぶ')))));
  }
  if (run.swap) {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "ante",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, "番人の前室"), React.createElement("span", {
      className: "mhdg-ey"
    }, "B", run.cleared, " 通過")), React.createElement("div", {
      className: "mhdg-body",
      style: {
        flexDirection: 'column'
      }
    }, React.createElement("p", {
      className: "mhdg-note"
    }, "手放す強化を1つ選ぶと、3枚から選び直せる"), React.createElement("div", {
      className: "mhdg-swap"
    }, run.boons.map((id, i) => {
      const bo = RHYTHM_DUNGEON_BOON_BY_ID[id];
      return bo ? React.createElement("button", {
        key: `${id}-${i}`,
        type: "button",
        "data-rhythm-dungeon-swap": id,
        className: `mhdg-card${swapPick === id ? ' on' : ''}`,
        onClick: () => setSwapPick(id)
      }, React.createElement(RhythmDungeonBoonChip, {
        id: id
      }), React.createElement("span", {
        style: {
          minWidth: 0
        }
      }, React.createElement("b", null, bo.name), React.createElement("small", null, bo.desc))) : null;
    })), React.createElement("div", {
      className: "mhdg-sayrow",
      style: {
        marginTop: 'auto'
      }
    }, rhythmDungeonFaceSrc(assistantId, 'normal') ? React.createElement("img", {
      src: rhythmDungeonFaceSrc(assistantId, 'normal'),
      alt: ""
    }) : null, React.createElement("p", null, "番人の前だよ。いらない強化を手放して、別のにする？"))), React.createElement("div", {
      className: "mhdg-foot"
    }, React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-swap-skip": true,
      disabled: busy,
      onClick: act(async () => {
        await RHYTHM_DUNGEON_STORE.update(s => s.run && s.run.swap ? {
          run: rhythmDungeonSkipSwap(s.run)
        } : null);
        setSwapPick('');
      })
    }, "そのまま"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-swap-take": true,
      disabled: !swapPick || busy,
      onClick: doSwap
    }, "手放す ▶")));
  }
  if (doorsOpen && rhythmDungeonNeedsDoors(run) && run.doors && run.doors.length) {
    const seeing = rhythmDungeonBoonCount(run.boons, 'foresight') > 0;
    const sel = run.doors[doorPick] || null;
    const selCurses = sel && sel.curses && (sel.kind === 'curse' || seeing && sel.kind === 'mystery') ? sel.curses : [];
    const say = sel ? sel.kind === 'curse' ? '呪いの部屋、ほうびが多いぢゃん。行っちゃう？' : sel.kind === 'rest' ? 'ちょっと休んでいこ！' : sel.kind === 'ante' ? '番人の前で、強化を入れかえられるよ' : sel.kind === 'mystery' ? '何が出るかお楽しみぢゃん！' : sel.kind === 'treasure' ? '宝箱！ 短い曲で、かならず何か落ちるよ' : sel.kind === 'altar' ? 'ライフをささげると、いい物が出るって……' : sel.kind === 'shop' ? 'お店！ ビートPで買い物できるよ' : sel.kind === 'helper' ? '次の階、いっしょに叩こっか！' : 'いつもの部屋だね' : 'どの扉に入る？';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "doors",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("button", {
      type: "button",
      className: "mhdg-back",
      "data-rhythm-dungeon-retreat": true,
      disabled: busy,
      onClick: retreat
    }, "← 帰還する"), React.createElement("span", {
      className: "mhdg-h1"
    }, "B", run.floor, " 分かれ道"), React.createElement("span", {
      className: "mhdg-ey"
    }, c.label)), React.createElement("div", {
      className: "mhdg-body"
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      className: "mhdg-life"
    }, React.createElement("small", {
      className: "mhdg-note"
    }, "ライフ"), React.createElement("div", {
      className: "mhdg-bar"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(run.life / run.maxLife * 100)}%`
      }
    })), React.createElement("b", {
      style: {
        fontSize: 13
      }
    }, run.life, React.createElement("small", {
      style: {
        fontSize: 11,
        color: '#94a3b8'
      }
    }, " / ", run.maxLife))), React.createElement("div", {
      className: "mhdg-doors",
      style: {
        gridTemplateColumns: `repeat(${run.doors.length},minmax(0,1fr))`
      }
    }, run.doors.map((d, i) => {
      const shown = seeing && d.kind === 'mystery' ? d.inner || 'normal' : d.kind;
      const room = RHYTHM_DUNGEON_ROOMS[shown] || RHYTHM_DUNGEON_ROOMS.normal;
      return React.createElement("button", {
        key: i,
        type: "button",
        "data-rhythm-dungeon-door": d.kind,
        className: `mhdg-dr ${shown}${doorPick === i ? ' on' : ''}`,
        onClick: () => setDoorPick(i)
      }, React.createElement("span", {
        className: "in"
      }), React.createElement("span", {
        className: "st"
      }, room.stamp), React.createElement("b", null, room.name), React.createElement("small", null, d.pick ? `${d.pick.diffId} Lv.${d.pick.level}` : room.desc), room.gain ? React.createElement("span", {
        className: "gain"
      }, room.gain) : null);
    }))), React.createElement("div", {
      className: "mhdg-col"
    }, selCurses.length > 0 && React.createElement("div", {
      className: "mhdg-curse"
    }, React.createElement("span", {
      className: "k"
    }, "呪い"), React.createElement("p", null, selCurses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].name).join(' ＋ '), React.createElement("small", null, selCurses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].desc).join('・')))), React.createElement("div", {
      className: "mhdg-sayrow"
    }, rhythmDungeonFaceSrc(assistantId, 'wink') ? React.createElement("img", {
      src: rhythmDungeonFaceSrc(assistantId, 'wink'),
      alt: ""
    }) : null, React.createElement("p", null, say)), React.createElement("div", {
      className: "mhdg-foot",
      style: {
        paddingLeft: 0,
        paddingRight: 0,
        marginTop: 'auto'
      }
    }, React.createElement(PlateButton, {
      "data-rhythm-dungeon-enter": true,
      disabled: doorPick < 0 || busy,
      onClick: enterDoor
    }, "この部屋へ ▶")))));
  }
  if (run.next) {
    const song = rhythmDungeonSongOf(run.next.songId);
    const thumb = song && typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
    const canRedraw = rhythmDungeonBoonCount(run.boons, 'redraw') > 0;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "reveal",
      className: "mhdg"
    }, css, React.createElement("div", {
      className: "mhdg-hd"
    }, React.createElement("span", {
      className: "mhdg-h1"
    }, "B", run.floor, run.next.boss ? ' ボスの階' : ''), React.createElement("span", {
      className: "mhdg-ey"
    }, c.label)), React.createElement("div", {
      className: "mhdg-reveal"
    }, thumb ? React.createElement("img", {
      src: thumb,
      alt: ""
    }) : null, React.createElement("b", null, song ? typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : song.displayName : ''), React.createElement("span", {
      className: "d"
    }, run.next.diffId, " Lv.", run.next.level), run.room && run.room.kind === 'boss' && RHYTHM_DUNGEON_BOSS_FX_BY_ID[run.room.fx] && React.createElement("div", {
      className: "mhdg-curse boss",
      "data-rhythm-dungeon-bossfx": run.room.fx
    }, React.createElement("span", {
      className: "k"
    }, "番人"), React.createElement("p", null, RHYTHM_DUNGEON_BOSS_FX_BY_ID[run.room.fx].name, React.createElement("small", null, RHYTHM_DUNGEON_BOSS_FX_BY_ID[run.room.fx].desc, "・", rhythmDungeonNum(RHYTHM_DUNGEON_GUARD_HP), "点で撃破"))), rhythmDungeonBuddyLane(run) !== null && React.createElement("div", {
      className: "mhdg-sayrow",
      "data-rhythm-dungeon-buddy": rhythmDungeonBuddyLane(run)
    }, rhythmDungeonFaceSrc(assistantId, 'happy') ? React.createElement("img", {
      src: rhythmDungeonFaceSrc(assistantId, 'happy'),
      alt: ""
    }) : null, React.createElement("p", null, "左から", rhythmDungeonBuddyLane(run) + 1, "番目のレーンは、わたしが叩くね！")), run.room && run.room.curses && run.room.curses.length > 0 && React.createElement("div", {
      className: "mhdg-curse",
      "data-rhythm-dungeon-curse": run.room.curses.join(' ')
    }, React.createElement("span", {
      className: "k"
    }, "呪い"), React.createElement("p", null, run.room.curses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].name).join(' ＋ '), React.createElement("small", null, run.room.curses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].desc).join('・'))))), React.createElement("div", {
      className: "mhdg-foot"
    }, canRedraw && React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-redraw": true,
      disabled: busy,
      onClick: redraw
    }, "引き直す"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-play": true,
      onClick: play
    }, "演奏する ▶")));
  }
  const storyBand = rhythmDungeonStoryOpen() ? rhythmDungeonStoryBand(run.course, run.floor) : null;
  const shownRows = storyBand && storyBandOff !== `${run.course}:${run.floor}` ? Math.max(3, 8 - storyBand.rows.length * 2) : 8;
  const from = Math.max(1, run.floor - 3);
  const last = c.floors > 0 ? c.floors : Infinity;
  const from2 = Math.max(1, Math.min(from, last - (shownRows - 1)));
  const rows = [];
  for (let f = from2; f < from2 + shownRows && f <= last; f++) rows.push(f);
  const byFloor = Object.fromEntries(run.floors.map(r => [r.floor, r]));
  const boss = rhythmDungeonIsBoss(run.floor);
  const storyKey = `${run.course}:${run.floor}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-rhythm-dungeon": "map",
    className: "mhdg"
  }, css, React.createElement("div", {
    className: "mhdg-hd"
  }, React.createElement("button", {
    type: "button",
    className: "mhdg-back",
    "data-rhythm-dungeon-retreat": true,
    disabled: busy,
    onClick: retreat
  }, "← 帰還する"), React.createElement("span", {
    className: "mhdg-ey"
  }, c.label)), React.createElement("div", {
    className: "mhdg-body"
  }, React.createElement("div", {
    className: "mhdg-col"
  }, React.createElement("div", {
    className: "mhdg-top"
  }, React.createElement("div", {
    className: "mhdg-hero"
  }, React.createElement("small", null, "いまのライフ"), React.createElement("b", null, run.life, React.createElement("small", null, "/ ", run.maxLife)), React.createElement("div", {
    className: "mhdg-life",
    style: {
      marginTop: 4
    }
  }, React.createElement("div", {
    className: "mhdg-bar"
  }, React.createElement("i", {
    style: {
      width: `${Math.round(run.life / run.maxLife * 100)}%`
    }
  })))), React.createElement("div", {
    className: `mhdg-next${boss ? ' boss' : ''}`
  }, React.createElement("div", {
    className: "q"
  }, "?"), React.createElement("b", null, "次は B", run.floor), boss && React.createElement("small", null, "ボスの階"))), run.note ? React.createElement("p", {
    className: "mhdg-note",
    "data-rhythm-dungeon-note": true
  }, run.note) : null, run.v2 ? React.createElement("div", {
    className: "mhdg-boons",
    "data-rhythm-dungeon-gear": true
  }, "装備", RHYTHM_DUNGEON_SLOTS.map(sl => {
    const uid = run.gear && run.gear[sl.id];
    const it = uid ? (run.loot || []).find(x => x.uid === uid) : null;
    return React.createElement(RhythmDungeonGearArt, {
      key: sl.id,
      item: it,
      size: 28
    });
  }), React.createElement("span", null, "拾った物 ", (run.loot || []).length)) : null, React.createElement("div", {
    className: "mhdg-boons"
  }, "強化", run.boons.length ? run.boons.map((id, i) => React.createElement(RhythmDungeonBoonChip, {
    key: `${id}-${i}`,
    id: id
  })) : React.createElement("span", null, "なし"))), React.createElement("div", {
    className: "mhdg-col"
  }, storyBand && storyBandOff !== storyKey ? React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-story-band": storyBand.kind,
    className: `mhdg-sty ${storyBand.kind}`,
    onClick: () => setStoryBandOff(storyKey)
  }, storyBand.head ? React.createElement("span", {
    className: "k"
  }, storyBand.head) : null, storyBand.rows.map((r, i) => React.createElement("span", {
    key: i,
    className: "d"
  }, rhythmDungeonFaceSrc(r.who, 'normal') ? React.createElement("img", {
    src: rhythmDungeonFaceSrc(r.who, 'normal'),
    alt: ""
  }) : null, React.createElement("span", {
    className: "p"
  }, React.createElement("span", {
    className: "nm"
  }, (rhythmDungeonAssistant(r.who) || {}).name || ''), React.createElement("span", {
    className: "t"
  }, r.t))))) : null, React.createElement("div", {
    className: "mhdg-floors"
  }, rows.map(f => {
    const r = byFloor[f];
    const song = r && rhythmDungeonSongOf(r.songId);
    const thumb = song && typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
    return React.createElement("div", {
      key: f,
      className: `mhdg-fl${r ? ' done' : f === run.floor ? ' now' : ''}`
    }, React.createElement("span", {
      className: "n"
    }, "B", f), thumb ? React.createElement("img", {
      src: thumb,
      alt: ""
    }) : null, React.createElement("span", {
      className: "s"
    }, r ? RHYTHM_DUNGEON_QUIET_ROOMS.includes(r.room) && RHYTHM_DUNGEON_ROOMS[r.room] ? RHYTHM_DUNGEON_ROOMS[r.room].name : `${r.diffId} Lv.${r.level}${r.curses && r.curses.length ? ' · 呪い' : ''}` : f === run.floor ? rhythmDungeonIsBoss(f) ? 'ボスの階' : '次の階' : '？'), rhythmDungeonIsBoss(f) && React.createElement("span", {
      className: "tag"
    }, "BOSS"));
  })), React.createElement("div", {
    className: "mhdg-foot",
    style: {
      paddingLeft: 0,
      paddingRight: 0,
      marginTop: 'auto'
    }
  }, rhythmDungeonNeedsDoors(run) ? React.createElement(PlateButton, {
    "data-rhythm-dungeon-dive": true,
    disabled: busy,
    onClick: run.doors && run.doors.length ? () => {
      setDoorPick(-1);
      setDoorsOpen(true);
    } : openDoors
  }, "B", run.floor, " の分かれ道へ ▶") : React.createElement(PlateButton, {
    "data-rhythm-dungeon-dive": true,
    disabled: busy,
    onClick: reveal
  }, "B", run.floor, " へ潜る ▶")))));
};
const BEAT_QUEST_PREVIEW_KEY = 'mh_beat_quest_preview_proto';
const beatQuestPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(BEAT_QUEST_PREVIEW_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const beatQuestOpen = () => BEAT_QUEST_RELEASE === true || beatQuestPreviewOn();
const BEAT_QUEST_RANK_KEY = 'mh_beat_quest_rank_v1';
const BEAT_QUEST_RANK_TIER = 2;
const BEAT_QUEST_RANK_DIFF = 'HARD';
const BEAT_QUEST_RANK_MUL = Object.freeze([0, 0.6, 1, 1.3, 1.6, 2]);
const beatQuestRankScore = (dealt, tier) => Math.max(0, Math.round((Number(dealt) || 0) * (BEAT_QUEST_RANK_MUL[tier] || 0)));
const beatQuestNormalizeRank = raw => {
  const o = raw && typeof raw === 'object' ? raw : {};
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  const week = typeof o.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.week) ? o.week : '';
  const bossId = typeof o.bossId === 'string' && /^[a-z0-9_]{1,32}$/.test(o.bossId) ? o.bossId : '';
  const best = week && bossId ? n(o.best) : 0;
  const party = Array.isArray(o.party) ? o.party.filter(x => typeof x === 'string' && /^[A-Za-z]{2,32}$/.test(x)).slice(0, 3) : [];
  return {
    week,
    bossId,
    best,
    sent: Math.min(best, n(o.sent)),
    party
  };
};
const beatQuestRankCond = (tier, boss, nowMs = Date.now()) => ({
  tier,
  bossId: boss.id,
  week: beatQuestWeekKey(nowMs)
});
const beatQuestRankCondOk = (cond, battle) => {
  if (!cond || !BEAT_QUEST_RANK_MUL[cond.tier] || !battle || battle.tier !== cond.tier) return false;
  const boss = beatQuestTurnWeeklyBoss(cond.week);
  return !!boss && boss.id === cond.bossId && battle.bossId === cond.bossId && !!battle.foe && (battle.foe.kind || 'boss') === 'boss' && battle.foe.sp === boss.sp;
};
const BEAT_QUEST_TX_KEY = 'mh_beat_quest_tx_v1';
const BEAT_QUEST_SAVE_KEYS = Object.freeze({
  party: BEAT_QUEST_PARTY_KEY,
  best: BEAT_QUEST_BEST_KEY,
  rank: BEAT_QUEST_RANK_KEY,
  gear: BEAT_QUEST_GEAR_KEY,
  loadout: BEAT_QUEST_LOADOUT_KEY,
  ui: BEAT_QUEST_UI_KEY,
  codex: BEAT_QUEST_CODEX_KEY,
  mats: BEAT_QUEST_MATS_KEY,
  weekly: BEAT_QUEST_WEEKLY_KEY
});
const beatQuestSaveOne = async (io, k, v) => {
  try {
    return (await io.set(k, v)) !== false;
  } catch (_) {
    return false;
  }
};
const beatQuestSaveKeys = async (writes, io) => {
  if (!writes.length) return true;
  if (writes.length === 1) {
    if (await beatQuestSaveOne(io, writes[0][0], writes[0][1])) return true;
    await beatQuestSaveOne(io, writes[0][0], writes[0][2]);
    return false;
  }
  if (!(await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, {
    v: 1,
    set: Object.fromEntries(writes.map(([k, v]) => [k, v]))
  }))) {
    await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
    return false;
  }
  const done = [];
  for (const w of writes) {
    if (await beatQuestSaveOne(io, w[0], w[1])) {
      done.push(w);
      continue;
    }
    for (const d of [...done, w]) await beatQuestSaveOne(io, d[0], d[2]);
    await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
    return false;
  }
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};
const beatQuestSaveReplay = async io => {
  let tx = null;
  try {
    tx = await io.get(BEAT_QUEST_TX_KEY, null);
  } catch (_) {
    return false;
  }
  if (!tx || typeof tx !== 'object' || tx.v !== 1 || !tx.set || typeof tx.set !== 'object' || Array.isArray(tx.set)) return false;
  const allowed = new Set(Object.values(BEAT_QUEST_SAVE_KEYS));
  for (const [k, v] of Object.entries(tx.set)) if (allowed.has(k) && !(await beatQuestSaveOne(io, k, v))) return false;
  await beatQuestSaveOne(io, BEAT_QUEST_TX_KEY, null);
  return true;
};
const BEAT_QUEST_STORE = (() => {
  let state = {
    party: beatQuestNormalizeParty(null),
    best: beatQuestNormalizeBest(null),
    rank: beatQuestNormalizeRank(null),
    gear: {
      items: []
    },
    loadout: {},
    ui: beatQuestNormalizeUi(null),
    codex: beatQuestNormalizeCodex(null),
    mats: beatQuestNormalizeMats(null),
    weekly: null,
    forge: null,
    last: null,
    battle: null
  };
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  const io = {
    get: (k, d) => storeGet(k, d),
    set: (k, v) => storeSet(k, v)
  };
  const readAll = async () => {
    await beatQuestSaveReplay(io);
    const [party, best, gearRaw, loadoutRaw, uiRaw, codexRaw, matsRaw, rankRaw, weeklyRaw] = await Promise.all([storeGet(BEAT_QUEST_PARTY_KEY, null).catch(() => null), storeGet(BEAT_QUEST_BEST_KEY, null).catch(() => null), storeGet(BEAT_QUEST_GEAR_KEY, null).catch(() => null), storeGet(BEAT_QUEST_LOADOUT_KEY, null).catch(() => null), storeGet(BEAT_QUEST_UI_KEY, null).catch(() => null), storeGet(BEAT_QUEST_CODEX_KEY, null).catch(() => null), storeGet(BEAT_QUEST_MATS_KEY, null).catch(() => null), storeGet(BEAT_QUEST_RANK_KEY, null).catch(() => null), storeGet(BEAT_QUEST_WEEKLY_KEY, null).catch(() => ({
      unreadable: true
    }))]);
    const gear = beatQuestNormalizeGear(gearRaw);
    return {
      party: beatQuestNormalizeParty(party),
      best: beatQuestNormalizeBest(best),
      rank: beatQuestNormalizeRank(rankRaw),
      gear,
      loadout: beatQuestNormalizeLoadout(loadoutRaw, gear),
      ui: beatQuestNormalizeUi(uiRaw),
      codex: beatQuestNormalizeCodex(codexRaw),
      mats: beatQuestNormalizeMats(matsRaw),
      weekly: weeklyRaw,
      forge: state.forge,
      last: state.last,
      battle: state.battle
    };
  };
  return {
    get: () => state,
    load() {
      chain = chain.then(async () => {
        try {
          state = await readAll();
          loaded = true;
        } catch (_) {}
        emit();
      }).catch(() => {});
      chain.then(() => {
        if (typeof beatQuestRankRetryOnce === 'function') void beatQuestRankRetryOnce();
      });
      return chain;
    },
    update(fn) {
      chain = chain.then(async () => {
        if (!loaded) {
          state = await readAll();
          loaded = true;
        }
        const patch = fn(state);
        if (!patch) return false;
        const writes = Object.entries(BEAT_QUEST_SAVE_KEYS).filter(([f]) => f in patch).map(([f, k]) => [k, patch[f], state[f]]);
        if (!(await beatQuestSaveKeys(writes, io))) {
          emit();
          return false;
        }
        state = {
          ...state,
          ...patch
        };
        emit();
        return true;
      }).catch(() => false);
      return chain;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
const useBeatQuestStore = () => {
  const [s, setS] = React.useState(BEAT_QUEST_STORE.get());
  React.useEffect(() => {
    const off = BEAT_QUEST_STORE.subscribe(setS);
    BEAT_QUEST_STORE.load();
    return off;
  }, []);
  return s;
};
const BEAT_QUEST_TIER_DIFF = Object.freeze({
  1: 'NORMAL',
  2: 'HARD',
  3: 'EXPERT',
  4: 'MASTER',
  5: 'HELL'
});
const beatQuestEquipOf = s => typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR ? {
  gear: {
    items: []
  },
  loadout: {}
} : {
  gear: s.gear,
  loadout: s.loadout
};
const beatQuestTurnBegin = tier => BEAT_QUEST_STORE.update(s => {
  const now = Date.now();
  const boss = beatQuestTurnWeeklyBoss(beatQuestWeekKey(now));
  const battle = beatQuestRunStart({
    party: s.party,
    boss,
    tier,
    seed: (now ^ Math.floor(Math.random() * 1e9)) >>> 0,
    equip: beatQuestEquipOf(s)
  });
  if (battle.run) battle.run = {
    ...battle.run,
    cond: beatQuestRankCond(tier, boss, now)
  };
  return {
    battle,
    last: null
  };
});
const beatQuestTurnRest = async () => {
  let acted = false;
  await BEAT_QUEST_STORE.update(s => {
    if (!s.battle || s.battle.over) return null;
    const now = beatQuestTurnNow(s.battle);
    if (!now || now.who !== 'ally') return null;
    acted = true;
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTurnApply(s.battle, 0, BEAT_QUEST_REST_ID)));
  });
  if (acted) beatQuestTurnAfter();
};
const beatQuestSetTechs = (sp, ids) => BEAT_QUEST_STORE.update(s => {
  const list = [...new Set((Array.isArray(ids) ? ids : []).filter(x => typeof x === 'string'))].slice(0, BEAT_QUEST_TECH_MAX);
  const techs = {
    ...(s.party.techs || {})
  };
  if (list.length) techs[sp] = list;else delete techs[sp];
  return {
    party: {
      ...s.party,
      techs
    }
  };
});
const beatQuestRunAdvance = () => BEAT_QUEST_STORE.update(s => s.battle ? {
  battle: beatQuestRunNext(s.battle, s.party, beatQuestEquipOf(s))
} : null);
const beatQuestTakeDrop = baseId => BEAT_QUEST_STORE.update(s => {
  const b = s.battle;
  const run = b && b.run;
  if (!run || !Array.isArray(run.drop) || !run.drop.includes(baseId) || run.dropTaken || !BEAT_QUEST_GEAR_BY_ID[baseId]) return null;
  if (s.gear.items.length >= BEAT_QUEST_GEAR_MAX) return null;
  const uid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const gear = beatQuestNormalizeGear({
    items: [...s.gear.items, {
      uid,
      base: baseId,
      rarity: BEAT_QUEST_GEAR_BY_ID[baseId].rarity,
      insc: beatQuestRollInsc(BEAT_QUEST_GEAR_BY_ID[baseId].rarity),
      ...(BEAT_QUEST_GEAR_BY_ID[baseId].rarity === 'L' ? {
        lock: true
      } : {})
    }]
  });
  const codex = beatQuestNormalizeCodex({
    got: {
      ...s.codex.got,
      [baseId]: (s.codex.got[baseId] || 0) + 1
    }
  });
  return {
    gear,
    codex,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    battle: {
      ...b,
      run: {
        ...run,
        dropTaken: baseId
      }
    }
  };
});
const beatQuestSkipDrop = () => BEAT_QUEST_STORE.update(s => {
  const b = s.battle;
  const run = b && b.run;
  if (!run || run.dropTaken) return null;
  return {
    battle: {
      ...b,
      run: {
        ...run,
        dropTaken: 'skip'
      }
    }
  };
});
const beatQuestDiscardGear = uid => BEAT_QUEST_STORE.update(s => {
  const used = new Set(Object.values(s.loadout).flatMap(v => Object.values(v)));
  if (used.has(uid) || !s.gear.items.some(it => it.uid === uid && !it.lock)) return null;
  const r = beatQuestSalvage(s.gear, s.loadout, s.mats, [uid]);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: r.mats,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear)
  };
});
const beatQuestEquip = (key, slot, uid) => BEAT_QUEST_STORE.update(s => {
  const raw = {};
  for (const [k, v] of Object.entries(s.loadout)) raw[k] = Object.fromEntries(Object.entries(v).filter(([sl, u]) => !(uid && u === uid) && !(k === key && sl === slot)));
  if (uid) raw[key] = {
    ...(raw[key] || {}),
    [slot]: uid
  };
  return {
    loadout: beatQuestNormalizeLoadout(raw, s.gear)
  };
});
const beatQuestEnhanceGear = uid => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestEnhance(s.gear, s.mats, uid);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: r.result,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestEvolveGear = uid => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestEvolve(s.gear, s.mats, uid);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: 'evolve',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestAwakenMember = key => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestAwaken(s.party, s.mats, key);
  if (!r) return null;
  return {
    party: r.party,
    mats: beatQuestNormalizeMats(r.mats),
    awake: {
      key,
      aw: r.aw,
      n: (s.awake && s.awake.n || 0) + 1
    }
  };
});
const beatQuestLimitGear = uid => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestLimitBreak(s.gear, s.loadout, uid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid,
      result: 'limit',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestFuseGear = (uids, slot) => BEAT_QUEST_STORE.update(s => {
  const uid = `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const r = beatQuestFuse(s.gear, s.loadout, uids, slot, uid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  const codex = beatQuestNormalizeCodex({
    got: {
      ...s.codex.got,
      [r.base]: (s.codex.got[r.base] || 0) + 1
    }
  });
  return {
    gear,
    codex,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid,
      result: 'fuse',
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestInheritGear = (fromUid, inscId, toUid) => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestInherit(s.gear, s.loadout, s.mats, fromUid, inscId, toUid);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: beatQuestNormalizeMats(r.mats),
    loadout: beatQuestNormalizeLoadout(s.loadout, gear),
    forge: {
      uid: toUid,
      result: 'inherit',
      made: inscId,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestRerollGear = (uid, inscId) => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestReroll(s.gear, s.mats, uid, inscId);
  if (!r) return null;
  return {
    gear: beatQuestNormalizeGear(r.gear),
    mats: beatQuestNormalizeMats(r.mats),
    forge: {
      uid,
      result: 'reroll',
      made: r.made.id,
      n: (s.forge && s.forge.n || 0) + 1
    }
  };
});
const beatQuestSalvageGear = uids => BEAT_QUEST_STORE.update(s => {
  const r = beatQuestSalvage(s.gear, s.loadout, s.mats, uids);
  if (!r) return null;
  const gear = beatQuestNormalizeGear(r.gear);
  return {
    gear,
    mats: r.mats,
    loadout: beatQuestNormalizeLoadout(s.loadout, gear)
  };
});
const beatQuestSetGearLock = (uid, on) => BEAT_QUEST_STORE.update(s => {
  if (!s.gear.items.some(it => it.uid === uid)) return null;
  return {
    gear: beatQuestNormalizeGear({
      items: s.gear.items.map(it => it.uid === uid ? {
        ...it,
        lock: !!on
      } : it)
    })
  };
});
const beatQuestEquipAuto = key => BEAT_QUEST_STORE.update(s => ({
  loadout: beatQuestAutoEquip(s.loadout, s.gear, key)
}));
const beatQuestUiPatch = patch => BEAT_QUEST_STORE.update(s => {
  const have = new Set(s.gear.items.map(it => it.uid));
  const seen = [...new Set([...s.ui.seen, ...(patch && patch.seen || [])])].filter(u => have.has(u));
  const next = beatQuestNormalizeUi({
    ...s.ui,
    ...(patch && patch.sort ? {
      sort: patch.sort
    } : {}),
    seen
  });
  return JSON.stringify(next) === JSON.stringify(s.ui) ? null : {
    ui: next
  };
});
const beatQuestTurnClose = () => BEAT_QUEST_STORE.update(() => ({
  battle: null
}));
const beatQuestTurnDone = async (result, quest) => {
  if (!quest || !quest.turn) return;
  await BEAT_QUEST_STORE.update(s => {
    if (!s.battle || s.battle.over) return null;
    const now = beatQuestTurnNow(s.battle);
    const tech = now && now.who === 'ally' && quest.techId ? beatQuestTechById(s.battle.members[now.i].sp, quest.techId) : null;
    const mem = now && now.who === 'ally' ? s.battle.members[now.i] : null;
    const perf = beatQuestGearPerf(beatQuestPerfOf(result, tech ? tech.habit : null), mem && mem.fx, result && result.questNotes, tech ? tech.habit : null);
    const nb = beatQuestTurnApply(s.battle, perf, quest.techId || null);
    const lg = nb.log.length > s.battle.log.length ? nb.log[nb.log.length - 1] : null;
    const L = typeof BEAT_QUEST_TURN_LIVE === 'object' ? BEAT_QUEST_TURN_LIVE : null;
    if (lg && L && L.q === quest) {
      lg.nn = L.n;
      if (lg.k === 'ally') lg.nd = Math.max(0, Math.min(lg.v, Math.round(L.dealt)));
    }
    return beatQuestTurnResolve(s, beatQuestRunSettle(nb));
  });
  beatQuestTurnAfter();
};
const beatQuestTurnResolve = (s, battle) => {
  if (!battle.over || battle.run && !battle.run.ended) return {
    battle
  };
  const won = battle.over === 'win';
  const exp = battle.run ? battle.run.exp : beatQuestFightExp(battle, null);
  const dealt = battle.run ? battle.run.bossDealt : battle.dealt;
  const members = s.party.members.map(m => ({
    ...m,
    exp: m.exp + exp
  }));
  const bank = {
    ...s.party.bank
  };
  members.forEach(m => {
    bank[beatQuestMemberKey(m)] = m.exp;
  });
  if (battle.run && battle.run.story) return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    last: {
      won,
      dealt,
      newBest: false,
      exp,
      story: battle.run.story
    }
  };
  if (battle.run && battle.run.train) return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    last: {
      won,
      dealt,
      newBest: false,
      exp,
      train: battle.run.train
    }
  };
  const cond = battle.run && battle.run.cond;
  const week = cond && cond.week ? cond.week : beatQuestWeekKey();
  const best0 = beatQuestNormalizeBest(s.best, week);
  const best = week === beatQuestWeekKey() ? {
    ...best0,
    best: Math.max(best0.best, dealt),
    wins: best0.wins + (won ? 1 : 0),
    plays: best0.plays + 1
  } : s.best;
  const ranked = dealt > 0 && beatQuestRankOn() && beatQuestRankCondOk(cond, battle);
  const r0 = s.rank && s.rank.week === (cond && cond.week) ? s.rank : null;
  const score = ranked ? beatQuestRankScore(dealt, cond.tier) : 0;
  const rankNew = ranked && score > (r0 ? r0.best : 0);
  const rank = rankNew ? {
    week: cond.week,
    bossId: cond.bossId,
    best: score,
    sent: r0 ? r0.sent : 0,
    party: members.map(m => m.sp).slice(0, 3)
  } : null;
  const wb = won && beatQuestAwakeMatsOn() && cond && cond.week === beatQuestWeekKey() ? beatQuestTurnWeeklyBoss(cond.week) : null;
  const soul = wb && wb.id === cond.bossId && battle.bossId === cond.bossId ? beatQuestAwakeGrant(s.mats, s.weekly, cond.week, 'soul') : null;
  const soulPatch = soul ? {
    weekly: soul.weekly,
    ...(soul.got ? {
      mats: soul.mats
    } : {})
  } : {};
  return {
    battle,
    party: {
      ...s.party,
      members,
      bank
    },
    best,
    ...(rank ? {
      rank
    } : {}),
    ...soulPatch,
    last: {
      won,
      dealt,
      newBest: best !== s.best && dealt > best0.best,
      ranked,
      rankNew,
      exp,
      ...(soul && soul.got ? {
        soul: soul.weekly.soul
      } : {})
    }
  };
};
const BEAT_QUEST_KEEPER_GOT = new WeakSet();
const beatQuestEndlessKeeper = last => {
  if (!beatQuestAwakeMatsOn() || !beatQuestEndlessKeeperOk(last)) return Promise.resolve(false);
  let got = false;
  return BEAT_QUEST_STORE.update(s => {
    const g = beatQuestAwakeGrant(s.mats, s.weekly, beatQuestWeekKey(), 'keeper');
    if (!g) return null;
    got = g.got;
    if (got) BEAT_QUEST_KEEPER_GOT.add(last);
    return got ? {
      mats: g.mats,
      weekly: g.weekly
    } : {
      weekly: g.weekly
    };
  }).then(ok => {
    if (!ok) BEAT_QUEST_KEEPER_GOT.delete(last);
    return !!ok && got;
  }, () => {
    BEAT_QUEST_KEEPER_GOT.delete(last);
    return false;
  });
};
const BeatQuestKeeperNote = ({
  last
}) => {
  const [, tick] = React.useState(0);
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(() => tick(n => n + 1)), []);
  return BEAT_QUEST_KEEPER_GOT.has(last) ? React.createElement("p", {
    className: "mhdg-note",
    "data-rhythm-dungeon-keeper": true
  }, "番人の石を1つ手に入れた(ビートクエストの覚醒に使う)") : null;
};
const beatQuestTurnAfter = () => {
  const st = BEAT_QUEST_STORE.get();
  if (st.last && st.last.story && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) {
    beatQuestStoryFinish(st.last.story, st.last.won);
    return;
  }
  if (st.last && st.last.rankNew && st.battle && st.battle.over && (!st.battle.run || st.battle.run.ended)) void beatQuestRankFlush();
};
const BEAT_QUEST_STORY_KEY = 'mh_beat_quest_story_v1';
const beatQuestStoryNormalize = raw => {
  const nums = a => [...new Set((Array.isArray(a) ? a : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 99))].sort((x, y) => x - y);
  const o = raw && typeof raw === 'object' ? raw : {};
  return {
    v: 1,
    started: nums(o.started),
    cleared: nums(o.cleared)
  };
};
const BEAT_QUEST_STORY_FOES = Object.freeze({
  1: Object.freeze({
    sp: 'Ham',
    name: '大きなハム'
  }),
  2: Object.freeze({
    sp: 'Mocchi',
    name: '大きなモッチー'
  }),
  3: Object.freeze({
    sp: 'Plant',
    name: '村はずれの手下'
  }),
  4: Object.freeze({
    sp: 'Pixie',
    name: 'ピクシー'
  }),
  5: Object.freeze({
    sp: 'Suezo',
    name: '迷路の主スエゾー'
  }),
  6: Object.freeze({
    sp: 'Spooky',
    name: '記録帳どろぼう'
  }),
  7: Object.freeze({
    sp: 'BqDrum',
    name: '太鼓の付喪神'
  }),
  8: Object.freeze({
    sp: 'BqBandMember',
    name: '下っぱ隊長'
  }),
  9: Object.freeze({
    sp: 'Tiger',
    name: '村1番の力自慢'
  }),
  10: Object.freeze({
    sp: 'Golem',
    name: 'ゴーレム'
  })
});
const beatQuestStoryChapter = () => typeof BEAT_QUEST_STORY_CH1 === 'object' && BEAT_QUEST_STORY_CH1 || null;
const beatQuestStoryEpisode = no => {
  const ch = beatQuestStoryChapter();
  return ch && ch.episodes.find(e => e.no === no) || null;
};
const beatQuestStoryBossOf = no => {
  const f = BEAT_QUEST_STORY_FOES[no];
  if (!f) return null;
  const k = 0.45 + 0.055 * (no - 1);
  return {
    kind: 'boss',
    id: `bq_story_${no}`,
    sp: f.sp,
    name: f.name,
    songId: beatQuestMinionSongOf(f.sp),
    hp: Math.round(1250 * k),
    atk: Math.round(k * 100) / 100,
    speed: beatQuestSpeedOf(f.sp, no)
  };
};
const beatQuestStoryOpenNo = (p, no) => no === 1 || p.cleared.includes(no - 1);
const beatQuestLiveStoryOf = id => {
  const m = /^bq_ch1_ep(\d+)_(start|end)$/.exec(String(id || ''));
  const ch = beatQuestStoryChapter();
  if (!m || !ch) return null;
  const no = Number(m[1]),
    ep = beatQuestStoryEpisode(no);
  if (!ep) return null;
  const script = typeof beatQuestStoryLines === 'function' ? beatQuestStoryLines(no, m[2]) : [];
  return {
    id,
    title: `ビートクエスト 第1章 第${no}話 ～${ep.title}～`,
    script,
    noEnding: true,
    ...(m[2] === 'end' ? {
      replayId: `bq_ch1_ep${no}`
    } : {})
  };
};
let beatQuestStoryAfter = null;
const beatQuestPlayStory = (id, after) => {
  if (typeof window === 'undefined' || typeof window.mhBeatQuestPlayStory !== 'function' || !beatQuestLiveStoryOf(id)) {
    if (after) after();
    return;
  }
  beatQuestStoryAfter = {
    id,
    after
  };
  window.mhBeatQuestPlayStory(id);
};
const beatQuestStoryClosed = id => {
  const a = beatQuestStoryAfter;
  if (!a || a.id !== id) return;
  beatQuestStoryAfter = null;
  try {
    if (a.after) a.after();
  } catch (_) {}
};
const BEAT_QUEST_STORY_NONE = Object.freeze({
  none: true
});
const beatQuestStoryLoad = async () => {
  try {
    const raw = await storeGet(BEAT_QUEST_STORY_KEY, BEAT_QUEST_STORY_NONE, false);
    if (raw !== BEAT_QUEST_STORY_NONE) return beatQuestStoryNormalize(raw);
    if (typeof window === 'undefined' || !window.localStorage) return beatQuestStoryNormalize(null);
    const text = window.localStorage.getItem(BEAT_QUEST_STORY_KEY);
    if (text === null) return beatQuestStoryNormalize(null);
    try {
      return beatQuestStoryNormalize(JSON.parse(text));
    } catch (_) {
      return beatQuestStoryNormalize(null);
    }
  } catch (_) {
    return null;
  }
};
const beatQuestStoryMark = async (field, no) => {
  const p = await beatQuestStoryLoad();
  if (!p) return null;
  if (p[field].includes(no)) return p;
  const next = beatQuestStoryNormalize({
    ...p,
    [field]: [...p[field], no]
  });
  try {
    await storeSet(BEAT_QUEST_STORY_KEY, next, false);
  } catch (_) {}
  return next;
};
const beatQuestStoryBegin = async (no, tier) => {
  const boss = beatQuestStoryBossOf(no);
  if (!boss) return false;
  const go = () => BEAT_QUEST_STORE.update(s => {
    const battle = beatQuestRunStart({
      party: s.party,
      boss,
      tier,
      seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
      equip: beatQuestEquipOf(s)
    });
    battle.run = {
      ...battle.run,
      story: no
    };
    return {
      battle,
      last: null
    };
  });
  const p = await beatQuestStoryLoad();
  if (!p) return false;
  if (p.started.includes(no)) {
    void go();
    return true;
  }
  beatQuestPlayStory(`bq_ch1_ep${no}_start`, () => {
    void beatQuestStoryMark('started', no).catch(() => null).then(() => go());
  });
  return true;
};
const beatQuestStoryFinish = (no, won) => {
  if (!won) return;
  void beatQuestStoryMark('cleared', no).catch(() => null).then(v => v || beatQuestStoryMark('cleared', no).catch(() => null)).then(() => {
    beatQuestPlayStory(`bq_ch1_ep${no}_end`, null);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('mh-beat-quest-story'));
  });
};
const BEAT_QUEST_TRAIN_SPOTS = Object.freeze({
  1: Object.freeze([Object.freeze({
    id: 'c1_gate',
    name: '城門の外の草原',
    lord: '草原の主',
    after: 1,
    lv: 3,
    pic: 'images/story-bg/bq_field_gate.jpg',
    foes: Object.freeze(['Mocchi', 'Plant', 'Ham'])
  }), Object.freeze({
    id: 'c1_windmill',
    name: '風車の丘',
    lord: '丘の主',
    after: 4,
    lv: 5,
    pic: 'images/story-bg/bq_windmill_hill.jpg',
    foes: Object.freeze(['Plant', 'Mocchi', 'Pixie'])
  }), Object.freeze({
    id: 'c1_wheat',
    name: '麦畑の迷路',
    lord: '迷路の主',
    after: 5,
    lv: 7,
    pic: 'images/story-bg/bq_wheat_maze.jpg',
    foes: Object.freeze(['Ham', 'Mocchi', 'Suezo'])
  }), Object.freeze({
    id: 'c1_cave',
    name: 'ささやきの洞くつ',
    lord: '洞くつの主',
    after: 7,
    lv: 9,
    pic: 'images/story-bg/bq_whisper_cave.jpg',
    foes: Object.freeze(['Ghost', 'Plant', 'Spooky'])
  })])
});
const beatQuestTrainSpot = id => Object.values(BEAT_QUEST_TRAIN_SPOTS).flat().find(x => x.id === id) || null;
const beatQuestTrainOpen = (p, spot) => !!(p && spot && p.cleared.includes(spot.after));
const beatQuestTrainPlan = (spot, seed) => {
  const rnd = beatQuestRng(seed);
  const k = (0.45 + 0.055 * (spot.lv - 1)) * 0.85;
  const lordSp = spot.foes[spot.foes.length - 1];
  const lord = {
    kind: 'boss',
    id: `bq_train_${spot.id}`,
    sp: lordSp,
    name: spot.lord,
    songId: beatQuestMinionSongOf(lordSp),
    hp: Math.round(1250 * k),
    atk: Math.round(k * 100) / 100,
    speed: beatQuestSpeedOf(lordSp, spot.lv)
  };
  const pool = spot.foes.slice(0, -1);
  const mk = kind => {
    const sp = kind === 'mimic' ? BEAT_QUEST_MIMIC_SP : pool[Math.floor(rnd() * pool.length)];
    const r = BEAT_QUEST_RUN_KINDS[kind];
    const m = beatQuestMonOf(sp);
    return {
      kind,
      id: `${kind}-${sp}`,
      sp,
      name: m && m.name || sp,
      songId: beatQuestMinionSongOf(sp),
      hp: Math.round(lord.hp * r.hp),
      atk: Math.round(lord.atk * r.atk * 100) / 100,
      speed: beatQuestSpeedOf(sp, spot.lv) + r.speed
    };
  };
  return [mk('minion'), mk(beatQuestRunSecondKind(rnd())), lord];
};
const beatQuestTrainBegin = (spot, tier) => BEAT_QUEST_STORE.update(s => {
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const foes = beatQuestTrainPlan(spot, seed);
  const battle = beatQuestTurnStart({
    party: s.party,
    boss: foes[0],
    tier,
    equip: beatQuestEquipOf(s)
  });
  battle.run = {
    step: 0,
    foes,
    exp: 0,
    bossDealt: 0,
    ended: false,
    gained: 0,
    seed,
    train: spot.id
  };
  return {
    battle,
    last: null
  };
});
const BEAT_QUEST_MAP_PIC = 'images/story-bg/bq_field_gate.jpg';
const BEAT_QUEST_MAP_CH1 = Object.freeze([Object.freeze({
  ep: 1,
  x: 20,
  y: 90,
  wx: 6,
  wy: 74
}), Object.freeze({
  ep: 2,
  x: 50,
  y: 82,
  wx: 16,
  wy: 42
}), Object.freeze({
  ep: 3,
  x: 80,
  y: 73,
  wx: 26,
  wy: 70
}), Object.freeze({
  ep: 4,
  x: 52,
  y: 64,
  wx: 36,
  wy: 38
}), Object.freeze({
  ep: 5,
  x: 22,
  y: 56,
  wx: 46,
  wy: 68
}), Object.freeze({
  ep: 6,
  x: 46,
  y: 46,
  wx: 56,
  wy: 34
}), Object.freeze({
  ep: 7,
  x: 78,
  y: 38,
  wx: 66,
  wy: 64
}), Object.freeze({
  ep: 8,
  x: 54,
  y: 28,
  wx: 76,
  wy: 30
}), Object.freeze({
  ep: 9,
  x: 24,
  y: 20,
  wx: 85,
  wy: 60
}), Object.freeze({
  ep: 10,
  x: 52,
  y: 9,
  wx: 94,
  wy: 26
}), Object.freeze({
  train: 'c1_gate',
  x: 82,
  y: 91,
  wx: 7,
  wy: 20
}), Object.freeze({
  train: 'c1_windmill',
  x: 84,
  y: 55,
  wx: 37,
  wy: 86
}), Object.freeze({
  train: 'c1_wheat',
  x: 12,
  y: 38,
  wx: 51,
  wy: 14
}), Object.freeze({
  train: 'c1_cave',
  x: 86,
  y: 21,
  wx: 70,
  wy: 88
})]);
const beatQuestMapPath = wide => BEAT_QUEST_MAP_CH1.filter(n => n.ep).map(n => `${wide ? n.wx : n.x},${wide ? n.wy : n.y}`).join(' ');
const BeatQuestMapScreen = ({
  tier,
  party,
  onBack
}) => {
  const [p, setP] = React.useState(null);
  const [fail, setFail] = React.useState(false);
  const [tick, setTick] = React.useState(0);
  const [sel, setSel] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    const load = () => {
      void beatQuestStoryLoad().then(v => {
        if (!alive) return;
        setFail(!v);
        setP(v);
      });
    };
    load();
    window.addEventListener('mh-beat-quest-story', load);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', load);
    };
  }, [tick]);
  const ch = beatQuestStoryChapter();
  const spots = BEAT_QUEST_TRAIN_SPOTS[1] || [];
  const firstSel = () => {
    const eps = ch ? ch.episodes : [];
    const n = p ? eps.find(e => beatQuestStoryOpenNo(p, e.no) && !p.cleared.includes(e.no)) || eps[eps.length - 1] : null;
    return n ? {
      ep: n.no
    } : null;
  };
  const cur = sel || firstSel();
  const done = p ? p.cleared.length : 0;
  const lvTop = Math.max(...party.members.map(m => beatQuestLevelOf(m.exp, m.aw).lv));
  if (!ch) return null;
  const ep = cur && cur.ep ? ch.episodes.find(e => e.no === cur.ep) : null;
  const spot = cur && cur.train ? beatQuestTrainSpot(cur.train) : null;
  const go = () => {
    if (ep) void beatQuestStoryBegin(ep.no, tier).then(ok => {
      if (!ok) setFail(true);
    });else if (spot) void beatQuestTrainBegin(spot, tier);
  };
  const epOpen = ep && p ? beatQuestStoryOpenNo(p, ep.no) : false;
  const spotOpen = spot ? beatQuestTrainOpen(p, spot) : false;
  const foe = ep ? BEAT_QUEST_STORY_FOES[ep.no] : null;
  const lvNote = lv => React.createElement("em", {
    className: lvTop >= lv ? 'lv' : 'lv low'
  }, "推奨 Lv.", lv);
  return React.createElement("div", {
    "data-beat-quest-map": true,
    className: "mhbq mhbq-map"
  }, React.createElement("style", null, BEAT_QUEST_CSS, BEAT_QUEST_MAP_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: ch.title,
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true
  })), React.createElement("div", {
    className: "mhbq-map-area",
    "data-beat-quest-map-area": true
  }, React.createElement("img", {
    className: "bg",
    src: typeof mhSmallArt === 'function' ? mhSmallArt(BEAT_QUEST_MAP_PIC) : BEAT_QUEST_MAP_PIC,
    alt: "",
    draggable: false
  }), React.createElement("svg", {
    className: "road tall",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  }, React.createElement("polyline", {
    points: beatQuestMapPath(false)
  })), React.createElement("svg", {
    className: "road wide",
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  }, React.createElement("polyline", {
    points: beatQuestMapPath(true)
  })), React.createElement("span", {
    className: "prog",
    "data-beat-quest-map-prog": true
  }, "第", ch.chapter, "章 ", done, "/", ch.episodes.length, "話"), BEAT_QUEST_MAP_CH1.map(n => {
    const pos = {
      '--x': `${n.x}%`,
      '--y': `${n.y}%`,
      '--wx': `${n.wx}%`,
      '--wy': `${n.wy}%`
    };
    if (n.ep) {
      const open = p ? beatQuestStoryOpenNo(p, n.ep) : false,
        clear = !!(p && p.cleared.includes(n.ep));
      const on = !!(cur && cur.ep === n.ep);
      return React.createElement("button", {
        key: `e${n.ep}`,
        type: "button",
        "data-beat-quest-story-ep": n.ep,
        "data-open": open ? '1' : undefined,
        "data-done": clear ? '1' : undefined,
        "aria-pressed": on,
        className: `node ep${clear ? ' done' : open ? ' open' : ' lock'}`,
        style: pos,
        onClick: () => setSel({
          ep: n.ep
        })
      }, React.createElement("b", null, n.ep));
    }
    const sp = beatQuestTrainSpot(n.train);
    if (!sp) return null;
    const open = beatQuestTrainOpen(p, sp),
      on = !!(cur && cur.train === n.train);
    return React.createElement("button", {
      key: n.train,
      type: "button",
      "data-beat-quest-train": n.train,
      "data-open": open ? '1' : undefined,
      "aria-pressed": on,
      className: `node tr${open ? ' open' : ' lock'}`,
      style: pos,
      onClick: () => setSel({
        train: n.train
      })
    }, React.createElement("img", {
      src: typeof mhSmallArt === 'function' ? mhSmallArt(sp.pic) : sp.pic,
      alt: "",
      draggable: false
    }), React.createElement("small", null, "修行"));
  })), React.createElement("div", {
    className: "mhbq-map-card",
    "data-beat-quest-map-card": true
  }, fail ? React.createElement("div", {
    "data-beat-quest-story-fail": true,
    className: "mhbq-story-fail"
  }, React.createElement("p", null, "物語の進み具合を読み込めませんでした。"), React.createElement(PlateButton, {
    onClick: () => {
      setFail(false);
      setTick(n => n + 1);
    }
  }, "もう一度読み込む")) : ep ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "row"
  }, epOpen && foe ? React.createElement("img", {
    className: "face",
    src: beatQuestFaceSrc(foe.sp),
    alt: "",
    draggable: false
  }) : React.createElement("span", {
    className: "face none",
    "aria-hidden": "true"
  }, "?"), React.createElement("div", {
    className: "txt"
  }, React.createElement("small", null, "第", ep.no, "話", p && p.cleared.includes(ep.no) ? '・クリア' : ''), React.createElement("b", null, epOpen ? ep.title : '？？？'), React.createElement("span", null, epOpen && foe ? React.createElement(React.Fragment, null, "山場 ", foe.name, "・", lvNote(ep.no)) : `第${ep.no - 1}話をクリアすると開く`))), React.createElement(PlateButton, {
    "data-beat-quest-map-go": true,
    disabled: !epOpen,
    onClick: go
  }, p && p.cleared.includes(ep.no) ? 'もう一度遊ぶ ▶' : '出発 ▶')) : spot ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "row",
    "data-beat-quest-train-card": true
  }, React.createElement("img", {
    className: "face spot",
    src: typeof mhSmallArt === 'function' ? mhSmallArt(spot.pic) : spot.pic,
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "txt"
  }, React.createElement("small", null, "修行の場・何度でも"), React.createElement("b", null, spot.name), React.createElement("span", null, spotOpen ? lvNote(spot.lv) : `第${spot.after}話をクリアすると開く`))), React.createElement("div", {
    className: "foes",
    "data-beat-quest-train-foes": true
  }, spot.foes.map((sp, i) => React.createElement("span", {
    key: sp,
    className: i === spot.foes.length - 1 ? 'lord' : ''
  }, React.createElement("img", {
    src: beatQuestFaceSrc(sp),
    alt: "",
    draggable: false
  }), React.createElement("small", null, i === spot.foes.length - 1 ? '主' : '手下'))), React.createElement("em", {
    className: "gain"
  }, BEAT_QUEST_TRIAL_NO_GEAR ? '経験値' : '経験値・装備')), React.createElement(PlateButton, {
    "data-beat-quest-map-go": true,
    disabled: !spotOpen,
    onClick: go
  }, "修行に出る ▶")) : null));
};
const BEAT_QUEST_MAP_CSS = `
.mhbq-map-area{position:relative;flex:1 1 auto;min-height:240px;margin:8px 16px 0;border-radius:16px;border:1px solid #3b3566;overflow:hidden;background:#173018}
.mhbq-map-area .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.75) brightness(.62)}
.mhbq-map-area .road{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mhbq-map-area .road polyline{fill:none;stroke:#f5e6b8;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:2 7;vector-effect:non-scaling-stroke;opacity:.85}
.mhbq-map-area .road.wide{display:none}
.mhbq-map-area .prog{position:absolute;left:8px;top:8px;padding:0 8px;border-radius:8px;background:rgba(11,6,32,.82);font-size:11px;font-weight:900;line-height:24px;color:#fde047;font-variant-numeric:tabular-nums}
.mhbq-map-area .node{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;border:0;background:none;color:#fff}
.mhbq-map-area .node.ep b{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:999px;border:2px solid #f5c542;background:#3b2a0a;font-size:16px;font-weight:900;box-shadow:0 3px 0 #1a1204}
.mhbq-map-area .node.ep.done b{border-color:#34d399;background:#064e3b;color:#a7f3d0}
.mhbq-map-area .node.ep.lock b{border-color:#64748b;background:#1f2937;color:#94a3b8;box-shadow:0 3px 0 #0b1220}
.mhbq-map-area .node.tr img{width:40px;height:40px;border-radius:12px;border:2px solid #a78bfa;object-fit:cover;background:#140f2a;box-shadow:0 3px 0 #120a2a}
.mhbq-map-area .node.tr small{margin-top:-6px;padding:0 6px;border-radius:8px;background:#4c1d95;font-size:10px;font-weight:900;line-height:16px;color:#ede9fe}
.mhbq-map-area .node.tr.lock img{filter:grayscale(1) brightness(.5);border-color:#64748b}
.mhbq-map-area .node.tr.lock small{background:#334155;color:#e2e8f0}
.mhbq-map-area .node[aria-pressed="true"] b,.mhbq-map-area .node[aria-pressed="true"] img{outline:3px solid #fde047;outline-offset:2px}
.mhbq-map-area .node::before{content:'';position:absolute;inset:-4px}
.mhbq-map-area .node:active{transform:translate(-50%,calc(-50% + 2px))}
.mhbq-map-card{display:flex;flex-direction:column;gap:8px;margin:8px 16px calc(8px + var(--mh-sa-bottom,0px));padding:12px;border-radius:16px;border:1px solid #3b3566;background:#1e1a36}
.mhbq-map-card .row{display:flex;align-items:center;gap:12px;min-width:0}
.mhbq-map-card .face{flex:0 0 auto;width:56px;height:56px;border-radius:12px;border:2px solid #f5c542;background:#0f0b22;object-fit:contain}
.mhbq-map-card .face.spot{border-color:#a78bfa;object-fit:cover}
.mhbq-map-card .face.none{display:flex;align-items:center;justify-content:center;border-color:#64748b;font-size:20px;font-weight:900;color:#94a3b8}
.mhbq-map-card .txt{display:flex;flex-direction:column;min-width:0}
.mhbq-map-card .txt small{font-size:11px;font-weight:700;color:#fde047;line-height:1.4}
.mhbq-map-card .txt b{font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-map-card .txt span{font-size:11px;font-weight:700;color:#cbd5e1;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}
.mhbq-map-card .lv{font-style:normal;white-space:nowrap}.mhbq-map-card .lv.low{color:#f87171}
.mhbq-map-card .foes{display:flex;align-items:center;gap:8px}
.mhbq-map-card .foes span{display:flex;flex-direction:column;align-items:center}
.mhbq-map-card .foes img{width:36px;height:36px;border-radius:999px;border:1px solid #3b3566;background:#0f0b22;object-fit:contain}
.mhbq-map-card .foes .lord img{border:2px solid #f87171}
.mhbq-map-card .foes small{font-size:10px;font-weight:700;color:#94a3b8;line-height:1.3}
.mhbq-map-card .foes .gain{margin-left:auto;padding:0 8px;border-radius:8px;background:#064e3b;border:1px solid #34d399;font-style:normal;font-size:11px;font-weight:900;line-height:22px;color:#a7f3d0;white-space:nowrap}
@media (orientation:landscape) and (max-height:500px){
  .mhbq-map{display:grid;grid-template-columns:minmax(0,1fr) 280px;grid-template-rows:auto minmax(0,1fr);}
  .mhbq-map > div:first-of-type{grid-column:1 / 3}
  .mhbq-map-area{margin:8px 0 8px 16px;min-height:0}
  .mhbq-map-area .road.tall{display:none}.mhbq-map-area .road.wide{display:block}
  .mhbq-map-area .node{left:var(--wx);top:var(--wy)}
  .mhbq-map-card{margin:8px 16px 8px 8px;align-self:start}
}
`;
const BEAT_QUEST_RANK_TIMEOUT_MS = 8000;
const beatQuestRankOn = () => typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true;
const beatQuestRankName = async () => {
  try {
    return String((await storeGet('mh_breeder_name', '', false)) || '').slice(0, 40);
  } catch (_) {
    return '';
  }
};
const beatQuestRankPut = async ({
  kind,
  score,
  bossId = '',
  party = [],
  period = ''
}) => {
  if (!beatQuestRankOn()) return {
    ok: false,
    reason: 'off'
  };
  const me = typeof masmonPvpSelf === 'function' ? await masmonPvpSelf(true) : null;
  if (!me || typeof SUPABASE_URL === 'undefined') return {
    ok: false,
    reason: 'nokey'
  };
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const row = {
      kind,
      score: Math.max(0, Math.floor(Number(score) || 0)),
      user_name: await beatQuestRankName(),
      boss_id: bossId,
      party: party.slice(0, 3),
      ...(period ? {
        period
      } : {})
    };
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/beat_quest_rank_put`, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        p_owner: me.owner,
        p_key: me.key,
        p_row: row
      }),
      signal: ac ? ac.signal : undefined
    });
    if (!r.ok) return {
      ok: false,
      reason: 'network'
    };
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? j : {
      ok: false,
      reason: 'network'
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
const BEAT_QUEST_RANK_GIVE_UP = Object.freeze(['late', 'bad', 'over_cap', 'locked']);
const beatQuestRankFlush = async () => {
  if (!beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || !r.week || !r.bossId || r.best <= r.sent) return null;
  const cur = beatQuestWeekKey(),
    prev = beatQuestWeekKey(Date.now() - 7 * 86400000);
  const res = r.week === cur || r.week === prev ? await beatQuestRankPut({
    kind: 'boss',
    score: r.best,
    bossId: r.bossId,
    party: r.party,
    period: r.week
  }) : {
    ok: false,
    reason: 'late'
  };
  const done = res && res.ok === true;
  const giveUp = !done && res && BEAT_QUEST_RANK_GIVE_UP.includes(res.reason);
  if (done || giveUp) {
    await BEAT_QUEST_STORE.update(s => s.rank && s.rank.week === r.week && s.rank.best >= r.best && s.rank.sent < r.best ? {
      rank: {
        ...s.rank,
        sent: r.best
      }
    } : null);
  }
  return res;
};
let beatQuestRankRetried = false;
const beatQuestRankRetryOnce = async () => {
  if (beatQuestRankRetried || !beatQuestRankOn()) return null;
  const r = BEAT_QUEST_STORE.get().rank;
  if (!r || r.best <= r.sent) return null;
  beatQuestRankRetried = true;
  return beatQuestRankFlush();
};
const beatQuestRankFetch = async (kind, period) => {
  if (typeof SUPABASE_URL === 'undefined') return null;
  const view = kind === 'depth' ? 'beat_quest_rank_depth' : 'beat_quest_rank_boss';
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), BEAT_QUEST_RANK_TIMEOUT_MS) : null;
  try {
    const q = `period=eq.${encodeURIComponent(period)}&order=place.asc&limit=50&select=place,user_name,party,score${kind === 'boss' ? ',boss_id' : ''}`;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${view}?${q}`, {
      headers: SB_HEADERS,
      signal: ac ? ac.signal : undefined
    });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j : null;
  } catch (_) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const beatQuestFinishBattle = async (result, quest) => {
  if (!quest || !quest.cfg) return null;
  const sum = beatQuestSummarize(quest.cfg, quest.live, result);
  await BEAT_QUEST_STORE.update(s => {
    const members = s.party.members.map((m, i) => ({
      ...m,
      exp: m.exp + (sum.exp[i] || 0)
    }));
    const bank = {
      ...s.party.bank
    };
    members.forEach(m => {
      bank[beatQuestMemberKey(m)] = m.exp;
    });
    const week = beatQuestWeekKey();
    const best0 = beatQuestNormalizeBest(s.best, week);
    const best = {
      ...best0,
      best: Math.max(best0.best, sum.dealt),
      wins: best0.wins + (sum.won ? 1 : 0),
      plays: best0.plays + 1
    };
    const lvUp = members.map((m, i) => beatQuestLevelOf(m.exp, m.aw).lv - beatQuestLevelOf(s.party.members[i].exp, m.aw).lv);
    return {
      party: {
        ...s.party,
        members,
        bank
      },
      best,
      last: {
        ...sum,
        newBest: sum.dealt > best0.best,
        lvUp
      }
    };
  });
  return sum;
};
const BEAT_QUEST_CSS = `
.mhbq{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#f1f5f9;background:radial-gradient(120% 60% at 50% 0%,rgba(239,68,68,.22),transparent 60%),#0b0620}
.mhbq-body{flex:1;min-height:0;overflow-y:auto;padding:0 16px 12px;display:flex;flex-direction:column;gap:8px}
.mhbq-boss{position:relative;flex:1 0 190px;min-height:190px;border-radius:16px;border:1px solid #3b3566;background:#140f2a;overflow:hidden}
.mhbq-boss img.art{position:absolute;right:4%;bottom:0;height:92%;max-width:70%;object-fit:contain;image-rendering:auto}
.mhbq-boss .tag{position:absolute;left:12px;top:12px;max-width:52%}
.mhbq-boss .tag small{display:block;font-size:11px;font-weight:700;color:#fca5a5}
.mhbq-boss .tag b{display:block;font-size:20px;font-weight:900;line-height:1.3}
.mhbq-boss .tag span{display:block;margin-top:4px;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-boss .tag .weak{display:inline-block;margin-top:4px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:900;line-height:20px;color:#0b0620}
.mhbq-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-mem{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:112px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36;color:#fff;box-shadow:0 3px 0 #0e0a20}
.mhbq-mem:active{transform:translateY(3px);box-shadow:none}
.mhbq-mem .pos{font-size:10px;font-weight:700;color:#94a3b8}
.mhbq-mem img{width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;object-fit:cover}
.mhbq-mem b{max-width:100%;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-mem small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhbq-art{display:block;flex:0 0 auto;width:44px;height:44px;border-radius:12px;border:2px solid;background:#0f0b22;overflow:hidden}
.mhbq-art img{display:block;width:100%;height:100%;border:0!important;border-radius:0!important;object-fit:contain}
.mhbq-two{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.mhbq-pick-h{font-size:11px;font-weight:700;color:#cbd5e1;margin:8px 0 4px}
.mhbq-story-fail{display:grid;gap:12px;justify-items:center;padding:16px 4px;text-align:center}.mhbq-story-fail p{margin:0;font-size:14px}
.mhbq-mem .bar{width:70%;height:4px;border-radius:999px;background:#2a2340;overflow:hidden}
.mhbq-mem .bar i{display:block;height:100%;background:#a78bfa}
.mhbq-diff{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.mhbq-diff button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;padding:4px 0;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#e2e8f0;box-shadow:0 2px 0 #0e0a20;min-width:0}
.mhbq-diff button b{font-size:12px;font-weight:900;line-height:1.3;letter-spacing:-.02em;white-space:nowrap}
@media (max-width:359px){.mhbq-diff button b{font-size:11px;letter-spacing:-.04em}}
.mhbq-diff button[data-beat-quest-diff-pick="HELL"] b{color:#fca5a5}
.mhbq-diff button small{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.3;color:#cbd5e1;white-space:nowrap}
.mhbq-diff .pips{display:inline-flex;gap:2px}
.mhbq-diff .pips i{display:block;width:5px;height:8px;border-radius:2px;background:#3b3566}
.mhbq-diff .pips i.on{background:#f87171}
.mhbq-diff button[aria-pressed="true"]{border:2px solid #fde047;color:#fff;transform:translateY(2px);box-shadow:none}
.mhbq-diff-info{display:grid;gap:4px;margin:0;padding:8px 12px;border-radius:14px;border:1px solid #3b3566;background:#140f2a}
.mhbq-diff-info div{display:grid;grid-template-columns:40px minmax(0,1fr);align-items:baseline;gap:8px}
.mhbq-diff-info dt{font-size:11px;font-weight:700;color:#94a3b8}
.mhbq-diff-info dd{margin:0;font-size:13px;font-weight:700;line-height:1.5;color:#e2e8f0}
.mhbq-boss .what{position:absolute;left:12px;bottom:12px;display:flex;flex-direction:column;gap:4px;max-width:56%;margin:0;padding:0;list-style:none}
.mhbq-boss .what li{display:flex;align-items:baseline;gap:6px;padding:2px 8px;border-radius:8px;background:rgba(11,6,32,.85);border:1px solid #3b3566;white-space:nowrap}
.mhbq-boss .what b{font-size:11px;font-weight:900;color:#fde047}
.mhbq-boss .what small{font-size:11px;font-weight:700;color:#e2e8f0}
.mhbq-story-band{position:relative;display:flex;align-items:center;gap:12px;min-height:64px;padding:0 12px 0 0;border-radius:16px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;overflow:hidden;box-shadow:0 3px 0 #0e0a20}
.mhbq-story-band:active{transform:translateY(3px);box-shadow:none}
.mhbq-story-band img{flex:0 0 auto;width:88px;height:64px;object-fit:cover}
.mhbq-story-band .txt{display:flex;flex-direction:column;min-width:0;flex:1}
.mhbq-story-band .txt small{font-size:11px;font-weight:700;color:#fde047}
.mhbq-story-band .txt b{font-size:16px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbq-story-band .num{display:flex;flex-direction:column;align-items:flex-end;flex:0 0 auto}
.mhbq-story-band .num b{font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-story-band .num small{font-size:11px;font-weight:700;color:#c4b5fd;white-space:nowrap}
@media (max-width:359px){.mhbq-story-band{gap:8px}.mhbq-story-band img{width:56px}.mhbq-story-band .txt b{font-size:13px}}
@media (orientation:landscape) and (max-height:500px){
  .mhbq-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-rows:min-content;align-content:start;column-gap:12px}
  .mhbq-body > *{grid-column:2}
  .mhbq-body > .mhbq-res{grid-column:1 / 3}
  .mhbq-body > .mhbq-boss{grid-column:1;grid-row:span 8;align-self:start;position:sticky;top:0;flex:none;min-height:0;height:calc(var(--mh-vh) - 140px)}
}
.mhbq-best{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhbq-best small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-best b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-ft{display:flex;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px))}
.mhbq-ft > *{flex:1}
.mhbq-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
[data-beat-quest-pick-el]>button{padding:0 2px;white-space:nowrap}
@media (max-width:359px){[data-beat-quest-pick-el]{flex-wrap:wrap;gap:4px}[data-beat-quest-pick-el]>button{flex:1 0 calc(25% - 4px);margin-left:0;border-radius:12px!important}}
.mhbq-res{display:flex;flex-direction:column;gap:8px;align-items:stretch}
.mhbq-res .band{padding:8px 12px;border-radius:14px;text-align:center;font-size:24px;font-weight:900;background:#3b0d0d;border:2px solid #fde047}
.mhbq-res .band.lose{background:#1e1a36;border-color:#3b3566;font-size:20px}
.mhbq-res .cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhbq-res .cells div{padding:8px 4px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;text-align:center}
.mhbq-res .cells small{display:block;font-size:11px;font-weight:700;color:#cbd5e1}
.mhbq-res .cells b{display:block;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.mhbq-res .note{font-size:11px;font-weight:700;color:#fde047;text-align:center}
`;
const beatQuestFaceSrc = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.faceIconUrl || m.iconUrl || m.imgUrl || '' : '';
};
const beatQuestMonName = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.name : sp;
};
const BEAT_QUEST_POS_LABEL = Object.freeze(['左', '中', '右']);
const beatQuestSongOf = boss => typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find(s => s.songId === boss.songId) : null;
const BEAT_HUB_DUNGEON_PIC = 'images/story-bg/xmas_secret_passage.jpg';
const BEAT_HUB_ENDLESS_PIC = 'images/story-bg/xmas_mirror_hall.jpg';
const BEAT_HUB_PANDORA = typeof PANDORA_IMG === 'string' ? PANDORA_IMG : 'images/monsters/pandora.PNG';
const BEAT_HUB_JACK = typeof JACK_POSE_IMG === 'string' ? JACK_POSE_IMG : 'images/enemies/jack-pose.png';
const beatQuestStandSrc = sp => {
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return m ? m.imgUrl || m.iconUrl || m.faceIconUrl || '' : '';
};
const BEAT_QUEST_ART_KEEP = 64;
const BEAT_QUEST_BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const beatQuestArtCache = new Map();
const beatQuestArtDone = new Map();
let beatQuestArtQueue = Promise.resolve();
const beatQuestArtDpr = () => Math.min(2, Math.max(1, typeof window !== 'undefined' && Number(window.devicePixelRatio) || 1));
const beatQuestCanvasUrl = c => new Promise(ok => {
  const drop = () => {
    try {
      c.width = 0;
      c.height = 0;
    } catch (e) {}
  };
  try {
    c.toBlob(b => {
      const u = b && typeof URL !== 'undefined' ? URL.createObjectURL(b) : null;
      drop();
      ok(u);
    }, 'image/png');
  } catch (e) {
    drop();
    ok(null);
  }
});
const beatQuestArtKey = (kind, sp, colors, cssPx) => `${kind}|${sp}|${Math.max(16, Math.min(kind === 'face' ? 512 : 768, Math.round(cssPx * beatQuestArtDpr())))}|${(Array.isArray(colors) ? colors : []).map(c => c || '').join(',')}`;
const beatQuestBakeArt = (kind, sp, colors, cssPx) => {
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  if (!mon || !mon.imgUrl || typeof document === 'undefined' || typeof _bakeDyedMonsterCanvasRaw !== 'function') return Promise.resolve(null);
  const key = beatQuestArtKey(kind, sp, colors, cssPx);
  const hit = beatQuestArtCache.get(key);
  if (hit) {
    beatQuestArtCache.delete(key);
    beatQuestArtCache.set(key, hit);
    return hit;
  }
  const side = Number(key.split('|')[2]);
  const cs = Array.isArray(colors) ? colors : [];
  const job = async () => {
    if (kind === 'face') {
      const crop = typeof MONSTER_FACE_CROP === 'object' ? MONSTER_FACE_CROP[sp] : null;
      if (!crop) return null;
      const img = await _loadDyeArtImage(mon.imgUrl);
      const w = img ? img.naturalWidth || img.width : 0,
        h = img ? img.naturalHeight || img.height : 0;
      if (!(w > 0 && h > 0)) return null;
      const cw = (crop[2] - crop[0]) * w,
        ch = (crop[3] - crop[1]) * h;
      const px = Math.min(1024, Math.ceil(side * Math.max(w, h) / Math.max(1, Math.min(cw, ch))));
      const full = await _bakeDyedMonsterCanvasRaw({
        baseId: sp,
        src: mon.imgUrl,
        masuColors: cs
      }, px);
      if (!full) return null;
      const k = px / Math.max(w, h),
        ox = (px - w * k) / 2,
        oy = (px - h * k) / 2;
      const out = document.createElement('canvas');
      out.width = side;
      out.height = side;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(full, ox + crop[0] * w * k, oy + crop[1] * h * k, cw * k, ch * k, 0, 0, side, side);
      }
      try {
        full.width = 0;
        full.height = 0;
      } catch (e) {}
      return ctx ? beatQuestCanvasUrl(out) : null;
    }
    const full = typeof bakeDyedMonsterCanvas === 'function' ? await bakeDyedMonsterCanvas({
      baseId: sp,
      src: mon.imgUrl,
      masuColors: cs
    }, side) : null;
    return full ? beatQuestCanvasUrl(full) : null;
  };
  const p = beatQuestArtQueue.then(job).catch(() => null);
  beatQuestArtQueue = p.then(() => {}, () => {});
  p.then(url => {
    if (url) beatQuestArtDone.set(key, url);else if (beatQuestArtCache.get(key) === p) beatQuestArtCache.delete(key);
  });
  beatQuestArtCache.set(key, p);
  while (beatQuestArtCache.size > BEAT_QUEST_ART_KEEP) {
    const old = beatQuestArtCache.keys().next().value;
    const op = beatQuestArtCache.get(old);
    beatQuestArtCache.delete(old);
    beatQuestArtDone.delete(old);
    op.then(u => {
      if (u && typeof URL !== 'undefined') try {
        URL.revokeObjectURL(u);
      } catch (e) {}
    });
  }
  return p;
};
const BeatQuestBakedArt = ({
  kind,
  m,
  size,
  className,
  style
}) => {
  const sp = m ? m.sp : '',
    colors = m && Array.isArray(m.colors) ? m.colors : [];
  const key = beatQuestArtKey(kind, sp, colors, size);
  const [got, setGot] = React.useState(() => ({
    key,
    url: beatQuestArtDone.get(key)
  }));
  React.useEffect(() => {
    let alive = true;
    if (beatQuestArtDone.has(key)) {
      setGot({
        key,
        url: beatQuestArtDone.get(key)
      });
      return undefined;
    }
    beatQuestBakeArt(kind, sp, colors, size).then(url => {
      if (alive) setGot({
        key,
        url: url || null
      });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  const dyed = colors.some(Boolean);
  const url = got.key === key ? got.url : beatQuestArtDone.get(key);
  const fallback = url === null || !dyed ? kind === 'face' ? beatQuestFaceSrc(sp) : beatQuestStandSrc(sp) : '';
  const src = url || fallback;
  return React.createElement("img", {
    className: className,
    src: src || BEAT_QUEST_BLANK_IMG,
    alt: "",
    draggable: false,
    style: style
  });
};
const BeatQuestFace = ({
  m,
  size = 44,
  className,
  style
}) => React.createElement(BeatQuestBakedArt, {
  kind: "face",
  m: m,
  size: size,
  className: className,
  style: style
});
const BeatQuestBody = ({
  m,
  size = 240,
  className,
  style
}) => React.createElement(BeatQuestBakedArt, {
  kind: "body",
  m: m,
  size: size,
  className: className,
  style: style
});
const BEAT_HUB_CSS = `
.mhbh-bd{position:absolute;inset:0;overflow:hidden;--hz:max(26%,84px);background:radial-gradient(120% 70% at 50% -10%,rgba(217,70,239,.32),transparent 60%),linear-gradient(160deg,#0b0620 0%,#1d0b3a 45%,#0a1030 100%)}
.mhbh-bd .beam{position:absolute;top:-10%;width:44%;height:125%;transform-origin:50% 0;clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);opacity:.55;animation:mhbhSway 8s ease-in-out infinite}
.mhbh-bd .beam.b1{left:-8%;background:linear-gradient(rgba(244,114,182,.5),rgba(244,114,182,0) 80%)}
.mhbh-bd .beam.b2{right:-8%;background:linear-gradient(rgba(125,211,252,.45),rgba(125,211,252,0) 80%);animation-direction:reverse;animation-duration:10s}
.mhbh-eq{display:flex;align-items:flex-end;gap:3px}
.mhbh-eq i{flex:1;min-width:0;border-radius:2px 2px 0 0;background:#c084fc;transform-origin:50% 100%;animation:mhbhEq .9s ease-in-out infinite alternate}
.mhbh-eq i:nth-child(odd){background:#f472b6}
.mhbh-bd>.mhbh-eq{position:absolute;left:6px;right:6px;top:calc(var(--hz) - 44px);height:44px;opacity:.5}
.mhbh-bd .hw{position:absolute;left:0;right:0;top:var(--hz);bottom:50px}
.mhbh-bd .hw svg{position:absolute;inset:0;width:100%;height:100%}
.mhbh-bd .hw .fade{position:absolute;inset:0;background:linear-gradient(#150a30 0,rgba(21,10,48,0) 65%)}
.mhbh-bd .hw .nl{position:absolute;inset:0;transform-origin:50% -31.6%;opacity:0;animation:mhbhNote 2.6s cubic-bezier(.45,0,1,.7) infinite}
.mhbh-bd .hw .nl i{position:absolute;bottom:0;width:16.66%;height:12px;border-radius:4px;background:#e0f2fe;box-shadow:inset 0 0 0 3px #38bdf8}
.mhbh-bd .hw .jl{position:absolute;left:0;right:0;bottom:-2px;height:4px;border-radius:2px;background:#f3e8ff;box-shadow:0 0 0 2px rgba(168,85,247,.7)}
@keyframes mhbhSway{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(10deg)}}
@keyframes mhbhEq{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
@keyframes mhbhNote{0%{transform:scale(.24);opacity:0}12%{opacity:1}90%{opacity:1}100%{transform:scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.mhbh-bd .beam,.mhbh-eq i{animation:none}.mhbh-bd .hw .nl{animation:none;opacity:1;transform:scale(calc(.4 + var(--k,0)*.12))}}
.mhbh-band{position:relative;grid-column:span 2;display:block;min-width:0;height:84px;padding:0;text-align:left;color:#fff;background:linear-gradient(135deg,#fda4af,#ef4444 55%,#b91c1c)}
.mhbh-band .mhbh-bd{left:auto;width:60%;clip-path:polygon(26px 0,100% 0,100% 100%,0 100%);background:linear-gradient(160deg,#6d28d9,#4338ca 60%,#312e81)}
.mhbh-band .frame{position:absolute;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 3px #fecdd3,inset 0 -6px 0 rgba(0,0,0,.22)}
.mhbh-band:active{transform:translateY(2px)}
.mhbh-band .mhbh-bd .hw{left:20px;right:0;top:-6px;bottom:8px}
.mhbh-band .mhbh-bd>.mhbh-eq{display:none}
.mhbh-band .mhbh-bd .beam{width:30%}
.mhbh-band .mhbh-bd .hw .fade{background:linear-gradient(#5b21b6 0,rgba(91,33,182,0) 55%)}
.mhbh-band .mhbh-bd .hw .nl i{height:6px;box-shadow:inset 0 0 0 2px #38bdf8}
.mhbh-band .mons{position:absolute;right:6px;top:0;bottom:8px;display:flex;justify-content:flex-end;align-items:flex-end}
.mhbh-band .mons img{flex:0 0 auto;max-width:none;width:70px;height:70px;margin:0 0 0 -10px;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 2px 0 rgba(0,0,0,.45))}
.mhbh-band .mons img:nth-child(2){z-index:1}
.mhbh-band .txt{position:absolute;left:12px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:2px;max-width:60%}
.mhbh-band .txt b{font-size:20px;font-weight:900;font-style:italic;line-height:1.3;white-space:nowrap;color:#fff;-webkit-text-stroke:4px #7f1d1d;paint-order:stroke}
.mhbh-band .txt small{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:900;line-height:16px;white-space:nowrap;color:#fff}
.mhbh-band .new{flex:0 0 auto;padding:0 6px;border-radius:8px;background:#fff;color:#b91c1c;font-size:10px;font-weight:900;line-height:16px}
@media (max-width:359px),(orientation:portrait) and (max-height:600px){.mhbh-band{height:70px}.mhbh-band .mons img{width:56px;height:56px;margin-left:-8px}.mhbh-band .txt b{font-size:16px}}
.mhbh{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding-bottom:calc(8px + var(--mh-sa-bottom,0px))}
.mhbh-stage{position:relative;flex:1 0 236px;min-height:236px;border-radius:16px;border:2px solid #fcd34d;background:#0b0620;overflow:hidden;box-shadow:0 4px 0 #0a0f24}
.mhbh-title{position:absolute;left:12px;top:10px;max-width:52%}
.mhbh-title b{display:block;font-size:20px;font-weight:900;font-style:italic;line-height:1.3;white-space:nowrap;color:#fde68a;-webkit-text-stroke:4px #1a1030;paint-order:stroke}
.mhbh-title small{display:inline-block;margin-top:4px;padding:0 8px;border-radius:8px;background:rgba(8,10,30,.82);font-size:11px;font-weight:700;line-height:20px;white-space:nowrap;color:#fff;font-variant-numeric:tabular-nums}
.mhbh-boss{position:absolute;right:8px;top:8px;display:flex;align-items:center;gap:6px;max-width:50%;padding:4px 8px 4px 4px;border-radius:12px;border:1px solid #7f1d1d;background:#1c0d14}
.mhbh-boss img{flex:0 0 auto;width:56px;height:56px;border-radius:8px;border:1px solid #fca5a5;background:#2a121c;object-fit:cover}
.mhbh-boss em{font-size:11px;font-weight:700;font-style:normal;line-height:1.3;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-boss span{display:flex;flex-direction:column;min-width:0}
.mhbh-boss small{font-size:10px;font-weight:700;line-height:1.3;color:#fca5a5;white-space:nowrap}
.mhbh-boss b{font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-boss i{align-self:flex-start;margin-top:2px;padding:0 6px;border-radius:8px;font-size:10px;font-weight:900;font-style:normal;line-height:16px;color:#0b0620;white-space:nowrap}
.mhbh-guest{position:absolute;top:calc(max(26%,84px) - 6px);max-width:none;width:26%;height:24%;min-height:52px;object-fit:contain;object-position:50% 0;pointer-events:none}
.mhbh-guest.l{left:0}.mhbh-guest.r{right:0}
.mhbh-party{position:absolute;left:4px;right:4px;top:78px;bottom:6px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.mhbh-mem{position:relative;min-width:0;padding:0;border:0;background:none;color:#fff;-webkit-tap-highlight-color:transparent}
.mhbh-mem:active{transform:translateY(3px)}
.mhbh-mem .art{max-width:none;position:absolute;left:50%;bottom:74px;width:160%;height:calc(80% - 74px);transform:translateX(-50%);object-fit:contain;object-position:50% 100%;pointer-events:none;filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))}
.mhbh-mem.mid{z-index:1}
.mhbh-mem.mid .art{width:185%;height:calc(92% - 74px)}
.mhbh-mem .sh{position:absolute;left:10%;right:10%;bottom:70px;height:16px;border-radius:50%;opacity:.7;box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.mhbh-mem .plate{position:absolute;left:0;right:0;bottom:0;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;border:1px solid #4b5a8c;background:#141a36;box-shadow:0 3px 0 #070a1a}
.mhbh-mem .plate b{max-width:100%;padding:0 4px;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbh-mem .plate small{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:700;line-height:1.3;color:#cbd5e1;white-space:nowrap;font-variant-numeric:tabular-nums}
.mhbh-mem .plate small i{width:8px;height:8px;border-radius:999px}
.mhbh-go.mhg-plate{width:100%;min-height:52px;font-size:16px}
.mhbh-go .in{display:inline-flex;align-items:center;gap:12px}
.mhbh-go .wv{flex:0 0 auto;width:54px;height:22px;fill:currentColor;opacity:.45}
.mhbh-pics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhbh-pic{position:relative;min-width:0;height:84px;margin-bottom:4px;padding:0;border-radius:12px;border:2px solid #5d669c;background:#10132a;color:#fff;overflow:hidden;text-align:left;box-shadow:0 4px 0 #10132a}
.mhbh-pic:active{transform:translateY(4px);box-shadow:none}
.mhbh-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.mhbh-pic .mhbh-eq{position:absolute;right:8px;bottom:32px;width:34px;height:22px;gap:2px}
.mhbh-pic.dg{border-color:#a78bfa}.mhbh-pic.dg .mhbh-eq i{background:#c4b5fd}
.mhbh-pic.en{border-color:#2dd4bf}.mhbh-pic.en .mhbh-eq i{background:#5eead4}
.mhbh-pic .lb{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:baseline;justify-content:space-between;gap:4px;padding:4px 8px;background:rgba(8,10,30,.86)}
.mhbh-pic b{font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap}
.mhbh-pic small{font-size:11px;font-weight:700;line-height:1.3;white-space:nowrap;color:#cbd5e1;font-variant-numeric:tabular-nums}
@media (max-width:359px){.mhbh-title b{font-size:16px}.mhbh-boss{max-width:53%;gap:4px;padding-right:6px}}
@media (orientation:portrait) and (max-height:600px){.mhbh-guest{top:82px;width:15%;height:44px;min-height:0}.mhbh-guest.l{left:25%}.mhbh-guest.r{right:21%}.mhbh-stage{flex-basis:212px;min-height:212px}.mhbh-party{top:70px}.mhbh-pic{height:60px}.mhbh-boss img{width:44px;height:44px}.mhbh-go.mhg-plate{min-height:48px}}
@media (orientation:landscape) and (max-height:500px){.mhbh-guest{top:82px;width:12%;height:44px;min-height:0}.mhbh-guest.l{left:27%}.mhbh-guest.r{right:24%}.mhbh{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-auto-rows:min-content;align-content:center;column-gap:12px}.mhbh-stage{grid-row:1 / span 3;min-height:0;height:100%}.mhbh-pic{height:64px}}
`;
const BEAT_HUB_EQ = Object.freeze([40, 72, 55, 92, 36, 66, 82, 46, 76, 52, 88, 60, 38, 74, 58, 90, 44, 68]);
const BeatEq = ({
  n = 18
}) => React.createElement("span", {
  className: "mhbh-eq",
  "aria-hidden": "true"
}, BEAT_HUB_EQ.slice(0, n).map((h, i) => React.createElement("i", {
  key: i,
  style: {
    height: `${h}%`,
    animationDelay: `${-(i * 370 % 900)}ms`
  }
})));
const BEAT_HUB_WAVE = Object.freeze([6, 12, 20, 10, 16, 22, 8, 14, 18, 6, 12]);
const BeatWave = () => React.createElement("svg", {
  className: "wv",
  viewBox: "0 0 54 22",
  "aria-hidden": "true"
}, BEAT_HUB_WAVE.map((h, i) => React.createElement("rect", {
  key: i,
  x: i * 5,
  y: 11 - h / 2,
  width: "3",
  height: h,
  rx: "1.5"
})));
const BEAT_HUB_NOTES = Object.freeze([[0, 0], [3, -500], [5, -1000], [2, -1500], [4, -2100], [1, -1800]]);
const BeatStageBackdrop = ({
  colors
}) => React.createElement("span", {
  className: "mhbh-bd",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "beam b1"
}), React.createElement("i", {
  className: "beam b2"
}), React.createElement(BeatEq, null), React.createElement("span", {
  className: "hw"
}, React.createElement("svg", {
  viewBox: "0 0 100 100",
  preserveAspectRatio: "none"
}, colors.map((c, i) => React.createElement("polygon", {
  key: i,
  points: `${i * 100 / 3},100 ${(i + 1) * 100 / 3},100 ${38 + (i + 1) * 8},0 ${38 + i * 8},0`,
  fill: c,
  fillOpacity: ".42"
})), [0, 1, 2, 3, 4, 5, 6].map(k => React.createElement("line", {
  key: k,
  x1: k * 100 / 6,
  y1: "100",
  x2: 38 + k * 4,
  y2: "0",
  stroke: "#fff",
  strokeOpacity: k % 2 ? 0.22 : 0.75,
  strokeWidth: k % 6 ? 1 : 2,
  vectorEffect: "non-scaling-stroke"
}))), React.createElement("span", {
  className: "fade"
}), BEAT_HUB_NOTES.map(([lane, d], i) => React.createElement("span", {
  key: i,
  className: "nl",
  style: {
    animationDelay: `${d}ms`,
    '--k': i
  }
}, React.createElement("i", {
  style: {
    left: `${lane * 100 / 6}%`
  }
}))), React.createElement("span", {
  className: "jl"
})));
const beatQuestPartyColors = party => party.members.map(m => BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el].color);
const RhythmBeatHubTile = ({
  onHub
}) => {
  const q = useBeatQuestStore();
  return React.createElement("button", {
    "data-rhythm-mode-hub": true,
    type: "button",
    onClick: onHub,
    className: "mhms-card mhms-in mhbh-band"
  }, React.createElement("style", null, BEAT_HUB_CSS), React.createElement(BeatStageBackdrop, {
    colors: beatQuestPartyColors(q.party)
  }), React.createElement("span", {
    className: "mons",
    "aria-hidden": "true"
  }, [beatQuestStandSrc('Mocchi'), BEAT_HUB_PANDORA, BEAT_HUB_JACK].map((src, i) => React.createElement("img", {
    key: i,
    src: src,
    alt: "",
    draggable: false
  }))), React.createElement("span", {
    className: "frame",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "txt"
  }, React.createElement("b", null, "ビートダンジョン"), React.createElement("small", null, React.createElement("span", {
    className: "new"
  }, "NEW"), "ノーツで戦う")));
};
const beatQuestSetMember = (slot, pick) => BEAT_QUEST_STORE.update(s => {
  const p = typeof pick === 'string' ? {
    sp: pick
  } : {
    ...pick
  };
  const members = s.party.members.map(m => ({
    ...m
  }));
  const bank = {
    ...s.party.bank
  };
  members.forEach(m => {
    const k = beatQuestMemberKey(m);
    bank[k] = Math.max(bank[k] || 0, m.exp);
  });
  const key = beatQuestMemberKey(p);
  const other = members.findIndex((m, i) => i !== slot && beatQuestMemberKey(m) === key);
  if (other >= 0) members[other] = {
    ...members[slot]
  };
  const {
    exp: _e,
    ...look
  } = p;
  members[slot] = {
    ...look,
    exp: bank[key] || 0
  };
  return {
    party: beatQuestNormalizeParty({
      ...s.party,
      members,
      bank
    })
  };
});
const useBeatQuestMasu = open => {
  const [masu, setMasu] = React.useState([]);
  React.useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    storeGet('mh_masu_mons', []).then(list => {
      if (!alive) return;
      const out = (Array.isArray(list) ? list : []).filter(x => x && typeof x.id === 'string' && typeof x.baseId === 'string' && beatQuestSpeciesOf(x.baseId) && beatQuestTechsOf(x.baseId).length >= 4).sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).slice(0, 30).map(x => ({
        sp: x.baseId,
        from: String(x.id).slice(0, 64),
        name: typeof x.name === 'string' ? x.name.trim().slice(0, 12) : '',
        colors: typeof getMasuColors === 'function' ? getMasuColors(x) : []
      })).filter(x => BEAT_QUEST_FROM_RE.test(x.from));
      setMasu(out);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);
  return masu;
};
const BeatQuestMemberArt = ({
  m,
  color
}) => React.createElement("span", {
  className: "mhbq-art",
  style: {
    borderColor: color
  }
}, React.createElement(BeatQuestFace, {
  m: m,
  size: 44
}));
const BEAT_QUEST_STAT_ROW_STYLE = Object.freeze({
  display: 'grid',
  gridTemplateColumns: 'repeat(3,minmax(0,1fr))',
  width: '100%',
  maxWidth: 120,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums'
});
const BEAT_QUEST_STAT_KEY_STYLE = Object.freeze({
  display: 'block',
  fontStyle: 'normal',
  fontSize: 10,
  fontWeight: 700,
  lineHeight: 1.2,
  color: '#94a3b8'
});
const BEAT_QUEST_STAT_NUM_STYLE = Object.freeze({
  display: 'block',
  fontSize: 11,
  fontStyle: 'normal',
  fontWeight: 900,
  lineHeight: 1.3,
  color: '#e2e8f0'
});
const beatQuestStatsAtLv = (spId, lv) => {
  const sp = beatQuestSpeciesOf(spId) || BEAT_QUEST_SPECIES.Mocchi;
  return {
    atk: beatQuestStatAt(sp.atk, lv),
    hp: beatQuestStatAt(sp.hp, lv),
    spd: beatQuestSpeedAt(sp.spd, lv)
  };
};
const BeatQuestStatRow = ({
  s
}) => React.createElement("span", {
  "data-beat-quest-stats": true,
  style: BEAT_QUEST_STAT_ROW_STYLE
}, React.createElement("span", null, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "攻撃"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.atk)), React.createElement("span", null, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "体力"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.hp)), React.createElement("span", {
  "data-beat-quest-spd": true
}, React.createElement("i", {
  style: BEAT_QUEST_STAT_KEY_STYLE
}, "速さ"), React.createElement("em", {
  style: BEAT_QUEST_STAT_NUM_STYLE
}, s.spd)));
const BeatQuestPickCard = ({
  pick,
  party,
  slot,
  onPick
}) => {
  const key = beatQuestMemberKey(pick);
  const now = party.members.find(m => beatQuestMemberKey(m) === key);
  const lv = beatQuestLevelOf(now ? now.exp : party.bank[key] || 0, beatQuestAwakeOf(party, key)).lv;
  const sp = beatQuestSpeciesOf(pick.sp);
  const e = BEAT_QUEST_ELEMENTS[sp.el];
  const on = beatQuestMemberKey(party.members[slot]) === key;
  return React.createElement("button", {
    type: "button",
    className: "mhbq-mem",
    "aria-pressed": on,
    style: on ? {
      border: '2px solid #fde047'
    } : null,
    onClick: () => onPick(pick)
  }, React.createElement(BeatQuestMemberArt, {
    m: pick,
    color: e.color
  }), React.createElement("b", null, pick.name || beatQuestMonName(pick.sp)), React.createElement("small", {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4
    }
  }, "Lv.", lv, React.createElement(BeatQuestElementIcon, {
    el: sp.el,
    size: 14
  })), React.createElement(BeatQuestStatRow, {
    s: beatQuestStatsAtLv(pick.sp, lv)
  }));
};
const beatQuestPickElItems = () => [{
  id: 'all',
  label: '全部'
}, ...BEAT_QUEST_ELEMENT_ORDER.map(id => ({
  id,
  label: React.createElement(BeatQuestElementIcon, {
    el: id,
    size: 22
  }),
  attrs: {
    'data-beat-quest-pick-el-item': id
  }
}))];
const BeatQuestPickSheet = ({
  slot,
  party,
  onClose
}) => {
  const masu = useBeatQuestMasu(true);
  const pick = p => {
    void beatQuestSetMember(slot, p);
    onClose();
  };
  const [el, setEl] = React.useState('all');
  const elRef = React.useRef(null);
  const chooseEl = v => {
    setEl(v);
    try {
      let p = elRef.current ? elRef.current.parentElement : null;
      while (p && !(p.scrollHeight > p.clientHeight && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      if (p) p.scrollTop = 0;
    } catch (e) {}
  };
  const elOk = sp => el === 'all' || (beatQuestSpeciesOf(sp) || {}).el === el;
  const masuShown = masu.filter(x => elOk(x.sp));
  const spShown = BEAT_QUEST_SPECIES_IDS.filter(elOk);
  return React.createElement(ModalSheet, {
    title: `${BEAT_QUEST_POS_LABEL[slot]}のレーンのマスモン`,
    onClose: onClose
  }, React.createElement("div", {
    ref: elRef
  }, React.createElement(SegSwitch, {
    "data-beat-quest-pick-el": true,
    items: beatQuestPickElItems(),
    value: el,
    onChange: chooseEl,
    style: {
      display: 'flex',
      width: '100%',
      marginBottom: 4
    }
  })), masuShown.length ? React.createElement("p", {
    className: "mhbq-pick-h"
  }, "育てたマスモン(見た目と名前だけ・強さは Lv.1 から)") : null, masuShown.length ? React.createElement("div", {
    "data-beat-quest-pick-masu": true,
    className: "mhbq-pick"
  }, masuShown.map(x => React.createElement(BeatQuestPickCard, {
    key: x.from,
    pick: x,
    party: party,
    slot: slot,
    onPick: pick
  }))) : null, React.createElement("p", {
    className: "mhbq-pick-h"
  }, "種族から"), React.createElement("div", {
    "data-beat-quest-pick": true,
    className: "mhbq-pick"
  }, spShown.map(sp => React.createElement(BeatQuestPickCard, {
    key: sp,
    pick: {
      sp
    },
    party: party,
    slot: slot,
    onPick: pick
  }))));
};
const RhythmBeatHubScreen = ({
  onBack,
  onQuest,
  onDungeon,
  onEndless
}) => {
  const st = typeof useRhythmDungeonStore === 'function' ? useRhythmDungeonStore() : null;
  const week = typeof rhythmDungeonWeekKey === 'function' ? rhythmDungeonWeekKey(Date.now()) : beatQuestWeekKey();
  const left = st && typeof rhythmDungeonLeft === 'function' && typeof RHYTHM_DUNGEON_TIER_IDS !== 'undefined' ? RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(st.daily, id), 0) : null;
  const e = st && st.best ? st.best.endless : null;
  const depth = e && e.week === week ? e.weekDepth : 0;
  const tboss = typeof beatQuestTurnWeeklyBoss === 'function' ? beatQuestTurnWeeklyBoss() : null;
  const boss = tboss ? {
    id: tboss.id,
    name: tboss.name,
    songId: tboss.songId,
    img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '',
    weak: ''
  } : beatQuestWeeklyBoss();
  const weak = BEAT_QUEST_ELEMENTS[boss.weak];
  const song = beatQuestSongOf(boss);
  const q = useBeatQuestStore();
  const [pickSlot, setPickSlot] = React.useState(null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-rhythm-hub": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ビートダンジョン",
    onBack: onBack,
    backLabel: "モード選びへ"
  }), React.createElement("style", null, BEAT_QUEST_CSS, BEAT_HUB_CSS), React.createElement("div", {
    className: "mhbh overflow-y-auto"
  }, React.createElement("div", {
    "data-rhythm-hub-stage": true,
    className: "mhbh-stage"
  }, React.createElement(BeatStageBackdrop, {
    colors: beatQuestPartyColors(q.party)
  }), React.createElement("img", {
    className: "mhbh-guest l",
    src: BEAT_HUB_JACK,
    alt: "",
    draggable: false
  }), React.createElement("img", {
    className: "mhbh-guest r",
    src: BEAT_HUB_PANDORA,
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mhbh-title"
  }, React.createElement("b", null, "ビートクエスト"), React.createElement("small", null, "今週の最大 ", q.best.best.toLocaleString())), React.createElement("div", {
    "data-rhythm-hub-boss": true,
    className: "mhbh-boss"
  }, React.createElement("img", {
    src: song && song.artwork || boss.img,
    alt: "",
    draggable: false
  }), React.createElement("span", null, React.createElement("small", null, "今週のボスの曲"), React.createElement("b", null, boss.name), React.createElement("em", null, song ? song.displayName : ''), weak ? React.createElement("i", {
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      background: '#1e1a36',
      color: '#e2e8f0'
    }
  }, "弱点", React.createElement(BeatQuestElementIcon, {
    el: boss.weak,
    size: 14
  })) : null)), React.createElement("div", {
    "data-rhythm-hub-party": true,
    className: "mhbh-party"
  }, q.party.members.map((m, i) => {
    const lv = beatQuestLevelOf(m.exp, m.aw),
      ms = beatQuestMemberStats(m),
      el = BEAT_QUEST_ELEMENTS[ms.el];
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-rhythm-hub-slot": i,
      className: `mhbh-mem${i === 1 ? ' mid' : ''}`,
      onClick: () => setPickSlot(i)
    }, React.createElement("span", {
      className: "sh",
      "aria-hidden": "true",
      style: {
        background: el.color
      }
    }), React.createElement(BeatQuestBody, {
      m: m,
      size: 300,
      className: "art"
    }), React.createElement("span", {
      className: "plate"
    }, React.createElement("b", null, beatQuestMonName(m.sp)), React.createElement("small", {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4
      }
    }, "Lv.", lv.lv, React.createElement(BeatQuestElementIcon, {
      el: ms.el,
      size: 14
    })), React.createElement(BeatQuestStatRow, {
      s: ms
    })));
  }))), React.createElement(PlateButton, {
    "data-rhythm-hub-quest": true,
    className: "mhbh-go",
    onClick: onQuest
  }, React.createElement("span", {
    className: "in"
  }, React.createElement(BeatWave, null), "ビートクエスト ▶", React.createElement(BeatWave, null))), React.createElement(PlaceRow, {
    cols: 2
  }, React.createElement(PlaceTile, {
    "data-rhythm-hub-masmon": true,
    tone: "navy",
    shape: "small",
    onClick: () => setPickSlot(0),
    pic: React.createElement(BeatQuestFace, {
      m: q.party.members[0],
      size: 44
    }),
    label: "マスモン",
    sub: "3体を選ぶ"
  }), React.createElement(PlaceTile, {
    "data-rhythm-hub-gear": true,
    tone: "navy",
    shape: "small",
    disabled: true,
    className: "is-soon",
    label: "装備",
    sub: "準備中"
  })), React.createElement("div", {
    className: "mhbh-pics"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-hub-dungeon": true,
    className: "mhbh-pic dg",
    onClick: onDungeon
  }, React.createElement("img", {
    src: BEAT_HUB_DUNGEON_PIC,
    alt: "",
    draggable: false
  }), React.createElement(BeatEq, {
    n: 5
  }), React.createElement("span", {
    className: "lb"
  }, React.createElement("b", null, "ダンジョン"), React.createElement("small", null, left === null ? '' : `あと ${left}回`))), React.createElement("button", {
    type: "button",
    "data-rhythm-hub-endless": true,
    className: "mhbh-pic en",
    onClick: onEndless
  }, React.createElement("img", {
    src: BEAT_HUB_ENDLESS_PIC,
    alt: "",
    draggable: false
  }), React.createElement(BeatEq, {
    n: 5
  }), React.createElement("span", {
    className: "lb"
  }, React.createElement("b", null, "無限回廊"), React.createElement("small", null, depth > 0 ? `最深 B${depth}` : '最深 —'))))), pickSlot !== null ? React.createElement(BeatQuestPickSheet, {
    slot: pickSlot,
    party: q.party,
    onClose: () => setPickSlot(null)
  }) : null);
};
const useBeatQuestBgmScene = () => {
  const [scene, setScene] = React.useState(beatQuestBgmSceneNow);
  React.useEffect(() => {
    beatQuestBgmListeners.add(setScene);
    setScene(beatQuestBgmSceneNow);
    return () => {
      beatQuestBgmListeners.delete(setScene);
    };
  }, []);
  return scene;
};
const beatQuestWeekDaysLeft = (nowMs = Date.now()) => {
  const start = Date.parse(`${beatQuestWeekKey(nowMs)}T04:00:00+09:00`);
  return Number.isFinite(start) ? Math.max(1, Math.ceil((start + 7 * 86400000 - nowMs) / 86400000)) : 7;
};
const BEAT_QUEST_DIFF_INFO = Object.freeze({
  NORMAL: Object.freeze({
    word: 'やさしい',
    pips: 1,
    foe: '体力 少なめ・攻撃 弱め',
    chart: 'やさしい(長い間・強い拍が少ない)'
  }),
  HARD: Object.freeze({
    word: 'ふつう',
    pips: 2,
    foe: '体力・攻撃 ふつう',
    chart: 'ふつう(16分と空中が少し)'
  }),
  EXPERT: Object.freeze({
    word: '難しい',
    pips: 3,
    foe: '体力 多め・攻撃 強め',
    chart: '難しい(16分と空中が多い)'
  }),
  MASTER: Object.freeze({
    word: 'とても難しい',
    pips: 4,
    foe: '体力 とても多い・攻撃 とても強い',
    chart: 'とても難しい(16分の連打と空中)'
  }),
  HELL: Object.freeze({
    word: '最難関',
    pips: 5,
    foe: '体力・攻撃 最大',
    chart: '最難関(休みがほぼ無い・空中が最多)'
  })
});
const beatQuestDiffReward = d => {
  const T = Math.max(1, BEAT_QUEST_DIFFS.indexOf(d) + 1),
    P = typeof BEAT_QUEST_TIER_POWER === 'object' ? BEAT_QUEST_TIER_POWER : null;
  const exp = P ? P.exp[T] : 1,
    rare = P ? P.rare[T] * P.legend[T] : 1;
  return [`経験値 ×${exp}`, rare >= 3 ? '伝説が出やすい' : rare >= 1.5 ? 'レア以上が出やすい' : rare > 1 ? 'レア以上が少し出やすい' : rare < 1 ? '落とし物 控えめ' : '', typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() ? '覚醒の魂' : '', `ランキング ×${BEAT_QUEST_RANK_MUL[T] || 1}`].filter(Boolean).join('・');
};
const BeatQuestScreen = ({
  onBack,
  onPlay
}) => {
  const st = useBeatQuestStore();
  const tboss = beatQuestTurnWeeklyBoss();
  const boss = {
    id: tboss.id,
    name: tboss.name,
    songId: tboss.songId,
    img: (ALL_PLAYER_MONSTERS[tboss.sp] || {}).imgUrl || '',
    weak: ''
  };
  const song = beatQuestSongOf(boss);
  const [diff, setDiff] = React.useState('HARD');
  const [pickSlot, setPickSlot] = React.useState(null);
  const [techOpen, setTechOpen] = React.useState(false);
  const [gearOpen, setGearOpen] = React.useState(false);
  const [rankOpen, setRankOpen] = React.useState(false);
  const [mapOpen, setMapOpen] = React.useState(false);
  const [showLast, setShowLast] = React.useState(true);
  const [story, setStory] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    const load = () => {
      void beatQuestStoryLoad().then(v => {
        if (alive) setStory(v);
      });
    };
    load();
    window.addEventListener('mh-beat-quest-story', load);
    return () => {
      alive = false;
      window.removeEventListener('mh-beat-quest-story', load);
    };
  }, [mapOpen]);
  const inBattle = !!st.battle;
  React.useEffect(() => {
    beatQuestSetBgmScene(inBattle ? 'battle' : mapOpen ? 'map' : 'home');
  }, [inBattle, mapOpen]);
  React.useEffect(() => () => beatQuestSetBgmScene('home'), []);
  const party = st.party;
  const el = BEAT_QUEST_ELEMENTS[boss.weak];
  const tier = Math.max(1, BEAT_QUEST_DIFFS.indexOf(diff) + 1) || 2;
  const start = () => {
    if (!song) return;
    setShowLast(false);
    void beatQuestTurnBegin(tier);
  };
  const last = showLast ? st.last : null;
  const lastBoss = last ? BEAT_QUEST_BOSS_BY_ID[last.bossId] : null;
  if (st.battle && typeof BeatQuestBattle === 'function') return React.createElement(BeatQuestBattle, {
    st: st,
    onBack: onBack,
    onPlay: onPlay
  });
  if (gearOpen && typeof BeatQuestGearScreen === 'function') return React.createElement(BeatQuestGearScreen, {
    st: st,
    onBack: () => setGearOpen(false)
  });
  if (mapOpen) return React.createElement(BeatQuestMapScreen, {
    tier: tier,
    party: party,
    onBack: () => setMapOpen(false)
  });
  const ch = beatQuestStoryChapter();
  const trainOpen = story ? (BEAT_QUEST_TRAIN_SPOTS[1] || []).filter(x => beatQuestTrainOpen(story, x)).length : 0;
  const info = BEAT_QUEST_DIFF_INFO[diff] || BEAT_QUEST_DIFF_INFO.HARD;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    className: "mhbq"
  }, React.createElement("style", null, BEAT_QUEST_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: onBack,
    backLabel: "ダンジョンへ",
    compact: true
  })), React.createElement("div", {
    className: "mhbq-body overflow-y-auto"
  }, last && lastBoss ? React.createElement("div", {
    "data-beat-quest-result": true,
    className: "mhbq-res"
  }, React.createElement("div", {
    className: `band${last.won ? '' : ' lose'}`
  }, last.won ? `${lastBoss.name} 撃破!` : `${lastBoss.name} に逃げられた`), React.createElement("div", {
    className: "cells"
  }, React.createElement("div", null, React.createElement("small", null, "与えたダメージ"), React.createElement("b", null, last.dealt.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "防いだ"), React.createElement("b", null, last.guarded)), React.createElement("div", null, React.createElement("small", null, "必殺"), React.createElement("b", null, last.skills))), last.newBest ? React.createElement("p", {
    className: "note"
  }, "今週の最大ダメージを更新") : null, last.lvUp && last.lvUp.some(n => n > 0) ? React.createElement("p", {
    className: "note"
  }, last.lvUp.every(n => n > 0) ? '3体ともレベルアップ' : `${party.members.map((m, i) => last.lvUp[i] > 0 ? beatQuestMonName(m.sp) : '').filter(Boolean).join('・')} がレベルアップ`) : null) : null, React.createElement("div", {
    "data-beat-quest-boss": true,
    className: "mhbq-boss"
  }, React.createElement("img", {
    className: "art",
    src: boss.img,
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "tag"
  }, React.createElement("small", null, "今週のボス"), React.createElement("b", null, boss.name), React.createElement("span", null, song ? song.displayName : ''), el ? React.createElement("span", {
    className: "weak",
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      background: '#1e1a36',
      color: '#e2e8f0'
    }
  }, "弱点", React.createElement(BeatQuestElementIcon, {
    el: boss.weak,
    size: 14
  })) : null), React.createElement("ul", {
    "data-beat-quest-boss-what": true,
    className: "what"
  }, React.createElement("li", null, React.createElement("b", null, "週替わり"), React.createElement("small", null, "あと", beatQuestWeekDaysLeft(), "日")), React.createElement("li", null, React.createElement("b", null, "全員同じボス"), React.createElement("small", null, "ダメージで順位")), React.createElement("li", null, React.createElement("b", null, "倒すと"), React.createElement("small", null, "覚醒の魂(週3つ)")))), React.createElement("div", {
    "data-beat-quest-party": true,
    className: "mhbq-party"
  }, party.members.map((m, i) => {
    const s = beatQuestMemberStats(m),
      lv = beatQuestLevelOf(m.exp, m.aw),
      e = BEAT_QUEST_ELEMENTS[s.el];
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-beat-quest-slot": i,
      className: "mhbq-mem",
      onClick: () => setPickSlot(i)
    }, React.createElement("span", {
      className: "pos"
    }, BEAT_QUEST_POS_LABEL[i], "のレーン"), React.createElement(BeatQuestMemberArt, {
      m: m,
      color: e.color
    }), React.createElement("b", null, m.name || beatQuestMonName(m.sp)), React.createElement("small", {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4
      }
    }, "Lv.", lv.lv, React.createElement(BeatQuestElementIcon, {
      el: s.el,
      size: 14
    })), React.createElement(BeatQuestStatRow, {
      s: s
    }), React.createElement("span", {
      className: "bar"
    }, React.createElement("i", {
      style: {
        width: `${lv.need ? Math.round(lv.into / lv.need * 100) : 100}%`
      }
    })));
  })), React.createElement("div", {
    "data-beat-quest-diff": true,
    className: "mhbq-diff"
  }, BEAT_QUEST_DIFFS.map(d => {
    const x = BEAT_QUEST_DIFF_INFO[d] || BEAT_QUEST_DIFF_INFO.HARD;
    return React.createElement("button", {
      key: d,
      type: "button",
      "data-beat-quest-diff-pick": d,
      "aria-pressed": diff === d,
      onClick: () => setDiff(d)
    }, React.createElement("b", null, d), React.createElement("small", {
      "aria-label": x.word
    }, React.createElement("span", {
      className: "pips",
      "aria-hidden": "true"
    }, [1, 2, 3, 4, 5].map(n => React.createElement("i", {
      key: n,
      className: n <= x.pips ? 'on' : ''
    })))));
  })), React.createElement("dl", {
    "data-beat-quest-diff-info": true,
    className: "mhbq-diff-info"
  }, React.createElement("div", null, React.createElement("dt", null, "強さ"), React.createElement("dd", null, diff, " ", info.word)), React.createElement("div", null, React.createElement("dt", null, "敵"), React.createElement("dd", null, info.foe)), React.createElement("div", null, React.createElement("dt", null, "譜面"), React.createElement("dd", null, info.chart)), React.createElement("div", null, React.createElement("dt", null, "報酬"), React.createElement("dd", null, beatQuestDiffReward(diff)))), React.createElement("div", {
    className: "mhbq-best"
  }, React.createElement("small", null, "今週の最大ダメージ"), React.createElement("b", null, st.best.best.toLocaleString())), ch ? React.createElement("button", {
    type: "button",
    "data-beat-quest-story-open": true,
    className: "mhbq-story-band",
    onClick: () => setMapOpen(true)
  }, React.createElement("img", {
    src: typeof mhSmallArt === 'function' ? mhSmallArt(BEAT_QUEST_MAP_PIC) : BEAT_QUEST_MAP_PIC,
    alt: "",
    draggable: false
  }), React.createElement("span", {
    className: "txt"
  }, React.createElement("small", null, "物語 第", ch.chapter, "章"), React.createElement("b", null, ch.title)), React.createElement("span", {
    className: "num"
  }, React.createElement("b", null, story ? story.cleared.length : 0, "/", ch.episodes.length, "話"), React.createElement("small", null, "修行の場 ", trainOpen))) : null, React.createElement("div", {
    className: "mhbq-two"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-techs-open": true,
    onClick: () => setTechOpen(true)
  }, "技セット"), BEAT_QUEST_TRIAL_NO_GEAR ? null : React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-gear-open": true,
    onClick: () => setGearOpen(true)
  }, "装備"), React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-rank-open": true,
    onClick: () => setRankOpen(true)
  }, "ランキング"))), React.createElement("div", {
    className: "mhbq-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-start": true,
    disabled: !song,
    onClick: start
  }, "今週のボスへ ▶")), pickSlot !== null ? React.createElement(BeatQuestPickSheet, {
    slot: pickSlot,
    party: party,
    onClose: () => setPickSlot(null)
  }) : null, techOpen && typeof BeatQuestTechSheet === 'function' ? React.createElement(BeatQuestTechSheet, {
    party: party,
    onClose: () => setTechOpen(false)
  }) : null, rankOpen && typeof BeatQuestRankSheet === 'function' ? React.createElement(BeatQuestRankSheet, {
    st: st,
    onClose: () => setRankOpen(false)
  }) : null);
};
const BeatQuestPlayFx = ({
  quest,
  getMs,
  light = false
}) => {
  const hostRef = React.useRef(null);
  React.useEffect(() => {
    const host = hostRef.current;
    if (!host || !quest || !quest.cfg) return undefined;
    const cfg = quest.cfg,
      live = quest.live,
      area = host.parentElement;
    if (typeof window !== 'undefined') window.__mhBeatQuest = quest;
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId] || BEAT_QUEST_BOSSES[0];
    const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
    let raf = 0,
      seen = live.seq,
      shake = 0,
      stop = false;
    const mk = (tag, css, html = '') => {
      const el = document.createElement(tag);
      el.style.cssText = css;
      if (html) el.innerHTML = html;
      return el;
    };
    const art = mk('img', 'position:absolute;left:50%;top:1%;width:78%;max-width:420px;transform:translateX(-50%);opacity:.6;z-index:0;pointer-events:none;object-fit:contain;transform-origin:50% 60%');
    art.src = boss.img;
    art.alt = '';
    art.setAttribute('data-beat-quest-art', '');
    area.insertBefore(art, area.firstChild);
    const ui = mk('div', 'position:absolute;inset:0;z-index:30;pointer-events:none;font-family:inherit');
    host.appendChild(ui);
    const bar = mk('div', 'position:absolute;left:8px;top:84px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.8)', `<div style="color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap">${boss.name}<span data-q-tag style="color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px">ボス</span></div>
       <div style="margin-top:4px;height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden"><i data-q-bhp style="display:block;height:100%;width:100%;background:#ef4444"></i></div>
       <div data-q-bnum style="color:#fde2e2;font:700 10px/1.4 sans-serif;font-variant-numeric:tabular-nums"></div>
       <div data-q-next style="color:#cbd5e1;font:700 10px/1.4 sans-serif;display:flex;gap:3px;align-items:center"></div>`);
    bar.setAttribute('data-beat-quest-bossbar', '');
    ui.appendChild(bar);
    const $ = s => ui.querySelector(s);
    let geo = null;
    const party = mk('div', 'position:absolute;left:0;right:0;height:80px');
    party.setAttribute('data-beat-quest-party-hud', '');
    ui.appendChild(party);
    const faces = cfg.members.map(m => {
      const e = BEAT_QUEST_ELEMENTS[m.el];
      const d = mk('div', 'position:absolute;width:96px;margin-left:-48px;text-align:center', `<div data-f style="width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid ${e.color};background:#1e1a36;overflow:hidden"><img src="${beatQuestFaceSrc(m.sp)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>
         <div style="height:6px;margin:4px 24px 0;border-radius:999px;background:#2a2340;overflow:hidden"><i data-g style="display:block;height:100%;width:0;background:${e.color}"></i></div>
         <div style="color:#e2e8f0;font:700 10px/1.4 sans-serif;white-space:nowrap">${beatQuestMonName(m.sp)} Lv.${m.lv}</div>`);
      party.appendChild(d);
      return {
        d,
        f: d.querySelector('[data-f]'),
        g: d.querySelector('[data-g]')
      };
    });
    const php = mk('div', 'position:absolute;left:16px;right:104px;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden', '<i data-q-php style="display:block;height:100%;width:100%;background:#34d399"></i>');
    const mult = mk('div', 'position:absolute;right:16px;color:#fde047;font:900 20px/1 sans-serif;font-variant-numeric:tabular-nums');
    const cap = mk('div', 'position:absolute;left:12px;right:12px;height:30px;border-radius:12px;color:#fff;font:900 13px/28px sans-serif;text-align:center;white-space:nowrap;overflow:hidden;display:none');
    cap.setAttribute('data-beat-quest-cap', '');
    ui.appendChild(php);
    ui.appendChild(mult);
    ui.appendChild(cap);
    const lines = Array.from({
      length: BEAT_QUEST_SLOTS + 1
    }, () => {
      const l = mk('div', 'position:absolute;width:4px;margin-left:-2px;border-radius:2px;height:220px;background:linear-gradient(rgba(147,197,253,0),#93c5fd);opacity:0');
      ui.appendChild(l);
      return l;
    });
    const moving = [];
    const measure = () => {
      const r = area.getBoundingClientRect(),
        lineEl = area.querySelector('[data-rhythm-judgment-line]');
      if (!lineEl || !r.height) return null;
      const lr = lineEl.getBoundingClientRect(),
        y = lr.top + lr.height / 2 - r.top,
        yr = y / r.height;
      const bx = k => (typeof rhythmProjectBoundary === 'function' ? rhythmProjectBoundary(k, yr) : k / lanes) * r.width;
      const per = lanes / BEAT_QUEST_SLOTS;
      return {
        w: r.width,
        h: r.height,
        y,
        slotX: i => (bx(i * per) + bx((i + 1) * per)) / 2,
        cut: k => bx(k * per)
      };
    };
    const place = () => {
      geo = measure();
      if (!geo) return;
      party.style.top = `${Math.round(geo.y + 14)}px`;
      faces.forEach((f, i) => {
        f.d.style.left = `${Math.round(geo.slotX(i))}px`;
      });
      geo.compact = geo.h - geo.y < 156;
      php.style.top = `${Math.round(geo.y + 96)}px`;
      mult.style.top = `${Math.round(geo.y + 90)}px`;
      cap.style.top = `${Math.round(geo.compact ? geo.y + 88 : Math.min(geo.h - 34, geo.y + 116))}px`;
      lines.forEach((l, k) => {
        l.style.left = `${Math.round(geo.cut(k))}px`;
        l.style.top = `${Math.round(geo.y - 220)}px`;
      });
    };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    if (ro) ro.observe(area);
    place();
    const bossPoint = () => {
      const a = art.getBoundingClientRect(),
        r = area.getBoundingClientRect();
      return {
        x: a.left - r.left + a.width / 2,
        y: a.top - r.top + a.height * 0.42
      };
    };
    const pop = (text, x, y, big, color) => {
      const el = mk('div', `position:absolute;left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(-50%,0);color:${color || '#fff'};font:900 ${big ? 24 : 16}px/1 sans-serif;-webkit-text-stroke:3px #1a1030;paint-order:stroke;font-variant-numeric:tabular-nums;white-space:nowrap`);
      el.textContent = text;
      ui.appendChild(el);
      moving.push({
        el,
        t0: performance.now(),
        dur: 600,
        upd: u => {
          el.style.marginTop = `${-30 * u}px`;
          el.style.opacity = String(1 - u * u);
        }
      });
    };
    let cut = null;
    const onFx = fx => {
      if (!geo) return;
      if (fx.k === 'hit') {
        shake = Math.max(shake, 0.35);
        if (light) return;
        const b = bossPoint(),
          x0 = geo.slotX(fx.slot),
          y0 = geo.y + 36,
          side = fx.slot === 0 ? -1 : fx.slot === 2 ? 1 : fx.id % 2 ? -1 : 1;
        const dot = mk('div', `position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:999px;background:${BEAT_QUEST_ELEMENTS[cfg.members[fx.slot].el].color}`);
        ui.appendChild(dot);
        moving.push({
          el: dot,
          t0: performance.now(),
          dur: 280,
          upd: u => {
            dot.style.left = `${x0 + (b.x - x0) * u}px`;
            dot.style.top = `${y0 + (b.y - y0) * u - Math.sin(u * Math.PI) * 30}px`;
          },
          done: () => pop(fx.v.toLocaleString(), b.x + side * 80, b.y + 80, false, fx.weak ? '#fde047' : '#fff')
        });
      } else if (fx.k === 'guard') {
        const ring = mk('div', `position:absolute;left:${Math.round(geo.slotX(fx.slot))}px;top:${Math.round(geo.y)}px;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:999px;border:3px solid #93c5fd`);
        ui.appendChild(ring);
        moving.push({
          el: ring,
          t0: performance.now(),
          dur: 350,
          upd: u => {
            ring.style.transform = `scale(${0.7 + u * 0.6})`;
            ring.style.opacity = String(1 - u);
          }
        });
      } else if (fx.k === 'hurt') {
        const f = faces[fx.slot];
        if (f) {
          f.f.style.background = '#7f1d1d';
          setTimeout(() => {
            f.f.style.background = '#1e1a36';
          }, 180);
        }
      } else if (fx.k === 'skill') {
        const m = cfg.members[fx.slot];
        if (cut) cut.remove();
        cut = mk('div', `position:absolute;left:12px;right:12px;top:${Math.round(geo.y + 10)}px;height:${Math.max(80, Math.round(geo.h - geo.y - 22))}px;border-radius:16px;border:2px solid #fde047;background:#3b0d0d;overflow:hidden`, `<img src="${(ALL_PLAYER_MONSTERS[m.sp] || {}).imgUrl || beatQuestFaceSrc(m.sp)}" alt="" style="position:absolute;left:8px;bottom:-6px;height:118px">
           <div style="position:absolute;right:16px;top:20px;color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke">${m.skillName}</div>
           <div style="position:absolute;right:16px;top:58px;color:#fde047;font:900 16px/1.2 sans-serif">${fx.kind === 'heal' ? `体力 +${fx.v}` : fx.kind === 'stall' ? '次の攻撃を止めた' : '必殺!'}</div>`);
        ui.appendChild(cut);
        const c = cut;
        moving.push({
          el: c,
          t0: performance.now(),
          dur: 1200,
          upd: u => {
            c.style.opacity = u > 0.85 ? String((1 - u) / 0.15) : '1';
          },
          done: () => {
            if (fx.kind === 'blast') {
              const b = bossPoint();
              pop(fx.v.toLocaleString(), b.x, b.y + 60, true, '#fde047');
              shake = 1;
            }
          }
        });
      }
    };
    const tick = () => {
      if (stop) return;
      const ms = typeof getMs === 'function' ? getMs() : 0;
      while (seen < live.seq) {
        const fx = live.fx.find(f => f.id === seen + 1);
        seen += 1;
        if (fx) onFx(fx);
      }
      $('[data-q-bhp]').style.width = `${Math.max(0, live.bossHp / cfg.bossMax * 100)}%`;
      $('[data-q-bnum]').textContent = `${Math.round(live.bossHp).toLocaleString()} / ${cfg.bossMax.toLocaleString()}`;
      const rage = ms >= cfg.rageAt;
      $('[data-q-tag]').textContent = live.bossHp <= 0 ? '撃破' : rage ? '本気' : 'ボス';
      const ng = beatQuestNextGuard(cfg, live, ms),
        until = ng ? ng.g.a - ms : Infinity;
      const pips = 4,
        lit = !ng ? 0 : until <= 0 ? pips : Math.max(0, Math.min(pips, pips - Math.ceil(until / 4000)));
      $('[data-q-next]').innerHTML = `次の攻撃 ${Array.from({
        length: pips
      }, (_, k) => `<b style="display:inline-block;width:8px;height:8px;border-radius:999px;border:1px solid ${k < lit ? '#fecaca' : '#6b6399'};background:${k < lit ? '#f87171' : '#3b3566'}"></b>`).join('')}`;
      const guardNow = !!beatQuestGuardAt(cfg, live, ms),
        warn = ng && until > 0 && until <= BEAT_QUEST_WARN_MS;
      lines.forEach(l => {
        l.style.opacity = guardNow || warn ? '1' : '0';
      });
      const prev = cfg.guards.filter((g, i) => g.b <= ms && ms - g.b < 1200 && !live.stalled.has(i)).length > 0;
      let text = '',
        red = false;
      if (live.bossHp <= 0) text = `${boss.name} 撃破!`;else if (guardNow || warn) {
        text = 'ボスの攻撃! 守るノーツで防ぐ';
        red = true;
      } else if (prev) text = `防いだ ×${live.guarded}`;
      cap.style.display = text ? 'block' : 'none';
      cap.textContent = text;
      const hideRow = !!(geo && geo.compact && text);
      php.style.visibility = hideRow ? 'hidden' : 'visible';
      mult.style.visibility = hideRow ? 'hidden' : 'visible';
      cap.style.background = red ? '#7f1d1d' : 'rgba(0,0,0,.78)';
      cap.style.border = `1px solid ${red ? '#fca5a5' : 'rgba(255,255,255,.3)'}`;
      $('[data-q-php]').style.width = `${live.partyHp / cfg.partyMax * 100}%`;
      mult.innerHTML = `<small style="font:700 11px/1 sans-serif;color:#e2e8f0;margin-right:4px">倍率</small>×${beatQuestComboMul(live.combo).toFixed(1)}`;
      faces.forEach((f, i) => {
        f.g.style.width = `${Math.round(live.gauges[i] * 100)}%`;
        f.f.style.boxShadow = live.gauges[i] >= 0.95 ? '0 0 0 2px #fde047' : 'none';
      });
      shake = Math.max(0, shake - 0.08);
      art.style.filter = rage ? 'saturate(1.6) hue-rotate(-20deg)' : '';
      art.style.opacity = live.bossHp <= 0 ? '.18' : rage ? '.72' : '.6';
      art.style.transform = `translateX(-50%) translate(${(ms * 7 % 10 - 5) * shake}px,${(ms * 3 % 6 - 3) * shake}px)${rage ? ` scale(${1.05 + Math.sin(ms / 160) * 0.02})` : ''}`;
      const now = performance.now();
      for (let k = moving.length - 1; k >= 0; k--) {
        const o = moving[k],
          u = Math.min(1, (now - o.t0) / o.dur);
        o.upd(u);
        if (u >= 1) {
          o.el.remove();
          moving.splice(k, 1);
          if (o.done) o.done();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stop = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      art.remove();
      ui.remove();
    };
  }, [quest, getMs, light]);
  return React.createElement("div", {
    ref: hostRef,
    "data-beat-quest-fx": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 30
    }
  });
};
