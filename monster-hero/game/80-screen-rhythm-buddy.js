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
const RHYTHM_MASU_BEAT_LOOK = `/* ビートLv: モード選びから来た時だけ。M/B管理側とセッション中の一覧には適用しない。 */
[data-masu-beat][data-monbeat-buddy-look]{
 --buddy-ink:#f2ecff;--buddy-surface:#161227;--buddy-rule:#55506e;--buddy-key:#9ff5fc;--buddy-quiet:#c6bbd8;
 color:var(--buddy-ink);background:#110d21;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] button{
 min-height:44px;min-width:44px;background:#1d1831 none;color:#e8e0f5;
 border-radius:0;border-color:transparent;border-bottom-color:#8b7fa5;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] button:active{
 background:#2c2540;border-bottom-color:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] [data-rhythm-buddy-view-toggle]{
 border-inline-start-color:#655e7b;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row].mh-mb-card{
 min-height:64px;border-radius:0;border:0;border-bottom:1px solid var(--buddy-rule);
 background:var(--buddy-surface) none;box-shadow:none;color:var(--buddy-ink);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button{
 min-height:48px;min-width:44px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span:first-of-type >small:first-of-type{
 color:var(--buddy-key);font-variant-numeric:tabular-nums;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span:first-of-type >small:last-of-type{
 color:var(--buddy-quiet);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span[aria-label]{
 border-left:1px solid #5a516c;padding-inline-start:6px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-cards] [data-rhythm-buddy-card] >button{
 border-radius:2px;border-color:#665c7a;background:#1f1832 none;
 box-shadow:inset 0 -3px #100c1d;color:var(--buddy-ink);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-card] >button >small{
 color:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child{
 background:#241b39;border-radius:1px;border-color:#635879;border-left:3px solid #a9e9f7;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>small:first-of-type{
 color:var(--buddy-key);font-size:17px;font-variant-numeric:tabular-nums;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span,
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span>span{
 border-radius:1px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span>span{
 background:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >section:not([data-rhythm-buddy-seed]),
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:nth-of-type(2)>section{
 background:#1b162c;border:0;border-radius:0;box-shadow:inset 0 -1px var(--buddy-rule);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] :is(h4,dt,small.text-slate-500){
 color:var(--buddy-quiet);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] :is([data-rhythm-buddy-traits-toggle],[data-rhythm-buddy-songs-all]){
 min-height:44px;border-radius:0;border-bottom:1px solid #8a7a9b;background:#211832;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] [data-rhythm-buddy-seed]{
 border-radius:2px;
}
[data-masu-beat][data-monbeat-buddy-look] button:focus-visible{outline:2px solid var(--buddy-key);outline-offset:-3px}

[data-masu-beat][data-monbeat-buddy-look]>.mh-screen-head>div>h2{
 color:var(--buddy-ink);font-style:normal;
}
[data-masu-beat][data-monbeat-buddy-look]>.mh-screen-head>button{
 min-height:44px;background:none;border-radius:0;border-color:transparent;border-inline-end-color:#625575;box-shadow:none;color:#eee8f7;
}
[data-masu-beat][data-monbeat-buddy-look] [data-mb-hero].mhp-hero{
 border-color:#6e6183;border-radius:2px;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood{
 background:#16142deb;color:#eee8f7;border:1px solid #80788d;border-inline-start:3px solid #9ff5fc;border-radius:0;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood .mh-mb-plate-ink{
 color:#eee8f7!important;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row].is-tap::after{
 width:10px;height:10px;background:#aba6c8;clip-path:polygon(100% 0,100% 100%,0 100%);
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood .mh-mb-plate-ink :is(b,span,p){
 color:#eee8f7!important;
}`;
function MasuBeatScreen({
  monbeatLook = false,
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
    "data-monbeat-buddy-look": monbeatLook ? "1" : undefined,
    className: SCREEN_SHELL_CLASS
  }, monbeatLook && React.createElement("style", {
    "data-monbeat-beatlv-skin": true
  }, RHYTHM_MASU_BEAT_LOOK), React.createElement(ScreenHead, {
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
