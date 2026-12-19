const RHYTHM_ASSIST_SESSION_STORE = (() => {
  let state = rhythmAssistSessionNormalize(null);
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => {
    try {
      fn(state);
    } catch (_) {}
  });
  return {
    get: () => state,
    load() {
      chain = chain.then(async () => {
        try {
          state = rhythmAssistSessionNormalize(await storeGet(RHYTHM_ASSIST_SESSION_KEY, null));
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
            state = rhythmAssistSessionNormalize(await storeGet(RHYTHM_ASSIST_SESSION_KEY, null));
          } catch (_) {}
          loaded = true;
        }
        const next = fn(state);
        if (!next) return;
        out = rhythmAssistSessionNormalize(next);
        state = out;
        try {
          await storeSet(RHYTHM_ASSIST_SESSION_KEY, state);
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
})();
const useRhythmAssistSessionState = () => {
  const [state, setState] = React.useState(() => RHYTHM_ASSIST_SESSION_STORE.get());
  React.useEffect(() => {
    const off = RHYTHM_ASSIST_SESSION_STORE.subscribe(setState);
    void RHYTHM_ASSIST_SESSION_STORE.load();
    return off;
  }, []);
  return state;
};
const rhythmAssistSessionWho = assistantId => typeof assistantById === 'function' ? assistantById(assistantId) : null;
const rhythmAssistSessionLikedNames = assistantId => {
  const t = RHYTHM_ASSIST_SESSION_TASTE[assistantId];
  const songs = typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS : [];
  return t ? t.like.map(ids => {
    const song = songs.find(x => x && ids.includes(x.songId));
    return song ? String(song.displayName || '') : '';
  }).filter(Boolean) : [];
};
const rhythmAssistSessionName = assistantId => {
  const who = rhythmAssistSessionWho(assistantId);
  return String(who && who.name || '助手').slice(0, 12);
};
const RHYTHM_ASSIST_SESSION_CALL = {
  name: '',
  levelOf: null,
  styleOf: null
};
const rhythmAssistSessionSetCall = c => {
  Object.assign(RHYTHM_ASSIST_SESSION_CALL, c || {});
};
const rhythmAssistSessionSpeak = (assistantId, text) => {
  const c = RHYTHM_ASSIST_SESSION_CALL;
  let lv;
  try {
    lv = typeof c.levelOf === 'function' ? c.levelOf(assistantId) : undefined;
  } catch (_) {
    lv = undefined;
  }
  let style = null;
  try {
    style = typeof c.styleOf === 'function' ? c.styleOf(assistantId) : null;
  } catch (_) {
    style = null;
  }
  return typeof assistantSpeakText === 'function' ? assistantSpeakText(text, c.name, lv, style, assistantId) : String(text || '').replace(/\{name\}/g, c.name || 'キミ');
};
const RHYTHM_ASSIST_SESSION_RECENT = new Map();
const RHYTHM_ASSIST_SESSION_RECENT_KEEP = 12;
const rhythmAssistSessionPickLine = (assistantId, scene, rand = Math.random) => {
  const table = typeof RHYTHM_ASSIST_SESSION_SOLO_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_SOLO_LINES[assistantId] : null;
  const list = table && Array.isArray(table[scene]) ? table[scene] : [];
  if (!list.length) return null;
  const recent = RHYTHM_ASSIST_SESSION_RECENT.get(assistantId) || [];
  const fresh = list.filter(x => !recent.includes(x[1]));
  const pool = fresh.length ? fresh : list;
  const hit = pool[Math.floor(rand() * pool.length)];
  RHYTHM_ASSIST_SESSION_RECENT.set(assistantId, [hit[1], ...recent.filter(t => t !== hit[1])].slice(0, RHYTHM_ASSIST_SESSION_RECENT_KEEP));
  return [hit[0], rhythmAssistSessionSpeak(assistantId, hit[1])];
};
const rhythmAssistSessionSongScene = (assistantId, songId) => {
  const table = typeof RHYTHM_ASSIST_SESSION_SOLO_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_SOLO_LINES[assistantId] : null;
  if (!table || !songId) return '';
  if (table[`song:${songId}`]) return `song:${songId}`;
  const t = RHYTHM_ASSIST_SESSION_TASTE[assistantId];
  const family = t ? [...(t.like.find(ids => ids.includes(songId)) || []), ...(t.dislike.includes(songId) ? t.dislike : [])] : [];
  const key = family.map(id => `song:${id}`).find(k => table[k]);
  return key || '';
};
const rhythmAssistSessionRatio = (score, diffId) => {
  const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === diffId);
  return Number(score) / (diffDef && diffDef.maxScore || 1000000);
};
const RHYTHM_ASSIST_SESSION_FEW_KINDS = Object.freeze(['join', 'climax']);
const rhythmAssistSessionTalk = ({
  assistantId,
  kind,
  songId = '',
  score = 0,
  diffId = '',
  mvp = false,
  fc = 0,
  quit = false,
  rand = Math.random
}) => {
  const mode = RHYTHM_ASSIST_SESSION_STORE.get().talk;
  if (mode === 'off') return '';
  if (mode === 'few' && !RHYTHM_ASSIST_SESSION_FEW_KINDS.includes(kind) && !(kind === 'result' && mvp) && !(kind === 'reactResult' && Number(fc) > 0)) return '';
  const say = scene => {
    const hit = rhythmAssistSessionPickLine(assistantId, scene, rand);
    return hit ? hit[1] : '';
  };
  const roomSong = () => {
    const v = typeof RHYTHM_MULTI !== 'undefined' ? RHYTHM_MULTI.view() : null;
    return v && v.room && v.room.songId || '';
  };
  const special = () => {
    const lv = rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId);
    const open = [[100, 'sp100'], [80, 'sp80'], [50, 'sp50']].filter(([n]) => lv >= n).map(([, sc]) => sc);
    return open.length && rand() < 0.3 ? say(open[Math.floor(rand() * open.length)]) : '';
  };
  if (kind === 'join') {
    if (RHYTHM_ASSIST_SESSION_WAKE.woke.delete(assistantId)) {
      const w = say('woke');
      if (w) return w;
    }
    return special() || say('join');
  }
  if (kind === 'combo' || kind === 'miss' || kind === 'climax' || kind === 'last') return say(kind);
  if (kind === 'lvUp') return say('levelup');
  if (kind === 'likeUp') return say('likeup');
  if (kind === 'pick' || kind === 'song') {
    if (!songId) return '';
    if (kind === 'song' && rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId) >= RHYTHM_ASSIST_SESSION_LISTEN_LEVEL && rand() < 0.7) {
      const listen = say(`listen:${rhythmAssistSessionListenBase(songId)}`);
      if (listen) return listen;
    }
    const taste = rhythmAssistSessionTaste(assistantId, songId);
    if (taste === 'like') return say('like');
    if (taste === 'dislike') return say('dislike');
    const mon = rhythmAssistSessionMon(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId);
    return !(mon.songs && mon.songs[songId]) && rand() < 0.6 ? say('first') : '';
  }
  if (kind === 'result') return mvp ? say('mvp') : '';
  if (kind === 'reactResult') {
    if (quit) return '';
    const sp = mode === 'few' ? '' : special();
    if (sp) return sp;
    const sid = songId || roomSong();
    const songScene = rhythmAssistSessionSongScene(assistantId, sid);
    if (songScene && rand() < 0.5) return say(songScene);
    if (rhythmAssistSessionTaste(assistantId, sid) === 'dislike' && rand() < 0.5) return say('overcome');
    if (Number(fc) > 0) return say('fc');
    const ratio = rhythmAssistSessionRatio(score, diffId);
    return say(ratio >= 0.9 ? 'high' : ratio < 0.7 ? 'low' : 'mid');
  }
  return '';
};
const rhythmAssistSessionWrapBrain = (brain, songs) => ({
  ...brain,
  play(args) {
    const aid = rhythmAssistSessionIdOf(args && args.masuId);
    if (!aid) return brain.play(args);
    const {
      songId,
      diffId,
      humans = 1
    } = args;
    const song = (songs || []).find(x => x.songId === songId);
    const chart = song && song.difficulties ? song.difficulties[diffId] : null;
    const totalNotes = chart ? Number(chart.totalNotes) > 0 ? Number(chart.totalNotes) : Array.isArray(chart.notes) ? chart.notes.length : 300 : 300;
    const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === diffId);
    return rhythmAssistSessionPlay({
      state: RHYTHM_ASSIST_SESSION_STORE.get(),
      assistantId: aid,
      songId,
      diffId,
      totalNotes,
      maxScore: diffDef ? diffDef.maxScore : 1000000,
      durationMs: chart && Number(chart.durationMs) || (song ? Number(song.playDurationMs) || 0 : 0),
      rand: Math.random,
      chartLevel: chart ? typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart.level) || 0 : 0,
      humans,
      nowMs: Date.now()
    });
  },
  talk(args) {
    const aid = rhythmAssistSessionIdOf(args && args.masuId);
    if (!aid) return brain.talk(args);
    try {
      return rhythmAssistSessionTalk({
        assistantId: aid,
        ...args
      });
    } catch (_) {
      return '';
    }
  },
  style(masuId) {
    return rhythmAssistSessionIdOf(masuId) ? {
      ask: 0,
      starter: [1, 1, 1]
    } : brain.style(masuId);
  },
  pair(a, b) {
    return rhythmAssistSessionIdOf(a) || rhythmAssistSessionIdOf(b) ? 'banter' : brain.pair(a, b);
  },
  pick(catalog, masuId) {
    const aid = rhythmAssistSessionIdOf(masuId);
    return aid ? rhythmAssistSessionChooseSong(RHYTHM_ASSIST_SESSION_STORE.get(), aid, typeof rhythmSongPickable === 'function' ? rhythmSongPickable(catalog) : catalog) : brain.pick(catalog, masuId);
  }
});
function RhythmAssistSessionPicker({
  assistants = [],
  calledIds = [],
  guideAssistantId = '',
  picked = [],
  onToggle = null,
  roomy = false
}) {
  const state = useRhythmAssistSessionState();
  const list = (assistants || []).filter(who => who && RHYTHM_ASSIST_SESSION_IDS.includes(who.id));
  const calledOf = id => calledIds.includes(rhythmAssistSessionKey(id));
  return React.createElement("div", {
    "data-rhythm-assist-picker": true,
    className: "flex min-h-0 flex-1 flex-col"
  }, React.createElement(RhythmAssistSessionGuide, {
    assistantId: guideAssistantId
  }), React.createElement("div", {
    "data-rhythm-assist-talk-option": true,
    className: "mb-2 flex shrink-0 items-center gap-1.5"
  }, React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-slate-300"
  }, "助手のひとこと"), [['all', '全部'], ['few', '少なめ'], ['off', '切る']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-rhythm-assist-talk": id,
    "aria-pressed": state.talk === id,
    onClick: () => {
      void RHYTHM_ASSIST_SESSION_STORE.update(st => st.talk === id ? null : {
        ...st,
        talk: id
      });
    },
    className: `min-h-[36px] flex-1 rounded-lg text-[11px] font-black ${state.talk === id ? 'border-2 border-pink-300 bg-pink-500/25 text-pink-100' : 'border border-white/10 bg-slate-800 text-slate-300'}`
  }, label))), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto"
  }, list.length === 0 ? React.createElement("p", {
    className: "py-6 text-center text-[12px] font-bold text-slate-400"
  }, "まだ呼べる助手がいません") : React.createElement("div", {
    className: "grid grid-cols-3 gap-2.5 pb-4"
  }, list.map(who => {
    const lv = rhythmAssistSessionLevel(state, who.id);
    return React.createElement("button", {
      key: who.id,
      type: "button",
      "data-rhythm-assist-card": who.id,
      "data-picked": picked.includes(who.id) ? '1' : undefined,
      onClick: () => onToggle && onToggle(who.id),
      className: `relative flex min-h-[112px] w-full flex-col items-center gap-1 rounded-2xl border-2 p-2 active:scale-95 ${picked.includes(who.id) ? 'border-pink-300 bg-slate-800' : 'border-white/10 bg-slate-900'}`
    }, React.createElement(AssistantFace, {
      who: who,
      size: roomy ? 84 : 48,
      accent: who.accent,
      expression: picked.includes(who.id) ? 'happy' : null
    }), picked.includes(who.id) && React.createElement("b", {
      className: "absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-pink-400 text-[12px] font-black text-slate-950"
    }, "✓"), React.createElement("span", {
      className: `w-full truncate rounded-lg border border-white/10 bg-slate-950/70 px-1 py-0.5 text-center font-black ${roomy ? 'text-[14px]' : 'text-[11px]'}`
    }, who.name), React.createElement("span", {
      className: "whitespace-nowrap text-[10px] font-black text-pink-200"
    }, "セッションLv.", lv), lv >= RHYTHM_ASSIST_SESSION_TASTE_LEVEL && React.createElement("span", {
      "data-rhythm-assist-taste": true,
      className: "w-full truncate text-center text-[9px] font-bold text-slate-300"
    }, "♡ ", rhythmAssistSessionLikedNames(who.id).join('・')), calledOf(who.id) && React.createElement("span", {
      className: "rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950"
    }, "呼んでいる"), !calledOf(who.id) && !rhythmAssistSessionVisitFree(who.id) && rhythmAssistSessionAsleep(who.id) && React.createElement("span", {
      "data-rhythm-assist-asleep": true,
      className: "w-full rounded-xl bg-indigo-300/90 px-1 py-0.5 text-center text-[9px] font-black leading-tight text-slate-950"
    }, "💤 寝ている"), !calledOf(who.id) && rhythmAssistSessionVisitFree(who.id) && React.createElement("span", {
      "data-rhythm-assist-visit": true,
      "aria-label": "🎵 いまモンヒロビートにいる・回数なし",
      className: "flex w-full flex-wrap justify-center rounded-xl bg-sky-400/90 px-1 py-0.5 text-center text-[9px] font-black leading-tight text-slate-950"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "🎵 いま"), React.createElement("span", {
      className: "whitespace-nowrap"
    }, "モンヒロビート"), React.createElement("span", {
      className: "whitespace-nowrap"
    }, "にいる・回数なし")));
  }))));
}
const RHYTHM_ASSIST_SESSION_FX_QUEUE = {
  list: [],
  timer: null
};
const rhythmAssistSessionQueueFx = item => {
  if (!rhythmAssistSessionEnabled() || typeof growthFxSessionLevel !== 'function') return;
  const q = RHYTHM_ASSIST_SESSION_FX_QUEUE;
  q.list.push(item);
  if (q.timer) return;
  q.timer = setTimeout(() => {
    const list = q.list;
    q.list = [];
    q.timer = null;
    try {
      growthFxSessionLevel(list);
    } catch (_) {}
  }, 500);
};
const RHYTHM_ASSIST_SESSION_LIVE_LISTENERS = new Set();
const rhythmAssistSessionOnLive = fn => {
  if (typeof fn !== 'function') return () => {};
  RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.add(fn);
  return () => {
    RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.delete(fn);
  };
};
const rhythmAssistSessionEmitLive = payload => {
  RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.forEach(fn => {
    try {
      fn(payload);
    } catch (_) {}
  });
  if (typeof assistantLifeOnSessionLive === 'function') {
    const {
      assistantId,
      partnerIds,
      songId,
      levelUp,
      level,
      duo,
      at
    } = payload;
    try {
      assistantLifeOnSessionLive({
        assistantId,
        partnerIds,
        songId,
        levelUp,
        level,
        duo,
        at
      });
    } catch (_) {}
  }
};
const RHYTHM_ASSIST_SESSION_INVITE = {
  pending: null,
  app: null,
  listeners: new Set()
};
const rhythmAssistSessionOnInvite = fn => {
  RHYTHM_ASSIST_SESSION_INVITE.listeners.add(fn);
  return () => {
    RHYTHM_ASSIST_SESSION_INVITE.listeners.delete(fn);
  };
};
const RHYTHM_ASSIST_SESSION_INVITE_TTL_MS = 5 * 60 * 1000;
const rhythmAssistSessionSetApp = app => {
  RHYTHM_ASSIST_SESSION_INVITE.app = app && typeof app === 'object' ? app : null;
  if (typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.beatInvite = id => rhythmAssistSessionInvite(id);
};
const rhythmAssistSessionVisitFree = id => {
  if (!rhythmAssistSessionEnabled() || typeof assistantLifeAtBeat !== 'function') return false;
  try {
    return assistantLifeAtBeat(id) === true;
  } catch (_) {
    return false;
  }
};
const RHYTHM_ASSIST_SESSION_WAKE = {
  refused: {},
  woke: new Set()
};
const rhythmAssistSessionAsleep = id => {
  if (!rhythmAssistSessionEnabled() || typeof assistantLifeAsleep !== 'function') return false;
  try {
    return assistantLifeAsleep(id) === true;
  } catch (_) {
    return false;
  }
};
const rhythmAssistSessionNoteWoken = id => {
  if (typeof assistantLifeOnWoken !== 'function') return;
  try {
    assistantLifeOnWoken({
      assistantId: id,
      came: true,
      at: Date.now()
    });
  } catch (_) {}
};
const rhythmAssistSessionWakeChance = ({
  nightOwl = false,
  bondLevel = 1,
  bondMax = 1,
  retries = 0
} = {}) => {
  const bond = bondMax > 1 ? Math.max(0, Math.min(1, (Number(bondLevel) - 1) / (bondMax - 1))) : 0;
  const p = 0.5 + (nightOwl ? 0.2 : 0) + 0.2 * bond + 0.2 * Math.max(0, Math.floor(Number(retries) || 0));
  return Math.min(0.9, Math.round(p * 100) / 100);
};
const rhythmAssistSessionWakeKey = id => {
  let slot = '';
  try {
    slot = typeof assistantLifeSlotAt === 'function' ? String(assistantLifeSlotAt().abs) : '';
  } catch (_) {
    slot = '';
  }
  return `${slot}:${id}`;
};
const rhythmAssistSessionWakeChanceOf = id => {
  const rhythm = typeof ASSISTANT_LIFE_RHYTHM !== 'undefined' ? ASSISTANT_LIFE_RHYTHM[id] : null;
  const bed = rhythm && Number.isFinite(rhythm.bed) ? rhythm.bed : 22;
  const c = RHYTHM_ASSIST_SESSION_CALL;
  let lv = 1;
  try {
    lv = typeof c.levelOf === 'function' ? Number(c.levelOf(id)) || 1 : 1;
  } catch (_) {
    lv = 1;
  }
  const max = Math.min(30, typeof ASSISTANT_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_BOND_LEVELS) ? ASSISTANT_BOND_LEVELS.length : 1);
  return rhythmAssistSessionWakeChance({
    nightOwl: bed < 12,
    bondLevel: lv,
    bondMax: max,
    retries: RHYTHM_ASSIST_SESSION_WAKE.refused[rhythmAssistSessionWakeKey(id)] || 0
  });
};
const rhythmAssistSessionTryWake = (id, rand = Math.random) => {
  const came = rand() < rhythmAssistSessionWakeChanceOf(id);
  const key = rhythmAssistSessionWakeKey(id);
  if (came) {
    delete RHYTHM_ASSIST_SESSION_WAKE.refused[key];
    RHYTHM_ASSIST_SESSION_WAKE.woke.add(id);
    return {
      came: true,
      line: ''
    };
  }
  RHYTHM_ASSIST_SESSION_WAKE.refused[key] = (RHYTHM_ASSIST_SESSION_WAKE.refused[key] || 0) + 1;
  const hit = rhythmAssistSessionPickLine(id, 'refuse', rand);
  return {
    came: false,
    line: hit ? hit[1] : ''
  };
};
const rhythmAssistSessionCanPayNow = () => {
  const app = RHYTHM_ASSIST_SESSION_INVITE.app;
  const free = typeof RHYTHM_BUDDY_STORE !== 'undefined' ? rhythmBuddyFreeLeft(RHYTHM_BUDDY_STORE.get(), rhythmBuddyDayKey(Date.now())) : 0;
  const tickets = app && typeof app.tickets === 'function' ? Number(app.tickets()) || 0 : 0;
  return free > 0 || tickets > 0;
};
const rhythmAssistSessionInviteDone = (onResult, r) => {
  if (typeof onResult === 'function') {
    try {
      onResult(r);
    } catch (_) {}
  }
  return r;
};
const rhythmAssistSessionInvite = (id, opts = {}) => {
  const onResult = opts && opts.onResult;
  const app = RHYTHM_ASSIST_SESSION_INVITE.app;
  if (!rhythmAssistSessionEnabled() || !app || typeof app.open !== 'function') return rhythmAssistSessionInviteDone(onResult, {
    ok: false,
    reason: 'off'
  });
  if (!rhythmAssistSessionWho(id)) return rhythmAssistSessionInviteDone(onResult, {
    ok: false,
    reason: 'unknown'
  });
  if (!rhythmAssistSessionVisitFree(id) && !rhythmAssistSessionCanPayNow()) return rhythmAssistSessionInviteDone(onResult, {
    ok: false,
    reason: 'no_ticket'
  });
  const inRoom = typeof RHYTHM_MULTI !== 'undefined' && !!RHYTHM_MULTI.view();
  RHYTHM_ASSIST_SESSION_INVITE.pending = {
    id,
    at: Date.now(),
    onResult: typeof onResult === 'function' ? onResult : null
  };
  RHYTHM_ASSIST_SESSION_INVITE.listeners.forEach(fn => {
    try {
      fn();
    } catch (_) {}
  });
  try {
    void app.open(inRoom ? 'RHYTHM_MULTI' : 'RHYTHM_MODE_SELECT');
  } catch (_) {
    RHYTHM_ASSIST_SESSION_INVITE.pending = null;
    return rhythmAssistSessionInviteDone(onResult, {
      ok: false,
      reason: 'off'
    });
  }
  return {
    ok: true,
    reason: 'opening'
  };
};
const rhythmAssistSessionPeekInvite = () => {
  const p = RHYTHM_ASSIST_SESSION_INVITE.pending;
  if (p && Date.now() - p.at > RHYTHM_ASSIST_SESSION_INVITE_TTL_MS) {
    RHYTHM_ASSIST_SESSION_INVITE.pending = null;
    return null;
  }
  return p;
};
const rhythmAssistSessionTakeInvite = () => {
  const p = rhythmAssistSessionPeekInvite();
  RHYTHM_ASSIST_SESSION_INVITE.pending = null;
  return p;
};
const rhythmAssistSessionPeerGainText = (gained, level) => {
  const stage = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Number.isFinite(level) ? ASSISTANT_PEER_BOND_LEVELS.find(x => x.level === level) : null;
  const name = stage && typeof assistantPeerStageName === 'function' ? assistantPeerStageName(stage) : '';
  return `+${gained}${name ? `(Lv${level} ${name})` : ''}`;
};
function RhythmAssistSessionGrowth({
  assistantId,
  round,
  songId,
  diffId,
  durationMs,
  teamRank,
  score = 0,
  maxScore = 0,
  chartLevel = 0,
  humans = 1,
  onTickets = null,
  ownerRes = null
}) {
  const [shown, setShown] = React.useState(null);
  React.useEffect(() => {
    if (!assistantId || !round) return undefined;
    let alive = true;
    let outcome = null;
    const dayKey = rhythmBuddyDayKey(Date.now());
    RHYTHM_ASSIST_SESSION_STORE.update(st => {
      const before = rhythmAssistSessionMon(st, assistantId);
      const j = ownerRes && Array.isArray(ownerRes.j) ? ownerRes.j : null;
      const total = j ? j.reduce((a, b) => a + (Number(b) || 0), 0) : 0;
      const ownerDiff = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === (ownerRes && ownerRes.diffId));
      const cheer = rhythmAssistSessionEnabled() && ownerRes ? rhythmAssistSessionCheer(assistantId, {
        level: rhythmBuddyLevelInfo(before.exp).level,
        fc: Number(ownerRes.fc) > 0,
        marvRate: total > 0 ? (Number(j[0]) || 0) / total : 0,
        ratio: Number(ownerRes.score) / (ownerDiff && ownerDiff.maxScore || 1000000),
        cleared: ownerRes.cleared !== false && !ownerRes.quit,
        firstSong: !(before.songs && before.songs[songId]),
        diffId: ownerRes.diffId || diffId
      }) : null;
      const r = rhythmAssistSessionApplyLive(st, assistantId, {
        round,
        songId,
        diffId,
        durationMs,
        teamRank,
        dayKey,
        nowMs: Date.now(),
        score,
        maxScore,
        chartLevel,
        humans,
        expBonus: cheer ? cheer.exp : 0
      });
      if (!r.next) return null;
      outcome = {
        ...r,
        cheer
      };
      return r.next;
    }).then(() => {
      if (outcome && outcome.tickets > 0 && typeof onTickets === 'function') {
        try {
          onTickets(outcome.tickets);
        } catch (_) {}
      }
      if (outcome && outcome.cheer && outcome.cheer.points > 0 && typeof addRhythmEventPoints === 'function') {
        try {
          void addRhythmEventPoints(outcome.cheer.points);
        } catch (_) {}
      }
      if (outcome && outcome.levelUp > 0) {
        const after = rhythmBuddyLevelInfo((outcome.next.mons[assistantId] || {}).exp).level;
        rhythmAssistSessionQueueFx({
          assistantId,
          levelBefore: after - outcome.levelUp,
          levelAfter: after,
          tickets: outcome.tickets || 0
        });
      }
      if (outcome && typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.noteBuddyGrowth) {
        const likeUp = outcome.likeUp > 0 && rhythmAssistSessionTaste(assistantId, songId) !== 'like' ? outcome.likeUp : 0;
        if (outcome.levelUp > 0 || likeUp > 0) RHYTHM_MULTI.noteBuddyGrowth(rhythmAssistSessionKey(assistantId), {
          levelUp: outcome.levelUp,
          likeUp
        });
      }
      if (alive && outcome) setShown(outcome);
      if (outcome && rhythmAssistSessionEnabled()) {
        const called = rhythmAssistSessionCalledIds();
        const level = rhythmBuddyLevelInfo((outcome.next.mons[assistantId] || {}).exp).level;
        rhythmAssistSessionEmitLive({
          assistantId,
          partnerIds: called.filter(x => x !== assistantId),
          songId,
          round,
          gain: outcome.gain || 0,
          levelUp: outcome.levelUp || 0,
          level,
          likeUp: outcome.likeUp || 0,
          duo: rhythmAssistSessionDuosNow(called).some(d => d.a === assistantId || d.b === assistantId),
          at: Date.now()
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [assistantId, round]);
  if (!shown || !assistantId) return null;
  const level = rhythmBuddyLevelInfo((shown.next.mons[assistantId] || {}).exp).level;
  return (React.createElement("p", {
      "data-rhythm-assist-growth": true,
      className: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-pink-300/50 bg-pink-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-pink-100 [@media(orientation:portrait)_and_(min-height:700px)]:px-2.5 [@media(orientation:portrait)_and_(min-height:700px)]:py-1.5 [@media(orientation:portrait)_and_(min-height:700px)]:text-[12px] [[data-mh-view-rotation=true]_&]:px-2 [[data-mh-view-rotation=true]_&]:py-0.5 [[data-mh-view-rotation=true]_&]:text-[10px]"
    }, React.createElement("span", {
      className: "max-w-full truncate"
    }, "🎤 ", rhythmAssistSessionName(assistantId), "に"), React.createElement("span", {
      className: "text-pink-200"
    }, "経験値+", shown.gain), shown.levelUp > 0 && React.createElement("span", {
      "data-rhythm-assist-levelup": true,
      className: "rounded bg-amber-300 px-1 text-slate-950"
    }, "セッションLv.UP! Lv.", level), shown.likeUp > 0 && React.createElement("span", {
      className: "text-amber-200"
    }, "好み度+", shown.likeUp), shown.tickets > 0 && React.createElement("span", {
      "data-rhythm-assist-ticket": true,
      className: "text-lime-200"
    }, "セッション券+", shown.tickets), shown.cheer && React.createElement("span", {
      "data-rhythm-assist-cheer": true,
      className: "text-violet-200"
    }, shown.cheer.label))
  );
}
const rhythmAssistSessionPeerLevel = (a, b) => {
  if (typeof assistantPeerEnabled !== 'function' || !assistantPeerEnabled() || typeof ASSISTANT_PEER_STORE === 'undefined') return 0;
  return assistantPeerLevel(ASSISTANT_PEER_STORE.state, a, b);
};
const rhythmAssistSessionPeerSeen = (a, b) => {
  if (typeof ASSISTANT_PEER_STORE === 'undefined') return false;
  const st = ASSISTANT_PEER_STORE.state;
  return !!(st && Array.isArray(st.special) && st.special.includes(assistantPeerPairKey(a, b)));
};
const rhythmAssistSessionDuosNow = ids => rhythmAssistSessionDuos(ids, rhythmAssistSessionPeerLevel, rhythmAssistSessionPeerSeen);
const rhythmAssistSessionCalledIds = () => {
  const v = typeof RHYTHM_MULTI !== 'undefined' ? RHYTHM_MULTI.view() : null;
  return (v && v.myCpus ? v.myCpus : []).map(c => rhythmAssistSessionIdOf(c.masuId)).filter(Boolean);
};
const rhythmAssistSessionRewardBonusNow = () => {
  const ids = rhythmAssistSessionCalledIds();
  return rhythmAssistSessionRewardBonus(RHYTHM_ASSIST_SESSION_STORE.get(), ids) + rhythmAssistSessionDuoBonus(rhythmAssistSessionDuosNow(ids));
};
const rhythmAssistSessionPickPair = (duo, scene, used, rand = Math.random) => {
  const table = typeof RHYTHM_ASSIST_SESSION_PAIR_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_PAIR_LINES[duo.key] : null;
  const list = table && Array.isArray(table[scene]) ? table[scene] : [];
  const fresh = list.filter(rows => !used.has(rows));
  if (!fresh.length) return null;
  const rows = fresh[Math.floor(rand() * fresh.length)];
  used.add(rows);
  const callOf = (who, to) => typeof assistantPeerCall === 'function' ? assistantPeerCall(who, to) : rhythmAssistSessionName(to);
  return rows.map(([who, expr, text]) => [who, expr, rhythmAssistSessionSpeak(who, String(text).replace(/\{c\}/g, callOf(who, who === duo.a ? duo.b : duo.a)))]);
};
const RHYTHM_ASSIST_SESSION_BUBBLE_MS = 1600;
const RHYTHM_ASSIST_SESSION_COMBO_STEPS = Object.freeze([50, 100, 300]);
const RHYTHM_ASSIST_SESSION_LAST_MS = 10000;
const RHYTHM_ASSIST_SESSION_GATTAI_MS = 3600;
function RhythmAssistSessionPlayFace({
  songId
}) {
  const state = useRhythmAssistSessionState();
  const boxRef = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  const [say, setSay] = React.useState(null);
  const [glow, setGlow] = React.useState(false);
  const [gattai, setGattai] = React.useState(null);
  const [ended, setEnded] = React.useState(false);
  const ids = rhythmAssistSessionCalledIds().slice(0, 4);
  const idsKey = ids.join(',');
  React.useEffect(() => {
    if (!ids.length) return undefined;
    const said = new Set();
    const usedPair = new Set();
    const duos = rhythmAssistSessionDuosNow(ids);
    const song = typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS.find(x => x && x.songId === songId) : null;
    const endMs = song ? Number(song.playDurationMs) || 0 : 0;
    let lastCombo = 0;
    let missRow = 0;
    let lastMiss = 0;
    let inClimax = false;
    let hideAt = 0;
    let turn = 0;
    let duoTalks = 0;
    let gattaiDone = false;
    let gattaiUntil = 0;
    const queue = [];
    const showNext = () => {
      const next = queue.shift();
      if (!next) {
        setSay(null);
        hideAt = 0;
        return;
      }
      setSay(next);
      hideAt = Date.now() + RHYTHM_ASSIST_SESSION_BUBBLE_MS;
    };
    const enqueue = rows => {
      if (queue.length || hideAt) return false;
      rows.forEach(([aid, expr, text]) => queue.push({
        aid,
        expr,
        text
      }));
      showNext();
      return true;
    };
    const speakDuo = scene => {
      if (queue.length || hideAt) return false;
      for (const d of duos) {
        const rows = rhythmAssistSessionPickPair(d, scene, usedPair);
        if (rows && enqueue(rows)) return true;
      }
      return false;
    };
    const mode = RHYTHM_ASSIST_SESSION_STORE.get().talk;
    const speak = kind => {
      if (queue.length || hideAt || mode === 'off') return;
      if (mode === 'few' && !RHYTHM_ASSIST_SESSION_FEW_KINDS.includes(kind)) return;
      if ((kind === 'combo' || kind === 'climax') && duos.length && duoTalks < RHYTHM_ASSIST_SESSION_DUO_TALK_MAX && speakDuo('play')) {
        duoTalks += 1;
        return;
      }
      const order = ids.slice(turn).concat(ids.slice(0, turn));
      for (const aid of order) {
        const key = `${aid}:${kind}`;
        if (said.has(key)) continue;
        const hit = rhythmAssistSessionPickLine(aid, kind);
        if (!hit) continue;
        said.add(key);
        turn = (ids.indexOf(aid) + 1) % ids.length;
        enqueue([[aid, hit[0], hit[1]]]);
        return;
      }
    };
    const place = () => {
      const box = boxRef.current;
      const hud = document.querySelector('[data-rhythm-hud]');
      if (!box || !hud || !box.offsetParent) return;
      const at = node => {
        let top = 0;
        let left = 0;
        let el = node;
        while (el && el !== box.offsetParent) {
          top += el.offsetTop;
          left += el.offsetLeft;
          el = el.offsetParent;
        }
        return el === box.offsetParent ? {
          top,
          left
        } : null;
      };
      const hudAt = at(hud);
      if (!hudAt) return;
      let bottom = hudAt.top;
      document.querySelectorAll('[data-rhythm-hud] *, [data-rhythm-song-clock] *').forEach(el => {
        if (el.children.length || !el.offsetHeight) return;
        const p = at(el);
        if (!p || p.left - hudAt.left > 150) return;
        bottom = Math.max(bottom, p.top + el.offsetHeight);
      });
      const next = {
        top: Math.round(bottom + 6),
        left: Math.round(hudAt.left + 8)
      };
      setPos(q => q && q.top === next.top && q.left === next.left ? q : next);
    };
    const tick = () => {
      const done = !!document.querySelector('[data-rhythm-result]');
      setEnded(e => e === done ? e : done);
      if (done) return;
      place();
      const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
      const h = watch && watch.hud ? watch.hud.get() : null;
      if (hideAt && Date.now() >= hideAt) showNext();
      if (gattaiUntil && Date.now() >= gattaiUntil) {
        gattaiUntil = 0;
        setGattai(null);
      }
      if (h) {
        const combo = Number(h.combo) || 0;
        const miss = h.counts ? Number(h.counts.MISS) || 0 : 0;
        if (RHYTHM_ASSIST_SESSION_COMBO_STEPS.some(n => lastCombo < n && combo >= n)) speak('combo');
        if (miss > lastMiss) {
          missRow = combo === 0 ? missRow + (miss - lastMiss) : 0;
          if (missRow >= 3) {
            speak('miss');
            missRow = 0;
          }
        }
        if (combo > 0) missRow = 0;
        lastCombo = combo;
        lastMiss = miss;
        const now = rhythmAssistSessionInClimax(songId || watch.songId, watch.timeMs);
        if (now && !inClimax) {
          const g = !gattaiDone ? duos.find(d => d.gattai) : null;
          if (g) {
            gattaiDone = true;
            gattaiUntil = Date.now() + RHYTHM_ASSIST_SESSION_GATTAI_MS;
            setGattai({
              a: g.a,
              b: g.b
            });
            const rows = mode === 'off' ? null : rhythmAssistSessionPickPair(g, 'gattai', usedPair);
            if (rows) {
              queue.length = 0;
              hideAt = 0;
              enqueue(rows);
            }
          } else speak('climax');
        }
        if (now !== inClimax) {
          inClimax = now;
          setGlow(now);
        }
        if (endMs > RHYTHM_ASSIST_SESSION_LAST_MS && Number(watch.timeMs) >= endMs - RHYTHM_ASSIST_SESSION_LAST_MS && Number(watch.timeMs) < endMs) speak('last');
      }
    };
    const t = setInterval(tick, 200);
    tick();
    return () => clearInterval(t);
  }, [idsKey, songId]);
  if (!ids.length || ended) return null;
  const whoA = gattai ? rhythmAssistSessionWho(gattai.a) : null;
  const whoB = gattai ? rhythmAssistSessionWho(gattai.b) : null;
  return React.createElement(React.Fragment, null, whoA && whoB && ['left', 'right'].map(side => React.createElement("div", {
    key: side,
    "data-rhythm-assist-gattai-light": side,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-y-0 z-[59] w-3",
    style: {
      [side]: 0,
      background: `linear-gradient(180deg, ${whoA.accent || '#f472b6'}, ${whoB.accent || '#38bdf8'}, ${whoA.accent || '#f472b6'})`,
      opacity: 0.75,
      boxShadow: `0 0 18px 6px ${side === 'left' ? whoA.accent || '#f472b6' : whoB.accent || '#38bdf8'}`
    }
  })), React.createElement("div", {
    ref: boxRef,
    "data-rhythm-assist-play": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute z-[60] flex w-[140px] flex-col gap-1",
    style: pos ? {
      top: pos.top,
      left: pos.left
    } : {
      visibility: 'hidden',
      top: 0,
      left: 0
    }
  }, ids.map(aid => {
    const who = rhythmAssistSessionWho(aid);
    if (!who) return null;
    if (gattai && aid === gattai.b) return null;
    const partner = gattai && aid === gattai.a ? whoB : null;
    const lit = glow && rhythmAssistSessionLevel(state, aid) >= RHYTHM_ASSIST_SESSION_GLOW_LEVEL || !!partner;
    const talker = say && (say.aid === aid || partner && say.aid === gattai.b) ? say : null;
    const face = (w, expr) => React.createElement("img", {
      src: assistantFaceSrc(w, expr || null),
      alt: "",
      draggable: false,
      className: "h-full w-full object-cover"
    });
    return React.createElement("div", {
      key: aid,
      "data-rhythm-assist-play-face": aid,
      "data-glow": lit ? '1' : undefined,
      "data-gattai": partner ? '1' : undefined,
      className: partner ? 'flex flex-col items-start gap-1' : 'flex items-start gap-1.5'
    }, React.createElement("span", {
      className: `relative block h-10 shrink-0 ${partner ? 'w-[64px]' : 'w-10'}`
    }, partner && React.createElement("span", {
      "data-rhythm-assist-gattai-partner": true,
      className: "absolute left-6 top-0 block h-10 w-10 overflow-hidden rounded-full border-2 bg-slate-800",
      style: {
        borderColor: partner.accent || '#38bdf8',
        boxShadow: `0 0 14px 4px ${partner.accent || '#38bdf8'}`
      }
    }, face(partner, say && say.aid === gattai.b ? say.expr : 'excited')), React.createElement("span", {
      className: "relative z-10 block h-10 w-10 overflow-hidden rounded-full border-2 bg-slate-800 transition-shadow duration-300",
      style: {
        borderColor: who.accent || '#f472b6',
        boxShadow: lit ? `0 0 14px 4px ${who.accent || '#f472b6'}` : 'none'
      }
    }, face(who, talker && talker.aid === aid ? talker.expr : partner ? 'excited' : null))), talker && React.createElement("span", {
      "data-rhythm-assist-play-bubble": true,
      className: "block min-w-0 rounded-xl bg-white px-1.5 py-0.5 text-[9.5px] font-black leading-snug text-slate-900",
      style: JA_WRAP_STYLE
    }, partner && React.createElement("b", {
      className: "mr-0.5",
      style: {
        color: (rhythmAssistSessionWho(talker.aid) || {}).accent || '#db2777'
      }
    }, rhythmAssistSessionName(talker.aid), ":"), jaWrap(talker.text)));
  })));
}
const RHYTHM_ASSIST_SESSION_PEER_DONE = new Set();
function RhythmAssistSessionDuoResult({
  ids = [],
  round
}) {
  const [shown, setShown] = React.useState([]);
  const key = `${round}:${ids.join(',')}`;
  React.useEffect(() => {
    if (!round || ids.length < 2) return undefined;
    let alive = true;
    const duos = rhythmAssistSessionDuosNow(ids);
    const used = new Set();
    const lines = duos.filter(d => d.result).map(d => ({
      d,
      rows: rhythmAssistSessionPickPair(d, 'result', used)
    })).filter(x => x.rows);
    (async () => {
      const gains = {};
      for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) {
        const pk = `${round}:${rhythmAssistSessionPairKey(ids[i], ids[j])}`;
        if (RHYTHM_ASSIST_SESSION_PEER_DONE.has(pk) || typeof assistantPeerGain !== 'function') continue;
        RHYTHM_ASSIST_SESSION_PEER_DONE.add(pk);
        try {
          const r = await assistantPeerGain(ids[i], ids[j], 'session');
          if (r && r.gained > 0) gains[rhythmAssistSessionPairKey(ids[i], ids[j])] = {
            gained: r.gained,
            level: r.levelAfter
          };
        } catch (_) {}
      }
      if (!alive) return;
      const out = lines.map(({
        d,
        rows
      }) => ({
        key: d.key,
        d,
        rows,
        gained: gains[d.key] ? gains[d.key].gained : 0,
        level: gains[d.key] ? gains[d.key].level : 0
      }));
      Object.keys(gains).filter(k => !out.some(x => x.key === k)).forEach(k => {
        const [a, b] = k.split('-');
        out.push({
          key: k,
          d: {
            a,
            b
          },
          rows: null,
          gained: gains[k].gained,
          level: gains[k].level
        });
      });
      setShown(out);
    })();
    return () => {
      alive = false;
    };
  }, [key]);
  if (!shown.length) return null;
  const withLines = shown.filter(x => x.rows);
  const onlyGain = shown.filter(x => !x.rows && x.gained > 0);
  return React.createElement(React.Fragment, null, withLines.map(({
    key: k,
    d,
    rows,
    gained,
    level
  }) => React.createElement("p", {
    key: k,
    "data-rhythm-assist-duo-result": k,
    className: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-violet-300/50 bg-violet-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-violet-100 landscape:col-span-2 [[data-mh-view-rotation=true]_&]:col-span-2"
  }, React.createElement("span", {
    className: "shrink-0"
  }, "🎤 ", rhythmAssistSessionName(d.a), "・", rhythmAssistSessionName(d.b)), rows.map(([who,, text], i) => React.createElement("span", {
    key: i,
    className: "min-w-0"
  }, rhythmAssistSessionName(who), "「", text, "」")), gained > 0 && React.createElement("span", {
    "data-rhythm-assist-peer-gain": true,
    className: "text-amber-200"
  }, "友情Lv ", rhythmAssistSessionPeerGainText(gained, level)))), onlyGain.length > 0 && React.createElement("p", {
    "data-rhythm-assist-peer-gains": true,
    className: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-violet-300/40 bg-violet-950/50 px-2 py-0.5 text-[10px] font-black leading-tight text-violet-100 landscape:col-span-2 [[data-mh-view-rotation=true]_&]:col-span-2"
  }, React.createElement("span", {
    className: "shrink-0"
  }, "🎤 友情Lv"), onlyGain.map(({
    key: k,
    d,
    gained,
    level
  }) => React.createElement("span", {
    key: k,
    "data-rhythm-assist-peer-gain": true,
    className: "whitespace-nowrap text-amber-200"
  }, rhythmAssistSessionName(d.a), "・", rhythmAssistSessionName(d.b), " +", gained, Number(level) > 0 ? `(Lv${level})` : ''))));
}
const rhythmAssistSessionCardStyle = (m, isMvp = false) => {
  const who = m && m.cpu && m.as ? rhythmAssistSessionWho(m.as) : null;
  if (!who || isMvp) return undefined;
  const lv = Number(m.level) || 0;
  if (lv < RHYTHM_ASSIST_SESSION_FRAME_LEVEL) return undefined;
  return {
    borderColor: who.accent || '#f472b6',
    borderWidth: 2,
    boxShadow: `inset 0 0 12px ${who.accent || '#f472b6'}55`
  };
};
function RhythmAssistSessionCardBack({
  m
}) {
  const who = m && m.cpu && m.as ? rhythmAssistSessionWho(m.as) : null;
  if (!who || (Number(m.level) || 0) < RHYTHM_ASSIST_SESSION_BACK_LEVEL) return null;
  return React.createElement("b", {
    "data-rhythm-assist-card-back": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-x-0 bottom-1 z-0 select-none truncate text-center text-[15px] font-black italic tracking-widest opacity-25",
    style: {
      color: who.accent || '#f472b6'
    }
  }, who.name);
}
function RhythmAssistSessionProfileBadges() {
  const state = useRhythmAssistSessionState();
  if (!rhythmAssistSessionEnabled()) return null;
  const list = rhythmAssistSessionBadges(state);
  if (!list.length) return null;
  const master = list.some(x => x.master);
  return React.createElement("section", {
    "data-profile-assist-session": true,
    className: "mb-4 rounded-2xl border border-pink-300/40 bg-pink-950/40 p-2.5"
  }, React.createElement("b", {
    className: "mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-pink-100"
  }, "🎤 助手とのセッション", master && React.createElement("span", {
    "data-profile-assist-master": true,
    className: "rounded-full bg-gradient-to-r from-amber-300 to-pink-300 px-2 py-0.5 text-[10px] font-black text-slate-950"
  }, "称号 セッションマスター")), React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, list.map(x => {
    const who = rhythmAssistSessionWho(x.assistantId);
    return React.createElement("span", {
      key: x.assistantId,
      "data-profile-assist-badge": x.assistantId,
      className: "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-black text-white",
      style: {
        borderColor: who && who.accent || '#f472b6'
      }
    }, who && React.createElement("span", {
      className: "block h-5 w-5 overflow-hidden rounded-full"
    }, React.createElement("img", {
      src: assistantFaceSrc(who, x.master ? 'excited' : 'happy'),
      alt: "",
      className: "h-full w-full object-cover",
      draggable: false
    })), rhythmAssistSessionName(x.assistantId), "とセッション Lv.", x.master ? RHYTHM_ASSIST_SESSION_MASTER_LEVEL : RHYTHM_ASSIST_SESSION_BADGE_LEVEL);
  })));
}
const RHYTHM_ASSIST_SESSION_SEEN_KEY = 'mh_rhythm_assistant_session_seen_v1';
const RHYTHM_ASSIST_SESSION_GUIDE_LINES = Object.freeze({
  mua: 'あたしたち助手も、ここから呼べるようになったよ！{name}、一緒に演奏しよ♪',
  kiki: '{name}、私たち助手も、ここから呼べるようになりました♪ 一緒に演奏しまつ',
  momosuke: 'ももたち助手も呼べるようになったよ！！{name}、ステージ一緒に立と♡',
  dra: 'おでたち助手も、ここから呼べるようになったんだ。{name}、一緒に叩こうな',
  atsu: 'てか、俺たち助手もここから呼べるようになったぞ！{name}、1曲いくか笑',
  kyuko: 'ほい！俺たち助手も、ここから呼べるようになったよぉ。{name}、一緒にやろぉ',
  sorashido: 'うぉぉぉ！ 自分たち助手も呼べるようになりました！ {name}、一緒に演奏しましょう笑',
  erubin: '俺たち助手も、ここから呼べるようになったんだ。{name}、よかったら一緒にね'
});
function RhythmAssistSessionGuide({
  assistantId = ''
}) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    if (!rhythmAssistSessionEnabled()) return undefined;
    let alive = true;
    (async () => {
      try {
        const seen = await storeGet(RHYTHM_ASSIST_SESSION_SEEN_KEY, false);
        if (alive && seen !== true) setShow(true);
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const id = RHYTHM_ASSIST_SESSION_GUIDE_LINES[assistantId] ? assistantId : 'mua';
  const who = rhythmAssistSessionWho(id);
  if (!show || !who) return null;
  const close = () => {
    setShow(false);
    void storeSet(RHYTHM_ASSIST_SESSION_SEEN_KEY, true).catch(() => {});
  };
  return React.createElement("div", {
    "data-rhythm-assist-guide": true,
    className: "mb-2 flex shrink-0 items-start gap-2 rounded-2xl border border-pink-300/50 bg-pink-950/60 p-2"
  }, React.createElement(AssistantFace, {
    who: who,
    size: 40,
    accent: who.accent,
    expression: "happy"
  }), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11px] font-bold leading-snug text-pink-50",
    style: JA_WRAP_STYLE
  }, jaWrap(rhythmAssistSessionSpeak(id, RHYTHM_ASSIST_SESSION_GUIDE_LINES[id]))), React.createElement("button", {
    type: "button",
    "data-rhythm-assist-guide-close": true,
    "aria-label": "閉じる",
    onClick: close,
    className: "min-h-[36px] shrink-0 rounded-lg bg-slate-800 px-2 text-[11px] font-black"
  }, "分かった"));
}
const RAID_JACK_DEBUG_NOW_CHOICES = Object.freeze([{
  id: 'real',
  label: 'いま(本物)'
}, {
  id: 'before',
  label: '開始の1分前',
  at: () => Date.parse(RAID_JACK_EVENT.startAt) - 60000
}, {
  id: 'open',
  label: '開始の1分後',
  at: () => Date.parse(RAID_JACK_EVENT.startAt) + 60000
}, {
  id: 'after',
  label: '終了の1分後',
  at: () => Date.parse(RAID_JACK_EVENT.endAt) + 60000
}]);
const RaidJackDebugScreen = ({
  onBack,
  onStartBattle,
  raidForce = false,
  onToggleRaidForce,
  realRules = false,
  onToggleRealRules,
  onOpenRaid,
  onGoHome,
  onPreviewDamageFx,
  onPreviewRhythmResult,
  onOpenRaidXmas,
  onPreviewRaidXmasResult
}) => {
  const [nowChoice, setNowChoice] = useState('real');
  const [state, setState] = useState(() => raidJackDefaultState());
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [totals, setTotals] = useState(undefined);
  const [ranking, setRanking] = useState(undefined);
  const [testDamage, setTestDamage] = useState(1000);
  const [testKind, setTestKind] = useState('a');
  const [testTier, setTestTier] = useState(1);
  const [fightKind, setFightKind] = useState('a');
  const [fightTier, setFightTier] = useState(1);
  const say = text => setLog(prev => [`${new Date().toLocaleTimeString('ja-JP')} ${text}`, ...prev].slice(0, 12));
  useEffect(() => {
    let alive = true;
    raidJackLoadState().then(loaded => {
      if (alive) setState(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);
  const choice = RAID_JACK_DEBUG_NOW_CHOICES.find(c => c.id === nowChoice) || RAID_JACK_DEBUG_NOW_CHOICES[0];
  const nowMs = choice.at ? choice.at() : Date.now();
  const windowLabel = {
    before: '開始前',
    open: '開催中',
    after: '終了後'
  }[raidJackWindowAt(nowMs)];
  const save = async next => {
    const ok = await raidJackSaveState(next);
    setState(raidJackNormalizeState(next));
    say(ok ? '端末の記録を保存しました' : '保存できませんでした');
  };
  const withBusy = async fn => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const sendTest = () => withBusy(async () => {
    const breederId = await ensureBreederId();
    if (!breederId) {
      say('ブリーダーIDが作れず、送れません');
      return;
    }
    const hit = {
      hitId: raidJackMakeHitId(),
      kind: testKind,
      tier: testTier,
      damage: Math.max(0, Math.floor(Number(testDamage) || 0)),
      defeated: false
    };
    const {
      state: next,
      outcome
    } = await raidJackSubmitHit(state, hit, breederId, RAID_JACK_DEBUG_EVENT_ID);
    await raidJackSaveState(next);
    setState(next);
    say(`テスト送信(${testKind.toUpperCase()}${testTier}・${hit.damage}): ${{
      sent: '送れました',
      notready: '準備中(SQL未適用)',
      invalid: '形が違うので送りません',
      error: '通信できず再送待ちへ'
    }[outcome] || outcome}`);
  });
  const flush = () => withBusy(async () => {
    const breederId = await ensureBreederId();
    const next = await raidJackFlushPending(state, breederId, RAID_JACK_DEBUG_EVENT_ID);
    await raidJackSaveState(next);
    setState(next);
    say(`再送待ちを送り直しました(残り ${next.pending.length} 件)`);
  });
  const fetchAll = () => withBusy(async () => {
    const t = await sbFetchRaidJackTierTotals(RAID_JACK_DEBUG_EVENT_ID);
    setTotals(t);
    const r = await sbFetchRaidJackBRanking(100, RAID_JACK_DEBUG_EVENT_ID);
    setRanking(r);
    say(t === null ? '取得できません(準備中か通信エラー)' : '段階ごとの合計とBの上位を取得しました');
  });
  const cell = 'border border-white/10 px-1.5 py-1 text-[10px]';
  const tierTable = (label, tiers) => React.createElement("div", {
    className: "overflow-x-auto"
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-cyan-200"
  }, label), React.createElement("table", {
    className: "w-full border-collapse text-slate-100"
  }, React.createElement("thead", null, React.createElement("tr", {
    className: "bg-white/10"
  }, React.createElement("th", {
    className: cell
  }, "段階"), React.createElement("th", {
    className: cell
  }, "名前"), React.createElement("th", {
    className: cell
  }, "倍率"), React.createElement("th", {
    className: cell
  }, "ライフ"), React.createElement("th", {
    className: cell
  }, "技"), totals ? React.createElement("th", {
    className: cell
  }, "削った量") : null)), React.createElement("tbody", null, tiers.map((t, i) => React.createElement("tr", {
    key: t.id
  }, React.createElement("td", {
    className: cell
  }, i + 1), React.createElement("td", {
    className: cell
  }, t.name), React.createElement("td", {
    className: cell
  }, t.power), React.createElement("td", {
    className: `${cell} text-right`
  }, t.hp.toLocaleString()), React.createElement("td", {
    className: cell
  }, t.actionCount, "本"), totals ? React.createElement("td", {
    className: `${cell} text-right`
  }, ((totals[t.id[0]] || {})[i + 1]?.total || 0).toLocaleString()) : null)))));
  const btn = 'min-h-[44px] rounded-xl border px-2 text-center text-[11px] font-black leading-tight active:scale-95 disabled:opacity-40';
  return React.createElement("div", {
    className: `${SCREEN_SHELL_CLASS} overflow-y-auto`,
    "data-raid-jack-debug": true
  }, React.createElement(DebugScreenHead, {
    title: "ジャック確認",
    note: "イベント・レイドボス「ジャック」の確認。サーバーへのテスト送信は別のイベントID(raid_jack_debug)で、本番の集計に入りません",
    saves: true,
    onBack: onBack
  }), React.createElement("div", {
    className: "space-y-3 pb-8"
  }, React.createElement("section", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 font-black text-amber-200"
  }, "① 公開フラグと期間"), React.createElement("div", null, "公開フラグ(RAID_JACK_PUBLIC_RELEASE): ", React.createElement("b", null, RELEASE_FLAGS.raidJack === true ? 'true(公開中)' : 'false(公開前)')), React.createElement("div", {
    className: "mt-1"
  }, "期間: ", RAID_JACK_EVENT.startAt.replace('T', ' ').slice(0, 16), " 〜 ", RAID_JACK_EVENT.endAt.replace('T', ' ').slice(0, 16), "(仮)"), React.createElement("div", {
    className: "mt-2 flex flex-wrap gap-1.5"
  }, RAID_JACK_DEBUG_NOW_CHOICES.map(c => React.createElement("button", {
    key: c.id,
    onClick: () => setNowChoice(c.id),
    className: `${btn} ${nowChoice === c.id ? 'border-amber-300 bg-amber-900/50 text-amber-50' : 'border-white/20 bg-white/5 text-slate-200'}`
  }, c.label))), React.createElement("div", {
    className: "mt-2"
  }, "この時刻の判定: ", React.createElement("b", {
    className: "text-amber-200"
  }, windowLabel), "(日付キー ", raidJackDayKey(nowMs), ")")), React.createElement("section", {
    className: "space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-amber-200"
  }, "② 段階の定義(ライフ = 35,000×倍率×10)"), tierTable('A: ベースモン協力戦(共有HP)', RAID_JACK_A_TIERS), tierTable('B: マスモンの累計ダメージ(ランキングは共有)', RAID_JACK_B_TIERS), React.createElement("div", {
    className: "text-[10px] text-slate-300"
  }, "技名: ", Object.entries(RAID_JACK_SKILL_NAMES).map(([k, v]) => `${k}=${v}`).join(' / '))), React.createElement("section", {
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/20 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 font-black text-rose-200"
  }, "③ 端末の記録(mh_raid_jack_v1)★保存します"), React.createElement("div", null, "今日の残り回数: A ", raidJackRemaining(state.a, nowMs), " / B ", raidJackRemaining(state.b, nowMs), "(無料", RAID_JACK_FREE_PER_DAY, "回+買い足し)"), React.createElement("div", null, "倒した段階: A [", state.a.defeated.join(','), "] / B [", state.b.defeated.join(','), "]・開いている段階: A ", raidJackUnlockedCount('a', state.a.defeated), " / B ", raidJackUnlockedCount('b', state.b.defeated)), React.createElement("div", null, "Bの自分用の累計: ", state.b.total.toLocaleString(), "・再送待ち: ", state.pending.length, "件・受け取り済み報酬: ", state.claimed.length, "件"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    className: `${btn} border-rose-400/60 bg-rose-950/40`,
    onClick: () => save(raidJackDefaultState())
  }, "記録を初期化"), React.createElement("button", {
    className: `${btn} border-rose-400/60 bg-rose-950/40`,
    onClick: () => save({
      ...state,
      a: {
        ...state.a,
        day: raidJackDayKey(nowMs),
        used: RAID_JACK_FREE_PER_DAY
      },
      b: {
        ...state.b,
        day: raidJackDayKey(nowMs),
        used: RAID_JACK_FREE_PER_DAY
      }
    })
  }, "今日の無料回数を使い切る"), React.createElement("button", {
    className: `${btn} border-rose-400/60 bg-rose-950/40`,
    onClick: () => save({
      ...state,
      a: {
        ...state.a,
        defeated: []
      },
      b: {
        ...state.b,
        defeated: []
      }
    })
  }, "倒した段階をリセット"), React.createElement("button", {
    className: `${btn} border-rose-400/60 bg-rose-950/40`,
    onClick: () => save({
      ...state,
      b: {
        ...state.b,
        defeated: RAID_JACK_B_TIERS.slice(0, 4).map(t => t.id)
      },
      a: {
        ...state.a,
        defeated: RAID_JACK_A_TIERS.slice(0, 4).map(t => t.id)
      }
    })
  }, "手前4段階を倒した状態にする"))), React.createElement("section", {
    className: "rounded-2xl border border-cyan-400/40 bg-cyan-950/20 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 font-black text-cyan-200"
  }, "④ サーバー(別のイベントID raid_jack_debug)"), React.createElement("div", {
    className: "flex flex-wrap items-center gap-1.5"
  }, React.createElement("select", {
    value: testKind,
    onChange: e => setTestKind(e.target.value),
    className: "rounded border border-white/20 bg-slate-900 px-1 py-2 text-[11px]"
  }, React.createElement("option", {
    value: "a"
  }, "A(協力)"), React.createElement("option", {
    value: "b"
  }, "B(累計)")), React.createElement("select", {
    value: testTier,
    onChange: e => setTestTier(Number(e.target.value)),
    className: "rounded border border-white/20 bg-slate-900 px-1 py-2 text-[11px]"
  }, [1, 2, 3, 4, 5].map(n => React.createElement("option", {
    key: n,
    value: n
  }, "段階", n))), React.createElement("input", {
    type: "number",
    min: "0",
    max: "100000000",
    value: testDamage,
    onChange: e => setTestDamage(e.target.value),
    className: "w-28 rounded border border-white/20 bg-slate-900 px-1 py-2 text-[11px]"
  })), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-1.5"
  }, React.createElement("button", {
    disabled: busy,
    className: `${btn} border-cyan-400/60 bg-cyan-950/40`,
    onClick: sendTest
  }, "テスト送信"), React.createElement("button", {
    disabled: busy,
    className: `${btn} border-cyan-400/60 bg-cyan-950/40`,
    onClick: flush
  }, "再送待ちを送る"), React.createElement("button", {
    disabled: busy,
    className: `${btn} border-cyan-400/60 bg-cyan-950/40`,
    onClick: fetchAll
  }, "合計と上位を取得")), totals === null && React.createElement("div", {
    className: "mt-2 text-amber-200"
  }, "準備中(docs/sql/raid/ のSQLが未適用か、通信できません)"), Array.isArray(ranking) && React.createElement("div", {
    className: "mt-2"
  }, "Bの上位(デバッグ分): ", ranking.length === 0 ? 'まだありません' : ranking.slice(0, 10).map((r, i) => `${i + 1}位 ${r.breederId.slice(0, 6)}… ${r.total.toLocaleString()}`).join(' / '))), React.createElement("section", {
    className: "rounded-2xl border border-orange-400/40 bg-orange-950/20 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 font-black text-orange-200"
  }, "⑦ HOMEのジャックとレイド画面(公開フラグ・期間を待たずに)"), React.createElement("div", {
    className: "text-[10px] text-slate-300"
  }, "強制表示を入れると、HOMEの真ん中にジャックが出ます。レイド画面・編成・追加購入・戦闘が、別のイベントID(raid_jack_debug)の記録で動きます。追加購入でビートPは減りません。初めは何度でも挑め、全段階を選べます(本番どおりの回数・解放で見たいときは下のボタン)。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    "data-raid-force-toggle": true,
    className: `${btn} ${raidForce ? 'border-amber-300 bg-amber-900/50 text-amber-50' : 'border-orange-400/60 bg-orange-950/40'}`,
    onClick: () => onToggleRaidForce && onToggleRaidForce()
  }, "HOMEに出す: ", raidForce ? 'ON' : 'OFF'), React.createElement("button", {
    "data-raid-real-rules-toggle": true,
    className: `${btn} col-span-2 ${realRules ? 'border-amber-300 bg-amber-900/50 text-amber-50' : 'border-orange-400/60 bg-orange-950/40'}`,
    onClick: () => onToggleRealRules && onToggleRealRules()
  }, "本番どおりの回数・解放で確認: ", realRules ? 'ON' : 'OFF', "(OFFは何度でも・全段階)"), React.createElement("button", {
    "data-raid-open": true,
    className: `${btn} border-orange-400/60 bg-orange-950/40`,
    onClick: () => onOpenRaid && onOpenRaid()
  }, "レイド画面を開く"), React.createElement("button", {
    "data-raid-xmas-open": true,
    className: `${btn} border-emerald-400/60 bg-emerald-950/40`,
    onClick: () => onOpenRaidXmas && onOpenRaidXmas()
  }, "🎅 クリスマスのレイド画面を開く"), React.createElement("button", {
    "data-raid-xmas-card-result": true,
    className: `${btn} border-emerald-400/60 bg-emerald-950/40`,
    onClick: () => onPreviewRaidXmasResult && onPreviewRaidXmasResult('card')
  }, "🎅 結果画面(バトルカード)"), React.createElement("button", {
    "data-raid-go-home": true,
    className: `${btn} col-span-2 border-orange-400/60 bg-orange-950/40`,
    onClick: () => onGoHome && onGoHome()
  }, "HOMEを見る(ジャックが出ているか確認)"), React.createElement("button", {
    "data-raid-damage-fx-hit": true,
    className: `${btn} border-fuchsia-400/60 bg-fuchsia-950/40`,
    onClick: () => onPreviewDamageFx && onPreviewDamageFx('hit')
  }, "ダメージ演出(ヒット)"), React.createElement("button", {
    "data-raid-damage-fx-down": true,
    className: `${btn} border-fuchsia-400/60 bg-fuchsia-950/40`,
    onClick: () => onPreviewDamageFx && onPreviewDamageFx('down')
  }, "ダメージ演出(撃破)"), React.createElement("button", {
    "data-raid-damage-fx-none": true,
    className: `${btn} col-span-2 border-fuchsia-400/60 bg-fuchsia-950/40`,
    onClick: () => onPreviewDamageFx && onPreviewDamageFx('none')
  }, "ダメージ演出(ダメージなし・アシスト)"), React.createElement("button", {
    "data-raid-rhythm-result-hit": true,
    className: `${btn} border-sky-400/60 bg-sky-950/40`,
    onClick: () => onPreviewRhythmResult && onPreviewRhythmResult('hit')
  }, "結果画面(モンヒロビート)"), React.createElement("button", {
    "data-raid-rhythm-result-pumpkin": true,
    className: `${btn} border-sky-400/60 bg-sky-950/40`,
    onClick: () => onPreviewRhythmResult && onPreviewRhythmResult('pumpkin')
  }, "結果画面(ぱんぷきん)"))), React.createElement("section", {
    className: "rounded-2xl border border-orange-400/40 bg-orange-950/20 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 font-black text-orange-200"
  }, "⑥ ジャックと戦う(回数は使わない・別のイベントIDで送る)"), React.createElement("div", {
    className: "flex flex-wrap items-center gap-1.5"
  }, React.createElement("select", {
    "data-raid-fight-kind": true,
    value: fightKind,
    onChange: e => setFightKind(e.target.value),
    className: "rounded border border-white/20 bg-slate-900 px-1 py-2 text-[11px]"
  }, React.createElement("option", {
    value: "a"
  }, "A(ベースモン・協力戦)"), React.createElement("option", {
    value: "b"
  }, "B(マスモン・累計ダメージ)")), React.createElement("select", {
    "data-raid-fight-tier": true,
    value: fightTier,
    onChange: e => setFightTier(Number(e.target.value)),
    className: "rounded border border-white/20 bg-slate-900 px-1 py-2 text-[11px]"
  }, raidJackTiers(fightKind).map((t, i) => React.createElement("option", {
    key: t.id,
    value: i + 1
  }, i + 1, ": ", t.name)), fightKind === 'a' && React.createElement("option", {
    value: RAID_JACK_A_TIERS.length + 1
  }, RAID_JACK_A_TIERS.length + 1, ": ", RAID_JACK_PUMPKIN.name, "(大王を倒したあと)"))), React.createElement("div", {
    className: "mt-1 text-[10px] text-slate-300"
  }, (() => {
    const pk = fightKind === 'a' && fightTier === RAID_JACK_A_TIERS.length + 1;
    const t = pk ? RAID_JACK_PUMPKIN : raidJackTierAt(fightKind, fightTier - 1);
    return `${t.name}${pk ? '(共有ライフは無限・毎回ぜんかいから)' : ''}: ライフ ${t.hp.toLocaleString()} / 攻撃 ${t.atk.toLocaleString()} / 技 ${t.actionCount}本 / ${RAID_JACK_TURNS}ターン${fightKind === 'a' ? '(3・5・8・11ターン目に固有技が2段階、3・5ターン目にアシカが1段階成長)' : '(成長なし・アシカは最大Lv)'}`;
  })()), React.createElement("button", {
    "data-raid-fight-start": true,
    className: `${btn} mt-2 w-full border-orange-400/60 bg-orange-950/40`,
    onClick: () => {
      const pk = fightKind === 'a' && fightTier === RAID_JACK_A_TIERS.length + 1;
      if (onStartBattle && (pk ? onStartBattle('a', RAID_JACK_A_TIERS.length - 1, {
        pumpkin: true
      }) : onStartBattle(fightKind, fightTier - 1)) === false) say('編成できるモンスターがいません');
    }
  }, "この条件でジャックと戦う"), fightKind === 'a' && React.createElement("button", {
    "data-raid-xmas-fight-start": true,
    className: `${btn} mt-1 w-full border-rose-400/60 bg-rose-950/40`,
    onClick: () => {
      const pk = fightTier === RAID_XMAS_A_TIERS.length + 1;
      if (onStartBattle) onStartBattle('a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {
        ev: 'xmas',
        pumpkin: pk
      });
    }
  }, "🎅 黒いサンタの段階", Math.min(fightTier, RAID_XMAS_A_TIERS.length), "で戦う", fightTier === RAID_XMAS_A_TIERS.length + 1 ? '(倒したあとのサンタ)' : '')), React.createElement("section", {
    className: "space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-amber-200"
  }, "⑤ 絵と、段階ごとに使う技"), React.createElement("div", {
    className: "flex items-end justify-around gap-2 rounded-xl bg-slate-900/70 p-2"
  }, React.createElement("figure", {
    className: "text-center text-[9px] text-slate-300"
  }, React.createElement("img", {
    src: JACK_IMG,
    alt: "ジャック(通常)",
    className: "mx-auto h-24 object-contain"
  }), "通常"), React.createElement("figure", {
    className: "text-center text-[9px] text-slate-300"
  }, React.createElement("img", {
    src: JACK_POSE_IMG,
    alt: "ジャック(ポーズ)",
    className: "mx-auto h-24 object-contain"
  }), "両腕ポーズ"), React.createElement("figure", {
    className: "text-center text-[9px] text-slate-300"
  }, React.createElement("img", {
    src: JACK_ICON_IMG,
    alt: "ジャック(顔アイコン)",
    className: "mx-auto h-16 object-contain"
  }), "顔アイコン")), React.createElement("div", {
    className: "text-[10px] text-slate-200"
  }, [...RAID_JACK_A_TIERS, ...RAID_JACK_B_TIERS].map(t => React.createElement("div", {
    key: t.id,
    className: "mt-1"
  }, React.createElement("b", null, t.name), "(", t.actionCount, "本): ", tacticsEnemyActionIds('Jack', 'Normal', t.actionCount).map(id => TACTICS_ENEMY_DATA.Jack.actions[id] || id).join(' / '))), React.createElement("div", {
    className: "mt-1 text-slate-400"
  }, "通常攻撃「", TACTICS_ENEMY_DATA.Jack.normal, "」・必殺技「", TACTICS_ENEMY_DATA.Jack.special, "」は全段階で使う(再生なし)"))), React.createElement("section", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-slate-200"
  }, "ログ"), log.length === 0 ? React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, "まだ何もしていません") : log.map((l, i) => React.createElement("div", {
    key: i,
    className: "text-[10px] text-slate-300"
  }, l)))));
};
const raidJackNameOf = breederId => {
  const profile = typeof latestBreederProfileFor === 'function' ? latestBreederProfileFor({
    breederId
  }) : null;
  return profile && profile.userName || '名無しのブリーダー';
};
const RaidJackHpBar = ({
  left,
  max,
  tone = 'orange'
}) => {
  const rate = max > 0 ? Math.max(0, Math.min(1, left / max)) : 0;
  const color = tone === 'emerald' ? 'bg-emerald-500' : 'bg-orange-500';
  return React.createElement("div", {
    className: "h-3 w-full overflow-hidden rounded-full border border-white/20 bg-black/50",
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": Math.max(0, left)
  }, React.createElement("div", {
    className: `h-full ${color} transition-all`,
    style: {
      width: `${rate * 100}%`
    }
  }));
};
const RaidJackFitName = ({
  label,
  size = 9,
  className = 'text-slate-100'
}) => React.createElement("span", {
  className: `mt-0.5 w-full overflow-hidden whitespace-nowrap font-black leading-tight [container-type:inline-size] ${className}`
}, React.createElement("span", {
  className: "block",
  style: {
    fontSize: `min(${size}px, calc(100cqw / ${[...String(label || '')].length + 0.3}))`
  }
}, label));
const RaidJackFitTitle = ({
  text
}) => React.createElement("span", {
  "data-raid-jack-fit-title": true,
  className: "block min-w-0 flex-1 overflow-hidden whitespace-nowrap [container-type:inline-size]"
}, React.createElement("span", {
  className: "block pr-1",
  style: {
    fontSize: `min(1.25rem, calc(100cqw / ${[...text].length + 0.8}))`
  }
}, text));
const RaidJackRewardChips = ({
  reward
}) => React.createElement("span", {
  className: "flex flex-wrap gap-x-2 gap-y-0.5"
}, raidJackRewardParts(reward).map(p => React.createElement("span", {
  key: p.key,
  className: "whitespace-nowrap text-[10px] font-black text-slate-100"
}, p.emoji, p.label, React.createElement("b", {
  className: "ml-0.5 text-amber-200"
}, "×", p.amount.toLocaleString()))));
const RaidJackRewardRow = ({
  label,
  note,
  reward,
  got,
  dataKey
}) => React.createElement("div", {
  "data-raid-jack-reward-row": dataKey,
  className: "flex items-start gap-2 border-b border-white/5 py-1.5 last:border-b-0"
}, React.createElement("div", {
  className: "w-[68px] shrink-0"
}, React.createElement("div", {
  className: "text-[10px] font-black leading-tight text-orange-200",
  style: JA_WRAP_STYLE
}, jaWrap(label)), note && React.createElement("div", {
  className: "text-[10px] leading-tight text-slate-400"
}, note)), React.createElement("div", {
  className: "min-w-0 flex-1"
}, React.createElement(RaidJackRewardChips, {
  reward: reward
})), got && React.createElement("span", {
  className: "shrink-0 rounded-full bg-emerald-700 px-1.5 py-0.5 text-[10px] font-black text-white"
}, "ギフトに届いた"));
const RaidJackTierRewards = ({
  kind,
  index,
  claimed,
  ev = RAID_EVENT_JACK
}) => {
  const have = Array.isArray(claimed) ? claimed : [];
  const RW = ev.rewards;
  if (kind === 'a') {
    return React.createElement("div", {
      "data-raid-jack-tier-rewards": "a"
    }, React.createElement(RaidJackRewardRow, {
      dataKey: "clear",
      label: "討伐報酬",
      note: "参加した全員",
      reward: RW.aClear[index],
      got: have.includes(raidJackClaimId('clear_a', index))
    }), RW.aRank[index].map((r, k) => React.createElement(RaidJackRewardRow, {
      key: k,
      dataKey: `rank-${k + 1}`,
      label: `貢献${k + 1}位`,
      reward: r,
      got: have.includes(raidJackPlaceId(raidJackClaimId('rank_a', index), k + 1))
    })), have.includes(raidJackClaimId('rank_a', index)) && !RW.aRank[index].some((r, k) => have.includes(raidJackPlaceId(raidJackClaimId('rank_a', index), k + 1))) && React.createElement("div", {
      "data-raid-jack-rank-note": "delivered",
      className: "mt-1 rounded-lg bg-emerald-950/40 px-2 py-1 text-[10px] font-black text-emerald-200"
    }, "順位の報酬は、ギフトに届いています(何位かは、ギフトの名前で分かります)"), have.includes(raidJackNoneId(raidJackClaimId('rank_a', index))) && React.createElement("div", {
      "data-raid-jack-rank-note": "none",
      className: "mt-1 rounded-lg bg-slate-800/60 px-2 py-1 text-[10px] font-black text-slate-300"
    }, "この段階では、順位の報酬の対象(5位まで)になりませんでした"), React.createElement("div", {
      className: "mt-1 text-[10px] text-slate-400"
    }, index === ev.aTiers.length - 1 ? `${ev.lastTierWord}の貢献順位は、期間の終わり(${ev.endLabel})に確定してギフトで届きます。` : '倒したときに順位が確定して、ギフトで届きます。'));
  }
  return React.createElement("div", {
    "data-raid-jack-tier-rewards": "b"
  }, React.createElement(RaidJackRewardRow, {
    dataKey: "clear",
    label: "初めて倒したとき",
    note: "1回だけ",
    reward: RW.bClear[index],
    got: have.includes(raidJackClaimId('clear_b', index))
  }), React.createElement("div", {
    className: "mt-1 text-[10px] text-slate-400"
  }, "倒した直後にギフトで届きます。順位の報酬は、全難易度の累計ダメージで決まります(報酬一覧)。"));
};
const RaidModeSwitch = ({
  value,
  onChange
}) => React.createElement("div", {
  role: "tablist",
  "data-raid-mode-switch": true,
  className: "mhg-seg mb-2 shrink-0",
  style: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
    width: '100%'
  }
}, [{
  id: 'a',
  label: 'レイドバトル'
}, {
  id: 'b',
  label: 'グランドスラム'
}].map(it => React.createElement("button", {
  key: it.id,
  type: "button",
  role: "tab",
  "aria-selected": value === it.id,
  "aria-pressed": value === it.id,
  onClick: () => onChange(it.id)
}, it.label)));
const raidPickClass = on => `min-h-[44px] min-w-[44px] rounded-xl border px-2.5 ${on ? 'translate-y-[2px] border-[#fde047] bg-[#151b30] text-[#fde047] shadow-[inset_0_2px_0_#0008]' : 'border-[#55618a] bg-[#2a3350] text-[#b9c3dc] shadow-[0_2px_0_#0c1020] active:translate-y-[2px]'}`;
const RaidJackRewardList = ({
  onClose,
  claimed,
  initialTab = 'a',
  ev = RAID_EVENT_JACK,
  lockedOf = null
}) => {
  const [tab, setTab] = useState(initialTab);
  const have = Array.isArray(claimed) ? claimed : [];
  return React.createElement("div", {
    "data-raid-jack-reward-list": true,
    className: "fixed inset-0 z-[32000] flex flex-col bg-slate-950 p-3",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${ev.bossWord}の報酬一覧`,
    style: {
      paddingTop: 'calc(0.75rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "mb-2 flex shrink-0 items-center justify-between"
  }, React.createElement("div", {
    className: "text-[16px] font-black text-orange-200"
  }, ev.bossWord, "の報酬一覧"), React.createElement("button", {
    type: "button",
    "data-raid-jack-reward-close": true,
    onClick: onClose,
    "aria-label": "報酬一覧を閉じる",
    className: "min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-black text-white active:scale-95"
  }, "閉じる")), React.createElement(RaidModeSwitch, {
    value: tab,
    onChange: setTab
  }), React.createElement("div", {
    className: "min-h-0 flex-1 space-y-2 overflow-y-auto"
  }, React.createElement("div", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 text-[13px] font-black text-orange-200"
  }, "参加賞", React.createElement("span", {
    className: "ml-1 text-[11px] font-bold text-slate-300"
  }, "1回でも挑戦した全員")), React.createElement(RaidJackRewardRow, {
    dataKey: "participation",
    label: "参加賞",
    reward: ev.rewards.participation,
    got: have.includes(raidJackClaimId(tab === 'a' ? 'part_a' : 'part_b'))
  })), ev.tiers(tab).map((t, i) => React.createElement("div", {
    key: t.id,
    "data-raid-jack-reward-tier": t.id,
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 flex items-center gap-2"
  }, React.createElement("img", {
    src: ev.bossImg(),
    alt: "",
    className: "h-10 w-11 shrink-0 object-contain",
    style: typeof lockedOf === 'function' && lockedOf(tab, i) ? {
      filter: 'brightness(0)',
      opacity: 0.5
    } : ev.aura ? {
      filter: raidJackAuraGlowFilter(i + 1, 0.4)
    } : undefined
  }), React.createElement("span", {
    className: "min-w-0 truncate text-[13px] font-black text-white"
  }, i + 1, ". ", raidTierNameOf(ev, tab, i, lockedOf))), React.createElement(RaidJackTierRewards, {
    kind: tab,
    index: i,
    claimed: have,
    ev: ev
  }))), tab === 'b' && React.createElement("div", {
    "data-raid-jack-reward-final": true,
    className: "rounded-2xl border border-orange-300/30 bg-orange-950/20 p-3"
  }, React.createElement("div", {
    className: "mb-1 text-[12px] font-black text-orange-200"
  }, "累計ダメージの最終順位(全難易度の合計)"), ev.rewards.bFinal.map((r, k) => React.createElement(RaidJackRewardRow, {
    key: k,
    dataKey: `final-${k + 1}`,
    label: `${k + 1}位`,
    reward: r,
    got: have.includes(raidJackPlaceId(raidJackClaimId('final_b'), k + 1))
  })), React.createElement("div", {
    className: "mt-1 text-[10px] text-slate-400"
  }, "期間の終わり(", ev.endLabel, ")に確定して、ギフトで届きます。")), React.createElement("div", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-300"
  }, "🔮 魂格の結晶は、マスモンの魂格特性の画面で使うと、そのマスモンの魂格Pが1個につき+1されます。", React.createElement("br", null), "🌈 虹の超越の実は、超越強化で超越ポイント+1に変えられます。")));
};
const RaidJackRankingRows = ({
  rows,
  myId,
  renderPlace,
  renderIcon,
  cardClass,
  limit = 100
}) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return React.createElement("ol", {
    "data-raid-jack-ranking": true,
    className: "space-y-1.5"
  }, rows.slice(0, limit).map((r, i) => {
    const entry = typeof applyLatestBreederProfile === 'function' ? applyLatestBreederProfile({
      breederId: r.breederId,
      userName: raidJackNameOf(r.breederId)
    }) : {
      breederId: r.breederId,
      userName: raidJackNameOf(r.breederId)
    };
    const mineRow = !!myId && r.breederId === myId;
    return React.createElement("li", {
      key: `${r.breederId}-${i}`,
      "data-raid-jack-ranking-row": true,
      "data-ranking-kind": "raid-jack",
      "aria-current": mineRow ? 'true' : undefined,
      className: `${typeof cardClass === 'function' ? cardClass(i) : 'rounded-xl border bg-slate-900 border-white/5'} flex min-w-0 items-center gap-1.5 px-2 py-1.5 ${mineRow ? 'ring-2 ring-orange-300/70' : ''}`
    }, typeof renderPlace === 'function' ? renderPlace(i) : React.createElement("span", {
      className: "w-7 shrink-0 text-center text-[10px] font-black text-amber-200"
    }, i + 1), typeof renderIcon === 'function' && renderIcon(entry), React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[11px] font-black text-white"
    }, entry.userName || '名無しのブリーダー', mineRow && React.createElement("span", {
      className: "ml-1 text-[10px] text-orange-200"
    }, "(あなた)")), React.createElement("b", {
      className: "shrink-0 whitespace-nowrap text-[11px] font-black text-orange-200"
    }, r.total.toLocaleString(), React.createElement("small", {
      className: "ml-0.5 text-[10px] text-slate-400"
    }, "ダメージ")));
  }));
};
const raidJackNowTierIndex = (ev, totals) => {
  if (!totals || !totals.a) return null;
  const i = ev.aTiers.findIndex((t, k) => (totals.a[k + 1] ? totals.a[k + 1].total : 0) < t.hp);
  return i < 0 ? ev.aTiers.length - 1 : i;
};
const RaidJackRankingList = ({
  onClose,
  eventId,
  initialTab = 'a',
  initialTier = 0,
  renderPlace,
  renderIcon,
  cardClass,
  ev = RAID_EVENT_JACK,
  lockedOf = null
}) => {
  const [tab, setTab] = useState(initialTab);
  const [nowIdx, setNowIdx] = useState(() => raidJackNowTierIndex(ev, raidJackCachedTotals(eventId)));
  const touchedTier = React.useRef(false);
  const [tierIdx, setTierIdx] = useState(() => nowIdx !== null ? nowIdx : Math.min(Math.max(initialTier, 0), ev.aTiers.length - 1));
  useEffect(() => {
    let alive = true;
    (async () => {
      const t = await sbFetchRaidJackTierTotals(eventId);
      if (!alive) return;
      const n = raidJackNowTierIndex(ev, t);
      if (n === null) return;
      setNowIdx(n);
      if (!touchedTier.current) setTierIdx(n);
    })();
    return () => {
      alive = false;
    };
  }, [eventId]);
  const [allMode, setAllMode] = useState(false);
  const [maxHit, setMaxHit] = useState(false);
  const [rows, setRows] = useState(undefined);
  const [self, setSelf] = useState(null);
  const [myId, setMyId] = useState(null);
  const [ahead, setAhead] = useState(null);
  const [myMax, setMyMax] = useState(null);
  const [maxTier, setMaxTier] = useState(0);
  const [showRule, setShowRule] = useState(false);
  const [src, setSrc] = useState('all');
  const useSrc = tab === 'a' && src !== 'all';
  const srcName = (ev.sources.find(([id]) => id === src) || [src, 'バトル'])[1];
  const srcUnit = src === 'rhythm' ? '1曲' : '1戦';
  const useAll = !maxHit && tab === 'a' && allMode;
  useEffect(() => {
    let alive = true;
    (async () => {
      setRows(undefined);
      setAhead(null);
      const meId = await ensureBreederId();
      if (!alive) return;
      setMyId(meId || null);
      const mine = meId ? await sbFetchRaidJackSelf(meId, eventId) : null;
      if (!alive) return;
      setSelf(mine);
      const list = useSrc ? await sbFetchRaidJackSourceRanking(src, maxHit ? maxTier : useAll ? 0 : tierIdx + 1, maxHit ? 'max' : 'total', 100, eventId) : maxHit ? await sbFetchRaidJackMaxHitRanking(tab, 100, eventId, maxTier) : useAll ? await sbFetchRaidJackARanking(100, eventId) : tab === 'a' ? await sbFetchRaidJackContributions(tierIdx + 1, 100, eventId) : await sbFetchRaidJackBRanking(100, eventId);
      if (!alive) return;
      if (list) {
        try {
          await ensureBreederProfiles('raid-jack');
        } catch (e) {}
      }
      if (!alive) return;
      setRows(list);
      if (list && useSrc) {
        const tierArg = maxHit ? maxTier : useAll ? 0 : tierIdx + 1;
        const metric = maxHit ? 'max' : 'total';
        const best = meId ? await sbFetchRaidJackSourceSelf(meId, src, tierArg, metric, eventId) : null;
        if (!alive) return;
        setMyMax(best);
        const count = best > 0 ? await sbCountRaidJackSourceAhead(src, tierArg, metric, best, eventId) : null;
        if (alive) setAhead(count);
      } else if (list && maxHit) {
        const best = meId ? await sbFetchRaidJackMaxHitSelf(meId, tab, eventId, maxTier) : null;
        if (!alive) return;
        setMyMax(best);
        const count = best > 0 ? await sbCountRaidJackMaxHitAhead(tab, best, eventId, maxTier) : null;
        if (alive) setAhead(count);
      } else if (list && mine) {
        const myTotal = useAll ? Object.values(mine.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? mine.a[tierIdx + 1] || 0 : mine.bTotal;
        const count = myTotal > 0 ? await sbCountRaidJackAhead(useAll ? 'a_all' : tab, tierIdx + 1, myTotal, eventId) : null;
        if (alive) setAhead(count);
      }
    })();
    return () => {
      alive = false;
    };
  }, [tab, tierIdx, useAll, maxHit, maxTier, src, eventId]);
  const myTotal = useSrc || maxHit ? Number(myMax) || 0 : self ? useAll ? Object.values(self.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? self.a[tierIdx + 1] || 0 : self.bTotal : 0;
  const maxTierName = maxTier >= 1 ? raidTierNameOf(ev, tab, maxTier - 1, lockedOf) : '全難易度';
  const title = useSrc && maxHit ? `${srcName}の最大ダメージ(${srcUnit}あたり・${maxTierName})` : useSrc ? `${srcName}で与えたダメージの合計(${useAll ? '全段階の合計' : `${raidTierShortOf(ev, 'a', tierIdx, lockedOf)}`})` : maxHit ? `${tab === 'a' ? 'レイドバトル' : 'グランドスラム'}の最大ダメージ(1戦あたり・${maxTierName})` : useAll ? 'レイドバトルの累計ダメージ(全段階の合計)' : tab === 'a' ? `${raidTierNameOf(ev, 'a', tierIdx, lockedOf)}への貢献ランキング` : 'グランドスラムの累計ダメージ(5難易度の合計)';
  return React.createElement("div", {
    "data-raid-jack-ranking-list": true,
    className: "fixed inset-0 z-[32000] flex flex-col bg-slate-950 p-3",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${ev.bossWord}のランキング`,
    style: {
      paddingTop: 'calc(0.75rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "mb-2 flex shrink-0 items-center justify-between"
  }, React.createElement("div", {
    className: "text-[16px] font-black text-orange-200"
  }, ev.bossWord, "のランキング"), React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-close": true,
    onClick: onClose,
    "aria-label": "ランキングを閉じる",
    className: "min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-4 text-[11px] font-black text-white active:scale-95"
  }, "閉じる")), React.createElement(RaidModeSwitch, {
    value: tab,
    onChange: next => {
      setTab(next);
      setMaxTier(0);
      setSrc('all');
    }
  }), React.createElement("div", {
    className: "mb-1.5 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0"
  }, React.createElement("div", {
    "data-raid-jack-ranking-kinds": true,
    className: "flex shrink-0 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-kind": "total",
    onClick: () => setMaxHit(false),
    className: raidPickClass(!maxHit)
  }, tab === 'a' ? '貢献・累計' : '累計ダメージ'), React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-kind": "max",
    onClick: () => setMaxHit(true),
    className: raidPickClass(maxHit)
  }, "1戦の最大ダメージ")), tab === 'a' && React.createElement("div", {
    "data-raid-jack-ranking-sources": true,
    className: "flex shrink-0 gap-1.5 border-l border-white/15 pl-1.5"
  }, ev.sources.map(([id, label]) => React.createElement("button", {
    type: "button",
    key: id,
    "data-raid-jack-ranking-source": id,
    onClick: () => setSrc(id),
    className: raidPickClass(src === id)
  }, label)))), maxHit && React.createElement("div", {
    "data-raid-jack-ranking-max-tiers": true,
    className: "mb-2 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0"
  }, [{
    id: 'all',
    name: '全ての段階',
    n: 0
  }, ...ev.tiers(tab).map((t, i) => ({
    id: t.id,
    name: raidTierShortOf(ev, tab, i, lockedOf),
    n: i + 1
  }))].map(t => React.createElement("button", {
    type: "button",
    key: t.id,
    "data-raid-jack-ranking-max-tier": t.n,
    onClick: () => setMaxTier(t.n),
    className: raidPickClass(maxTier === t.n)
  }, t.name))), tab === 'a' && !maxHit && React.createElement("div", {
    "data-raid-jack-ranking-tiers": true,
    className: "mb-2 flex shrink-0 gap-1.5 overflow-x-auto overflow-y-hidden pb-[3px] mh-scroll whitespace-nowrap text-[10px] font-black [&>*]:shrink-0"
  }, ev.aTiers.map((t, i) => React.createElement("button", {
    type: "button",
    key: t.id,
    "data-raid-jack-ranking-tier": t.id,
    onClick: () => {
      touchedTier.current = true;
      setTierIdx(i);
      setAllMode(false);
    },
    className: raidPickClass(!useAll && tierIdx === i)
  }, raidTierShortOf(ev, 'a', i, lockedOf), nowIdx === i && React.createElement("span", {
    "data-raid-jack-ranking-now": true,
    className: "ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white"
  }, "いま"))), React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-all": true,
    onClick: () => {
      touchedTier.current = true;
      setAllMode(true);
    },
    className: raidPickClass(useAll)
  }, "累計ダメージ")), React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 flex items-baseline justify-between gap-2 text-[11px]"
  }, React.createElement("span", {
    className: "font-black text-orange-200"
  }, title), myTotal > 0 && React.createElement("span", {
    "data-raid-jack-ranking-mine": true,
    className: "shrink-0 text-[10px] text-slate-200"
  }, "あなた ", myTotal.toLocaleString(), ahead !== null ? `(${ahead + 1}位)` : '')), React.createElement("div", {
    className: "mb-2 flex items-center justify-between gap-2"
  }, React.createElement("span", {
    className: "min-w-0 truncate text-[11px] font-bold text-slate-300"
  }, useSrc || maxHit || useAll ? '順位の報酬はありません' : '1〜5位に報酬があります'), React.createElement(ChipButton, {
    "data-raid-jack-ranking-rule": true,
    onClick: () => setShowRule(v => !v),
    "aria-expanded": showRule,
    icon: React.createElement(GameIcon, {
      mark: "?",
      size: 16
    })
  }, "決まり")), showRule && React.createElement("div", {
    "data-raid-jack-ranking-rule-text": true,
    className: "mb-2 rounded-xl border border-white/10 bg-slate-900/70 p-2 text-[11px] leading-snug text-slate-300"
  }, useSrc && maxHit ? `${src === 'rhythm' ? '1曲' : '1回の戦い'}で出した、1番大きいダメージで競います。難易度ごとにも見られます。順位報酬はありません。` : useSrc ? `${srcName}だけで与えたダメージで競います。順位報酬はありません(報酬は全体の貢献ランキングで決まります)。` : maxHit ? '1回の戦いで出した、1番大きいダメージで競います。難易度ごとにも見られます。順位報酬はありません。' : useAll ? '全段階へ与えたダメージの合計です。この順位に報酬はありません(報酬は段階ごとの貢献で決まります)。' : tab === 'a' ? `貢献は、その段階のボスへ与えたダメージの合計です。1〜5位に報酬があります。${ev.rankNote}(報酬一覧)。` : '1〜5位に報酬があります。期間の終わりに順位が決まります(報酬一覧)。'), rows === undefined && React.createElement("div", {
    className: "py-3 text-center text-[10px] text-slate-400"
  }, "読み込み中…"), rows === null && React.createElement("div", {
    className: "py-3 text-center text-[10px] text-slate-400"
  }, "ランキングは準備中です"), Array.isArray(rows) && rows.length === 0 && React.createElement("div", {
    "data-raid-ranking-empty": true,
    className: "flex min-h-[260px] flex-1 flex-col items-center justify-center gap-2 px-2 text-center [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[120px]"
  }, React.createElement("img", {
    src: ev.bossImg(),
    alt: "",
    className: "h-40 w-40 object-contain opacity-90 [@media(orientation:landscape)_and_(max-height:520px)]:h-16 [@media(orientation:landscape)_and_(max-height:520px)]:w-16",
    style: ev.aura ? {
      filter: raidJackAuraGlowFilter(1, 0.4)
    } : undefined
  }), React.createElement("p", {
    className: "text-[13px] font-black text-slate-200"
  }, "まだ記録がありません"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "挑戦すると、ここに名前が載ります"), React.createElement("p", {
    className: "-mt-1 text-[11px] font-bold text-slate-300"
  }, "1番乗りを目指そう！")), React.createElement(RaidJackRankingRows, {
    rows: rows,
    myId: myId,
    renderPlace: renderPlace,
    renderIcon: renderIcon,
    cardClass: cardClass
  })));
};
const RAID_HIDDEN_TIER_NAME = '？？？';
const raidTierNameOf = (ev, kind, i, lockedOf) => typeof lockedOf === 'function' && lockedOf(kind, i) ? RAID_HIDDEN_TIER_NAME : ev.tiers(kind)[i].name;
const raidTierShortOf = (ev, kind, i, lockedOf) => typeof lockedOf === 'function' && lockedOf(kind, i) ? RAID_HIDDEN_TIER_NAME : raidEventTierShort(ev, ev.tiers(kind)[i]);
const RAID_WAY_BUTTONS = Object.freeze({
  battle: {
    label: 'バトルで',
    data: 'data-raid-jack-challenge',
    img: 'images/home/facility-battle.webp',
    pos: '50% 30%'
  },
  rhythm: {
    label: 'モンヒロビートで',
    data: 'data-raid-jack-challenge-rhythm',
    img: 'images/home/facility-beat.webp',
    pos: '45% 30%'
  },
  card: {
    label: 'バトルカードで',
    data: 'data-raid-challenge-card',
    img: 'images/home/facility-card.webp',
    pos: '50% 30%'
  }
});
const RaidJackScreen = ({
  ev = RAID_EVENT_JACK,
  ways = null,
  initialTier = 0,
  onBack,
  onChallenge,
  onPurchase,
  onClaimRewards,
  beatPoints = 0,
  eventId,
  forced = false,
  unlimited = false,
  guideVisible = false,
  onDismissGuide,
  renderPlace,
  renderIcon,
  cardClass,
  head = null,
  shellClass = ''
}) => {
  const [tab, setTab] = useState('a');
  const [sel, setSel] = useState(() => ({
    a: Math.min(Math.max(Math.floor(Number(initialTier) || 0), 0), ev.aTiers.length - 1),
    b: 0
  }));
  const [state, setState] = useState(() => raidJackDefaultState());
  const [totals, setTotalsState] = useState(() => raidJackCachedTotals(eventId));
  const setTotals = t => {
    raidJackRememberTotals(eventId, t);
    setTotalsState(prev => t || prev === undefined ? t : prev);
  };
  const touchedSel = React.useRef({
    a: false,
    b: false
  });
  const returnTierA = Number(initialTier) > 0 ? Math.min(Math.floor(Number(initialTier)), ev.aTiers.length - 1) : -1;
  const tierListRef = React.useRef(null);
  const autoSelRef = React.useRef(false);
  useEffect(() => {
    if (unlimited || touchedSel.current.a || !totals) return;
    const now = raidJackNowTierIndex(ev, totals);
    if (now === null) return;
    const returnAlive = returnTierA >= 0 && (totals.a && totals.a[returnTierA + 1] ? totals.a[returnTierA + 1].total : 0) < ev.aTiers[returnTierA].hp;
    const n = returnAlive ? returnTierA : now;
    autoSelRef.current = true;
    setSel(prev => prev.a === n ? prev : {
      ...prev,
      a: n
    });
  }, [totals, unlimited]);
  useEffect(() => {
    if (unlimited || touchedSel.current.b) return;
    const n = Math.min(raidJackUnlockedCount('b', state.b.defeated) - 1, ev.tiers('b').length - 1);
    if (!(n >= 0)) return;
    autoSelRef.current = true;
    setSel(prev => prev.b === n ? prev : {
      ...prev,
      b: n
    });
  }, [state.b.defeated, unlimited]);
  const [rows, setRows] = useState(undefined);
  const [self, setSelf] = useState(null);
  const [myId, setMyId] = useState(null);
  const [ahead, setAhead] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [tick, setTick] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [showRanking, setShowRanking] = useState(false);
  const [aAll, setAAll] = useState(false);
  const compact = !!head;
  const nowMs = Date.now();
  const windowState = ev.windowAt(nowMs);
  const open = forced || windowState === 'open';
  useEffect(() => {
    let alive = true;
    const totalsPromise = sbFetchRaidJackTierTotals(eventId);
    (async () => {
      let loaded = await ev.loadState();
      if (!alive) return;
      const granted = typeof onClaimRewards === 'function' ? await onClaimRewards() : 0;
      if (!alive) return;
      loaded = await ev.loadState();
      if (granted > 0) setMessage(`${ev.bossWord}の報酬が${granted}件、ギフトに届きました`);
      setState(loaded);
      const meId = await ensureBreederId();
      if (alive) setMyId(meId || null);
      let flushed = 0;
      if (!forced && eventId === ev.id && loaded.pending && loaded.pending.length > 0) {
        flushed = await ev.flushPending(meId);
        if (!alive) return;
        if (flushed > 0) {
          setMessage(`送れていなかった与ダメージを${flushed}件、送り直しました`);
          loaded = await ev.loadState();
          if (!alive) return;
          setState(loaded);
        }
      }
      const t = flushed > 0 ? await sbFetchRaidJackTierTotals(eventId) : await totalsPromise;
      if (!alive) return;
      setTotals(t);
      const mine = meId ? await sbFetchRaidJackSelf(meId, eventId) : null;
      if (!alive) return;
      setSelf(mine);
      setRows(undefined);
      setAhead(null);
      const bossDown = ev.bossDown(t);
      const useAll = tab === 'a' && aAll && bossDown;
      const list = useAll ? await sbFetchRaidJackARanking(100, eventId) : tab === 'a' ? await sbFetchRaidJackContributions(sel.a + 1, 100, eventId) : await sbFetchRaidJackBRanking(100, eventId);
      if (!alive) return;
      if (list) {
        try {
          await ensureBreederProfiles('raid-jack');
        } catch (e) {}
      }
      if (!alive) return;
      setRows(list);
      if (list && mine) {
        const myTotal = useAll ? Object.values(mine.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? mine.a[sel.a + 1] || 0 : mine.bTotal;
        const count = myTotal > 0 ? await sbCountRaidJackAhead(useAll ? 'a_all' : tab, sel.a + 1, myTotal, eventId) : null;
        if (alive) setAhead(count);
      }
    })();
    return () => {
      alive = false;
    };
  }, [tab, tab === 'a' ? sel.a : 0, tick, eventId, aAll]);
  const side = tab === 'a' ? state.a : state.b;
  const remaining = unlimited ? Infinity : ev.remaining(side, nowMs);
  const tiers = ev.tiers(tab);
  const aTotalOf = i => totals && totals.a && totals.a[i + 1] ? totals.a[i + 1].total : 0;
  const aDefeated = i => totals ? aTotalOf(i) >= tiers[i].hp : false;
  const unlocked = unlimited ? () => true : tab === 'a' ? i => i === 0 || aDefeated(i - 1) : i => i < raidJackUnlockedCount('b', state.b.defeated);
  const current = Math.min(sel[tab], tiers.length - 1);
  const tier = tiers[current];
  React.useLayoutEffect(() => {
    if (!autoSelRef.current || touchedSel.current[tab]) return;
    const btn = tierListRef.current && tierListRef.current.querySelectorAll('[data-raid-jack-tier]')[current];
    const box = btn && btn.closest('.overflow-y-auto');
    if (!btn || !box) return;
    const r = btn.getBoundingClientRect(),
      b = box.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
  }, [current, tab]);
  const isOpenTier = unlocked(current);
  const bossDownNow = tab === 'a' && !!totals && aDefeated(tiers.length - 1);
  const showAll = bossDownNow && aAll;
  const lockedOf = (kind, i) => {
    if (unlimited || i <= 0) return false;
    if (kind === 'a') {
      if (!totals || !totals.a || !totals.a[i]) return true;
      return totals.a[i].total < ev.tiers('a')[i - 1].hp;
    }
    return i >= raidJackUnlockedCount('b', state.b.defeated);
  };
  const myTotalHere = self ? showAll ? Object.values(self.a).reduce((sum, n) => sum + (Number(n) || 0), 0) : tab === 'a' ? self.a[current + 1] || 0 : self.bTotal : 0;
  const buy = async () => {
    setBusy(true);
    setMessage('');
    try {
      const result = await onPurchase(tab);
      if (result && result.ok) {
        setMessage(`追加の挑戦を1回ぶん買いました(ビートP ${Number(ev.extraCost).toLocaleString()})`);
        setTick(n => n + 1);
      } else setMessage(result && result.reason === 'short' ? 'ビートPが足りません' : '買えませんでした。もう1度試してください');
    } finally {
      setBusy(false);
    }
  };
  const closedTier = tab === 'a' && !unlimited && current < tiers.length - 1 && aDefeated(current);
  const challengeLabel = !open ? windowState === 'before' ? 'まだ始まっていません' : '終了しました' : !isOpenTier ? '前の段階を倒すと開きます' : closedTier ? 'この段階は倒されました(次の段階へ)' : remaining <= 0 ? '今日の挑戦回数がありません' : 'この段階に挑戦する';
  return React.createElement("div", {
    className: `${SCREEN_SHELL_CLASS} overflow-hidden [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto mh-scroll ${shellClass}`,
    "data-raid-jack-screen": true
  }, head || React.createElement(ScreenHead, {
    title: React.createElement(RaidJackFitTitle, {
      text: ev.title
    }),
    icon: ev.icon,
    accent: "text-orange-200",
    onBack: onBack,
    note: forced ? '(デバッグ表示・別のイベントIDの記録)' : ev.note
  }), guideVisible && React.createElement("div", {
    "data-raid-jack-guide": true,
    className: "mb-2 shrink-0"
  }, React.createElement(AssistantBubble, {
    scene: "raidJackIntro",
    compact: true
  }), React.createElement("button", {
    type: "button",
    "data-raid-jack-guide-close": true,
    onClick: onDismissGuide,
    className: "mt-1 w-full min-h-[44px] rounded-xl border border-orange-300/50 bg-orange-950/40 text-[12px] font-black text-orange-100 active:scale-95"
  }, "分かった")), React.createElement(RaidModeSwitch, {
    value: tab,
    onChange: setTab
  }), compact ? React.createElement("div", {
    "data-raid-compact-bar": true,
    className: "mb-1.5 flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 py-1 pl-2.5 pr-1 text-[10px] text-slate-100"
  }, React.createElement("div", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("div", {
    className: "truncate font-black text-orange-200"
  }, tab === 'a' ? 'ベースモン' : 'マスモン'), React.createElement("div", {
    "data-raid-jack-remaining": true,
    className: "truncate"
  }, unlimited ? React.createElement(React.Fragment, null, "残り ", React.createElement("b", {
    className: "text-white"
  }, "無制限"), "(デバッグ)") : React.createElement(React.Fragment, null, "残り ", React.createElement("b", {
    className: "text-[12px] text-white"
  }, remaining), " 回"))), React.createElement("button", {
    type: "button",
    "data-raid-jack-buy": true,
    disabled: busy || !open || unlimited,
    onClick: buy,
    className: "min-h-[44px] shrink-0 rounded-lg border border-amber-400/60 bg-amber-950/40 px-1.5 text-[11px] font-black leading-tight text-amber-100 active:scale-95 disabled:border-white/15 disabled:bg-slate-900 disabled:text-slate-400"
  }, "1回追加", React.createElement("br", null), React.createElement("small", {
    className: "text-[10px] opacity-90"
  }, "ビートP ", Number(ev.extraCost).toLocaleString(), "(所持 ", (Number(beatPoints) || 0).toLocaleString(), ")")), React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-open": true,
    onClick: () => setShowRanking(true),
    "aria-label": "ランキング",
    className: "min-h-[44px] w-[44px] shrink-0 rounded-lg border border-orange-300/60 bg-orange-950/50 text-[11px] font-black leading-tight text-orange-100 active:scale-95"
  }, "順位"), React.createElement("button", {
    type: "button",
    "data-raid-jack-reward-list-open-top": true,
    onClick: () => setShowRewards(true),
    "aria-label": "報酬一覧",
    className: "min-h-[44px] w-[44px] shrink-0 rounded-lg border border-orange-300/60 bg-orange-950/50 text-[11px] font-black leading-tight text-orange-100 active:scale-95"
  }, "報酬")) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px] text-slate-100"
  }, React.createElement("div", null, React.createElement("div", {
    className: "font-black text-orange-200"
  }, tab === 'a' ? 'ベースモンで挑戦' : 'マスモンで挑戦'), React.createElement("div", {
    "data-raid-jack-remaining": true
  }, unlimited ? React.createElement(React.Fragment, null, "今日の残り ", React.createElement("b", {
    className: "text-white"
  }, "無制限"), "(デバッグ・全段階を選べます)") : React.createElement(React.Fragment, null, "今日の残り ", React.createElement("b", {
    className: "text-white"
  }, remaining), " 回(無料", ev.freePerDay, "回+買い足し・挑み方は問わず共通)"))), React.createElement("button", {
    type: "button",
    "data-raid-jack-buy": true,
    disabled: busy || !open || unlimited,
    onClick: buy,
    className: "min-h-[44px] shrink-0 rounded-xl border border-amber-400/60 bg-amber-950/40 px-3 text-[11px] font-black leading-tight text-amber-100 active:scale-95 disabled:border-white/15 disabled:bg-slate-900 disabled:text-slate-400"
  }, "1回追加", React.createElement("br", null), React.createElement("small", {
    className: "text-[10px] opacity-80"
  }, "ビートP ", Number(ev.extraCost).toLocaleString(), "(所持 ", (Number(beatPoints) || 0).toLocaleString(), ")"))), React.createElement("div", {
    className: "mb-2 grid shrink-0 grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-raid-jack-ranking-open": true,
    onClick: () => setShowRanking(true),
    className: "min-h-[44px] rounded-xl border border-orange-300/60 bg-orange-950/50 px-3 text-[12px] font-black text-orange-100 active:scale-95"
  }, "ランキング"), React.createElement("button", {
    type: "button",
    "data-raid-jack-reward-list-open-top": true,
    onClick: () => setShowRewards(true),
    className: "min-h-[44px] rounded-xl border border-orange-300/60 bg-orange-950/50 px-3 text-[12px] font-black text-orange-100 active:scale-95"
  }, "報酬一覧"))), message && React.createElement("div", {
    className: "mb-2 shrink-0 text-center text-[11px] font-black text-amber-200",
    role: "status"
  }, message), totals === null && React.createElement("div", {
    className: "mb-2 shrink-0 rounded-xl border border-amber-400/40 bg-amber-950/30 p-2 text-center text-[10px] text-amber-100"
  }, "サーバーを準備中です。みんなの記録は少し待ってから見られます(戦った記録はあとで自動で送られます)"), React.createElement("div", {
    ref: tierListRef,
    className: `${SCREEN_LIST_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:flex-none [@media(orientation:landscape)_and_(max-height:520px)]:overflow-visible ${compact ? 'space-y-1.5' : 'space-y-2'}`
  }, tab === 'a' && totals === undefined && React.createElement("div", {
    "data-raid-jack-loading": true,
    className: "py-6 text-center text-[11px] text-slate-300"
  }, "読み込み中…"), !(tab === 'a' && totals === undefined) && tiers.map((t, i) => {
    const isOpen = unlocked(i);
    const firstLocked = tiers.findIndex((_, k) => !unlocked(k));
    const quiet = !isOpen && i !== current;
    const left = tab === 'a' ? Math.max(0, t.hp - aTotalOf(i)) : t.hp;
    const done = tab === 'a' ? aDefeated(i) : state.b.defeated.includes(t.id);
    const isPumpkin = tab === 'a' && i === tiers.length - 1 && done;
    const on = i === current;
    return React.createElement("button", {
      type: "button",
      key: t.id,
      "data-raid-jack-tier": t.id,
      onClick: () => {
        touchedSel.current[tab] = true;
        setSel(prev => ({
          ...prev,
          [tab]: i
        }));
      },
      className: `flex w-full items-center rounded-2xl text-left active:translate-y-[1px] ${compact ? 'gap-2 px-2 py-1' : 'gap-3 p-2'} ${quiet ? 'min-h-[44px] py-0.5' : ''} ${on ? 'border-2 border-[#fde047] bg-orange-950/40' : 'border border-white/10 bg-slate-900/60'}`
    }, React.createElement("span", {
      "data-jack-aura": ev.aura && isOpen && !isPumpkin ? i + 1 : undefined,
      "data-raid-pumpkin": isPumpkin ? 'true' : undefined,
      className: `relative block shrink-0 ${on ? compact ? 'h-14 w-16' : 'h-[72px] w-20' : quiet ? compact ? 'h-8 w-12' : 'h-10 w-16' : compact ? 'h-11 w-12' : 'h-14 w-16'}`
    }, ev.aura && isOpen && !isPumpkin && React.createElement(JackAuraLayer, {
      tier: i + 1,
      limit: 8
    }), isPumpkin ? React.createElement("img", {
      src: ev.afterBossImg(),
      alt: "",
      className: `relative mx-auto object-contain ${compact ? 'h-11 w-11' : 'h-14 w-14'}`
    }) : React.createElement("img", {
      src: ev.bossImg(),
      alt: "",
      className: "relative mx-auto h-full w-full object-contain",
      style: isOpen ? ev.aura ? {
        filter: raidJackAuraGlowFilter(i + 1, 0.4)
      } : undefined : {
        filter: 'brightness(0)',
        opacity: 0.5
      }
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("span", {
      className: "truncate text-[13px] font-black text-white"
    }, i + 1, ". ", isPumpkin ? ev.afterBoss.name : raidTierNameOf(ev, tab, i, lockedOf)), React.createElement("span", {
      className: `shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black ${isPumpkin ? 'bg-amber-500 text-slate-950' : done ? 'bg-emerald-600 text-white' : isOpen ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`
    }, isPumpkin ? ev.afterBossBadge : done ? '討伐済み' : isOpen ? '挑戦できる' : '未解放')), tab === 'a' ? isPumpkin ? React.createElement("div", {
      "data-raid-pumpkin-note": true,
      className: "text-[10px] leading-snug text-amber-100"
    }, ev.afterBossNote, totals && totals.a && totals.a[i + 1] ? `(${totals.a[i + 1].players.toLocaleString()}人が参加)` : '') : isOpen ? React.createElement(React.Fragment, null, React.createElement(RaidJackHpBar, {
      left: left,
      max: t.hp,
      tone: done ? 'emerald' : 'orange'
    }), React.createElement("div", {
      className: "mt-0.5 text-[11px] font-bold text-slate-100"
    }, "ライフ ", left.toLocaleString(), " / ", t.hp.toLocaleString(), totals && totals.a && totals.a[i + 1] ? `(${totals.a[i + 1].players.toLocaleString()}人が参加)` : '')) : i === firstLocked ? React.createElement("div", {
      className: "truncate text-[10px] text-slate-400"
    }, ev.lockedNote) : null : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "truncate text-[10px] text-slate-300"
    }, "ライフ ", t.hp.toLocaleString(), " / 技 ", t.actionCount, "本"), !isOpen && i === firstLocked && React.createElement("div", {
      className: "truncate text-[10px] text-slate-400"
    }, "前の段階を倒すと開きます"))));
  }), React.createElement("div", {
    "data-raid-jack-rewards": true,
    className: "rounded-2xl border border-white/10 bg-black/30 p-3 text-[11px] text-slate-100"
  }, React.createElement("div", {
    className: "mb-1 flex items-center justify-between gap-2"
  }, React.createElement("span", {
    className: "font-black text-orange-200"
  }, raidTierNameOf(ev, tab, current, lockedOf), "の報酬"), React.createElement(ChipButton, {
    "data-raid-jack-reward-list-open": true,
    onClick: () => setShowRewards(true)
  }, "報酬一覧")), React.createElement(RaidJackTierRewards, {
    kind: tab,
    index: current,
    claimed: state.claimed,
    ev: ev
  })), React.createElement("div", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 flex items-baseline justify-between text-[11px]"
  }, React.createElement("span", {
    className: "font-black text-orange-200"
  }, showAll ? 'レイドバトルの累計ダメージ(全段階の合計)' : tab === 'a' ? `${raidTierNameOf(ev, 'a', current, lockedOf)}への貢献ランキング` : '累計ダメージランキング(5段階の合計)'), myTotalHere > 0 && React.createElement("span", {
    "data-raid-jack-mine": true,
    className: "text-[10px] text-slate-200"
  }, "あなた ", myTotalHere.toLocaleString(), ahead !== null ? `(${ahead + 1}位)` : '')), bossDownNow && React.createElement("div", {
    "data-raid-jack-all-toggle": true,
    className: "mhg-seg mb-2 text-[11px] font-black",
    style: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
      width: '100%'
    }
  }, [[false, `${ev.lastTierWord}への貢献`], [true, '累計ダメージ']].map(([v, label]) => React.createElement("button", {
    type: "button",
    key: label,
    "data-raid-jack-all-mode": v ? 'all' : 'tier',
    "aria-pressed": aAll === v,
    onClick: () => setAAll(v)
  }, label))), rows === undefined && React.createElement("div", {
    className: "py-3 text-center text-[10px] text-slate-400"
  }, "読み込み中…"), rows === null && React.createElement("div", {
    className: "py-3 text-center text-[10px] text-slate-400"
  }, "ランキングは準備中です"), Array.isArray(rows) && rows.length === 0 && React.createElement("div", {
    className: "py-3 text-center text-[10px] text-slate-400"
  }, "まだ記録がありません。1番乗りを目指そう！"), React.createElement(RaidJackRankingRows, {
    rows: rows,
    myId: myId,
    renderPlace: renderPlace,
    renderIcon: renderIcon,
    cardClass: cardClass
  }))), React.createElement("div", {
    "data-raid-jack-footer": true,
    className: `${SCREEN_FOOTER_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:sticky [@media(orientation:landscape)_and_(max-height:520px)]:bottom-0 [@media(orientation:landscape)_and_(max-height:520px)]:z-20 [@media(orientation:landscape)_and_(max-height:520px)]:-mx-4 [@media(orientation:landscape)_and_(max-height:520px)]:-mb-4 [@media(orientation:landscape)_and_(max-height:520px)]:px-4 [@media(orientation:landscape)_and_(max-height:520px)]:pb-3 [@media(orientation:landscape)_and_(max-height:520px)]:bg-slate-950 [@media(orientation:landscape)_and_(max-height:520px)]:shadow-[0_32px_0_0_#020617]`
  }, tab === 'a' && open && isOpenTier && !closedTier && remaining > 0 && Array.isArray(ways) && ways.length > 1 ? React.createElement(React.Fragment, null, React.createElement("div", {
    "data-raid-ways-note": true,
    className: "mb-1 text-center text-[11px] font-bold leading-snug text-slate-200 [@media(max-height:720px)]:hidden"
  }, "どれで挑んでも、今日の残り ", React.createElement("b", {
    className: "text-white"
  }, remaining), " 回から1回使います"), React.createElement("div", {
    "data-raid-ways": ways.join(' '),
    className: `grid ${compact ? 'gap-1.5' : 'gap-2'} ${ways.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`
  }, ways.map(way => {
    const w = RAID_WAY_BUTTONS[way];
    return w ? React.createElement("button", {
      type: "button",
      key: way,
      [w.data]: true,
      onClick: () => onChallenge(tab, current, way),
      "data-raid-way-plate": way,
      className: "mhg-plate thin",
      style: {
        flexDirection: 'column',
        gap: 2,
        minHeight: 48,
        padding: '3px 3px 2px',
        minWidth: 0
      }
    }, React.createElement("img", {
      src: w.img,
      alt: "",
      draggable: false,
      className: "block aspect-[4/3] w-full rounded-lg object-cover [@media(max-height:720px)]:aspect-[2/1] [@media(orientation:landscape)_and_(max-height:520px)]:hidden",
      style: {
        objectPosition: w.pos
      }
    }), React.createElement("span", {
      className: "block w-full whitespace-nowrap text-center text-[11px] font-black leading-tight tracking-tight max-[359px]:text-[10px] max-[359px]:tracking-tighter"
    }, w.label)) : null;
  }))) : tab === 'a' && open && isOpenTier && !closedTier && remaining > 0 && !Array.isArray(ways) && (RELEASE_FLAGS.raidJackRhythm === true || forced) ? React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-raid-jack-challenge": true,
    onClick: () => onChallenge(tab, current, 'battle'),
    className: "min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[44px] rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-2 text-[12px] font-black leading-tight text-white active:scale-95"
  }, "バトルで", React.createElement("br", {
    className: "[@media(orientation:landscape)_and_(max-height:520px)]:hidden"
  }), "挑戦する"), React.createElement("button", {
    type: "button",
    "data-raid-jack-challenge-rhythm": true,
    onClick: () => onChallenge(tab, current, 'rhythm'),
    className: "min-h-[48px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[44px] rounded-2xl border-2 border-fuchsia-300/70 bg-fuchsia-800 px-2 text-[12px] font-black leading-tight text-white active:scale-95"
  }, "モンヒロビートで", React.createElement("br", {
    className: "[@media(orientation:landscape)_and_(max-height:520px)]:hidden"
  }), "挑戦する")) : React.createElement(PlateButton, {
    wide: true,
    "data-raid-jack-challenge": true,
    disabled: !open || !isOpenTier || closedTier || remaining <= 0,
    onClick: () => onChallenge(tab, current, 'battle')
  }, challengeLabel)), showRanking && React.createElement(RaidJackRankingList, {
    ev: ev,
    lockedOf: lockedOf,
    eventId: eventId,
    initialTab: tab,
    initialTier: current,
    renderPlace: renderPlace,
    renderIcon: renderIcon,
    cardClass: cardClass,
    onClose: () => setShowRanking(false)
  }), showRewards && React.createElement(RaidJackRewardList, {
    ev: ev,
    lockedOf: lockedOf,
    claimed: state.claimed,
    initialTab: tab,
    onClose: () => setShowRewards(false)
  }));
};
const RAID_JACK_RANGE_TONE = ['border-red-400/70 bg-red-600 text-white', 'border-amber-300/70 bg-amber-500 text-black', 'border-emerald-300/70 bg-emerald-600 text-white', 'border-sky-300/70 bg-sky-600 text-white'];
const raidJackAptPct = (mon, range) => aptGradeToPct(mon && mon.distAptitude && mon.distAptitude[range] || 'C');
const RaidJackPrepScreen = ({
  ev = RAID_EVENT_JACK,
  kind,
  tierIndex,
  candidates,
  teachings,
  onBack,
  onStart,
  restore = null,
  onOpenDetail,
  onOpenTeachingDetail
}) => {
  const isB = kind === 'b';
  const maxTeach = RAID_JACK_TEACHING_MAX;
  const tier = ev.tierAt(kind, tierIndex);
  const list = Array.isArray(candidates) ? candidates : [];
  const keyOf = mon => String(mon.masuId || mon.id);
  const monOf = k => k ? list.find(m => keyOf(m) === k) || null : null;
  const ranges = RANGE_LABELS.map((_, i) => i);
  const [slotKeys, setSlotKeys] = useState(() => {
    const keys = restore && Array.isArray(restore.slotKeys) ? restore.slotKeys : [];
    return ranges.map(i => typeof keys[i] === 'string' && list.some(m => keyOf(m) === keys[i]) ? keys[i] : null);
  });
  const [heroRange, setHeroRange] = useState(() => restore && Number.isInteger(restore.heroRange) ? restore.heroRange : null);
  const [pickRange, setPickRange] = useState(() => {
    const keys = restore && Array.isArray(restore.slotKeys) ? restore.slotKeys : [];
    const i = ranges.findIndex(r => !keys[r]);
    return i < 0 ? null : i;
  });
  const [step, setStep] = useState('party');
  const [teachIds, setTeachIds] = useState(() => restore && Array.isArray(restore.teachIds) ? restore.teachIds : (Array.isArray(teachings) ? teachings : []).slice(0, maxTeach).map(t => t.id));
  const slotMons = slotKeys.map(monOf);
  const heroIdx = Number.isInteger(heroRange) && slotMons[heroRange] ? heroRange : slotMons.filter(Boolean).length === 1 ? slotMons.findIndex(Boolean) : -1;
  const hero = heroIdx >= 0 ? slotMons[heroIdx] : null;
  const placedCount = slotMons.filter(Boolean).length;
  const [partnerRange, setPartnerRange] = useState(() => restore && Number.isInteger(restore.partnerRange) ? restore.partnerRange : null);
  const heroIsOrihime = !!hero && (hero.baseId || hero.id) === ORIHIME_MONSTER_ID;
  const partnerIdx = heroIsOrihime ? Number.isInteger(partnerRange) && partnerRange !== heroIdx && slotMons[partnerRange] ? partnerRange : orihimeAutoPartnerSlot(slotMons, heroIdx) : null;
  const partnerChosen = heroIsOrihime && Number.isInteger(partnerRange) && partnerRange === partnerIdx;
  const nextEmpty = (keys, from) => {
    for (let n = 1; n <= 4; n++) {
      const r = (from + n) % 4;
      if (!keys[r]) return r;
    }
    return null;
  };
  const removeAt = r => {
    const next = [...slotKeys];
    next[r] = null;
    setSlotKeys(next);
    if (heroRange === r) setHeroRange(null);
    if (partnerRange === r) setPartnerRange(null);
    setPickRange(r);
  };
  const pickMon = mon => {
    const k = keyOf(mon);
    const at = slotKeys.indexOf(k);
    if (at >= 0) {
      removeAt(at);
      return;
    }
    const r = Number.isInteger(pickRange) && !slotKeys[pickRange] ? pickRange : nextEmpty(slotKeys, 3);
    if (r == null) return;
    const next = [...slotKeys];
    next[r] = k;
    setSlotKeys(next);
    setPickRange(nextEmpty(next, r));
  };
  const pickSlot = r => {
    if (slotKeys[r]) removeAt(r);else setPickRange(r);
  };
  const party = hero ? [hero, ...slotMons.filter((m, i) => m && i !== heroIdx)] : [];
  const teachGrowTurns = RAID_JACK_LEVEL_UP_TURNS.slice(0, RAID_JACK_TEACHING_MAX_LEVEL);
  const teachDetailInfo = isB ? {
    startLevel: RAID_JACK_TEACHING_MAX_LEVEL,
    note: `このイベントでは Lv.${RAID_JACK_TEACHING_MAX_LEVEL}(最大)から始まります。戦闘中は成長しません`
  } : {
    startLevel: 0,
    note: `このイベントでは Lv.0 から始まり、${teachGrowTurns.join('・')}ターン目に1段階ずつ強くなります(最大 Lv.${RAID_JACK_TEACHING_MAX_LEVEL})`
  };
  const toggleTeach = id => setTeachIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length >= maxTeach ? maxTeach === 1 ? [id] : prev : [...prev, id]);
  const faceOf = (mon, cls) => {
    const face = friendsFaceIconOf(mon.baseId || mon.id);
    return face ? React.createElement(BreederIcon, {
      src: face.src,
      id: face.id,
      className: `${cls} bg-slate-800`
    }) : React.createElement("img", {
      src: mon.faceIconUrl || mon.iconUrl || mon.imgUrl,
      alt: "",
      className: `${cls} rounded-full bg-slate-800 object-contain`
    });
  };
  const pctTone = v => v > 0 ? 'text-emerald-300' : v < 0 ? 'text-rose-300' : 'text-slate-300';
  const rangeChip = (r, extra = '') => React.createElement("span", {
    className: `inline-flex h-4 min-w-4 items-center justify-center rounded-full border px-0.5 text-[9px] font-black leading-none ${RAID_JACK_RANGE_TONE[r]} ${extra}`
  }, RANGE_LABELS[r]);
  const tile = mon => {
    const k = keyOf(mon);
    const at = slotKeys.indexOf(k);
    const role = at < 0 ? null : 'placed';
    const showR = at >= 0 ? at : pickRange;
    const pct = Number.isInteger(showR) ? raidJackAptPct(mon, showR) : null;
    return React.createElement("div", {
      key: k,
      className: "relative"
    }, React.createElement("button", {
      type: "button",
      onClick: () => pickMon(mon),
      "data-raid-mon": k,
      "data-raid-mon-role": role || undefined,
      "data-raid-mon-range": at >= 0 ? at : undefined,
      "aria-pressed": !!role,
      className: `flex w-full flex-col items-center rounded-xl border-2 p-1 text-center active:scale-95 ${role ? 'border-sky-300 bg-sky-950/60' : 'border-white/10 bg-slate-900/60'}`
    }, faceOf(mon, 'h-12 w-12'), React.createElement(RaidJackFitName, {
      label: mon.name
    }), monsterTypeProtoOn() && (() => {
      const t = MONSTER_TYPES[monsterTypeOf(mon.baseId || mon.id).main];
      return t ? React.createElement("span", {
        "data-raid-mon-type": monsterTypeOf(mon.baseId || mon.id).main,
        className: "mt-0.5 flex w-full items-center justify-center gap-px truncate rounded-full border border-white/15 bg-black/30 px-0.5 text-[8px] font-black leading-[12px] tracking-tight text-slate-200"
      }, React.createElement("span", {
        "aria-hidden": "true"
      }, cardIconNode(t.icon, 8)), t.label) : null;
    })(), pct != null && React.createElement("span", {
      "data-raid-mon-apt": showR,
      className: "mt-0.5 flex items-center gap-0.5"
    }, rangeChip(showR), React.createElement("span", {
      className: `text-[9px] font-black tabular-nums ${pctTone(pct)}`
    }, formatAptPct(pct)))), role && React.createElement("span", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute -left-1 -top-1 rounded-full border border-sky-200 bg-sky-600 px-1 text-[9px] font-black leading-[14px] text-white shadow"
    }, RANGE_LABELS[at], "に置いた"), typeof onOpenDetail === 'function' && React.createElement("button", {
      type: "button",
      "data-raid-detail": k,
      "aria-label": `${mon.name}の詳細を見る`,
      onClick: e => {
        e.stopPropagation();
        onOpenDetail(mon);
      },
      className: "mh-hit-expand absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-sky-300/60 bg-slate-800 text-[11px] font-black leading-none text-sky-200 shadow active:scale-90"
    }, "i"));
  };
  const slot = r => {
    const mon = slotMons[r];
    const active = step === 'party' && !mon && pickRange === r;
    const isHero = mon && step !== 'party' && r === heroIdx;
    const heroPick = step === 'hero' && !!mon;
    const pct = mon ? raidJackAptPct(mon, r) : null;
    return React.createElement("div", {
      key: r,
      className: "relative min-w-0"
    }, React.createElement("button", {
      type: "button",
      "data-raid-slot": r,
      "data-raid-slot-active": active ? 'true' : undefined,
      onClick: () => {
        if (step === 'hero') {
          if (mon) {
            if (r !== heroRange) setPartnerRange(null);
            setHeroRange(r);
          }
          return;
        }
        if (step === 'teach') {
          setStep('hero');
          return;
        }
        pickSlot(r);
      },
      "data-raid-slot-hero": isHero ? 'true' : undefined,
      disabled: step === 'hero' && !mon,
      "aria-label": step === 'party' ? mon ? `${RANGE_LABELS[r]}距離の${mon.name}を外す` : `${RANGE_LABELS[r]}距離に置くモンスターを選ぶ` : mon ? `${mon.name}を勇者モンにする` : `${RANGE_LABELS[r]}距離は空き`,
      className: `flex w-full min-w-0 flex-col items-center rounded-xl border-2 p-1 ${mon ? 'pb-2.5' : ''} text-center active:scale-95 ${active ? 'border-orange-300 bg-orange-900/40 shadow-[0_0_10px_rgba(253,186,116,.55)]' : mon ? isHero ? 'border-amber-300 bg-amber-900/50 shadow-[0_0_10px_rgba(252,211,77,.55)]' : heroPick ? 'border-amber-200/50 bg-sky-950/40' : 'border-sky-300/60 bg-sky-950/40' : 'border-dashed border-white/20 bg-slate-900/40'}`
    }, React.createElement("span", {
      className: "flex items-center gap-0.5"
    }, rangeChip(r), React.createElement("span", {
      className: "text-[9px] font-black text-slate-200"
    }, "距離")), mon ? faceOf(mon, 'mt-0.5 h-10 w-10 [@media(max-height:640px)]:h-8 [@media(max-height:640px)]:w-8') : React.createElement("span", {
      className: `mt-0.5 flex h-10 w-10 [@media(max-height:640px)]:h-8 [@media(max-height:640px)]:w-8 items-center justify-center rounded-full border border-dashed text-[16px] font-black ${active ? 'border-orange-200 text-orange-100' : 'border-white/25 text-slate-500'}`
    }, "+"), React.createElement(RaidJackFitName, {
      label: mon ? mon.name : active ? 'ここに入る' : '空き'
    }), React.createElement("span", {
      "data-raid-slot-apt": mon ? r : undefined,
      className: `text-[10px] font-black leading-tight tabular-nums ${mon ? pctTone(pct) : 'text-slate-600'}`
    }, mon ? formatAptPct(pct) : '—'), mon && step === 'party' && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute right-1 top-[18px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-700 text-[9px] font-black leading-none text-slate-100"
    }, "×")), isHero && React.createElement("span", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-amber-500 px-1 text-[9px] font-black leading-[14px] text-black shadow"
    }, "👑勇者"), heroPick && !isHero && React.createElement("span", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/30 bg-slate-800 px-1 text-[9px] font-black leading-[14px] text-slate-200 shadow"
    }, "押して👑"));
  };
  const guide = step === 'hero' ? hero ? `${hero.name}が勇者モンです。ほかのモンスターを押すと替えられます` : '勇者モンにするモンスターを、上の枠から1体選んでください' : placedCount === 0 ? '好きな距離の枠を押してから、下の一覧で置くモンスターを選んでください(どの順でもOK)' : Number.isInteger(pickRange) && placedCount < 4 ? `次は${RANGE_LABELS[pickRange]}距離(ほかの枠を押すとそこに置けます)。全部で${1 + RAID_JACK_ALLY_MAX}体まで` : '置けました。枠を押すとそのモンスターを外せます。勇者モンは次で選びます';
  const heroAboutText = '戦いの主役になる1体です。ちから・丈夫さは勇者モンをもとに、供モンのぶんが足されます。勇者モンを置いた距離から戦いが始まり、少しだけ狙われやすくなります(🔥)。';
  const raidRuleText = `ライフ ${tier.hp.toLocaleString()} / 技 ${tier.actionCount}本 / 20ターンで終わります。始めると今日の挑戦回数を1回使います。途中でやめても回数は戻りませんが、そこまでのダメージは記録されます。`;
  const partyRow = React.createElement("section", {
    className: "mb-2 shrink-0 rounded-2xl border border-orange-300/30 bg-black/30 p-2 [@media(max-height:640px)]:mb-1 [@media(max-height:640px)]:py-1.5",
    "data-raid-party": true
  }, React.createElement("div", {
    className: `mb-1 flex flex-wrap items-baseline gap-x-1 text-[11px] font-black text-orange-200 ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
  }, "いまの編成と距離", React.createElement("span", {
    className: "text-[9px] font-normal text-slate-300 [@media(max-height:640px)]:hidden"
  }, "%はその距離での適性(その距離に立つモンスターのぶんだけ効きます)")), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 pb-1.5 pt-1"
  }, ranges.map(r => slot(r))), step !== 'teach' && React.createElement("div", {
    "data-raid-guide": true,
    title: guide,
    className: `mt-1.5 rounded-lg bg-orange-950/40 px-2 py-1 text-[10px] font-bold text-orange-100 [@media(max-height:640px)]:mt-1 [@media(max-height:640px)]:line-clamp-2 [@media(max-height:640px)]:py-0.5 [@media(max-height:640px)]:leading-snug ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`,
    style: JA_LABEL_STYLE
  }, jaWrap(guide)), step === 'hero' && heroIsOrihime && Number.isInteger(partnerIdx) && React.createElement("div", {
    "data-raid-orihime-partner-row": true,
    className: "mt-1 flex items-center gap-1 text-[10px] font-black text-sky-100"
  }, React.createElement("span", {
    className: "shrink-0"
  }, "🎐相方", partnerChosen ? '' : '(自動)'), ranges.filter(r => r !== heroIdx && slotMons[r]).map(r => React.createElement("button", {
    key: r,
    type: "button",
    "data-raid-orihime-partner-pick": r,
    "aria-pressed": partnerIdx === r,
    onClick: () => setPartnerRange(r),
    className: `flex min-h-[32px] min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border-2 px-1 active:scale-95 ${partnerIdx === r ? 'border-sky-300 bg-sky-800/70 text-white' : 'border-white/10 bg-slate-900/60 text-slate-200'}`
  }, rangeChip(r), React.createElement("span", {
    className: "min-w-0 truncate"
  }, slotMons[r].masuName || slotMons[r].name)))));
  return React.createElement("div", {
    className: `${SCREEN_SHELL_CLASS} overflow-hidden`,
    "data-raid-jack-prep": true,
    "data-raid-prep-step": step
  }, React.createElement(ScreenHead, {
    title: `${tier.name}に挑む`,
    icon: ev.icon,
    accent: "text-orange-200",
    onBack: step === 'teach' ? () => setStep('hero') : step === 'hero' ? () => setStep('party') : onBack,
    note: step === 'teach' ? '③ アシカを選ぶ' : step === 'hero' ? '② 勇者モンを選ぶ' : `① ${isB ? 'マスモン' : 'ベースモン'}を距離に置く・20ターン勝負`
  }), partyRow, React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-3`,
    "data-raid-prep-list": true
  }, step === 'party' && React.createElement("section", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-orange-200"
  }, "モンスター", React.createElement("span", {
    className: "ml-1 text-[9px] font-normal text-slate-300"
  }, "押すと上の光っている距離に入ります。右上の ", React.createElement("b", {
    className: "text-sky-200"
  }, "i"), " で詳細が見られます")), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 pt-1 min-[360px]:grid-cols-5"
  }, list.map(mon => tile(mon))), list.length === 0 && React.createElement("div", {
    className: "py-2 text-center text-[10px] text-slate-400"
  }, "編成できるモンスターがいません")), step === 'hero' && React.createElement("section", {
    className: "rounded-2xl border border-amber-300/30 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-200 [@media(orientation:landscape)_and_(max-height:520px)]:hidden",
    "data-raid-hero-step": true
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-amber-200"
  }, "👑 勇者モンとは"), React.createElement("div", null, heroAboutText)), step === 'hero' && React.createElement("details", {
    className: "hidden rounded-2xl border border-amber-300/30 bg-black/30 px-3 py-0 text-[10px] leading-relaxed text-slate-200 [@media(orientation:landscape)_and_(max-height:520px)]:block",
    "data-raid-hero-step-compact": true
  }, React.createElement("summary", {
    className: "flex min-h-[30px] cursor-pointer list-none items-center gap-1 text-[11px] font-black text-amber-200"
  }, "👑 勇者モンとは・挑戦回数", React.createElement("span", {
    className: "ml-auto text-[10px] font-bold text-slate-300"
  }, "詳しく ▾")), React.createElement("div", {
    className: "mt-1"
  }, heroAboutText), React.createElement("div", {
    className: "mt-1 pb-1 text-slate-300"
  }, raidRuleText)), step === 'hero' && heroIsOrihime && React.createElement("section", {
    className: "rounded-2xl border border-sky-300/40 bg-sky-950/30 p-3 text-[10px] leading-relaxed text-slate-200 [@media(max-height:640px)]:hidden",
    "data-raid-orihime-partner": true
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-sky-200"
  }, "🎐 相方を選ぶ(天河の契り)"), React.createElement("div", {
    className: "mb-1.5",
    style: JA_WRAP_STYLE
  }, jaWrap(`上の「🎐相方」で、${hero.masuName || hero.name}の相方を1体えらびます。相方との距離の差(1〜3)で効き目が変わります。えらばなければ、いちばん近いモンスターが相方になります。`)), !Number.isInteger(partnerIdx) && React.createElement("div", {
    className: "text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('ほかの距離にもモンスターを置くと、相方を選べます。')), Number.isInteger(partnerIdx) && React.createElement("div", {
    className: "mt-1 text-[9px] text-sky-100"
  }, partnerChosen ? '相方' : '相方(自動)', ": ", slotMons[partnerIdx].masuName || slotMons[partnerIdx].name, "・距離の差 ", Math.abs(partnerIdx - heroIdx))), step === 'teach' && React.createElement("section", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3",
    "data-raid-teach-step": true
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-black text-orange-200"
  }, "アシカ(", maxTeach, "つまで)", React.createElement("span", {
    className: "ml-1 text-[9px] text-slate-300"
  }, teachIds.length, " / ", maxTeach), typeof onOpenTeachingDetail === 'function' && React.createElement("span", {
    className: "ml-1 text-[9px] font-normal text-slate-300"
  }, "右上の ", React.createElement("b", {
    className: "text-sky-200"
  }, "i"), " で効果が見られます")), React.createElement("div", {
    className: "text-[9px] text-slate-300"
  }, isB ? '最大レベルから始まります(戦闘中は成長しません)' : '固有技は3・5・8・11ターン目に2段階ずつ、アシカは3・5ターン目に1段階ずつ強くなります(3枚まで選べます)'), React.createElement("div", {
    className: "mt-1 grid grid-cols-4 gap-1.5"
  }, (Array.isArray(teachings) ? teachings : []).map(t => React.createElement("div", {
    key: t.id,
    className: "relative"
  }, React.createElement("button", {
    type: "button",
    "data-raid-teach": t.id,
    onClick: () => toggleTeach(t.id),
    className: `flex w-full flex-col items-center rounded-xl border-2 p-1 text-center active:scale-95 ${teachIds.includes(t.id) ? 'border-orange-300 bg-orange-950/50' : 'border-white/10 bg-slate-900/60'}`
  }, cardIconNode(t.icon, 40, t.id), React.createElement(RaidJackFitName, {
    label: t.baseName
  })), typeof onOpenTeachingDetail === 'function' && React.createElement("button", {
    type: "button",
    "data-raid-teach-detail": t.id,
    "aria-label": `${t.baseName}の効果を見る`,
    onClick: e => {
      e.stopPropagation();
      onOpenTeachingDetail(t, teachDetailInfo);
    },
    className: "mh-hit-expand absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-sky-300/60 bg-slate-800 text-[11px] font-black leading-none text-sky-200 shadow active:scale-90"
  }, "i"))))), React.createElement("div", {
    className: `rounded-2xl border border-white/10 bg-black/30 p-3 text-[10px] text-slate-300 ${step === 'hero' ? '[@media(orientation:landscape)_and_(max-height:520px)]:hidden' : ''}`
  }, raidRuleText)), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, step === 'party' ? React.createElement("button", {
    type: "button",
    "data-raid-prep-next": true,
    disabled: placedCount === 0,
    onClick: () => setStep('hero'),
    className: "w-full min-h-[48px] rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400"
  }, placedCount > 0 ? '次へ(勇者モンを選ぶ)' : '距離にモンスターを置いてください') : React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-raid-prep-back": true,
    onClick: () => setStep(step === 'teach' ? 'hero' : 'party'),
    className: "min-h-[48px] shrink-0 rounded-2xl border-2 border-white/15 bg-slate-800 px-3 text-[12px] font-black text-slate-100 active:scale-95"
  }, step === 'teach' ? '← 勇者モン' : '← 置き直す'), step === 'hero' ? React.createElement("button", {
    type: "button",
    "data-raid-prep-hero-next": true,
    disabled: !hero,
    onClick: () => setStep('teach'),
    className: "min-h-[48px] flex-1 rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400"
  }, hero ? '次へ(アシカを選ぶ)' : '勇者モンを選んでください') : React.createElement("button", {
    type: "button",
    "data-raid-prep-start": true,
    disabled: !hero,
    onClick: () => onStart({
      party,
      teachingIds: teachIds,
      slots: slotMons,
      heroSlot: heroIdx,
      partnerSlot: partnerIdx,
      restore: {
        slotKeys,
        heroRange: heroIdx,
        teachIds,
        partnerRange
      }
    }),
    className: "min-h-[48px] flex-1 rounded-2xl border-2 border-orange-300/70 bg-orange-700 px-3 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400"
  }, "この編成で挑戦する"))));
};
const XMAS_SPECIAL_OPEN = true;
const xmasSpecialKey = 'mh_xmas_special_2026_v1';
const xmasArtFiles = {
  armed: 'images/xmas-special-2026/armed.webp',
  bare: 'images/xmas-special-2026/bare.webp',
  bouquet: 'images/xmas-special-2026/bouquet.webp',
  bracelet: 'images/xmas-special-2026/bracelet.webp',
  flowers: 'images/xmas-special-2026/flowers.webp',
  g01: 'images/xmas-special-2026/g01.webp',
  g02: 'images/xmas-special-2026/g02.webp',
  g03: 'images/xmas-special-2026/g03.webp',
  g04a: 'images/xmas-special-2026/g04a.webp',
  g04b: 'images/xmas-special-2026/g04b.webp',
  g04c: 'images/xmas-special-2026/g04c.webp',
  g04d: 'images/xmas-special-2026/g04d.webp',
  g04e: 'images/xmas-special-2026/g04e.webp',
  g05: 'images/xmas-special-2026/g05.webp',
  g08: 'images/xmas-special-2026/g08.webp',
  g10: 'images/xmas-special-2026/g10.webp',
  g12: 'images/xmas-special-2026/g12.webp',
  g13: 'images/xmas-special-2026/g13.webp',
  g14: 'images/xmas-special-2026/g14.webp',
  halo: 'images/xmas-special-2026/halo.webp',
  joy: 'images/xmas-special-2026/joy.webp',
  memory1: 'images/xmas-special-2026/memory1.webp',
  memory2: 'images/xmas-special-2026/memory2.webp',
  memory3: 'images/xmas-special-2026/memory3.webp',
  memory4: 'images/xmas-special-2026/memory4.webp',
  sleep: 'images/xmas-special-2026/sleep.webp',
  sword: 'images/xmas-special-2026/sword.webp',
  t01: 'images/xmas-special-2026/t01.webp',
  t02: 'images/xmas-special-2026/t02.webp',
  weak: 'images/xmas-special-2026/weak.webp',
  worry: 'images/xmas-special-2026/worry.webp'
};
const xmasArt = name => xmasArtFiles[name];
function xmasLab(scene) {
  if (/入口/.test(scene)) return ['images/xmas-special-2026/lab-entry.webp', '50% 69%'];
  if (/処置室/.test(scene)) return ['images/xmas-special-2026/lab-treatment.webp', '56.6% 43%'];
  if (/モンスターたちの部屋|^研究所／過去の記憶/.test(scene)) return ['images/xmas-special-2026/lab-playroom.webp', '54% 68%'];
  if (/深夜/.test(scene)) return ['images/xmas-special-2026/lab-night.webp', '50% 51%'];
  return ['images/xmas-special-2026/lab-day.webp', '50% 51%'];
}
const xmasSpecialSe = {
  'シャッター音': 'audio/se-flower-story-shutter.mp3',
  '軽快なクリスマスのメロディ': 'audio/se-flower-story-toy-santa.mp3',
  'マイクの音': 'audio/se-flower-story-mic-check.mp3',
  '拍手と歓声': 'audio/se-flower-story-cheer-claps.mp3',
  '笑い声と拍手': 'audio/se-flower-story-laugh-claps.mp3',
  '拍手': 'audio/se-flower-story-applause.mp3',
  '爆発音': 'audio/se-flower-story-lab-blast.mp3'
};
function xmasRestore(raw) {
  const last = Number.isInteger(raw?.last) && raw.last >= 0 && raw.last <= 13 ? raw.last : 0;
  const chapter = Number.isInteger(raw?.chapter) && raw.chapter >= 0 && raw.chapter <= last ? raw.chapter : last;
  const line = Number.isInteger(raw?.line) && raw.line >= 0 && raw.line < 10000 ? raw.line : 0;
  return {
    last,
    chapter,
    line,
    thoughts: raw?.thoughts !== false
  };
}
let xmasBookmarkWrite = Promise.resolve(true);
async function xmasReadBookmark() {
  await xmasBookmarkWrite;
  const saved = await storeGet(xmasSpecialKey, undefined);
  return xmasRestore(saved === undefined && hasWinStorage() ? reloadReadJson(xmasSpecialKey) : saved);
}
const xmasCuts = {
  2: [[79, 100, 'g01']],
  4: [[187, 195, 'g05']],
  5: [[362, 380, 'g02']],
  6: [[149, 178, 'g12'], [371, 378, 'g14']],
  7: [[203, 203, 'memory1'], [204, 204, 'memory4']],
  11: [[20, 31, 'g03'], [272, 279, 'g08']],
  12: [[35, 60, 'g04a'], [61, 61, 'g04b'], [99, 109, 'g04a'], [110, 118, 'g04b'], [119, 128, 'g04c'], [129, 132, 'g04d'], [133, 139, 'g04e']],
  13: [[78, 95, 'g10']],
  14: [[38, 43, 'memory1'], [74, 79, 'memory2'], [97, 100, 'memory3'], [116, 122, 'g13'], [146, 157, 'memory4']]
};
function xmasVisible(row, episode, progress) {
  const who = row[1];
  return episode === 14 || !who.includes('心の声') || progress.thoughts && (!who.endsWith('*') || progress.last === 13);
}
function xmasForm(n, i) {
  if (n === 11 && i >= 20 && i < 332) {
    if (i < 50 || i >= 242 && i < 248) return 'bouquet';
    return i >= 248 && i < 308 ? 'armed' : 'bare';
  }
  return n < 5 || n === 5 && i < 353 || n === 14 || n === 12 && i >= 35 && i < 133 ? 'halo' : 'flowers';
}
const XmasSpecial = ({
  onClose
}) => {
  const [book, setBook] = useState(null);
  const [progress, setProgress] = useState(xmasRestore);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [unsaved, setUnsaved] = useState(false);
  const [hide, setHide] = useState(false);
  const [index, setIndex] = useState(false);
  const latestWrite = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    const script = fetch('data/xmas-special-2026.json', {
      signal: controller.signal
    }).then(r => r.json());
    Promise.all([script, xmasReadBookmark()]).then(([data, saved]) => {
      if (data.length !== 14 || !data.every(x => Array.isArray(x[1]) && x[1].length)) throw Error();
      if (controller.signal.aborted) return;
      setProgress(saved);
      setBook(data);
    }).catch(() => {
      if (!controller.signal.aborted) setError('読み込めませんでした。イベントから開き直してください。');
    });
    return () => {
      controller.abort();
      latestWrite.current = null;
    };
  }, []);
  const save = change => {
    const next = {
      ...progress,
      ...change
    };
    setProgress(next);
    const write = xmasBookmarkWrite.then(() => storeSet(xmasSpecialKey, next)).catch(() => false);
    xmasBookmarkWrite = latestWrite.current = write;
    write.then(ok => {
      if (latestWrite.current === write) setUnsaved(!ok);
    });
  };
  const {
    chapter,
    last,
    thoughts,
    line
  } = progress;
  const n = chapter + 1;
  const rows = book?.[chapter][1];
  const i = rows && line < rows.length ? line : 0;
  const [body, who, scene, music, se] = rows?.[i] || [];
  const cg = xmasCuts[n]?.find(([a, b]) => i >= a && i <= b)?.[2];
  const open = (ch, start = 0) => {
    const pages = book[ch][1];
    if (start >= pages.length) start = 0;
    while (start < pages.length - 1 && !xmasVisible(pages[start], ch + 1, progress)) start++;
    save({
      chapter: ch,
      line: start
    });
    setReading(true);
    setIndex(false);
    setHide(false);
  };
  const move = delta => {
    let k = i + delta;
    while (rows[k] && !xmasVisible(rows[k], n, progress)) k += delta;
    if (rows[k]) save({
      line: k
    });else if (delta > 0) {
      const next = Math.min(n, 13);
      save({
        last: Math.max(last, next),
        chapter: next,
        line: 0
      });
      setReading(false);
      setHide(false);
    }
  };
  useXmasSpecialSound(reading, music, se, chapter, i);
  return React.createElement("div", {
    className: "mh-flower"
  }, React.createElement("style", null, `
      .mh-flower{position:fixed;inset:0;z-index:90;isolation:isolate;display:flex;flex-direction:column;color:#fff9e7;background:radial-gradient(ellipse at top,#325981,#101932 75%);padding:max(env(safe-area-inset-top),6px) max(env(safe-area-inset-right),10px) max(env(safe-area-inset-bottom),10px) max(env(safe-area-inset-left),10px);font-weight:700}
      .mh-flower button{touch-action:manipulation;min-height:44px}
      .mh-flower button:active{transform:translateY(2px)}
      .mh-flower header button,.fl-prev{color:white;text-shadow:0 1px 3px #000;font-size:13px;padding:0 10px}
      .mh-flower header{background:linear-gradient(#081120da,transparent);margin:-6px -10px 0;padding:6px 10px 14px;text-shadow:0 1px 3px black}
      .mh-flower>[role=alert]{position:relative;z-index:3;align-self:flex-start;padding:0 8px;background:var(--mh-surface-low);color:var(--mh-text);border:1px solid var(--mh-border);border-radius:8px}
      .mh-flower header .fl-prev{position:absolute;top:calc(100% - 8px);left:min(10px,env(safe-area-inset-left,0px))}
      .fl-winter{position:absolute;inset:0;z-index:-2;background:linear-gradient(#10153355,#10153388 50%,#080e20ed),url("images/story-bg/xmas_hall_night.jpg") center/cover}
      .fl-chapter{font:900 20px/1.5 "Noto Serif CJK JP",serif;letter-spacing:.06em;color:#fff6df;text-shadow:0 2px 5px #000}
      .fl-chapter small{display:block;color:#ffdc94;font-size:13px;letter-spacing:.3em}
      .fl-choice-row{display:flex;justify-content:space-between;align-items:center;font-size:13px;border-top:1px solid #fff3;margin-top:4px}
      .fl-glow{position:absolute;inset:-20px;z-index:-1;background:center/cover;filter:blur(18px) brightness(.52)}
      @keyframes flIn{from{opacity:.25;transform:translateY(4px)}}
      @media(prefers-reduced-motion:no-preference){.fl-paper,.fl-frame>img{animation:flIn .2s ease-out}}
      .mh-flower header{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;position:relative;z-index:2}
      .fl-cover{display:flex;align-items:center;justify-content:center;flex:1;min-height:0;gap:clamp(14px,5vh,44px);flex-direction:column}
      .fl-cover>img{flex-shrink:1;max-width:none;width:calc(100% + 20px);filter:drop-shadow(0 5px 9px #090b1d);object-fit:contain;min-height:0;max-height:52vh}
      .fl-choices{display:grid;gap:10px;width:min(90%,340px);flex-shrink:0;text-align:center}
      .fl-frame{position:absolute;inset:0;overflow:hidden;z-index:-1}
      .fl-frame>img{width:100%;height:100%;object-fit:cover}
      .fl-actor{position:absolute;bottom:17%;height:67%;aspect-ratio:2/3;left:48%;transform:translateX(-50%)}
      .fl-actor>img,.fl-pet img{position:absolute;width:100%;height:100%;object-fit:contain}
      .fl-pet{position:absolute;width:min(60vw,42vh);aspect-ratio:1;bottom:21%;right:-3%}
      .mh-flower .fl-page{flex:1;min-height:0;display:flex;align-items:end;justify-content:center;padding:0;background:none;border:0;box-shadow:none;transform:none}
      .fl-paper{width:min(100%,740px);background:linear-gradient(110deg,#101c38f7,#172f52ef);border:2px solid var(--ink,#94aed1);box-shadow:0 4px 10px #03061c88;border-radius:16px;padding:14px 18px;text-align:left;font-size:clamp(15px,4.2vw,18px);line-height:1.65;min-height:128px;text-shadow:0 1px 2px #000}
      .fl-paper b{display:table;color:#10162a;background:var(--ink);padding:2px 14px;border-radius:16px;font-size:13px;margin:-28px 0 9px;box-shadow:0 2px 4px #131d38}
      .fl-paper small{float:right;color:#ffdf9a}
      @media(orientation:landscape){
        .fl-cover{flex-direction:row;gap:14px}.fl-cover>img{width:63%;max-height:100%}.fl-choices{width:32%;gap:6px}
        .fl-pet{right:18%;bottom:23%;width:52vh}.fl-actor{height:80%;left:40%;bottom:14%}
        .fl-paper{min-height:84px;padding:12px 16px;font-size:16px;line-height:1.5}
      }
    `), unsaved && React.createElement("div", {
    role: "alert"
  }, "この端末にしおりを保存できません"), !hide && React.createElement("header", null, React.createElement("button", {
    onClick: () => reading ? setReading(false) : index ? setIndex(false) : onClose()
  }, "← ", reading || index ? '表紙' : 'イベント', "へ"), reading ? React.createElement(React.Fragment, null, React.createElement("span", null, book[chapter][0].split('「')[0]), i > 0 && React.createElement("button", {
    className: "fl-prev",
    onClick: () => move(-1)
  }, "前へ"), React.createElement("button", {
    onClick: () => setHide(true)
  }, "絵を見る")) : React.createElement("span", null, "クリスマス特別編")), !reading ? index ? React.createElement("div", {
    style: {
      display: 'grid',
      gap: 9,
      overflowY: 'auto',
      padding: '16px 5%'
    }
  }, book.slice(0, last + 1).map(([title], ch) => React.createElement("button", {
    className: "mhg-plate thin",
    key: title,
    onClick: () => open(ch)
  }, title))) : React.createElement("div", {
    className: "fl-cover"
  }, React.createElement("div", {
    className: "fl-winter"
  }), React.createElement("img", {
    src: xmasArt(last === 13 ? 't02' : 't01'),
    alt: "光の輪に花が咲くまで"
  }), React.createElement("div", {
    className: "fl-choices"
  }, !book ? error || '読み込み中…' : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "fl-chapter"
  }, React.createElement("small", null, book[chapter][0].split('「')[0]), book[chapter][0].split('「')[1].slice(0, -1)), React.createElement("button", {
    className: "mhg-plate fl-go",
    onClick: () => open(chapter, line)
  }, line ? 'つづきから' : '読みはじめる'), React.createElement("div", {
    className: "fl-choice-row"
  }, React.createElement("button", {
    "aria-pressed": thoughts,
    onClick: () => save({
      thoughts: !thoughts
    })
  }, "心の声\u3000", thoughts ? 'あり' : 'なし'), React.createElement("button", {
    onClick: () => setIndex(true)
  }, "お話を選ぶ"))))) : React.createElement(React.Fragment, null, React.createElement(XmasIllustration, {
    n,
    i,
    scene,
    who,
    body,
    cg,
    hide
  }), React.createElement("button", {
    className: "fl-page",
    "aria-label": hide ? '文章に戻る' : '次へ',
    onClick: () => hide ? setHide(false) : move(1)
  }, !hide && React.createElement("span", {
    className: "fl-paper",
    key: i,
    style: {
      '--ink': who.includes('心の声') ? '#ade5ff' : who === 'みゅあ' ? '#ffbdd7' : who ? '#fdd78a' : '#97b6d6'
    }
  }, React.createElement("small", null, i === rows.length - 1 ? '表紙へ' : '▼'), who && React.createElement("b", null, who.replace('*', '')), body))));
};
const xmasSpecialExpressions = {
  1: {
    happy: [22, 23, 25, 33, 34, 51, 55, 56, 66, 71, 80, 82, 83, 90, 91, 104, 116, 125, 126, 141, 162, 173, 185],
    excited: [11, 24, 41, 43, 61, 65, 73, 74, 99, 101, 108, 118, 147, 153],
    wink: [53, 62, 92, 106, 111, 119, 121, 124, 158, 176, 184],
    surprise: [12, 13, 28, 29, 39, 40, 48, 54, 72, 77, 79, 102, 122, 145, 149, 151, 171],
    troubled: [18, 20, 21, 26, 30, 36, 47, 49, 59, 67, 68, 78, 84, 86, 94, 105, 107, 109, 155, 160, 165, 175, 177],
    angry: [35, 52, 85, 93, 112]
  },
  2: {
    happy: [16, 19, 24, 32, 39, 52, 73, 107, 137, 139, 145, 146, 188, 197, 207, 221, 242, 246, 253, 255, 274, 276, 280, 288, 299, 307, 308, 321],
    excited: [12, 22, 27, 37, 62, 64, 74, 76, 117, 120, 124, 130, 191, 198, 241, 247, 269, 278, 285, 287, 311, 313, 322],
    wink: [21, 46, 53, 114, 119, 121, 185, 217, 232, 234, 266, 291, 320],
    surprise: [13, 43, 65, 75, 102, 127, 136, 141, 157, 162, 169, 194, 196, 227, 239, 240, 254, 290, 305, 326],
    troubled: [9, 10, 33, 34, 44, 55, 66, 67, 68, 78, 147, 164, 172, 184, 201, 226, 231, 248, 250, 261, 265, 279, 293],
    angry: [36, 51, 138, 235, 256, 281]
  },
  3: {
    happy: [10, 23, 35, 39, 46, 54, 60, 64, 73, 80, 93, 107, 124, 131, 135, 146, 192, 193, 195, 197, 211, 213, 219, 228, 254, 258, 265, 266, 281],
    excited: [0, 29, 44, 48, 56, 62, 65, 71, 74, 84, 99, 106, 118, 130, 147, 159, 168, 177, 179, 189, 240, 260],
    wink: [4, 12, 37, 49, 61, 75, 88, 141, 196, 244, 263, 287],
    surprise: [3, 21, 25, 34, 38, 42, 47, 72, 87, 122, 133, 137, 161, 167, 180, 183, 218, 226, 250, 253, 261, 273, 304],
    troubled: [15, 24, 27, 31, 43, 45, 51, 57, 89, 91, 117, 123, 134, 140, 144, 148, 163, 170, 174, 194, 208, 221, 264, 267],
    angry: [18, 145, 285]
  },
  4: {
    happy: [18, 19, 42, 44, 62, 65, 81, 90, 101, 129, 140, 151, 163, 203, 217, 221, 230, 231, 269, 291, 299, 305, 348],
    excited: [4, 22, 35, 40, 94, 98, 104, 158, 225, 232, 245, 251, 276, 285, 300, 303, 309],
    wink: [107, 109, 236, 304, 306],
    surprise: [16, 26, 30, 37, 51, 61, 80, 83, 97, 112, 116, 146, 164, 206, 223, 228, 235, 258, 272, 288, 294, 307, 320, 325],
    troubled: [9, 33, 56, 89, 108, 114, 119, 122, 145, 148, 171, 224, 237, 296, 324, 328, 329, 330, 331, 343, 345, 347, 362, 364, 365, 366, 368]
  },
  5: {
    happy: [8, 15, 64, 78, 93, 108, 112, 125, 137, 144, 183, 232, 253, 255, 263, 276, 302, 333, 335, 348, 356],
    excited: [3, 14, 60, 76, 84, 89, 107, 130, 139, 184, 186, 226, 241, 260, 266, 275, 294, 303, 354],
    wink: [9, 58, 62, 98, 143, 268, 272, 299, 349],
    surprise: [32, 34, 46, 53, 63, 96, 104, 110, 118, 136, 140, 142, 185, 224, 227, 242, 243, 246, 250, 270, 273, 284, 312, 323, 327],
    troubled: [41, 43, 48, 50, 57, 99, 120, 123, 124, 149, 155, 158, 160, 163, 170, 180, 181, 187, 201, 202, 203, 204, 206, 207, 208, 210, 213, 214, 236, 239, 247, 274, 283, 287, 290, 291, 292, 313],
    angry: [65]
  },
  6: {
    happy: [0, 10, 13, 38, 57, 66, 77, 105, 127, 128, 137, 143, 147, 148, 180, 184, 185, 187, 197, 225, 235, 242, 265, 275, 289, 297, 303, 305, 328, 331, 344, 348, 352, 363, 367, 369, 398, 405, 418, 425],
    excited: [6, 14, 18, 46, 59, 70, 88, 124, 144, 145, 182, 196, 211, 220, 259, 266, 286, 293, 309, 318, 336, 388, 391, 408, 419, 422, 428],
    wink: [17, 33, 43, 62, 67, 74, 99, 116, 181, 188, 198, 214, 237, 247, 288, 307, 315, 340, 351, 366, 386],
    surprise: [9, 22, 24, 55, 60, 64, 69, 75, 76, 101, 107, 134, 139, 201, 215, 219, 224, 232, 236, 244, 248, 249, 250, 257, 267, 282, 291, 311, 316, 327, 332, 334, 338, 345, 347, 349, 350, 356, 370, 404, 406, 421],
    troubled: [8, 54, 63, 65, 72, 78, 98, 106, 112, 115, 213, 216, 222, 226, 241, 246, 276, 278, 279, 287, 292, 308, 323, 324, 329, 342, 346, 407, 409, 411],
    angry: [25, 56, 71, 97, 231, 243, 251, 254, 310, 330]
  },
  7: {
    happy: [6, 21, 27, 33, 47, 66, 79, 81, 101, 109, 140, 146, 161, 165, 197, 208, 235, 243],
    excited: [0, 2, 7, 15, 19, 25, 30, 61, 65, 103, 108, 121, 147, 156, 162, 169, 198, 217],
    wink: [3, 23, 34, 80, 107, 145, 195],
    surprise: [1, 35, 38, 43, 59, 77, 93, 159, 168, 222, 234],
    troubled: [26, 28, 36, 46, 75, 84, 86, 88, 89, 90, 158, 178, 184, 187]
  },
  8: {
    happy: [11, 13, 26, 50, 85, 100, 110, 242],
    excited: [20, 21, 49, 52, 83],
    surprise: [3, 16, 25, 37, 56, 65, 79, 81, 88, 109, 138, 153, 159, 169, 190],
    troubled: [34, 45, 47, 62, 67, 69, 75, 97, 118, 126, 129, 130, 131, 133, 134, 136, 141, 142, 149, 151, 152, 154, 155, 161, 163, 168, 171, 172, 179, 182, 185, 188, 189, 192, 193, 198, 199, 202, 203, 206, 209, 218, 238]
  },
  9: {
    surprise: [100, 106, 111, 117, 120, 125, 126, 130, 134, 136, 296, 298, 305],
    troubled: [101, 104, 109, 114, 116, 118, 121, 123, 128, 129, 132, 133, 137, 143, 145, 146, 301, 311, 315, 316],
    crying: [122, 299, 323, 324, 326],
    angry: [138, 148, 290, 292, 306]
  },
  10: {
    excited: [154, 263],
    surprise: [15, 24, 26, 27, 33, 69, 81, 84, 99, 116, 132, 142, 145, 168, 181, 185, 194, 202, 259, 275, 281, 286, 321, 322, 339],
    troubled: [5, 31, 39, 42, 55, 57, 58, 61, 62, 63, 75, 76, 78, 92, 93, 94, 95, 103, 110, 111, 117, 119, 120, 163, 172, 174, 195, 199, 203, 210, 219, 237, 239, 269, 293, 296, 298, 315, 317, 329, 332, 333],
    crying: [30, 176, 217, 252],
    angry: [20, 41, 43, 46, 49, 51, 86, 87, 100, 101, 104, 121, 122, 205, 208, 282, 288, 308, 324, 343]
  },
  11: {
    happy: [57, 74, 92, 101, 107, 125, 202, 217, 304, 318, 320],
    excited: [61, 73, 131, 135, 144, 205, 310, 314],
    surprise: [9, 46, 54, 59, 64, 70, 86, 103, 115, 147, 153, 158, 168, 283, 286, 288, 327],
    troubled: [36, 68, 71, 108, 117, 118, 163, 169, 173, 188, 189, 190, 195, 197, 301],
    crying: [80, 332],
    angry: [121, 126, 132, 206, 220]
  },
  12: {
    happy: [161, 162, 184, 195, 201, 202, 208, 212, 250, 252],
    excited: [199, 251, 253],
    wink: [192, 210],
    surprise: [15, 25, 144, 198, 233, 243, 255],
    troubled: [0, 4, 5, 8, 12, 17, 22, 146, 175, 178, 179, 206, 209, 225, 234, 236, 242],
    crying: [18, 21, 28, 31, 32, 34, 150, 151, 153, 207]
  },
  13: {
    happy: [9, 14, 60, 72, 104, 119],
    excited: [97, 102, 110, 120],
    wink: [10, 111, 115],
    surprise: [2, 5, 22, 114, 121],
    troubled: [6, 23, 67, 71],
    angry: [96]
  }
};
const xmasSpecialRabbitFaces = {
  1: [[0, 6, 'worry'], [138, 138, 'worry'], [143, 143, 'worry'], [147, 148, 'worry'], [150, 169, 'worry'], [174, 180, 'worry']],
  2: [[101, 110, 'worry'], [150, 154, 'joy'], [160, 165, 'weak'], [166, 177, 'worry'], [178, 181, 'weak'], [194, 202, 'joy'], [210, 215, 'worry'], [221, 225, 'joy'], [246, 248, 'joy'], [264, 265, 'worry'], [274, 281, 'joy'], [307, 309, 'joy']],
  3: [[70, 93, 'worry'], [101, 200, 'worry'], [219, 230, 'joy'], [239, 243, 'worry'], [275, 279, 'worry'], [307, 312, 'sleep']],
  4: [[0, 0, 'sleep'], [30, 34, 'worry'], [40, 44, 'joy'], [80, 83, 'worry'], [112, 118, 'worry'], [136, 144, 'joy'], [153, 183, 'worry'], [184, 185, 'eyesShut'], [186, 186, 'worry'], [196, 198, 'joy'], [199, 202, 'worry'], [205, 208, 'worry'], [209, 210, 'eyesShut'], [211, 211, 'peek'], [212, 214, 'worry'], [219, 226, 'joy'], [257, 262, 'worry'], [271, 287, 'joy'], [300, 316, 'joy'], [317, 333, 'weak'], [334, 335, 'inPain'], [336, 344, 'weak'], [353, 360, 'weak'], [361, 370, 'sleep']],
  5: [[12, 19, 'joy'], [24, 78, 'worry'], [95, 105, 'joy'], [113, 121, 'worry'], [138, 144, 'joy'], [260, 269, 'joy'], [300, 311, 'joy'], [331, 342, 'joy'], [348, 361, 'joy']],
  6: [[38, 51, 'joy'], [87, 94, 'joy'], [119, 125, 'worry'], [137, 143, 'joy'], [179, 192, 'joy'], [211, 215, 'joy'], [260, 267, 'joy'], [295, 310, 'joy'], [360, 366, 'worry'], [387, 392, 'joy'], [402, 418, 'joy'], [428, 430, 'joy']],
  7: [[4, 18, 'joy'], [58, 64, 'joy'], [84, 90, 'worry'], [107, 120, 'worry'], [137, 170, 'joy'], [182, 195, 'worry'], [202, 202, 'worry'], [205, 206, 'worry'], [214, 216, 'worry'], [236, 240, 'joy'], [249, 251, 'sleep']],
  8: [[0, 0, 'sleep'], [13, 19, 'joy'], [27, 31, 'joy'], [52, 57, 'joy'], [59, 68, 'weak'], [69, 72, 'worry'], [82, 93, 'joy'], [95, 104, 'weak'], [113, 114, 'joy'], [115, 124, 'weak'], [125, 129, 'sleep'], [130, 136, 'eyesShut'], [137, 138, 'weak'], [141, 145, 'worry'], [185, 209, 'worry'], [220, 227, 'worry'], [242, 243, 'joy'], [246, 247, 'sleep'], [248, 248, 'inPain'], [249, 267, 'weak'], [268, 275, 'worry'], [276, 279, 'weak'], [280, 282, 'inPain'], [283, 292, 'worry'], [293, 300, 'weak'], [301, 306, 'worry'], [313, 324, 'worry'], [325, 331, 'weak'], [332, 338, 'worry'], [339, 345, 'weak']],
  9: [[28, 38, 'weak'], [39, 47, 'worry'], [48, 55, 'weak'], [56, 67, 'worry'], [68, 74, 'weak'], [75, 76, 'worry'], [151, 158, 'weak'], [159, 210, 'worry'], [296, 296, 'worry'], [330, 330, 'worry']],
  10: [[26, 26, 'worry'], [172, 172, 'weak'], [182, 182, 'worry'], [189, 189, 'worry'], [211, 223, 'weak'], [224, 243, 'worry'], [244, 251, 'weak'], [260, 267, 'worry'], [268, 274, 'weak'], [275, 292, 'worry'], [293, 307, 'weak'], [308, 337, 'worry'], [338, 349, 'weak']],
  11: [[0, 3, 'worry'], [4, 8, 'weak'], [9, 11, 'worry'], [12, 13, 'eyesShut'], [332, 333, 'sleep']],
  12: [[0, 34, 'sleep'], [62, 75, 'joy'], [81, 84, 'worry'], [92, 98, 'worry'], [140, 140, 'sleep'], [141, 146, 'weak'], [147, 149, 'joy'], [159, 162, 'sleep'], [175, 181, 'worry'], [194, 204, 'joy'], [207, 211, 'worry'], [212, 221, 'joy'], [243, 257, 'joy'], [262, 263, 'sleep'], [270, 270, 'sleep'], [273, 276, 'joy']],
  13: [[33, 34, 'joy'], [41, 41, 'joy'], [48, 48, 'joy'], [76, 77, 'joy'], [96, 100, 'joy'], [101, 103, 'worry'], [104, 107, 'joy'], [115, 126, 'joy']],
  14: [[6, 14, 'joy'], [21, 30, 'joy'], [44, 44, 'sleep'], [51, 57, 'worry'], [61, 66, 'worry'], [80, 86, 'worry'], [94, 96, 'joy'], [101, 103, 'joy'], [104, 113, 'worry'], [123, 131, 'worry'], [139, 145, 'worry'], [158, 165, 'worry'], [166, 171, 'weak'], [172, 187, 'worry'], [191, 206, 'worry'], [209, 214, 'worry'], [220, 226, 'worry']]
};
const xmasSpecialGestures = {
  5: {
    280: ['momosuke', 'wink']
  },
  7: {
    4: ['momosuke', 'wink'],
    5: ['mua', 'excited']
  }
};
const xmasSpecialWrist = {
  regular: {
    normal: [73.3, 50.1, -32],
    happy: [75.2, 13.7, 36],
    excited: [59.5, 35.2, -18],
    wink: [64.5, 43, 32],
    surprise: [52.8, 28.4, -16],
    troubled: [56.4, 36.7, -27],
    crying: [67.8, 47.1, -25],
    angry: [64, 44.1, 43]
  },
  santa: {
    normal: [72, 51.4, -32],
    happy: [75, 14, 34],
    excited: [58.2, 37, -19],
    wink: [64.5, 44, 32],
    surprise: [54, 31, -18],
    troubled: [58.2, 41.2, -21],
    crying: [68, 51.8, -32],
    angry: [64.5, 45, 40]
  }
};
function xmasSpecialBraceletStyle(costume, mood) {
  const [x, y, angle] = xmasSpecialWrist[costume ? 'santa' : 'regular'][mood];
  return {
    width: costume ? '10%' : '9%',
    height: 'auto',
    left: x + '%',
    top: y + '%',
    transform: 'translate(-50%,-50%) rotate(' + angle + 'deg)'
  };
}
function XmasSpecialRabbitFace({
  face
}) {
  const peek = face === 'peek';
  if (!peek && face !== 'eyesShut' && face !== 'inPain') return React.createElement("img", {
    src: xmasArt(face),
    alt: ""
  });
  const mouth = face === 'inPain' ? 'weak' : 'worry';
  const clipPath = peek ? 'polygon(50% 0,100% 0,100% 100%,47.5% 100%,47.5% 47%,50% 47%)' : 'inset(47.5% 47.5% 49.75%)';
  return React.createElement(React.Fragment, null, React.createElement("img", {
    src: xmasArt('sleep'),
    alt: "",
    style: peek ? {
      clipPath: 'inset(0 50% 0 0)'
    } : undefined
  }), React.createElement("img", {
    src: xmasArt(mouth),
    alt: "",
    style: {
      clipPath
    }
  }));
}
const xmasSpecialDraArt = (costume, mood) => {
  const d = typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find(a => a.id === 'dra') : null;
  return d ? assistantArtFile(`${d.imageDir}/${costume ? 'santa/' : ''}${d.imagePrefix}_${mood}.PNG`) : null;
};
function XmasIllustration({
  n,
  i,
  scene,
  who,
  body,
  cg,
  hide
}) {
  const costume = n === 6 && i >= 18 || n === 7;
  const cast = {
    'みゅあ': 'mua',
    'あつ': 'atsu',
    'きき': 'kiki',
    'きゅうこ': 'kyuko',
    'ソラシド': 'sorashido',
    'ももすけ': 'momosuke',
    'えるびん': 'erubin',
    'ドラ': 'dra'
  };
  const gesture = xmasSpecialGestures[n]?.[i];
  const id = cast[who] || gesture?.[0];
  const moods = xmasSpecialExpressions[n] || {};
  const mood = gesture?.[1] || id && Object.keys(moods).find(key => moods[key].includes(i)) || 'normal';
  const actor = who === 'イッサ博士' ? 'images/success/issa-hakase.png' : id === 'dra' ? xmasSpecialDraArt(costume, mood) : id ? assistantFullBodyImageOf(id + (costume ? '_santa' : ''), mood) : null;
  const bracelet = id === 'mua' && n >= 6 && !(n === 7 && i >= 239) && !(n === 8 && (i < 32 || i >= 231)) && !(n === 9 && i < 106);
  const bg = /意識/.test(scene) ? 'dark_void' : /屋外|研究所の外/.test(scene) ? 'xmas_snowfield_cliff' : /廊下/.test(scene) ? 'xmas_corridor_2f' : /研究所/.test(scene) ? 'lab' : /食卓/.test(scene) ? 'xmas_dining' : /みゅあの部屋/.test(scene) ? 'xmas_guest_room' : /大通り/.test(scene) ? 'monhero_plaza_evening' : /雪道/.test(scene) ? 'xmas_mountain_road' : /中庭|軒下|建物脇|物置前|玄関前/.test(scene) ? 'xmas_snowfield_dawn' : n === 1 || n === 6 || n === 7 || n === 8 && i > 230 ? 'xmas_hall_night' : 'xmas_hall_day';
  const [background, objectPosition] = bg === 'lab' ? xmasLab(scene) : ['images/story-bg/' + bg + '.jpg'];
  const form = n === 11 && i === 247 ? 'sword' : xmasForm(n, i);
  const small = form === 'halo' || form === 'flowers';
  const face = small && xmasSpecialRabbitFaces[n]?.find(([start, end]) => i >= start && i <= end)?.[2];
  const rabbit = who.includes('心の声') || /うさぎ|みゅアーク/.test(body) || (n === 1 ? i < 11 || i >= 150 : n === 9 ? i < 77 || i >= 151 && i < 211 : n === 13 ? i >= 73 : n !== 10 || i > 210);
  return React.createElement("div", {
    className: "fl-frame"
  }, cg && !hide && React.createElement("div", {
    className: "fl-glow",
    style: {
      backgroundImage: 'url(' + xmasArt(cg) + ')'
    }
  }), cg ? React.createElement("img", {
    key: cg,
    src: xmasArt(cg),
    alt: "",
    style: {
      objectFit: 'contain',
      height: hide ? '100%' : '84%',
      filter: n === 7 ? 'saturate(.58)' : 'none'
    }
  }) : React.createElement(React.Fragment, null, React.createElement("img", {
    src: background,
    alt: "",
    style: {
      objectPosition,
      filter: 'brightness(.77)'
    }
  }), actor && React.createElement("div", {
    className: "fl-actor",
    style: {
      left: rabbit ? '34%' : '50%'
    }
  }, React.createElement("img", {
    src: actor,
    alt: ""
  }), bracelet && React.createElement("img", {
    src: xmasArt('bracelet'),
    alt: "",
    style: xmasSpecialBraceletStyle(costume, mood)
  })), rabbit && React.createElement("div", {
    className: small ? 'fl-pet' : 'fl-actor',
    style: actor ? {
      left: '72%',
      transform: 'translateX(-50%)'
    } : {
      left: '50%',
      transform: 'translateX(-50%)'
    }
  }, React.createElement("img", {
    key: form,
    src: xmasArt(form),
    alt: ""
  }), small && face && React.createElement(XmasSpecialRabbitFace, {
    face: face
  }))));
}
const xmasSpecialBgm = {
  1: [[0, 'silence'], [11, 'original_prep'], [113, 'nv_snowfall'], [120, 'silence'], [128, 'original_profile'], [144, 'silence'], [178, 'original_profile']],
  2: [[0, 'original_profile'], [16, 'original_prep'], [79, 'original_home'], [144, 'silence'], [151, 'original_profile'], [194, 'original_home'], [295, 'original_profile']],
  3: [[0, 'original_prep'], [94, 'silence'], [100, 'original_battle'], [189, 'silence'], [201, 'original_profile'], [240, 'original_prep'], [270, 'fade'], [290, 'original_profile']],
  4: [[0, 'original_profile'], [9, 'original_prep'], [84, 'original_home'], [153, 'silence'], [187, 'original_profile'], [238, 'nv_snowfall'], [257, 'silence'], [263, 'nv_snowfall'], [284, 'silence'], [310, 'nv_snowfall'], [324, 'silence']],
  5: [[0, 'silence'], [71, 'original_profile'], [81, 'original_home'], [91, 'silence'], [122, 'original_profile'], [145, 'silence'], [152, 'melo_erfolg_piano'], [209, 'silence'], [226, 'original_prep'], [283, 'fade'], [294, 'original_profile'], [353, 'nv_snowfall'], [369, 'silence']],
  6: [[0, 'original_prep'], [51, 'original_home'], [144, 'silence'], [151, 'original_home'], [193, 'original_prep'], [294, 'silence'], [295, 'melo_sparkling_pink_overture'], [318, 'original_prep'], [380, 'original_profile'], [419, 'silence'], [423, 'melo_sparkling_pink_overture']],
  7: [[0, 'melo_sparkling_pink_overture'], [19, 'silence'], [29, 'original_prep'], [60, 'silence'], [68, 'original_profile'], [103, 'silence'], [122, 'nv_snowfall'], [156, 'silence'], [192, 'melo_erfolg_piano'], [223, 'silence'], [230, 'original_profile']],
  8: [[0, 'original_profile'], [59, 'fade'], [105, 'original_profile'], [134, 'melo_erfolg_piano'], [153, 'fade'], [200, 'melo_erfolg_piano'], [248, 'silence'], [290, 'melo_erfolg_piano'], [306, 'silence']],
  9: [[0, 'silence'], [45, 'melo_erfolg_piano'], [77, 'fade'], [125, 'melo_dullahan_clockwork_alt'], [151, 'silence'], [176, 'melo_dullahan_clockwork_alt'], [240, 'silence'], [293, 'senjou_no_shippuu'], [319, 'silence']],
  10: [[0, 'silence'], [17, 'melo_dullahan_clockwork_alt'], [43, 'senjou_no_shippuu'], [57, 'fade'], [81, 'senjou_no_shippuu'], [166, 'silence'], [192, 'melo_dullahan_clockwork_alt'], [212, 'melo_erfolg_piano'], [260, 'melo_dullahan_clockwork_alt'], [290, 'silence']],
  11: [[0, 'silence'], [13, 'melo_erfolg_piano'], [111, 'silence'], [121, 'senjou_no_shippuu'], [166, 'silence'], [183, 'melo_dullahan_clockwork_alt'], [221, 'fade'], [237, 'makutsu_no_senritsu'], [277, 'silence'], [306, 'original_profile'], [326, 'silence']],
  12: [[0, 'silence'], [6, 'melo_erfolg_piano'], [35, 'silence'], [59, 'original_profile'], [84, 'silence'], [99, 'melo_erfolg_piano'], [112, 'silence'], [120, 'melo_erfolg_piano'], [140, 'silence'], [147, 'nv_snowfall'], [205, 'original_profile']],
  13: [[0, 'silence'], [11, 'original_profile'], [21, 'fade'], [50, 'melo_erfolg_piano'], [73, 'original_home'], [108, 'silence'], [115, 'nv_snowfall']],
  14: [[0, 'original_profile'], [44, 'silence'], [74, 'original_profile'], [80, 'silence'], [97, 'original_profile'], [104, 'silence'], [146, 'melo_erfolg_piano'], [158, 'silence'], [190, 'melo_dullahan_clockwork_alt'], [206, 'silence']]
};
const xmasSpecialFx = {
  1: {
    3: ['audio/se-xmas-gust.mp3', -12]
  },
  2: {
    321: [null, -11]
  },
  3: {
    190: [xmasSpecialSe['拍手と歓声'], -13]
  },
  4: {
    153: ['audio/se-xmas-fall-heavy.mp3', -14],
    155: ['audio/se-xmas-fall-heavy.mp3', -12],
    159: ['audio/se-xmas-fall-heavy.mp3', -10],
    284: [xmasSpecialSe['拍手'], -13]
  },
  5: {
    20: ['audio/se-xmas-door-creak.mp3', -15],
    81: ['audio/se-xmas-steps-snow.mp3', -7],
    91: [null, -14],
    113: ['audio/se-xmas-gust.mp3', -10],
    145: ['audio/se-xmas-door-close.mp3', -15],
    209: ['audio/se-xmas-gust.mp3', -11],
    262: ['audio/se-xmas-steps-wood.mp3', -8],
    369: ['audio/se-xmas-heartbeat-slow.mp3', -13]
  },
  6: {
    419: [null, -11]
  },
  7: {
    19: [null, -13],
    60: [null, -13],
    104: [xmasSpecialSe['拍手'], -14],
    156: [null, -12],
    223: ['audio/se-xmas-gust.mp3', -12]
  },
  8: {
    306: ['audio/se-xmas-door-creak.mp3', -16],
    320: ['audio/se-xmas-gust.mp3', -13],
    322: ['audio/se-xmas-steps-snow.mp3', -9],
    336: ['audio/se-xmas-gust.mp3', -11]
  },
  9: {
    0: ['audio/nv-amb-boil.mp3', 4],
    12: ['audio/se-xmas-knock-wood-2.mp3', -13],
    38: ['audio/se-xmas-door-creak.mp3', -13],
    81: ['audio/se-xmas-steps-wood.mp3', -9],
    87: ['audio/se-xmas-gust.mp3', -13],
    112: ['audio/se-xmas-gust.mp3', -10],
    159: ['audio/se-raid-boom.mp3', -10],
    164: ['audio/se-xmas-glass-break.mp3', -18],
    175: ['audio/se-xmas-glass-break.mp3', -12],
    195: ['audio/se-xmas-fall-heavy.mp3', -11],
    227: ['audio/se-raid-boom.mp3', -13],
    240: [null, -7],
    262: ['audio/se-xmas-gust.mp3', -14],
    279: ['audio/se-xmas-fall-heavy.mp3', -14],
    319: ['audio/se-xmas-gust.mp3', -10]
  },
  10: {
    0: ['audio/se-raid-boom.mp3', -9],
    17: ['audio/se-xmas-fall-heavy.mp3', -11],
    107: ['audio/se-xmas-fall-heavy.mp3', -11],
    166: ['audio/se-raid-boom.mp3', -11],
    192: ['audio/se-raid-boom.mp3', -10],
    279: ['audio/se-bt-punch.mp3', -10],
    290: ['audio/se-raid-boom-big.mp3', -10],
    337: ['audio/se-xmas-fall-heavy.mp3', -13]
  },
  11: {
    0: ['audio/se-xmas-fall-heavy.mp3', -11],
    111: ['audio/se-raid-boom.mp3', -14],
    123: ['audio/se-bt-punch.mp3', -10],
    142: ['audio/se-xmas-fall-heavy.mp3', -12],
    186: ['audio/se-raid-boom.mp3', -10],
    237: ['audio/se-xmas-fall-heavy.mp3', -11],
    277: ['audio/se-xmas-fall-heavy.mp3', -9]
  },
  12: {
    85: ['audio/nv-amb-boil.mp3', 4],
    140: ['audio/se-xmas-gust.mp3', -10],
    247: ['audio/se-xmas-steps-snow.mp3', -7]
  },
  13: {
    0: ['audio/se-xmas-knock-wood-2.mp3', -12]
  },
  14: {
    44: ['audio/se-xmas-door-creak.mp3', -13],
    54: ['audio/se-xmas-door-close.mp3', -16],
    80: ['audio/se-xmas-steps-wood.mp3', -8],
    104: ['audio/se-xmas-door-creak.mp3', -13],
    110: ['audio/se-xmas-door-close.mp3', -14],
    114: ['audio/nv-amb-boil.mp3', 4],
    200: ['audio/se-xmas-steps-wood.mp3', -7],
    206: ['audio/se-xmas-gust.mp3', -10],
    223: ['audio/se-xmas-gust.mp3', -12]
  }
};
function useXmasSpecialSound(reading, music, se, chapter, i) {
  const original = useRef(null);
  const pending = useRef(null);
  const episode = chapter + 1;
  let bgm = 'silence';
  if (reading) {
    for (const [from, key] of xmasSpecialBgm[episode] || []) {
      if (from > i) break;
      bgm = key;
    }
  }
  useEffect(() => {
    original.current = Audio_.currentBgmKey();
    return () => {
      Audio_.stopBGM();
      if (original.current) Audio_.playBGM(original.current);
    };
  }, []);
  useEffect(() => {
    if (pending.current) {
      Audio_.stopBGM();
      pending.current = null;
    }
    if (bgm === 'silence') {
      Audio_.stopBGM();
      return;
    }
    const request = bgm === 'fade' ? Audio_.fadeOutBGM(1200) : Audio_.fadeToBGM(bgm, 700);
    pending.current = request;
    const done = () => {
      if (pending.current === request) pending.current = null;
    };
    request.then(done, done);
  }, [bgm]);
  useEffect(() => {
    if (!reading || document.hidden) return;
    const [file, db] = xmasSpecialFx[episode]?.[i] || [];
    const src = xmasSpecialSe[se] || file;
    if (!src) return;
    let wanted = true,
      voice = null;
    const stop = () => {
      wanted = false;
      voice?.stop(0);
      voice = null;
    };
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', hide);
    Audio_.fgPlaySeFile(src, {
      db,
      wanted: () => wanted
    }).then(player => {
      if (wanted) voice = player;else player?.stop(0);
    }).catch(() => {});
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, [reading, se, episode, i]);
}
const XMAS_EVENT_POSTER_IMG = 'images/events/xmas-2026-event-wide.jpg';
const XMAS_EVENT_POSTER_OPEN_IMG = null;
const XMAS_EVENT_TITLE_BAND_BG = 'images/story-bg/xmas_mountain_road.jpg';
const XMAS_EVENT_TABS = Object.freeze([{
  id: 'story',
  label: '物語',
  color: '#b4232c'
}, {
  id: 'raid',
  label: 'レイド',
  color: '#b4232c'
}, {
  id: 'bonus',
  label: 'ボーナス',
  color: '#b4232c'
}]);
const XMAS_EVENT_WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const xmasEventDateLabel = (iso, withYear = false) => {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms + 9 * 3600000);
  const y = withYear ? `${d.getUTCFullYear()}/` : '';
  return `${y}${d.getUTCMonth() + 1}/${d.getUTCDate()}(${XMAS_EVENT_WEEK[d.getUTCDay()]}) ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const xmasEventPeriodText = (withYear = true) => `${xmasEventDateLabel(RAID_XMAS_EVENT.startAt, withYear)} 〜 ${String(xmasEventDateLabel(new Date(Date.parse(RAID_XMAS_EVENT.endAt) - 60000).toISOString())).replace(/ (\d:\d\d)$/, ' 午前$1')}`;
const XMAS_EVENT_ICON_PATHS = {
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  shirt: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.2a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.4-2.2z"/>',
  picture: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'
};
const XmasEventIcon = ({
  name,
  size = 22
}) => React.createElement("svg", {
  xmlns: "http://www.w3.org/2000/svg",
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  dangerouslySetInnerHTML: {
    __html: XMAS_EVENT_ICON_PATHS[name] || ''
  }
});
const XMAS_EVENT_BONUSES = Object.freeze([{
  id: 'rhythm',
  icon: () => React.createElement(XmasEventIcon, {
    name: "music"
  }),
  tone: 'border-fuchsia-300/50 bg-fuchsia-950/40 text-fuchsia-100',
  title: 'モンヒロビート',
  big: '5倍',
  body: '11/30(月) 0:00 から、もらえるビートPと、クイックの∞周回を回しながら遊ぶと入る周回数が5倍になります'
}, {
  id: 'card',
  icon: () => React.createElement(Layers, {
    size: 22
  }),
  tone: 'border-sky-300/50 bg-sky-950/40 text-sky-100',
  title: 'MFバトルカード',
  big: '1.5倍',
  body: '対戦のごほうび(ビートP・カードランクの経験値・クイック周回)が1.5倍になります'
}, {
  id: 'battle',
  icon: () => React.createElement(Sword, {
    size: 22
  }),
  tone: 'border-orange-300/50 bg-orange-950/40 text-orange-100',
  title: 'モンヒロバトル',
  big: '1.5倍',
  body: 'バトルでもらえる経験値とダイヤが1.5倍になります'
}, {
  id: 'costume',
  icon: () => React.createElement(XmasEventIcon, {
    name: "shirt"
  }),
  tone: 'border-rose-300/50 bg-rose-950/40 text-rose-100',
  title: '助手のクリスマスきせかえ',
  big: '',
  body: '助手8人のクリスマスのきせかえが、ビートP交換所の「着替え」に並びます(ソラシドとあつは探偵の衣装です)'
}, {
  id: 'art',
  icon: () => React.createElement(XmasEventIcon, {
    name: "picture"
  }),
  tone: 'border-emerald-300/50 bg-emerald-950/40 text-emerald-100',
  title: 'ホーム・タイトルのクリスマスの絵',
  big: '',
  body: 'ホームとタイトルがクリスマスの絵になります(設定の「ホーム画面アレンジ」で選べます)'
}]);
const MH_LITE_FX = (() => {
  try {
    return typeof navigator !== 'undefined' && /Android/i.test(String(navigator.userAgent || ''));
  } catch (e) {
    return false;
  }
})();
const mhLiteFxMark = () => {
  try {
    if (MH_LITE_FX && typeof document !== 'undefined') document.documentElement.classList.add('mh-lite-fx');
  } catch (e) {}
};
const mhLiteFxScope = sel => {
  const out = [];
  let depth = 0,
    cur = '';
  for (const ch of sel) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(Boolean).map(x => /^html(?![\w-])/.test(x) ? x.replace(/^html/, 'html.mh-lite-fx') : `html.mh-lite-fx ${x}`).join(', ');
};
const mhLiteFxBlocks = css => {
  const list = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    let depth = 1,
      j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++;else if (css[j] === '}') depth--;
      j++;
    }
    list.push({
      pre: css.slice(i, open).trim(),
      body: css.slice(open + 1, j - 1)
    });
    i = j;
  }
  return list;
};
const mhLiteFxCss = css => {
  const src = String(css || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const walk = (text, reduced) => mhLiteFxBlocks(text).forEach(({
    pre,
    body
  }) => {
    if (/^@keyframes/i.test(pre)) return;
    if (/^@media/i.test(pre)) {
      walk(body, reduced || /prefers-reduced-motion\s*:\s*reduce/i.test(pre));
      return;
    }
    if (!pre || pre[0] === '@') return;
    if (reduced) out.push(`${mhLiteFxScope(pre)} {${body}}`);else if (/\binfinite\b/.test(body)) out.push(`${mhLiteFxScope(pre)} { animation: none !important; }`);
  });
  walk(src, false);
  return out.join('\n');
};
const MH_LITE_FX_EXTRA_CSS = `
html.mh-lite-fx .mh-nv-noise, html.mh-lite-fx .mh-nv::before { display: none !important; }
html.mh-lite-fx .mh-nv-vision .blur { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
html.mh-lite-fx .mh-nv-body-dim { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; background-color: rgba(0,0,0,.45); }
`;
const XMAS_EVENT_CSS = `
.mh-xmas-shell { position: relative; isolation: isolate; background: radial-gradient(120% 60% at 50% 0%, #17305f 0%, #0b1733 45%, #060b1c 100%); }
/* 雪は層ごと transform で動かす(background-position を動かすと画面全体を毎コマ描き直す・r1210-002 追記)。
   左へ40px・上へ260px広げ、模様の原点を background-position で戻す。見える雪の位置は前と同じ */
.mh-xmas-shell::before { content: ''; position: absolute; inset: -260px 0 0 -40px; background-position: 40px 260px; z-index: -1; pointer-events: none; opacity: .55;
  background-image: radial-gradient(1.6px 1.6px at 12% 18%, #fff 50%, transparent 51%), radial-gradient(1.2px 1.2px at 32% 62%, #fff 50%, transparent 51%),
    radial-gradient(2px 2px at 58% 28%, #fff 50%, transparent 51%), radial-gradient(1.3px 1.3px at 78% 74%, #fff 50%, transparent 51%),
    radial-gradient(1.7px 1.7px at 90% 12%, #fff 50%, transparent 51%), radial-gradient(1.1px 1.1px at 45% 90%, #fff 50%, transparent 51%);
  background-size: 220px 260px; animation: mh-xmas-snow 26s linear infinite; }
@keyframes mh-xmas-snow { from { transform: translate(0, 0); } to { transform: translate(40px, 260px); } }
/* 横の低い画面は外枠がスクロールするので、動く層が下へはみ出してスクロールが伸びないよう、前の動かし方のまま */
@keyframes mh-xmas-snow-bg { from { background-position: 0 0; } to { background-position: 40px 260px; } }
@media (orientation: landscape) and (max-height: 520px) { .mh-xmas-shell::before { inset: 0; background-position: 0 0; animation-name: mh-xmas-snow-bg; } }
.mh-xmas-title { background: linear-gradient(180deg, #fff6d6 0%, #f3cf72 55%, #c8923a 100%); -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none; letter-spacing: .04em; }
.mh-xmas-frame { border: 2px solid #e6c068; box-shadow: 0 0 0 2px #5c1414, 0 0 0 3px #e6c06866, 0 6px 16px #0008; }
.mh-xmas-ribbon { position: relative; background: #9b1c24; border-top: 1.5px solid #f0c96c; border-bottom: 1.5px solid #f0c96c;
  clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%, 10px 50%); }
.mh-xmas-card { background: linear-gradient(180deg, #13213f 0%, #0c162d 100%); border: 1px solid #e6c06855; }
.mh-xmas-card[data-status="locked"], .mh-xmas-card[data-status="waiting"] { background: #0a1124; border-color: #ffffff12; }
.mh-xmas-medal { background: radial-gradient(circle at 35% 30%, #fff3c4 0%, #e6c068 45%, #a87424 100%); color: #3a1d05; box-shadow: 0 0 0 2px #5c1414, 0 2px 4px #0008; }
.mh-xmas-medal[data-dim] { background: #1c2742; color: #64748b; box-shadow: 0 0 0 1px #ffffff1a; }
.mh-xmas-new { background: linear-gradient(180deg, #e11d48, #9f1239); box-shadow: 0 0 0 1px #f0c96c; }
@media (prefers-reduced-motion: reduce) { .mh-xmas-shell::before { animation: none; } }
@keyframes mh-xmas-cast-fade { from { filter: none; } to { filter: grayscale(1) brightness(.7); } }
@keyframes mh-xmas-cast-stamp { 0% { opacity: 0; transform: rotate(-14deg) scale(2.2); } 60% { opacity: 1; transform: rotate(-14deg) scale(.92); } 100% { opacity: 1; transform: rotate(-14deg) scale(1); } }
[data-xmas-cast-face][data-away] img { filter: grayscale(1) brightness(.7); }
[data-xmas-cast-face][data-away][data-newly] img { animation: mh-xmas-cast-fade 1.2s ease-out both; }
[data-xmas-cast-stamp] { transform: rotate(-14deg); }
[data-xmas-cast-face][data-newly] [data-xmas-cast-stamp] { animation: mh-xmas-cast-stamp .5s 1.1s ease-out both; }
@media (prefers-reduced-motion: reduce) { [data-xmas-cast-face] img, [data-xmas-cast-stamp] { animation: none !important; } }
/* 物語タブ(台帳 r1126-115 追記17): 事件簿の入口を、起動画面と同じ「傷んだ事件ファイル」と雪の夜のペンションの絵で */
.mh-xmas-case { position: relative; display: block; width: 100%; overflow: hidden; border-radius: 14px; text-align: left; color: #e2d9c4;
  background: #050407; box-shadow: 0 0 0 1px rgba(155,28,40,.75), 0 0 0 3px rgba(5,4,7,.9), 0 0 0 4px rgba(226,217,196,.18), 0 10px 24px #000a; }
.mh-xmas-case-bg { position: absolute; inset: 0; background-size: cover; background-position: 10% 35%; filter: saturate(.55) brightness(.55) hue-rotate(-8deg); }
.mh-xmas-case-bg::after { content: ''; position: absolute; inset: 0;
  background: radial-gradient(22% 18% at 15% 24%, rgba(220,40,40,.5), transparent 70%), linear-gradient(180deg, rgba(4,8,26,.55) 0%, rgba(6,6,14,.35) 40%, rgba(3,2,4,.92) 100%),
    radial-gradient(120% 90% at 50% 40%, transparent 45%, rgba(0,0,0,.85) 100%); }
.mh-xmas-case-glow { position: absolute; left: 7%; top: 14%; width: 70px; height: 50px; border-radius: 50%; background: radial-gradient(circle, rgba(255,70,60,.55), transparent 70%); animation: mh-xmas-case-glow 3.2s ease-in-out infinite; pointer-events: none; }
@keyframes mh-xmas-case-glow { 0%, 100% { opacity: .35; } 45% { opacity: .9; } 50% { opacity: .5; } 55% { opacity: .95; } }
.mh-xmas-case-file { position: relative; margin: 0 12px; padding: 12px 14px 12px; background: linear-gradient(180deg, rgba(26,20,16,.92), rgba(14,11,9,.94));
  box-shadow: 0 0 0 1px rgba(109,11,18,.65), inset 0 0 40px rgba(0,0,0,.55); clip-path: polygon(0 0, 100% 0, 100% 86%, 97% 100%, 0 100%); }
.mh-xmas-case-tab { display: inline-block; margin: 0 0 -1px 12px; padding: 3px 10px; font-size: 10px; letter-spacing: .3em; color: #a59c87; background: #18120f; box-shadow: 0 0 0 1px rgba(109,11,18,.6); }
.mh-xmas-case-series { color: #e2d9c4; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-xmas-case-rule { height: 1px; margin: 6px 0; background: linear-gradient(90deg, #a3161f, transparent); }
.mh-xmas-case-seal { position: absolute; right: 12px; top: 10px; width: 46px; height: 46px; border: 2.5px solid #9b1c28; border-radius: 50%; display: grid; place-items: center; color: #c0242f; font-size: 12px; font-weight: 900; letter-spacing: .1em; transform: rotate(-12deg); opacity: .85; }
.mh-xmas-case-go { display: inline-flex; align-items: center; gap: 4px; min-height: 48px; padding: 0 16px; border-radius: 12px; font-weight: 900; color: #fff1e6;
  background: linear-gradient(180deg, #b3202a 0 50%, #8f1520 50% 100%); border: 2px solid #e2d9c4aa; box-shadow: inset 0 1px 0 #ffffff40, 0 4px 0 #3a0508; }
.mh-xmas-case:active .mh-xmas-case-go { transform: translateY(3px); box-shadow: inset 0 1px 0 #ffffff40, 0 1px 0 #3a0508; }
.mh-xmas-case:disabled .mh-xmas-case-go { background: #2a2226; color: #8b8378; border-color: #ffffff22; box-shadow: 0 2px 0 #000; }
.mh-xmas-paper { background: linear-gradient(180deg, rgba(20,15,13,.94), rgba(10,8,9,.96)); box-shadow: 0 0 0 1px rgba(109,11,18,.55), inset 0 0 30px rgba(0,0,0,.5); color: #e2d9c4; }
.mh-xmas-mincho { font-family: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', serif; }
.mh-xmas-pip { display: grid; place-items: center; height: 22px; border-radius: 3px; font-size: 11px; font-weight: 900; color: #5b5048; background: #17110f; box-shadow: inset 0 0 0 1px rgba(226,217,196,.12); }
.mh-xmas-pip[data-on] { color: #fff1e6; background: linear-gradient(180deg, #8f1520, #4a070d); box-shadow: inset 0 0 0 1px rgba(240,180,160,.35), 0 0 6px rgba(200,30,40,.45); }
@media (prefers-reduced-motion: reduce) { .mh-xmas-case-glow { animation: none !important; } }
`;
const useXmasEventCss = () => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-event-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-xmas-event-css';
    tag.textContent = XMAS_EVENT_CSS + (MH_LITE_FX ? `\n${mhLiteFxCss(XMAS_EVENT_CSS)}` : '');
    document.head.appendChild(tag);
    mhLiteFxMark();
  }, []);
};
const XmasHolly = ({
  size = 22,
  className = ''
}) => React.createElement("svg", {
  width: size,
  height: size,
  viewBox: "0 0 32 32",
  "aria-hidden": "true",
  className: className
}, React.createElement("path", {
  d: "M15 17 C11 9 5 9 2 12 C5 13 5 16 3 18 C7 17 9 20 9 22 C11 19 14 19 15 17Z",
  fill: "#15803d",
  stroke: "#0b4d24",
  strokeWidth: "1"
}), React.createElement("path", {
  d: "M17 17 C21 9 27 9 30 12 C27 13 27 16 29 18 C25 17 23 20 23 22 C21 19 18 19 17 17Z",
  fill: "#16a34a",
  stroke: "#0b4d24",
  strokeWidth: "1"
}), React.createElement("circle", {
  cx: "13.5",
  cy: "18.5",
  r: "3",
  fill: "#dc2626",
  stroke: "#7f1d1d",
  strokeWidth: ".8"
}), React.createElement("circle", {
  cx: "18.5",
  cy: "18.5",
  r: "3",
  fill: "#ef4444",
  stroke: "#7f1d1d",
  strokeWidth: ".8"
}), React.createElement("circle", {
  cx: "16",
  cy: "14.5",
  r: "3",
  fill: "#dc2626",
  stroke: "#7f1d1d",
  strokeWidth: ".8"
}), React.createElement("circle", {
  cx: "15",
  cy: "13.6",
  r: ".9",
  fill: "#fff",
  opacity: ".7"
}));
const XmasSectionTitle = ({
  children,
  right = null
}) => React.createElement("div", {
  className: "mb-1.5 flex items-center gap-1.5 px-0.5"
}, React.createElement("span", {
  className: "mh-xmas-title min-w-0 flex-1 text-[13px] font-black"
}, children), right);
const XmasCastPanel = ({
  no,
  animate = false,
  compact = false
}) => {
  useXmasEventCss();
  const at = xmasStoryCastAt(no);
  if (!at.shown) return null;
  return React.createElement("section", {
    "data-xmas-cast-panel": no,
    "aria-label": "登場人物",
    className: "mh-xmas-frame rounded-2xl bg-[#0a1430]/95 px-2 pb-2 pt-1.5"
  }, React.createElement(XmasSectionTitle, null, "登場人物"), React.createElement("div", {
    className: "grid grid-cols-5 gap-x-1.5 gap-y-1"
  }, XMAS_STORY_CAST.map(c => {
    const away = at.missing.includes(c.id);
    const newly = animate && at.newly.includes(c.id);
    return React.createElement("div", {
      key: c.id,
      "data-xmas-cast-face": c.id,
      "data-away": away ? '' : undefined,
      "data-newly": newly ? '' : undefined,
      className: "min-w-0 text-center"
    }, React.createElement("div", {
      className: `relative mx-auto aspect-square w-full overflow-hidden rounded-md border-2 ${away ? 'border-slate-600 bg-slate-800' : 'border-[#f3e3b3] bg-[#2a3a62]'} ${compact ? 'max-w-[48px]' : 'max-w-[66px]'}`
    }, React.createElement("img", {
      src: xmasCastFaceOf(c),
      alt: "",
      className: "h-full w-full object-cover object-top"
    }), away && React.createElement("span", {
      "data-xmas-cast-stamp": true,
      "aria-label": "行方不明",
      className: "absolute inset-0 m-auto flex h-max w-max flex-col items-center rounded border-2 border-rose-500 bg-white/85 px-0.5 text-[10px] font-black leading-none text-rose-600"
    }, React.createElement("span", {
      className: "py-px"
    }, "行方"), React.createElement("span", {
      className: "py-px"
    }, "不明"))), React.createElement("div", {
      className: `mt-0.5 truncate text-[10px] font-black ${away ? 'text-slate-500' : 'text-amber-50'}`
    }, c.name));
  })), React.createElement("div", {
    "data-xmas-cast-band": true,
    className: "mh-xmas-ribbon mt-1.5 py-1 text-center text-[11px] font-black text-amber-50"
  }, "のこった人 ", React.createElement("b", {
    className: "text-[13px] text-white"
  }, at.left), "人 ／ 空になった箱 ", React.createElement("b", {
    className: "text-[13px] text-white"
  }, at.emptyBoxes), "つ"));
};
const xmasStoryHasScript = chapter => typeof EVENT_REPLAYS !== 'undefined' && Array.isArray(EVENT_REPLAYS) && EVENT_REPLAYS.some(e => e && e.id === chapter.scriptId);
const XMAS_STORY_WAY_LABELS = Object.freeze({
  battle: 'モンヒロバトル',
  rhythm: 'モンヒロビート',
  card: 'MFバトルカード'
});
const XmasTypeTag = ({
  type,
  dim = false
}) => React.createElement("span", {
  className: `inline-flex min-h-[22px] shrink-0 items-center gap-0.5 rounded-full px-2 text-[10px] font-black ${type === 'fight' ? 'bg-orange-700 text-orange-50' : 'bg-indigo-700 text-indigo-50'} ${dim ? 'opacity-40' : ''}`
}, type === 'fight' ? React.createElement(Sword, {
  size: 11
}) : React.createElement(BookOpen, {
  size: 11
}), type === 'fight' ? '戦う' : '読む');
const XMAS_STORY_CASE_BG = 'images/story-bg/xmas_snowfield_cliff.jpg';
const XMAS_STORY_SHADOWS_IMG = 'images/events/xmas-novel-cast-shadows.webp';
const XMAS_STORY_SYNOPSIS = '差出人のない小包に入っていた、古いゲーム。セーブデータは1件だけ。画面の中の雪山のペンションで、聖夜の事件の幕が上がる。';
const XMAS_STORY_PIPS = Object.freeze([{
  label: '序',
  ids: ['C0']
}, {
  label: '一',
  ids: ['C1']
}, {
  label: '二',
  ids: ['C2']
}, {
  label: '三',
  ids: ['C3']
}, {
  label: '四',
  ids: ['C4']
}, {
  label: '五',
  ids: ['C5']
}, {
  label: '六',
  ids: ['C6']
}, {
  label: '七',
  ids: ['C7']
}, {
  label: '八',
  ids: ['C8', 'C10']
}, {
  label: '終',
  ids: ['C9', 'C11']
}]);
const xmasStoryNovelRecord = save => {
  const S = typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null;
  const sv = save && typeof save === 'object' ? save : {};
  const read = Array.isArray(sv.read) ? sv.read : [];
  const scenes = S && Array.isArray(S.scenes) ? S.scenes : [];
  const chOfScene = {};
  scenes.forEach(sc => {
    if (sc && sc.id) chOfScene[sc.id] = sc.chapter;
  });
  const chRead = new Set();
  read.forEach(k => {
    const sid = String(k).split(':')[0];
    if (chOfScene[sid]) chRead.add(chOfScene[sid]);
  });
  Object.keys(sv.snaps && typeof sv.snaps === 'object' ? sv.snaps : {}).forEach(k => chRead.add(k));
  const pips = XMAS_STORY_PIPS.map(p => ({
    label: p.label,
    on: p.ids.some(id => chRead.has(id))
  }));
  let last = null;
  const cur = sv.cur && typeof sv.cur === 'object' ? sv.cur : null;
  const scene = cur && scenes.find(sc => sc && sc.id === cur.scene);
  if (scene && S) {
    const ch = (S.chapters || []).find(c => c && c.id === scene.chapter);
    const chLabel = ch && typeof xmasNovelChapterLabel === 'function' ? xmasNovelChapterLabel(ch) : '';
    const chTitle = ch && !ch.outside && typeof xmasNovelChapterTitle === 'function' ? xmasNovelChapterTitle(S, ch, read) : '';
    const place = typeof xmasNovelPlaceLabel === 'function' ? xmasNovelPlaceLabel(scene.bg) : '';
    last = {
      chapter: [chLabel, chTitle ? `「${chTitle}」` : ''].filter(Boolean).join(' '),
      place: place && place !== chTitle ? place : ''
    };
  }
  const ends = sv.endAt && typeof sv.endAt === 'object' ? Object.values(sv.endAt).filter(t => typeof t === 'string' && Number.isFinite(Date.parse(t))) : [];
  const lastEndAt = ends.length ? ends.reduce((a, b) => Date.parse(b) > Date.parse(a) ? b : a) : '';
  const ribbons = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(sv.endings).map(id => typeof xmasNovelBookmarkOf === 'function' ? xmasNovelBookmarkOf(id) : null).filter(Boolean) : [];
  const trueEnd = Array.isArray(sv.endings) && sv.endings.includes('END-G');
  return {
    started: read.length > 0 || !!cur || ends.length > 0,
    pips,
    last,
    lastEndAt,
    ribbons,
    trueEnd
  };
};
const XmasStoryRecord = ({
  save
}) => {
  const r = xmasStoryNovelRecord(save);
  return React.createElement("section", {
    "data-xmas-story-record": true,
    className: "mh-xmas-paper rounded-xl px-3 pb-3 pt-2"
  }, React.createElement("div", {
    className: "mb-1.5 flex items-center gap-2"
  }, React.createElement("span", {
    className: "mh-xmas-mincho text-[13px] font-black tracking-[0.2em]"
  }, "あなたの記録"), React.createElement("span", {
    className: "h-px flex-1 bg-gradient-to-r from-[#a3161f] to-transparent",
    "aria-hidden": "true"
  })), !r.started ? React.createElement("p", {
    "data-xmas-story-record-empty": true,
    className: "mh-xmas-mincho py-2 text-[12px] leading-relaxed text-[#cfc5ae]",
    style: JA_LABEL_STYLE
  }, jaWrap('まだ一頁も開かれていない。この記録の最初の読み手は、あなたです。')) : React.createElement("div", {
    className: "space-y-2"
  }, React.createElement("div", {
    "data-xmas-story-record-last": true
  }, React.createElement("div", {
    className: "text-[11px] font-bold tracking-[0.15em] text-[#b9af9b]"
  }, "最後に読んだ所"), r.last ? React.createElement("div", {
    className: "mh-xmas-mincho mt-0.5 text-[13px] font-black leading-snug",
    style: JA_LABEL_STYLE
  }, jaWrap(r.last.chapter || '事件簿の外側'), r.last.place ? React.createElement("span", {
    className: "ml-1.5 text-[11px] font-bold text-[#a59c87]"
  }, r.last.place) : null) : React.createElement("div", {
    "data-xmas-story-record-ended": true,
    className: "mh-xmas-mincho mt-0.5 text-[12px] font-bold text-[#a59c87]",
    style: JA_LABEL_STYLE
  }, jaWrap(r.trueEnd ? '続きの頁はありません(結末まで読みました)' : '結末の一つに辿り着きました。事件簿から、別の頁を開き直せます')), r.lastEndAt && typeof xmasNovelDateText === 'function' ? React.createElement("div", {
    className: "mt-0.5 text-[11px] font-bold text-[#b9af9b]"
  }, "最後に結末を見た日 ", xmasNovelDateText(r.lastEndAt)) : null), React.createElement("div", {
    "data-xmas-story-record-chapters": true
  }, React.createElement("div", {
    className: "mb-1 text-[11px] font-bold tracking-[0.15em] text-[#b9af9b]"
  }, "読んだ章"), React.createElement("div", {
    className: "grid grid-cols-10 gap-1"
  }, r.pips.map(p => React.createElement("span", {
    key: p.label,
    className: "mh-xmas-pip mh-xmas-mincho",
    "data-on": p.on ? '' : undefined
  }, p.label)))), r.ribbons.length > 0 && React.createElement("div", {
    "data-xmas-story-record-ribbons": true,
    className: "flex items-end gap-1.5"
  }, r.ribbons.map(b => React.createElement("span", {
    key: b.id,
    title: b.name,
    style: {
      display: 'block',
      width: 8,
      height: 28,
      background: b.tone,
      clipPath: 'polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)',
      boxShadow: '0 2px 4px rgba(0,0,0,.6)'
    }
  })), React.createElement("span", {
    className: "mh-xmas-mincho ml-1 text-[10px] tracking-[0.1em] text-[#a59c87]"
  }, "持っている栞(事件簿の「栞帳」で詳しく見られます)"))));
};
const XmasStoryTab = ({
  version = 0,
  allOpen = false,
  fightWays = [],
  onRead,
  onFight
}) => {
  const [progress, setProgress] = useState(null);
  const [sel, setSel] = useState(null);
  const [special, setSpecial] = useState(false);
  const [novelSave, setNovelSave] = useState(null);
  const nowMs = Date.now();
  useEffect(() => {
    let alive = true;
    xmasStoryLoad().then(p => {
      if (alive) setProgress(p);
    });
    const loadNovel = () => {
      if (typeof xmasNovelLoad === 'function') xmasNovelLoad().then(sv => {
        if (alive) setNovelSave(sv);
      }).catch(() => {});
    };
    loadNovel();
    const timers = [];
    const onPresence = () => {
      if (typeof xmasNovelPresence !== 'undefined' && xmasNovelPresence.open) return;
      loadNovel();
      timers.push(setTimeout(loadNovel, 600));
    };
    const evName = typeof XMAS_NOVEL_PRESENCE_EVENT !== 'undefined' ? XMAS_NOVEL_PRESENCE_EVENT : '';
    if (evName && typeof window !== 'undefined') window.addEventListener(evName, onPresence);
    return () => {
      alive = false;
      timers.forEach(t => clearTimeout(t));
      if (evName && typeof window !== 'undefined') window.removeEventListener(evName, onPresence);
    };
  }, [version]);
  if (!progress) return React.createElement("div", {
    className: "py-6 text-center text-[11px] text-slate-300"
  }, "読み込み中…");
  const reached = xmasStoryReachedNo(progress);
  const chapter = sel ? XMAS_STORY_CHAPTERS.find(c => c.id === sel) : null;
  const preMain = !allOpen && !(nowMs >= Date.parse(RAID_XMAS_EVENT.startAt));
  const shownChapters = XMAS_STORY_CHAPTERS.filter(c => c.prologue);
  const storyNote = preMain ? `${xmasEventDateLabel(XMAS_STORY_PROLOGUE_OPEN_AT)} から序章が読めます。本編は ${xmasEventDateLabel(RAID_XMAS_EVENT.startAt)} から始まります` : '序章は、期間中いつでも読み返せます';
  const novelOpen = typeof openXmasNovel === 'function' && (allOpen || typeof xmasNovelPlayableAt === 'function' && xmasNovelPlayableAt(nowMs));
  const novelEnded = !allOpen && typeof XMAS_NOVEL_CLOSE_AT !== 'undefined' && nowMs >= Date.parse(XMAS_NOVEL_CLOSE_AT);
  const select = c => {
    setSel(c.id);
    void xmasStoryMarkSeen(c.id).then(p => setProgress(p));
  };
  if (XMAS_SPECIAL_OPEN && !preMain && special) return React.createElement(XmasSpecial, {
    onClose: () => setSpecial(false)
  });
  return React.createElement("div", {
    "data-xmas-story": true,
    className: "space-y-3"
  }, XMAS_SPECIAL_OPEN && !preMain && React.createElement("button", {
    className: "mh-xmas-frame w-full py-3 font-bold text-amber-50",
    onClick: () => setSpecial(true)
  }, "特別編\u3000光の輪に花が咲くまで"), !preMain && React.createElement("section", {
    "data-xmas-novel-entry": true
  }, React.createElement("button", {
    type: "button",
    "data-xmas-novel-open": true,
    disabled: !novelOpen,
    onClick: () => {
      if (novelOpen) openXmasNovel({
        force: allOpen
      });
    },
    "aria-label": "事件簿を開く",
    className: "mh-xmas-case pb-3 pt-[84px] [@media(orientation:landscape)_and_(max-height:520px)]:pt-[20px] active:scale-[0.99] disabled:opacity-70 disabled:active:scale-100"
  }, React.createElement("span", {
    className: "mh-xmas-case-bg",
    style: {
      backgroundImage: `url(${XMAS_STORY_CASE_BG})`
    },
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "mh-xmas-case-glow",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "mh-xmas-case-file block"
  }, React.createElement("span", {
    className: "mh-xmas-case-series mh-xmas-mincho block text-[22px] font-black leading-tight"
  }, typeof XMAS_NOVEL_GAME !== 'undefined' ? XMAS_NOVEL_GAME.series : '事件簿'), React.createElement("span", {
    className: "mh-xmas-mincho mt-0.5 block text-[13px] font-bold text-[#a59c87]"
  }, typeof XMAS_NOVEL_GAME !== 'undefined' ? `―${XMAS_NOVEL_GAME.title}―` : ''), React.createElement("span", {
    className: "mh-xmas-case-rule block",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "mh-xmas-mincho block text-[12px] tracking-[0.12em] text-[#e2d9c4]",
    style: JA_LABEL_STYLE
  }, jaWrap(novelEnded ? '遊べる期間は終わりました(記録は残っています)' : '推理のノベルゲーム。選んだ道で結末が変わります')), React.createElement("span", {
    className: "mt-2.5 flex justify-end"
  }, React.createElement("span", {
    className: "mh-xmas-case-go mh-xmas-mincho text-[14px]"
  }, "事件簿を開く", React.createElement(ChevronRight, {
    size: 18
  }))))), React.createElement("p", {
    "data-xmas-story-synopsis": true,
    className: "mh-xmas-mincho mt-2.5 px-1 text-[12px] font-bold leading-relaxed text-[#e2d9c4]",
    style: JA_LABEL_STYLE
  }, jaWrap(XMAS_STORY_SYNOPSIS))), !preMain && React.createElement("section", {
    "data-xmas-story-shadows": true,
    className: "mh-xmas-paper relative overflow-hidden rounded-xl"
  }, React.createElement("img", {
    src: XMAS_STORY_SHADOWS_IMG,
    alt: "登場人物の影",
    loading: "lazy",
    className: "block h-auto w-full",
    style: {
      filter: 'drop-shadow(0 0 1px rgba(226,217,196,.35))'
    }
  }), React.createElement("span", {
    className: "mh-xmas-mincho absolute left-3 top-2 text-[13px] font-black tracking-[0.12em]",
    style: {
      textShadow: '0 1px 3px #000, 0 0 6px #000'
    }
  }, "その夜、ペンションにいた人たち"), React.createElement("p", {
    className: "truncate px-3 pb-2 pt-1 text-[11px] font-bold text-[#cfc5ae]"
  }, "名前と顔は「人物調書」で明かされます")), !preMain && novelSave && React.createElement(XmasStoryRecord, {
    save: novelSave
  }), React.createElement(XmasCastPanel, {
    no: reached,
    compact: true
  }), React.createElement("section", null, React.createElement(XmasSectionTitle, null, preMain ? 'ミステリーノベル『モンヒロ事件簿』' : '序章を読み返す'), React.createElement("p", {
    className: "mb-2 px-0.5 text-[10px] font-bold leading-relaxed text-slate-300",
    style: JA_LABEL_STYLE
  }, jaWrap(storyNote)), React.createElement("ol", {
    "data-xmas-story-list": true,
    className: "space-y-1.5"
  }, shownChapters.map(c => {
    const st = xmasStoryStatusOf(c, progress, nowMs, allOpen);
    const locked = st === 'locked';
    const can = !locked && st !== 'waiting';
    const prev = xmasStoryPrevOf(c);
    return React.createElement("li", {
      key: c.id
    }, React.createElement("button", {
      type: "button",
      "data-xmas-story-chapter": c.id,
      "data-status": st,
      disabled: !can,
      onClick: () => select(c),
      className: `mh-xmas-card relative flex w-full min-h-[56px] items-center gap-2.5 overflow-hidden rounded-xl px-2.5 py-2 text-left ${can ? 'shadow-[0_3px_0_#0c1020] active:translate-y-[2px] active:shadow-[0_1px_0_#0c1020]' : ''}`
    }, can && React.createElement("span", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute bottom-0 right-0 h-[18px] w-[18px]",
      style: {
        background: 'linear-gradient(135deg, transparent 0 50%, #f3d494 50% 100%)'
      }
    }), React.createElement("span", {
      className: "mh-xmas-medal flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full leading-none",
      "data-dim": can ? undefined : ''
    }, c.prologue ? React.createElement("b", {
      className: "text-[12px] font-black"
    }, "序章") : React.createElement(React.Fragment, null, React.createElement("small", {
      className: "text-[10px] font-black"
    }, "第"), React.createElement("b", {
      className: "text-[14px] font-black"
    }, c.no))), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("span", {
      className: `block truncate text-[14px] font-black ${can ? 'text-white' : 'text-slate-500'}`
    }, locked ? `${c.prologue ? '序章' : `第${c.no}話`} 〜？？？〜` : c.title), locked && React.createElement("span", {
      className: "mt-0.5 flex items-center gap-1 text-[10px] font-bold text-slate-400"
    }, React.createElement(Lock, {
      size: 11
    }), xmasEventDateLabel(c.openAt), " に開きます"), st === 'waiting' && React.createElement("span", {
      className: "mt-0.5 flex items-center gap-1 text-[10px] font-bold text-slate-400"
    }, React.createElement(Lock, {
      size: 11
    }), "前の話を", prev && prev.type === 'fight' ? '進める' : '読む', "と選べます"), can && React.createElement("span", {
      className: "mt-1 flex items-center gap-1.5"
    }, React.createElement(XmasTypeTag, {
      type: c.type
    }))), !locked && st === 'waiting' && React.createElement(XmasTypeTag, {
      type: c.type,
      dim: true
    }), React.createElement("span", {
      className: "flex w-12 shrink-0 justify-center text-[10px] font-black"
    }, st === 'cleared' ? React.createElement("span", {
      "data-xmas-story-done": true,
      className: "flex flex-col items-center text-emerald-300"
    }, React.createElement(Check, {
      size: 16
    }), c.type === 'fight' ? 'クリア' : '読んだ') : st === 'new' ? React.createElement("span", {
      className: "mh-xmas-new rounded px-1.5 py-0.5 text-white"
    }, "NEW") : null)));
  }))), chapter && React.createElement("div", {
    "data-xmas-story-sheet": chapter.id,
    className: "fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-3 sm:items-center",
    onClick: () => setSel(null)
  }, React.createElement("div", {
    role: "dialog",
    "aria-label": chapter.prologue ? chapter.title : `第${chapter.no}話 ${chapter.title}`,
    className: "mh-xmas-frame w-full max-w-md rounded-2xl bg-gradient-to-b from-[#16264a] to-[#0b1530] p-4",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "mb-3 flex items-center gap-3"
  }, React.createElement("span", {
    className: "mh-xmas-medal flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full leading-none"
  }, chapter.prologue ? React.createElement("b", {
    className: "text-[13px] font-black"
  }, "序章") : React.createElement(React.Fragment, null, React.createElement("small", {
    className: "text-[10px] font-black"
  }, "第"), React.createElement("b", {
    className: "text-[17px] font-black"
  }, chapter.no))), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: "mb-0.5"
  }, React.createElement(XmasTypeTag, {
    type: chapter.type
  })), React.createElement("div", {
    className: "mh-xmas-title text-[18px] font-black leading-tight",
    style: JA_LABEL_STYLE
  }, jaWrap(chapter.title))), React.createElement(XmasHolly, {
    size: 28,
    className: "ml-auto shrink-0"
  })), xmasStoryHasScript(chapter) ? React.createElement("button", {
    type: "button",
    "data-xmas-story-read": true,
    onClick: () => {
      setSel(null);
      onRead && onRead(chapter);
    },
    className: "mb-2 flex w-full min-h-[50px] items-center justify-center gap-1.5 rounded-xl border-2 border-indigo-200/70 bg-indigo-700 text-[14px] font-black text-white active:scale-95"
  }, React.createElement(BookOpen, {
    size: 18
  }), "お話を読む") : React.createElement("div", {
    "data-xmas-story-pending": true,
    className: "mb-2 rounded-xl border border-white/10 bg-black/30 p-3 text-center text-[11px] font-bold text-slate-300"
  }, "この話のお話は準備中です"), chapter.type === 'fight' && React.createElement("div", {
    "data-xmas-story-ways": true,
    className: "mb-2 space-y-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-bold text-amber-100",
    style: JA_LABEL_STYLE
  }, jaWrap('好きな遊びを選んで、勝つと次の話へ進めます')), ['battle', 'rhythm', 'card'].map(way => {
    const ready = fightWays.includes(way);
    return React.createElement("button", {
      type: "button",
      key: way,
      "data-xmas-story-way": way,
      disabled: !ready,
      onClick: () => {
        setSel(null);
        onFight && onFight(chapter, way);
      },
      className: "flex w-full min-h-[46px] items-center justify-center gap-1.5 rounded-xl border-2 border-orange-200/70 bg-orange-700 text-[13px] font-black text-white active:scale-95 disabled:border-white/10 disabled:bg-slate-800 disabled:text-slate-400"
    }, React.createElement(Sword, {
      size: 15
    }), XMAS_STORY_WAY_LABELS[way], "で戦う", ready ? '' : '(準備中)');
  })), React.createElement("button", {
    type: "button",
    "data-xmas-story-sheet-close": true,
    onClick: () => setSel(null),
    className: "w-full min-h-[44px] rounded-xl border border-white/15 bg-slate-800 text-[12px] font-black text-slate-200 active:scale-95"
  }, "閉じる"))));
};
const XMAS_BONUS_GO = Object.freeze({
  rhythm: 'モンヒロビートへ',
  card: 'MFバトルカードへ',
  battle: 'モンヒロバトルへ',
  costume: 'ビートP交換所へ',
  art: '設定を開く'
});
const XmasBonusTab = ({
  onGo = null,
  goable = []
}) => React.createElement("div", {
  "data-xmas-bonus": true,
  className: "space-y-2"
}, React.createElement(XmasSectionTitle, null, "期間中のボーナス"), React.createElement("p", {
  className: "px-0.5 text-[12px] font-bold leading-relaxed text-slate-200",
  style: JA_LABEL_STYLE
}, jaWrap('イベントの期間中は、どれも自動でかかります。モンヒロビートの5倍だけは 11/30(月) 0:00 からです')), XMAS_EVENT_BONUSES.map(b => {
  const can = typeof onGo === 'function' && goable.includes(b.id) && !!XMAS_BONUS_GO[b.id];
  const Tag = can ? 'button' : 'div';
  return React.createElement(Tag, _extends({
    key: b.id
  }, can ? {
    type: 'button',
    onClick: () => onGo(b.id),
    'data-xmas-bonus-go': b.id
  } : {}, {
    "data-xmas-bonus-item": b.id,
    className: `flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left shadow-lg shadow-black/30 ${can ? 'active:scale-[0.99]' : ''} ${b.tone}`
  }), React.createElement("span", {
    className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-200/40 bg-black/35"
  }, b.icon()), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "flex items-baseline justify-between gap-2"
  }, React.createElement("span", {
    className: "text-[13px] font-black text-white",
    style: JA_LABEL_STYLE
  }, jaWrap(b.title)), b.big && React.createElement("b", {
    className: "mh-xmas-title shrink-0 text-[20px] font-black"
  }, b.big)), React.createElement("p", {
    className: "mt-0.5 text-[12px] font-bold leading-snug",
    style: JA_LABEL_STYLE
  }, jaWrap(b.body)), can && React.createElement("span", {
    className: "mt-1.5 flex items-center justify-end gap-0.5 text-[12px] font-black text-amber-100"
  }, XMAS_BONUS_GO[b.id], React.createElement(ChevronRight, {
    size: 16
  }))));
}));
const xmasCardStarterReady = async () => {
  if (typeof CARD_SAVE_KEYS === 'undefined' || typeof cardNormalizeStarter !== 'function') return true;
  try {
    return !!cardNormalizeStarter(await storeGet(CARD_SAVE_KEYS.starter, null));
  } catch (e) {
    return true;
  }
};
const XmasEventScreen = ({
  tab = 'story',
  onTab,
  onBack,
  forced = false,
  preOpen = false,
  raid = null,
  storyVersion = 0,
  fightWays = [],
  onReadChapter,
  onFightChapter,
  onGoBonus = null,
  bonusGoable = []
}) => {
  useXmasEventCss();
  const raidShown = tab === 'raid' && !!raid && !preOpen;
  const posterOpen = !preOpen;
  const [notice, setNotice] = useState('');
  const cardCheckingRef = useRef(false);
  const onChallenge = (kind, tierIndex, way) => {
    if (!raid || typeof raid.onChallenge !== 'function') return;
    if (way !== 'card') {
      raid.onChallenge(kind, tierIndex, way);
      return;
    }
    if (cardCheckingRef.current) return;
    cardCheckingRef.current = true;
    void xmasCardStarterReady().then(ok => {
      cardCheckingRef.current = false;
      if (ok) raid.onChallenge(kind, tierIndex, way);else setNotice({
        text: 'バトルカードで挑むには、MFバトルカードのスターターが要ります。「MFバトルカードへ」からスターターを受け取ると、そのままボスに挑めます',
        go: () => raid.onChallenge(kind, tierIndex, way)
      });
    });
  };
  const noticeSheet = notice ? React.createElement("div", {
    "data-xmas-event-notice": true,
    className: "fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4",
    onClick: () => setNotice('')
  }, React.createElement("div", {
    role: "dialog",
    "aria-label": "お知らせ",
    className: "mh-xmas-frame w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#16264a] to-[#0b1530] p-4 text-center",
    onClick: e => e.stopPropagation()
  }, React.createElement(XmasHolly, {
    size: 32,
    className: "mx-auto mb-1"
  }), React.createElement("p", {
    className: "mb-3 text-left text-[13px] font-bold leading-relaxed text-amber-50",
    style: JA_LABEL_STYLE
  }, jaWrap(typeof notice === 'string' ? notice : notice.text)), typeof notice === 'object' && typeof notice.go === 'function' && React.createElement("button", {
    type: "button",
    "data-xmas-event-notice-go": true,
    onClick: () => {
      const go = notice.go;
      setNotice('');
      go();
    },
    className: "mb-2 w-full min-h-[44px] rounded-xl border border-sky-300/70 bg-sky-800 text-[13px] font-black text-white active:scale-95"
  }, "MFバトルカードへ"), React.createElement("button", {
    type: "button",
    "data-xmas-event-notice-close": true,
    onClick: () => setNotice(''),
    className: "w-full min-h-[44px] rounded-xl border border-white/15 bg-slate-800 text-[13px] font-black text-slate-100 active:scale-95"
  }, "閉じる"))) : null;
  const head = React.createElement("div", {
    "data-xmas-event-head": true,
    className: "mx-auto w-full shrink-0"
  }, React.createElement(ScreenHead, {
    title: React.createElement("span", {
      className: "mh-xmas-title whitespace-nowrap"
    }, "聖夜の名探偵"),
    onBack: onBack,
    compact: true,
    note: forced ? '(デバッグ表示・開始前でも見えます)' : ''
  }), React.createElement("div", {
    "data-xmas-event-poster": true,
    className: "mh-xmas-frame mx-auto mb-1.5 w-fit max-w-full overflow-hidden rounded-xl bg-slate-950 [@media(orientation:landscape)_and_(max-height:520px)]:hidden"
  }, posterOpen ? React.createElement("div", {
    "data-xmas-event-title-band": true,
    className: "relative overflow-hidden",
    style: {
      width: 'min(100vw - 32px, 26vh)',
      aspectRatio: '2 / 1'
    }
  }, React.createElement("img", {
    src: XMAS_EVENT_POSTER_OPEN_IMG || XMAS_EVENT_TITLE_BAND_BG,
    alt: "",
    className: "absolute inset-0 h-full w-full object-cover",
    style: {
      objectPosition: '50% 40%'
    }
  }), !XMAS_EVENT_POSTER_OPEN_IMG && React.createElement("span", {
    className: "absolute inset-0 flex flex-col items-center justify-center text-center",
    style: {
      background: 'radial-gradient(80% 70% at 50% 55%, #0b1733cc 0%, #0b173388 55%, transparent 100%)'
    }
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-100",
    style: {
      letterSpacing: '.12em',
      textShadow: '0 1px 3px #000'
    }
  }, "クリスマスイベント"), React.createElement("b", {
    className: "mh-xmas-title whitespace-nowrap text-[20px] leading-tight",
    style: {
      fontFamily: "'Hiragino Mincho ProN', 'Yu Mincho', serif",
      filter: 'drop-shadow(0 2px 2px #000) drop-shadow(0 0 6px #000a)'
    }
  }, "聖夜の名探偵"), React.createElement("span", {
    className: "whitespace-nowrap text-[10px] font-bold text-amber-50",
    style: {
      textShadow: '0 1px 3px #000'
    }
  }, "～十三番目の鐘が鳴る夜～"))) : React.createElement("img", {
    src: XMAS_EVENT_POSTER_IMG,
    alt: "クリスマスイベント 聖夜の名探偵",
    className: "block h-auto w-auto max-w-full max-h-[13vh]"
  })), React.createElement("div", {
    "data-xmas-event-period": true,
    className: "mh-xmas-ribbon mx-auto mb-1.5 max-w-md whitespace-nowrap px-5 py-0.5 text-center text-[11px] font-black text-amber-50"
  }, React.createElement("span", {
    className: "max-[359px]:hidden"
  }, "開催期間 ", xmasEventPeriodText()), React.createElement("span", {
    className: "hidden max-[359px]:inline"
  }, xmasEventPeriodText(false))), React.createElement(ScreenTabs, {
    items: XMAS_EVENT_TABS,
    value: tab,
    onChange: id => onTab && onTab(id)
  }));
  if (raidShown) return React.createElement(React.Fragment, null, React.createElement(RaidJackScreen, _extends({
    key: "raid-xmas"
  }, raid, {
    onChallenge: onChallenge,
    head: head,
    shellClass: "mh-xmas-shell"
  })), noticeSheet);
  return React.createElement("div", {
    className: `${SCREEN_SHELL_CLASS} mh-xmas-shell overflow-hidden [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto mh-scroll`,
    "data-xmas-event": tab
  }, head, React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} [@media(orientation:landscape)_and_(max-height:520px)]:flex-none [@media(orientation:landscape)_and_(max-height:520px)]:overflow-visible`
  }, React.createElement("div", {
    className: "mx-auto w-full max-w-2xl pb-2"
  }, preOpen && tab !== 'story' ? React.createElement("div", {
    "data-xmas-event-preopen": tab,
    className: "mh-xmas-frame mt-2 rounded-2xl bg-[#0a1430]/95 px-4 py-6 text-center"
  }, React.createElement(XmasHolly, {
    size: 40,
    className: "mx-auto mb-2"
  }), React.createElement("div", {
    className: "mh-xmas-title text-[18px] font-black"
  }, xmasEventDateLabel(RAID_XMAS_EVENT.startAt), " から"), React.createElement("p", {
    className: "mt-2 text-[12px] font-bold leading-relaxed text-slate-200",
    style: JA_LABEL_STYLE
  }, jaWrap(tab === 'raid' ? 'レイドはイベントの開幕と同時に始まります。いまは「物語」の序章が読めます' : '期間中のボーナスは、イベントの開幕と同時にかかります(モンヒロビートの5倍は 11/30(月) 0:00 から)'))) : tab === 'bonus' ? React.createElement(XmasBonusTab, {
    onGo: onGoBonus,
    goable: bonusGoable
  }) : React.createElement(XmasStoryTab, {
    version: storyVersion,
    allOpen: forced,
    fightWays: fightWays,
    onRead: onReadChapter,
    onFight: onFightChapter
  }))));
};
const xmasEventPageOpenAt = nowMs => {
  const at = Date.parse(XMAS_STORY_PROLOGUE_OPEN_AT);
  return Number.isFinite(nowMs) && nowMs >= at && raidXmasWindowAt(nowMs) !== 'after';
};
const XMAS_HOME_ENTRY_CSS = `
.mh-xmas-entry { position: relative; display: block; overflow: hidden; padding: 0; border: 2px solid #f0c96c; border-radius: 12px; background: #0b1733;
  box-shadow: 0 0 0 2px #6b1218, 0 0 14px #f0c96c66, 0 4px 10px #000a; color: #fff; text-align: left; touch-action: manipulation; transition: transform .1s, filter .1s; }
.mh-xmas-entry:active { transform: scale(.96); filter: brightness(1.2); }
.mh-xmas-entry img.mh-xmas-entry-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.mh-xmas-entry::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(105deg, transparent 35%, #fff6 48%, transparent 60%);
  transform: translateX(-120%); animation: mh-xmas-entry-shine 4.5s ease-in-out 1s infinite; }
@keyframes mh-xmas-entry-shine { 0%, 70% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
.mh-xmas-entry-spark { position: absolute; width: 8px; height: 8px; pointer-events: none; background: radial-gradient(circle, #fff 0 18%, #fde68a 30%, transparent 62%);
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); animation: mh-xmas-entry-twinkle 2.4s ease-in-out infinite; }
@keyframes mh-xmas-entry-twinkle { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.15); } }
.mh-xmas-entry-title { font-weight: 900; letter-spacing: .04em; background: linear-gradient(180deg, #fff8dc 0%, #f6d37a 55%, #d39a3e 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 1px 0 #5c1414) drop-shadow(0 0 4px #000c); }
.mh-xmas-entry-sub { display: inline-block; border-radius: 999px; background: #a51c24; border: 1px solid #f0c96c; color: #fff7d6; font-weight: 900; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .mh-xmas-entry::after, .mh-xmas-entry-spark { animation: none; } }
/* 背の低い横画面: 帯は右の丸ボタンの列の左の空きへ小さく置く(ボスの頭・みゅあの吹き出し・施設の札にかけない) */
@media (orientation: landscape) and (max-height: 520px) {
  [data-home-xmas-entry-strip] { position: absolute !important; left: auto !important; right: 112px; top: calc(62px + env(safe-area-inset-top)); width: 176px !important; margin: 0 !important; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] { height: 54px !important; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] [data-xmas-entry-kicker] { display: none; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] .mh-xmas-entry-title { font-size: 16px; }
  .mh-xmas-entry[data-home-xmas-entry="banner"] .mh-xmas-entry-sub { font-size: 9px; padding: 0 6px; }
  /* ほかのイベントの細い帯(11/29 までのハナウタ・ノートなど)が上に並ぶときは、その帯の下へずらす(題が帯に隠れて切れていた・2026-11-26 動線の点検) */
  [data-home-xmas-entry-strip]:has(~ [data-home-event-strip]) { top: calc(102px + env(safe-area-inset-top)); }
}
`;
const HomeXmasEventEntry = ({
  onOpen,
  preOpen = false
}) => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-xmas-home-entry-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-xmas-home-entry-css';
    tag.textContent = XMAS_HOME_ENTRY_CSS;
    document.head.appendChild(tag);
  }, []);
  const sub = preOpen ? `序章公開中・${xmasEventDateLabel(RAID_XMAS_EVENT.startAt).replace(/\(.\)/, '')} 開幕` : '開催中 〜12/31 3:59';
  const sparks = [[8, 18, 0], [62, 12, .8], [88, 64, 1.6], [30, 78, 1.2]];
  const label = `クリスマスイベント 聖夜の名探偵 ${sub}`;
  return React.createElement("button", {
    type: "button",
    "data-home-xmas-entry": "banner",
    className: "mh-xmas-entry w-full",
    onClick: onOpen,
    "aria-label": label,
    style: {
      height: 80
    }
  }, React.createElement("img", {
    className: "mh-xmas-entry-art",
    src: XMAS_EVENT_POSTER_IMG,
    alt: "",
    style: {
      objectPosition: '70% 50%'
    }
  }), React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      background: 'linear-gradient(90deg, #0b1733f2 0%, #0b1733cc 42%, transparent 72%)'
    }
  }), React.createElement(XmasHolly, {
    size: 24,
    className: "absolute -left-1 -top-1"
  }), sparks.map(([x, y, d], i) => React.createElement("span", {
    key: i,
    "aria-hidden": "true",
    className: "mh-xmas-entry-spark",
    style: {
      left: `${x}%`,
      top: `${y}%`,
      animationDelay: `${d}s`
    }
  })), React.createElement("span", {
    style: {
      position: 'absolute',
      left: 14,
      top: 6,
      right: 8,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 2
    }
  }, React.createElement("span", {
    "data-xmas-entry-kicker": true,
    className: "block text-[10px] font-black text-amber-100",
    style: {
      textShadow: '0 1px 2px #000'
    }
  }, "クリスマスイベント"), React.createElement("b", {
    className: "mh-xmas-entry-title block whitespace-nowrap text-[22px] leading-none"
  }, "聖夜の名探偵"), React.createElement("span", {
    className: "mh-xmas-entry-sub px-2 py-px text-[10px]"
  }, preOpen ? sub : React.createElement(React.Fragment, null, "開催中 〜12/31", React.createElement("span", {
    style: {
      marginLeft: '.3em'
    }
  }, '\u00a0'), "3:59"))));
};
const XMAS_NOVEL_STORAGE_KEY = 'mh_xmas_novel_v1';
const XMAS_NOVEL_READ_MAX = 15000;
const XMAS_NOVEL_GAME = Object.freeze({
  series: 'モンヒロ事件簿',
  title: '呪いのセーブデータ',
  sub: '十三番目の鐘'
});
const XMAS_NOVEL_OPEN_AT = '2026-11-28T10:00:00+09:00';
const XMAS_NOVEL_CLOSE_AT = '2026-12-31T04:00:00+09:00';
const xmasNovelPlayableAt = nowMs => {
  const a = Date.parse(XMAS_NOVEL_OPEN_AT);
  const b = Date.parse(XMAS_NOVEL_CLOSE_AT);
  return Number.isFinite(nowMs) && nowMs >= a && nowMs < b;
};
const XMAS_NOVEL_CAST = Object.freeze([{
  id: 'atsu',
  name: 'あつ',
  kind: 'assistant'
}, {
  id: 'myua',
  name: 'みゅあ',
  kind: 'assistant'
}, {
  id: 'sorashido',
  name: 'ソラシド',
  kind: 'assistant'
}, {
  id: 'kiki',
  name: 'きき',
  kind: 'assistant'
}, {
  id: 'momosuke',
  name: 'ももすけ',
  kind: 'assistant'
}, {
  id: 'dra',
  name: 'ドラ',
  kind: 'assistant'
}, {
  id: 'kyuko',
  name: 'きゅうこ',
  kind: 'assistant'
}, {
  id: 'erubin',
  name: 'えるびん',
  kind: 'assistant'
}, {
  id: 'ichika',
  name: 'イチーカ',
  kind: 'monster',
  art: 'images/monsters/snegurochka.png',
  face: 'images/monster-icons/face/snegurochka.png'
}, {
  id: 'mochimaru',
  name: 'もちまる',
  kind: 'monster',
  art: 'images/monsters/mocchi.png',
  face: 'images/monster-icons/face/mocchi.png'
}, {
  id: 'kuroba',
  name: '黒羽',
  full: '黒羽 宗一郎',
  kind: 'guest',
  art: 'images/story-guests/kuroba_full.png',
  face: 'images/story-guests/kuroba_face.png',
  tone: '#3b3f4a'
}, {
  id: 'shirase',
  name: '白瀬',
  full: '白瀬 雪絵',
  kind: 'guest',
  art: 'images/story-guests/shirase_full.png',
  face: 'images/story-guests/shirase_face.png',
  tone: '#5a6a86'
}]);
const XMAS_NOVEL_SPEAKERS_EXTRA = Object.freeze([{
  id: 'watson',
  name: 'ワトソンくん',
  kind: 'laptop',
  faceArt: Object.freeze({
    normal: 'images/story-guests/watson_normal.png',
    recording: 'images/story-guests/watson_recording.png',
    alert: 'images/story-guests/watson_alert.png',
    thinking: 'images/story-guests/watson_thinking.png',
    idea: 'images/story-guests/watson_idea.png',
    glitch: 'images/story-guests/watson_glitch.png'
  })
}, {
  id: 'haitani',
  name: '灰谷',
  kind: 'shadow',
  tone: '#4a4038'
}, {
  id: 'issa',
  name: '白衣の影',
  kind: 'monster',
  art: 'images/success/issa-hakase.png',
  sil: true
}, {
  id: 'kanon',
  name: 'カノン',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/kanon_full.png',
  face: 'images/story-guests/kanon_face.png',
  tone: '#7a4a52'
}, {
  id: 'kyuko_child',
  name: '幼いきゅうこ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/kyuko_child_full.png',
  face: 'images/story-guests/kyuko_child_face.png',
  tone: '#7a4a52'
}, {
  id: 'grandfather',
  name: '祖父',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/grandfather_full.png',
  face: 'images/story-guests/grandfather_face.png',
  tone: '#5a6a86'
}, {
  id: 'momosuke_child',
  name: '幼いももすけ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/momosuke_child_full.png',
  face: 'images/story-guests/momosuke_child_face.png',
  tone: '#7a3a3a'
}, {
  id: 'ichika_child',
  name: '幼いイチーカ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/ichika_child_full.png',
  face: 'images/story-guests/ichika_child_face.png',
  tone: '#3f8f8a'
}, {
  id: 'ichika_child_cry',
  name: '幼いイチーカ',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/ichika_child_face_crying.png',
  face: 'images/story-guests/ichika_child_face_crying.png',
  tone: '#3f8f8a'
}, {
  id: 'momosuke_mother',
  name: 'ももすけの母',
  kind: 'guest',
  past: true,
  art: 'images/story-guests/momosuke_mother_full.png',
  face: 'images/story-guests/momosuke_mother_face.png',
  tone: '#6a5038'
}]);
const XMAS_NOVEL_PAST_FIGURES = Object.freeze({
  カノン: 'kanon',
  幼いきゅうこ: 'kyuko_child',
  祖父: 'grandfather',
  幼いももすけ: 'momosuke_child',
  ももすけの母: 'momosuke_mother',
  幼いイチーカ: 'ichika_child'
});
const XMAS_NOVEL_PAST_FACE_ALT = Object.freeze({
  ichika_child: {
    crying: 'ichika_child_cry'
  }
});
const xmasNovelCastOf = id => XMAS_NOVEL_CAST.find(c => c.id === id) || XMAS_NOVEL_SPEAKERS_EXTRA.find(c => c.id === id) || null;
const XMAS_NOVEL_BOOKMARK_ACCUSE = ['END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-M6', 'END-M7', 'END-M8', 'END-M9', 'END-K1'];
const XMAS_NOVEL_BOOKMARKS = Object.freeze([{
  id: 'red',
  name: '紅の栞',
  color: '紅い',
  tone: '#9b1c28',
  need: {
    all: ['END-G'],
    some: {
      of: XMAS_NOVEL_BOOKMARK_ACCUSE,
      n: 5
    }
  }
}, {
  id: 'ash',
  name: '灰の栞',
  color: '灰色の',
  tone: '#8a8580',
  need: {
    all: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8']
  }
}, {
  id: 'green',
  name: '緑の栞',
  color: '緑の',
  tone: '#3f7a52',
  need: {
    all: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4']
  }
}, {
  id: 'silver',
  name: '銀の栞',
  color: '銀色の',
  tone: '#c8ccd4',
  need: {
    all: ['END-G', 'END-G2', 'END-L1', 'END-L2']
  }
}, {
  id: 'white',
  name: '白紙の栞',
  color: '白い',
  tone: '#eeeae0',
  need: {
    marks: ['red', 'ash', 'green', 'silver']
  }
}, {
  id: 'pink',
  name: 'ピンクの栞',
  color: 'ピンクの',
  tone: '#e48fb0',
  need: {
    all: ['END-G', 'END-R1', 'END-R2', 'END-R3']
  }
}, {
  id: 'snow',
  name: '雪の栞',
  color: '雪色の',
  tone: '#b9cfe0',
  need: {
    all: ['END-G']
  },
  got: '疑心暗鬼の夜に、新しい選択肢が開いた'
}]);
const xmasNovelBookmarkMet = (b, list, owned) => {
  const n = b.need || {};
  if (Array.isArray(n.all) && !n.all.every(e => list.includes(e))) return false;
  if (n.some && n.some.of.filter(e => list.includes(e)).length < n.some.n) return false;
  if (Array.isArray(n.marks) && !n.marks.every(m => owned.includes(m))) return false;
  return true;
};
const xmasNovelBookmarks = endings => {
  const list = Array.isArray(endings) ? endings : [];
  const owned = [];
  XMAS_NOVEL_BOOKMARKS.forEach(b => {
    if (xmasNovelBookmarkMet(b, list, owned)) owned.push(b.id);
  });
  return owned;
};
const xmasNovelBookmarkOf = id => XMAS_NOVEL_BOOKMARKS.find(b => b.id === id) || null;
const xmasNovelValueOf = (k, ctx) => {
  if (k === 'score') return Number(ctx.score) || 0;
  if (k === 'clues') return Array.isArray(ctx.clues) ? ctx.clues.length : 0;
  if (/^end_[A-Z]+\d*$/.test(k)) return Array.isArray(ctx.endings) && ctx.endings.includes(`END-${k.slice(4)}`) ? 1 : 0;
  if (/^bm_[a-z]+$/.test(k)) return xmasNovelBookmarks(ctx.endings).includes(k.slice(3)) ? 1 : 0;
  if (/^rd_[A-Za-z0-9_]+$/.test(k)) {
    const sc = `${k.slice(3).replace(/_/g, '-')}:`;
    return Array.isArray(ctx.read) && ctx.read.some(m => typeof m === 'string' && m.startsWith(sc)) ? 1 : 0;
  }
  if (/^acc_[a-z]+$/.test(k)) return ctx.acc === k.slice(4) ? 1 : 0;
  if (/^cl_./.test(k)) return Array.isArray(ctx.clues) && ctx.clues.some(c => c && c.n === k.slice(3)) ? 1 : 0;
  const v = ctx.flags ? ctx.flags[k] : undefined;
  return Number.isFinite(v) ? v : 0;
};
const xmasNovelTest = (atom, ctx) => {
  if (!atom || typeof atom.k !== 'string') return true;
  const a = xmasNovelValueOf(atom.k, ctx);
  const b = Number(atom.v) || 0;
  switch (atom.op) {
    case '>=':
      return a >= b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    case '<':
      return a < b;
    case '!=':
      return a !== b;
    default:
      return a === b;
  }
};
const xmasNovelCondOk = (cond, ctx) => {
  if (!cond || !Array.isArray(cond.any) || !cond.any.length) return true;
  return cond.any.some(g => !g || !Array.isArray(g.all) || g.all.every(atom => xmasNovelTest(atom, ctx)));
};
const xmasNovelScenes = script => script && Array.isArray(script.scenes) ? script.scenes : [];
const xmasNovelSceneById = (script, id) => xmasNovelScenes(script).find(s => s.id === id) || null;
const xmasNovelIsEnding = scene => !!(scene && scene.ending);
const xmasNovelSceneBase = id => String(id || '').replace(/^(C\d+-(?:\d+|[A-Z]+\d*))[a-z]$/, '$1');
const xmasNovelScoreGroups = script => {
  const groups = [];
  xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
    if (r && r.t === 'q' && r.score) {
      const g = r.group || r.id;
      let hit = groups.find(x => x.id === g);
      if (!hit) {
        hit = {
          id: g,
          qs: []
        };
        groups.push(hit);
      }
      hit.qs.push(r.id);
    }
  }));
  return groups;
};
const xmasNovelScoreOf = (script, ans) => {
  const a = ans && typeof ans === 'object' ? ans : {};
  return xmasNovelScoreGroups(script).filter(g => g.qs.every(q => a[q] && a[q].f === true)).length;
};
const xmasNovelCtx = (script, cur, endings, read) => ({
  read: Array.isArray(read) ? read : [],
  flags: cur && cur.flags || {},
  clues: cur && cur.clues || [],
  score: xmasNovelScoreOf(script, cur && cur.ans),
  endings: Array.isArray(endings) ? endings : [],
  get acc() {
    return xmasNovelAccusedOf(script, cur);
  }
});
const xmasNovelResolveScene = (script, id, ctx) => {
  const scenes = xmasNovelScenes(script);
  const first = scenes.find(s => s.id === id);
  if (first && first.jumpOnly) {
    const det = scenes.find(s => s.id !== id && xmasNovelSceneBase(s.id) === xmasNovelSceneBase(id) && xmasNovelCondUses(s.cond, 'f_DET') && xmasNovelCondOk(s.cond, ctx));
    if (det) return det;
  }
  if (first && (first.jumpOnly || xmasNovelCondOk(first.cond, ctx))) return first;
  const base = xmasNovelSceneBase(id);
  if (first && !scenes.some(s => s.id !== id && xmasNovelSceneBase(s.id) === base)) return first;
  const sib = scenes.find(s => xmasNovelSceneBase(s.id) === base && s.id !== id && xmasNovelCondOk(s.cond, ctx));
  if (sib) return sib;
  if (first && xmasNovelDetFallback(first, ctx)) return first;
  return null;
};
const XMAS_NOVEL_DETECTIVES = Object.freeze([{
  v: 1,
  w: 'myua',
  name: 'みゅあ',
  letter: 'm'
}, {
  v: 2,
  w: 'kiki',
  name: 'きき',
  letter: 'k'
}, {
  v: 3,
  w: 'erubin',
  name: 'えるびん',
  letter: 'e'
}]);
const xmasNovelDetectiveOf = cur => {
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_DET) ? cur.flags.f_DET : 0;
  return XMAS_NOVEL_DETECTIVES.find(d => d.v === v) || null;
};
const xmasNovelCondUses = (cond, k) => !!(cond && Array.isArray(cond.any) && cond.any.some(g => g && Array.isArray(g.all) && g.all.some(a => a && a.k === k)));
const xmasNovelDetFallback = (scene, ctx) => {
  if (!scene || !xmasNovelCondUses(scene.cond, 'f_DET') || !ctx || !ctx.flags || !ctx.flags.f_DET) return false;
  return xmasNovelCondOk(scene.cond, {
    ...ctx,
    flags: {
      ...ctx.flags,
      f_DET: 0
    }
  });
};
const xmasNovelNextScene = (script, scene, ctx) => {
  const scenes = xmasNovelScenes(script);
  if (!scene) return null;
  if (xmasNovelIsEnding(scene)) return null;
  const toEnding = () => scenes.find(s => xmasNovelIsEnding(s) && s.cond && xmasNovelCondOk(s.cond, ctx)) || scenes.find(s => xmasNovelIsEnding(s) && !s.cond) || null;
  if (scene.next === 'END') return toEnding();
  if (scene.next) {
    const byScene = xmasNovelResolveScene(script, scene.next, ctx);
    if (byScene) return byScene;
  }
  if (scene.past) return null;
  const i = scenes.findIndex(s => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly) continue;
    if (xmasNovelSceneBase(s.id) === base && s.id !== scene.id) continue;
    if (xmasNovelCondOk(s.cond, ctx)) return s;
    if (xmasNovelCondUses(s.cond, 'f_DET')) {
      const v = xmasNovelResolveScene(script, s.id, ctx);
      if (v) return v;
    }
  }
  return toEnding();
};
const xmasNovelFindRow = (script, rowId) => {
  for (const s of xmasNovelScenes(script)) {
    const idx = (s.rows || []).findIndex(r => r && r.id === rowId);
    if (idx >= 0) return {
      scene: s,
      idx
    };
  }
  return null;
};
const xmasNovelFreshCur = script => {
  const ctx = {
    flags: {},
    clues: [],
    score: 0
  };
  const first = xmasNovelScenes(script).find(s => !xmasNovelIsEnding(s) && xmasNovelCondOk(s.cond, ctx));
  return {
    scene: first ? first.id : null,
    idx: 0,
    flags: {},
    clues: [],
    ans: {},
    panel: {}
  };
};
const xmasNovelJump = (script, cur, to, seen) => {
  const ctx = xmasNovelCtx(script, cur, seen && seen.endings, seen && seen.read);
  if (to === 'END') {
    const s = xmasNovelNextScene(script, {
      id: '__',
      next: 'END'
    }, ctx);
    return s ? {
      ...cur,
      scene: s.id,
      idx: 0
    } : cur;
  }
  const s = xmasNovelResolveScene(script, to, ctx);
  if (s) return {
    ...cur,
    scene: s.id,
    idx: 0
  };
  const row = xmasNovelFindRow(script, to);
  if (row) return {
    ...cur,
    scene: row.scene.id,
    idx: row.idx
  };
  return cur;
};
const XMAS_NOVEL_POV_IDS = Object.freeze(['', 'kyuko']);
const xmasNovelLeadOf = flags => flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
const xmasNovelPovOf = flags => {
  const v = flags && Number.isFinite(flags.f_pov) ? flags.f_pov : 0;
  return XMAS_NOVEL_POV_IDS[v] || '';
};
const xmasNovelPovWho = flags => xmasNovelPovOf(flags) || xmasNovelLeadOf(flags);
const xmasNovelApplyRow = (curIn, row) => {
  if (!row) return curIn;
  let cur = curIn;
  if (typeof row.pov === 'string' && (row.t === 'line' || row.t === 'band')) {
    const i = XMAS_NOVEL_POV_IDS.indexOf(row.pov);
    if (i >= 0) cur = {
      ...cur,
      flags: {
        ...(cur.flags || {}),
        f_pov: i
      }
    };
  }
  if (row.t === 'clue' && row.clue) {
    const list = Array.isArray(cur.clues) ? cur.clues : [];
    const at = list.findIndex(c => c.n === row.clue);
    if (at < 0) return {
      ...cur,
      clues: [...list, {
        n: row.clue,
        d: row.x || ''
      }]
    };
    if (!row.add) return cur;
    const d = list[at].d && row.x && !list[at].d.includes(row.x) ? `${list[at].d}\n${row.x}` : list[at].d || row.x || '';
    return {
      ...cur,
      clues: list.map((c, i) => i === at ? {
        ...c,
        d
      } : c)
    };
  }
  if (row.t === 'flag' && Array.isArray(row.set)) return {
    ...cur,
    flags: xmasNovelSetFlags(cur.flags, row.set)
  };
  if (row.t === 'panel') return {
    ...cur,
    panel: xmasNovelPanelApply(cur.panel, row)
  };
  return cur;
};
const XMAS_NOVEL_PANEL_STATES = Object.freeze(['missing', 'hurt', 'dead', 'santa']);
const xmasNovelPanelApply = (panel, row) => {
  const next = {
    ...(panel || {})
  };
  (row.ops || []).forEach(o => {
    if (!o || !xmasNovelCastOf(o.id)) return;
    if (o.st === 'normal') delete next[o.id];else if (XMAS_NOVEL_PANEL_STATES.includes(o.st)) next[o.id] = o.st;
  });
  const alive = () => XMAS_NOVEL_CAST.filter(c => next[c.id] !== 'dead' && next[c.id] !== 'santa');
  if (row.stamp === 'all') alive().forEach(c => {
    next[c.id] = 'santa';
  });else if (row.stamp === 1) {
    const c = alive()[0];
    if (c) next[c.id] = 'santa';
  }
  return next;
};
const xmasNovelPanelChanged = (before, after) => XMAS_NOVEL_CAST.map(c => c.id).filter(id => (before || {})[id] !== (after || {})[id]);
const xmasNovelCastCache = new WeakMap();
const xmasNovelCastKeys = script => {
  const vals = {};
  xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
    if (!r || r.t !== 'panel' || !r.c || !Array.isArray(r.c.any)) return;
    r.c.any.forEach(g => (g && Array.isArray(g.all) ? g.all : []).forEach(a => {
      if (a && /^f_\w+$/.test(a.k) && Number.isFinite(a.v)) (vals[a.k] = vals[a.k] || new Set()).add(a.v);
    }));
  }));
  const keys = Object.keys(vals).sort();
  let combos = [{}];
  keys.forEach(k => {
    combos = combos.flatMap(c => [...vals[k]].sort((x, y) => x - y).map(v => ({
      ...c,
      [k]: v
    })));
  });
  return {
    keys,
    combos
  };
};
const xmasNovelCastVariant = (keys, flags) => keys.map(k => `${k}=${flags && Number.isFinite(flags[k]) ? flags[k] : 0}`).join('&');
const xmasNovelCastStateKey = st => XMAS_NOVEL_CAST.map(c => st && st[c.id] || '').join(',');
const xmasNovelCastOps = (st, row) => {
  const old = [['missing', row.missing], ['hurt', row.hurt], ['dead', row.dead]].flatMap(([k, ids]) => Array.isArray(ids) ? ids.map(id => ({
    id,
    st: k
  })) : []);
  return xmasNovelPanelApply(st, {
    ops: [...(row.ops || []), ...old]
  });
};
const xmasNovelCastTargets = (script, to) => {
  if (!to || to === 'END') return [];
  const scenes = xmasNovelScenes(script);
  if (scenes.some(s => s.id === to)) {
    const b = xmasNovelSceneBase(to);
    return scenes.filter(s => s.id === to || xmasNovelSceneBase(s.id) === b).map(s => ({
      scene: s.id,
      idx: 0
    }));
  }
  const r = xmasNovelFindRow(script, to);
  return r ? [{
    scene: r.scene.id,
    idx: r.idx
  }] : [];
};
const xmasNovelCastNext = (script, scene) => {
  if (!scene || xmasNovelIsEnding(scene) || scene.past) return [];
  if (scene.next && scene.next !== 'END') {
    const t = xmasNovelCastTargets(script, scene.next);
    if (t.length) return t;
  }
  const scenes = xmasNovelScenes(script);
  const i = scenes.findIndex(s => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  const out = [];
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly || xmasNovelSceneBase(s.id) === base) continue;
    out.push({
      scene: s.id,
      idx: 0
    });
    if (!s.cond) break;
  }
  return out;
};
const xmasNovelCastTable = script => {
  if (!script || typeof script !== 'object') return {
    keys: [],
    at: {},
    rows: {}
  };
  if (xmasNovelCastCache.has(script)) return xmasNovelCastCache.get(script);
  const scenes = xmasNovelScenes(script);
  const byId = new Map(scenes.map(s => [s.id, s]));
  const {
    keys,
    combos
  } = xmasNovelCastKeys(script);
  const at = {};
  const rows = {};
  const seen = new Set();
  const work = [];
  const push = (scene, idx, st, flags, v) => {
    const k = `${scene}#${idx}#${v}#${xmasNovelCastStateKey(st)}`;
    if (seen.has(k)) return;
    seen.add(k);
    work.push({
      scene,
      idx,
      st,
      flags,
      v
    });
  };
  const first = scenes.find(s => !xmasNovelIsEnding(s) && !s.cond);
  if (first) combos.forEach(f => push(first.id, 0, {}, f, xmasNovelCastVariant(keys, f)));
  for (let guard = 0; work.length && guard < 200000; guard += 1) {
    const {
      scene: sid,
      idx,
      st: st0,
      flags,
      v
    } = work.pop();
    const sc = byId.get(sid);
    if (!sc) continue;
    const slot = idx === 0 ? at[sid] = at[sid] || {} : rows[`${sid}#${idx}`] = rows[`${sid}#${idx}`] || {};
    if (idx === 0) {
      const was = slot[v];
      slot[v] = was === undefined ? st0 : was && xmasNovelCastStateKey(was) === xmasNovelCastStateKey(st0) ? was : null;
    } else (slot[v] = slot[v] || []).push(st0);
    const ending = xmasNovelIsEnding(sc);
    let st = st0;
    let through = true;
    const list = sc.rows || [];
    for (let i = idx; i < list.length; i += 1) {
      const r = list[i];
      if (!r) continue;
      if (r.t === 'panel' && xmasNovelCondOk(r.c, {
        flags
      })) st = xmasNovelCastOps(st, r);
      if (ending) continue;
      const tos = [];
      if (r.to) tos.push(r.to);
      if (r.t === 'q') {
        (r.options || []).forEach(o => {
          if (o && o.to) tos.push(o.to);
        });
        Object.keys(r.replies || {}).forEach(k => (r.replies[k] || []).forEach(x => {
          if (x && x.to) tos.push(x.to);
        }));
        Object.keys(r.route || {}).forEach(k => tos.push(r.route[k]));
      }
      tos.forEach(t => xmasNovelCastTargets(script, t).forEach(p => push(p.scene, p.idx, st, flags, v)));
      if (r.to && r.t !== 'q') {
        through = false;
        break;
      }
    }
    if (through && !ending) xmasNovelCastNext(script, sc).forEach(p => push(p.scene, p.idx, st, flags, v));
  }
  const out = {
    keys,
    at,
    rows
  };
  xmasNovelCastCache.set(script, out);
  return out;
};
const XMAS_NOVEL_STAMP_WHO = Object.freeze({
  'B-6': 'acc',
  'B-8': 'kiki',
  'B-10': 'dra',
  'B-11e': 'ichika',
  'B-11g': null
});
const xmasNovelStampWho = (script, cur, row) => {
  if (!row || !row.stamp || row.stamp === 'all') return null;
  const who = Object.prototype.hasOwnProperty.call(XMAS_NOVEL_STAMP_WHO, row.id) ? XMAS_NOVEL_STAMP_WHO[row.id] : null;
  if (who === 'acc') return xmasNovelAccusedOf(script, cur);
  if (!who) return null;
  if (who === xmasNovelAccusedOf(script, cur)) return null;
  return who;
};
const xmasNovelCastStamp = (script, cur, st, row) => {
  if (!row || !row.stamp) return st;
  const dark = id => st[id] === 'dead' || st[id] === 'santa';
  if (row.stamp === 'all') {
    const next = {
      ...st
    };
    XMAS_NOVEL_CAST.forEach(c => {
      if (!dark(c.id)) next[c.id] = 'santa';
    });
    return next;
  }
  const who = xmasNovelStampWho(script, cur, row);
  return who && xmasNovelCastOf(who) && XMAS_NOVEL_CAST.some(c => c.id === who) && !dark(who) ? {
    ...st,
    [who]: 'santa'
  } : st;
};
const xmasNovelCastAt = (script, cur, opts = {}) => {
  const sc = cur ? xmasNovelSceneById(script, cur.scene) : null;
  if (!sc) return {};
  const t = xmasNovelCastTable(script);
  const flags = cur && cur.flags || {};
  const slot = t.at[sc.id] || {};
  let st = slot[xmasNovelCastVariant(t.keys, flags)];
  if (st === undefined) {
    const vs = Object.values(slot);
    st = vs.length && vs.every(x => x && xmasNovelCastStateKey(x) === xmasNovelCastStateKey(vs[0])) ? vs[0] : {};
  }
  st = {
    ...(st || {})
  };
  const idx = Math.max(0, Number(cur.idx) || 0);
  const list = sc.rows || [];
  const end = Math.min(list.length - 1, opts.before ? idx - 1 : idx);
  const ctx = {
    flags
  };
  for (let i = 0; i <= end; i += 1) {
    const r = list[i];
    if (!r || r.t !== 'panel' || !xmasNovelCondOk(r.c, ctx)) continue;
    st = xmasNovelCastStamp(script, cur, xmasNovelCastOps(st, r), r);
  }
  return st;
};
const xmasNovelSetFlags = (flags, sets) => {
  const next = {
    ...(flags || {})
  };
  (sets || []).forEach(s => {
    if (!s || typeof s.k !== 'string') return;
    const v = Number(s.v) || 0;
    const was = Number.isFinite(next[s.k]) ? next[s.k] : 0;
    next[s.k] = s.op === '+=' ? was + v : s.op === '-=' ? was - v : v;
  });
  return next;
};
const xmasNovelSeenOf = save => ({
  endings: save && Array.isArray(save.endings) ? save.endings : [],
  read: save && Array.isArray(save.read) ? save.read : []
});
const XMAS_NOVEL_END_TITLE_RE = /エンディング「/;
const xmasNovelEndTitleRow = scene => {
  const r = scene && xmasNovelIsEnding(scene) && Array.isArray(scene.rows) ? scene.rows[0] : null;
  return r && r.t === 'band' && XMAS_NOVEL_END_TITLE_RE.test(String(r.x || '')) ? r : null;
};
const xmasNovelIsEndCloseRow = (scene, row) => {
  if (!row || row.t !== 'band' || !/おしまい/.test(String(row.x || '')) || !xmasNovelEndTitleRow(scene)) return false;
  const rows = scene.rows || [];
  return rows[rows.length - 1] === row;
};
const xmasNovelSettle = (script, cur, seen) => {
  let c = cur;
  for (let guard = 0; guard < 4000; guard += 1) {
    const scene = xmasNovelSceneById(script, c.scene);
    if (!scene) return {
      cur: c,
      row: null,
      scene: null,
      ending: null
    };
    const rows = scene.rows || [];
    const ctx = xmasNovelCtx(script, c, seen && seen.endings, seen && seen.read);
    let i = Math.max(0, Number(c.idx) || 0);
    const endTitle = xmasNovelEndTitleRow(scene);
    while (i < rows.length && (!xmasNovelCondOk(rows[i] && rows[i].c, ctx) || endTitle && rows[i] === endTitle)) i += 1;
    if (i < rows.length) return {
      cur: {
        ...c,
        idx: i
      },
      row: rows[i],
      scene,
      ending: null
    };
    if (xmasNovelIsEnding(scene) || c.end) {
      const endScene = xmasNovelIsEnding(scene) ? scene : xmasNovelSceneById(script, c.end);
      const follow = scene.next && scene.next !== 'END' ? xmasNovelResolveScene(script, scene.next, ctx) : null;
      if (follow && follow.id !== scene.id && !xmasNovelIsEnding(follow)) {
        c = {
          ...c,
          scene: follow.id,
          idx: 0,
          end: endScene ? endScene.id : c.end
        };
        continue;
      }
      const {
        end,
        ...rest
      } = c;
      return {
        cur: {
          ...rest,
          idx: rows.length
        },
        row: null,
        scene: endScene || scene,
        ending: endScene ? endScene.ending : null
      };
    }
    const next = xmasNovelNextScene(script, scene, ctx);
    if (!next) return {
      cur: {
        ...c,
        idx: rows.length
      },
      row: null,
      scene,
      ending: null
    };
    c = {
      ...c,
      scene: next.id,
      idx: 0
    };
  }
  return {
    cur: c,
    row: null,
    scene: null,
    ending: null
  };
};
const xmasNovelStep = (script, cur, seen) => xmasNovelSettle(script, {
  ...cur,
  idx: (Number(cur.idx) || 0) + 1
}, seen);
const xmasNovelPickReplies = (q, key, ctx) => {
  const list = q.replies && Array.isArray(q.replies[key]) ? q.replies[key] : [];
  if (!list.some(r => r && r.c)) return list;
  const alt = ctx ? list.filter(r => r && r.c && xmasNovelCondOk(r.c, ctx)) : [];
  return alt.length ? alt : list.filter(r => !(r && r.c));
};
const xmasNovelAnswer = (script, cur, q, pick, endings, read) => {
  if (!q || q.t !== 'q') return {
    cur,
    ok: false,
    replies: [],
    then: 'next'
  };
  const rc = xmasNovelCtx(script, cur, endings, read);
  const was = cur.ans && cur.ans[q.id] || null;
  const tries = (was ? was.t : 0) + 1;
  if (q.once) {
    const key = q.kind === 'action' ? `o${pick}` : String(pick);
    const ok = Array.isArray(q.answer) && q.answer.includes(pick);
    const route = q.route || {};
    const to = route[key] || route['*'] || null;
    const next = {
      ...cur,
      ans: {
        ...(cur.ans || {}),
        [q.id]: {
          t: tries,
          f: was ? was.f === true : ok,
          w: (was && was.w ? was.w : 0) + (ok ? 0 : 1),
          done: true,
          pick
        }
      }
    };
    if (q.kind === 'action') next.flags = {
      ...(cur.flags || {}),
      [`f_${q.id}`]: pick + 1
    };
    const replies = ok && xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, q.kind === 'action' ? String(pick + 1) : String(pick), rc);
    const rto = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok,
      replies,
      then: rto ? {
        to: rto
      } : to ? {
        to
      } : 'next'
    };
  }
  if (q.kind === 'action') {
    const ctx = xmasNovelCtx(script, cur, endings, read);
    const opts = xmasNovelOptionsOf(q, ctx);
    const opt = opts.find(o => o.i === pick) || null;
    if (!opt) return {
      cur,
      ok: false,
      replies: [],
      then: 'retry'
    };
    const next = {
      ...cur,
      flags: {
        ...xmasNovelSetFlags(cur.flags, opt.set),
        [`f_${q.id}`]: opt.i + 1
      },
      ans: {
        ...(cur.ans || {}),
        [q.id]: {
          t: tries,
          f: true,
          pick: opt.i
        }
      }
    };
    const replies = xmasNovelPickReplies(q, String(opt.i + 1), xmasNovelCtx(script, next, endings, read));
    const lastTo = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok: true,
      replies,
      then: opt.to ? {
        to: opt.to
      } : lastTo ? {
        to: lastTo
      } : 'next'
    };
  }
  const answers = Array.isArray(q.answer) ? q.answer : [];
  const ok = answers.includes(pick);
  const firstOk = was ? was.f === true : ok;
  let flags = cur.flags;
  if (!was && q.first) flags = {
    ...(flags || {}),
    [q.first]: ok ? 1 : 0
  };
  const done = ok || !!(was && was.done);
  const wrongs = (was && Number.isFinite(was.w) ? was.w : 0) + (ok ? 0 : 1);
  const next = {
    ...cur,
    flags,
    ans: {
      ...(cur.ans || {}),
      [q.id]: {
        t: tries,
        f: firstOk,
        w: wrongs,
        ...(done ? {
          done: true
        } : {})
      }
    }
  };
  if (ok) {
    const replies = xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, String(pick), rc);
    const to = xmasNovelRepliesTo(replies);
    return {
      cur: next,
      ok: true,
      replies,
      then: to ? {
        to
      } : 'next'
    };
  }
  if (q.pass && q.kind === 'present') {
    const okRows = xmasNovelPickReplies(q, 'ok', rc);
    const why = Array.isArray(q.near) && q.near.includes(pick) && xmasNovelPickReplies(q, 'near', rc).length ? xmasNovelPickReplies(q, 'near', rc) : xmasNovelPickReplies(q, 'x1', rc);
    const by = okRows[0] && okRows[0].w ? xmasNovelCastOf(okRows[0].w) : null;
    const clue = answers[0] || '';
    const band = clue ? [{
      id: `${q.id}-pass`,
      t: 'band',
      x: `${by && by.name ? by.name : '探偵'}が、手がかり帳から【${clue}】を突きつけた`
    }] : [];
    const okSelf = okRows.map((r, i) => i === 0 && r && typeof r.x === 'string' && /^はい。\s*/.test(r.x) ? {
      ...r,
      x: r.x.replace(/^はい。\s*/, '')
    } : r);
    const replies = [...why, ...band, ...okSelf];
    const passed = {
      ...next,
      ans: {
        ...next.ans,
        [q.id]: {
          ...next.ans[q.id],
          done: true
        }
      }
    };
    const to = xmasNovelRepliesTo(replies);
    return {
      cur: passed,
      ok: false,
      replies,
      then: to ? {
        to
      } : 'next'
    };
  }
  const personal = q.kind === 'person' ? xmasNovelPickReplies(q, String(pick), rc) : [];
  const near = q.kind === 'present' && Array.isArray(q.near) && q.near.includes(pick) ? xmasNovelPickReplies(q, 'near', rc) : [];
  const n = Math.min(3, Math.max(1, wrongs));
  let counted = [];
  for (let k = n; k >= 1 && !counted.length; k -= 1) counted = xmasNovelPickReplies(q, `x${k}`, rc);
  const replies = personal.length ? personal : near.length ? near : counted;
  const to = xmasNovelRepliesTo(replies);
  return {
    cur: next,
    ok: false,
    replies,
    then: to ? {
      to
    } : 'retry'
  };
};
const xmasNovelRepliesTo = replies => {
  for (let i = (replies || []).length - 1; i >= 0; i -= 1) if (replies[i] && replies[i].to) return replies[i].to;
  return null;
};
const xmasNovelEndingAhead = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some(r => r && r.t === 'q')) return null;
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
const xmasNovelQPassable = r => !!(r && r.t === 'q' && r.kind === 'present' && !r.route && !(Array.isArray(r.options) && r.options.length) && !Object.values(r.replies || {}).some(l => Array.isArray(l) && l.some(x => x && x.to)));
const xmasNovelEndingAheadPass = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  let from = 0;
  if (!s && to) {
    const hit = xmasNovelFindRow(script, to);
    if (hit) {
      s = hit.scene;
      from = hit.idx;
    }
  }
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some((r, i) => i >= from && r && r.t === 'q' && !xmasNovelQPassable(r))) return null;
    from = 0;
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
const xmasNovelLeadNameOf = cur => {
  const d = xmasNovelDetectiveOf(cur);
  if (d) return d.name;
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? cur.flags.f_A1 : 0;
  return v === 2 ? 'ソラシド' : v === 1 ? 'あつ' : '';
};
const xmasNovelPresentable = (q, clues) => {
  const list = Array.isArray(clues) ? clues : [];
  if (!q || !Array.isArray(q.narrow) || !q.narrow.length) return list;
  const picked = list.filter(c => q.narrow.includes(c.n));
  const ans = Array.isArray(q.answer) ? q.answer : [];
  return picked.some(c => ans.includes(c.n)) ? picked : list;
};
const xmasNovelOptionsOf = (q, ctx) => (Array.isArray(q && q.options) ? q.options : []).map((o, i) => ({
  ...o,
  i
})).filter(o => xmasNovelCondOk(o.c, ctx));
const xmasNovelMergeCache = new WeakMap();
const xmasNovelMergeScenes = script => {
  if (!script || typeof script !== 'object') return new Set();
  if (xmasNovelMergeCache.has(script)) return xmasNovelMergeCache.get(script);
  const scenes = xmasNovelScenes(script);
  const out = new Set();
  const byQ = {};
  const add = id => {
    if (id) {
      out.add(id);
      out.add(xmasNovelSceneBase(id));
    }
  };
  scenes.forEach((s, i) => {
    if (s.next && s.next !== 'END') add(s.next);else if (!s.next && !s.past && !xmasNovelIsEnding(s)) {
      const base = xmasNovelSceneBase(s.id);
      for (let j = i + 1; j < scenes.length; j += 1) {
        const t = scenes[j];
        if (xmasNovelIsEnding(t)) break;
        if (t.jumpOnly || xmasNovelSceneBase(t.id) === base && t.id !== s.id) continue;
        add(t.id);
        if (!t.cond) break;
      }
    }
    (s.rows || []).forEach(r => {
      if (r && r.t === 'q') (r.options || []).forEach(o => {
        if (o && o.to) (byQ[o.to] = byQ[o.to] || new Set()).add(String(r.id).replace(/\[.*$/, ''));
      });
    });
  });
  Object.keys(byQ).forEach(to => {
    if (byQ[to].size > 1) add(to);
  });
  xmasNovelMergeCache.set(script, out);
  return out;
};
const xmasNovelReadScenes = read => new Set((Array.isArray(read) ? read : []).filter(k => typeof k === 'string').map(k => k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':'))));
const xmasNovelOptionSeen = (script, cur, o, seen, readScenes) => {
  if (!o || typeof o.to !== 'string' || !o.to || o.to === 'END') return '';
  const jumped = xmasNovelJump(script, cur, o.to, seen);
  if (!jumped || jumped === cur || jumped.idx !== 0) return '';
  const sc = xmasNovelSceneById(script, jumped.scene);
  if (!sc) return '';
  const merge = xmasNovelMergeScenes(script);
  if (merge.has(sc.id) || merge.has(xmasNovelSceneBase(sc.id))) return '';
  const rs = readScenes || xmasNovelReadScenes(seen && seen.read);
  return rs.has(sc.id) ? 'read' : 'new';
};
const xmasNovelPersonQCache = new WeakMap();
const xmasNovelPersonQs = script => {
  if (!script || typeof script !== 'object') return [];
  if (!xmasNovelPersonQCache.has(script)) {
    const ids = [];
    xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
      if (r && r.t === 'q' && r.kind === 'person') ids.push(r.id);
    }));
    xmasNovelPersonQCache.set(script, ids);
  }
  return xmasNovelPersonQCache.get(script);
};
const xmasNovelAccusedOf = (script, cur) => {
  let found = null;
  if (!cur || !cur.ans) return null;
  xmasNovelPersonQs(script).forEach(id => {
    const a = cur.ans[id];
    if (a && typeof a.pick === 'string' && xmasNovelCastOf(a.pick)) found = a.pick;
  });
  return found;
};
const xmasNovelPersonChoices = () => XMAS_NOVEL_CAST.map(c => ({
  id: c.id,
  name: c.name
}));
const xmasNovelChapters = script => script && Array.isArray(script.chapters) ? script.chapters : [];
const xmasNovelChapterOfScene = (script, sceneId) => {
  const s = xmasNovelSceneById(script, sceneId);
  return s ? s.chapter : null;
};
const xmasNovelChapterHead = (script, ch) => {
  if (!ch) return null;
  const ss = xmasNovelScenes(script).filter(s => s && s.chapter === ch && !xmasNovelIsEnding(s));
  return ss.find(s => !s.jumpOnly) || ss[0] || null;
};
const xmasNovelGuessChapter = (script, sceneId) => {
  const parts = String(sceneId || '').split('-');
  for (let n = parts.length - 1; n >= 1; n -= 1) {
    const pre = `${parts.slice(0, n).join('-')}-`;
    if (pre === 'END-') break;
    const hit = xmasNovelScenes(script).find(s => s && typeof s.id === 'string' && s.id.startsWith(pre) && !xmasNovelIsEnding(s));
    if (hit) return hit.chapter;
  }
  return null;
};
const xmasNovelRescueScene = (script, sceneId, rescue) => {
  if (!script || !rescue) return null;
  const snapOf = ch => {
    const s = rescue.snaps && rescue.snaps[ch];
    return s && xmasNovelSceneById(script, s.scene) ? s : null;
  };
  const tryCh = ch => {
    const head = xmasNovelChapterHead(script, ch);
    return head ? {
      scene: head,
      snap: snapOf(ch)
    } : null;
  };
  const own = tryCh(xmasNovelGuessChapter(script, sceneId));
  if (own) return own;
  const read = Array.isArray(rescue.read) ? rescue.read : [];
  for (let i = read.length - 1; i >= 0; i -= 1) {
    const k = read[i];
    if (typeof k !== 'string') continue;
    const s = xmasNovelSceneById(script, k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':')));
    if (!s || xmasNovelIsEnding(s)) continue;
    const r = tryCh(s.chapter);
    if (r) return r;
  }
  return null;
};
const xmasNovelNormalizeCur = (raw, script, rescue = null) => {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.scene !== 'string') return null;
  if (script && !xmasNovelSceneById(script, raw.scene)) {
    const r = xmasNovelRescueScene(script, raw.scene, rescue);
    if (!r) return null;
    if (r.snap && r.snap.scene === r.scene.id) return xmasNovelNormalizeCur({
      ...r.snap,
      idx: 0
    }, script);
    return xmasNovelNormalizeCur({
      ...raw,
      scene: r.scene.id,
      idx: 0,
      end: undefined
    }, script);
  }
  const flags = {};
  if (raw.flags && typeof raw.flags === 'object') Object.keys(raw.flags).forEach(k => {
    const v = raw.flags[k];
    if (/^f_\w+$/.test(k) && Number.isFinite(v)) flags[k] = v;
  });
  const clues = Array.isArray(raw.clues) ? raw.clues.filter(c => c && typeof c.n === 'string').map(c => ({
    n: c.n,
    d: typeof c.d === 'string' ? c.d : ''
  })) : [];
  const ans = {};
  if (raw.ans && typeof raw.ans === 'object') Object.keys(raw.ans).forEach(k => {
    const a = raw.ans[k];
    if (a && typeof a === 'object' && Number.isFinite(a.t)) ans[k] = {
      t: Math.max(1, Math.floor(a.t)),
      f: a.f === true,
      ...(Number.isFinite(a.w) && a.w >= 0 ? {
        w: Math.floor(a.w)
      } : {}),
      ...(a.done ? {
        done: true
      } : {}),
      ...(Number.isInteger(a.pick) || typeof a.pick === 'string' && a.pick.length < 40 ? {
        pick: a.pick
      } : {})
    };
  });
  let idx = Number.isInteger(raw.idx) && raw.idx >= 0 ? raw.idx : 0;
  if (script) {
    const sc = xmasNovelSceneById(script, raw.scene);
    if (sc && Array.isArray(sc.rows) && idx >= sc.rows.length) idx = 0;
  }
  const panel = {};
  if (raw.panel && typeof raw.panel === 'object') Object.keys(raw.panel).forEach(k => {
    if (xmasNovelCastOf(k) && XMAS_NOVEL_PANEL_STATES.includes(raw.panel[k])) panel[k] = raw.panel[k];
  });
  const end = typeof raw.end === 'string' && (!script || xmasNovelSceneById(script, raw.end)) ? raw.end : null;
  return {
    scene: raw.scene,
    idx,
    flags,
    clues,
    ans,
    panel,
    ...(end ? {
      end
    } : {})
  };
};
const xmasNovelNormalize = (raw, script = null) => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const strs = (v, max) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x))].slice(-max) : [];
  const first = {};
  if (r.first && typeof r.first === 'object') Object.keys(r.first).forEach(k => {
    const a = r.first[k];
    if (a && typeof a === 'object' && typeof a.f === 'boolean') first[k] = {
      f: a.f
    };
  });
  const snaps = {};
  if (r.snaps && typeof r.snaps === 'object') Object.keys(r.snaps).forEach(k => {
    const s = r.snaps[k];
    if (!/^C\d+$|^END$/.test(k) || !s || typeof s !== 'object') return;
    const c = xmasNovelNormalizeCur({
      ...s,
      scene: typeof s.scene === 'string' ? s.scene : ''
    }, script);
    if (c) snaps[k] = c;
  });
  const endAt = {};
  if (r.endAt && typeof r.endAt === 'object') Object.keys(r.endAt).forEach(k => {
    const t = r.endAt[k];
    if (/^END-[A-Z]+\d*$/.test(k) && typeof t === 'string' && Number.isFinite(Date.parse(t))) endAt[k] = t;
  });
  return {
    v: 1,
    cur: xmasNovelNormalizeCur(r.cur, script, {
      read: strs(r.read, XMAS_NOVEL_READ_MAX),
      snaps
    }),
    read: strs(r.read, XMAS_NOVEL_READ_MAX),
    endings: [...new Set([...strs(r.endings, 1000), ...Object.keys(endAt)])],
    first,
    snaps,
    endAt,
    auto: [0, 1, 2].includes(r.auto) ? r.auto : 0
  };
};
const xmasNovelRecordFirst = (save, qid, ok) => {
  if (!save || !qid || save.first && save.first[qid]) return save;
  return {
    ...save,
    first: {
      ...(save.first || {}),
      [qid]: {
        f: !!ok
      }
    }
  };
};
const xmasNovelPerfectCount = (script, save) => xmasNovelScoreOf(script, save && save.first);
const XMAS_NOVEL_RUNS_KEY = 'mh_xmas_novel_runs_v1';
const XMAS_NOVEL_RUN_MAX = 999;
const xmasNovelRunsNormalize = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const run = Number.isInteger(r.run) && r.run >= 1 ? Math.min(r.run, XMAS_NOVEL_RUN_MAX) : 1;
  const ans = {};
  if (r.ans && typeof r.ans === 'object' && !Array.isArray(r.ans)) Object.keys(r.ans).forEach(k => {
    const a = r.ans[k];
    if (/^[A-Za-z0-9_-]{1,24}$/.test(k) && a && typeof a === 'object' && typeof a.f === 'boolean') ans[k] = {
      f: a.f
    };
  });
  const b = r.best && typeof r.best === 'object' ? r.best : {};
  const best = Number.isInteger(b.n) && b.n >= 0 && Number.isInteger(b.run) && b.run >= 1 ? {
    n: b.n,
    run: Math.min(b.run, XMAS_NOVEL_RUN_MAX)
  } : {
    n: 0,
    run: 1
  };
  return {
    v: 1,
    run,
    ans,
    best
  };
};
const xmasNovelRunAns = (save, runs) => !runs || runs.run <= 1 ? save && save.first || {} : runs.ans;
const xmasNovelRunNow = (script, save, runs) => {
  const a = xmasNovelRunAns(save, runs);
  return {
    got: xmasNovelScoreOf(script, a),
    done: xmasNovelScoreGroups(script).filter(g => g.qs.every(q => a[q])).length
  };
};
const xmasNovelRunBest = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const now = xmasNovelRunNow(script, save, r).got;
  return now > r.best.n ? {
    n: now,
    run: r.run
  } : r.best;
};
const xmasNovelRunRecord = (script, save, runs, qid, ok) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const next = r.run > 1 && qid && !r.ans[qid] ? {
    ...r,
    ans: {
      ...r.ans,
      [qid]: {
        f: !!ok
      }
    }
  } : r;
  return {
    ...next,
    best: xmasNovelRunBest(script, save, next)
  };
};
const xmasNovelRunNext = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const best = xmasNovelRunBest(script, save, r);
  if (!Object.keys(xmasNovelRunAns(save, r)).length) return {
    ...r,
    best
  };
  return {
    v: 1,
    run: Math.min(r.run + 1, XMAS_NOVEL_RUN_MAX),
    ans: {},
    best
  };
};
const xmasNovelRecordEnding = (save, endingId, iso) => {
  const endings = save.endings.includes(endingId) ? save.endings : [...save.endings, endingId];
  const endAt = save.endAt && save.endAt[endingId] ? save.endAt : {
    ...(save.endAt || {}),
    [endingId]: iso
  };
  return {
    ...save,
    endings,
    endAt
  };
};
const XMAS_NOVEL_ENDING_KINDS = Object.freeze({
  good: {
    label: '真グッド',
    tone: '#f5d27a'
  },
  normal: {
    label: 'ノーマルグッド',
    tone: '#b9c7e6'
  },
  bad: {
    label: 'バッドエンド',
    tone: '#e07a7a'
  },
  another: {
    label: '偽りエンド',
    tone: '#e8a95b'
  },
  forced: {
    label: '強制バッド',
    tone: '#b0303a'
  },
  accuse: {
    label: '名指しエンド',
    tone: '#a78bd8'
  },
  omake: {
    label: 'おまけ',
    tone: '#7fd6a8'
  },
  unsolved: {
    label: '迷宮入り',
    tone: '#8fa3c8'
  },
  truebad: {
    label: '真相のその先',
    tone: '#8fd0e6'
  },
  ifroute: {
    label: 'もしも',
    tone: '#d9a7c7'
  },
  pov: {
    label: '視点の編',
    tone: '#b6c98f'
  },
  detective: {
    label: '助手の解決',
    tone: '#f0c4a0'
  }
});
const XMAS_NOVEL_ROUTE_KEY = 'mh_xmas_novel_route_v1';
const XMAS_NOVEL_ROUTE_KEY_RE = /^([A-Za-z][A-Za-z0-9_]*)\|([0-2])$/;
const XMAS_NOVEL_ROUTE_MAX = 480;
const xmasNovelRouteKeyOf = (qid, cur) => {
  const side = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? Math.max(0, Math.min(2, Math.floor(cur.flags.f_A1))) : 0;
  return `${qid}|${side}`;
};
const xmasNovelRowAt = (script, cur) => {
  const scene = cur ? xmasNovelSceneById(script, cur.scene) : null;
  const row = scene && Array.isArray(scene.rows) ? scene.rows[Number(cur.idx) || 0] : null;
  return row || null;
};
const xmasNovelRoutePack = route => {
  const cl = [];
  const clIx = new Map();
  const an = [];
  const anIx = new Map();
  const ci = c => {
    const k = `${c.n}\u0000${c.d}`;
    if (!clIx.has(k)) {
      clIx.set(k, cl.length);
      cl.push([c.n, c.d]);
    }
    return clIx.get(k);
  };
  const ai = (q, a) => {
    const k = JSON.stringify([q, a]);
    if (!anIx.has(k)) {
      anIx.set(k, an.length);
      an.push([q, a]);
    }
    return anIx.get(k);
  };
  const one = c => {
    if (!c) return null;
    const {
      clues,
      ans,
      ...rest
    } = c;
    return {
      ...rest,
      c: (clues || []).map(ci),
      a: Object.keys(ans || {}).map(q => ai(q, ans[q]))
    };
  };
  const r = route && typeof route === 'object' ? route : {};
  const at = {};
  Object.keys(r.at || {}).forEach(k => {
    at[k] = one(r.at[k]);
  });
  return {
    v: 2,
    cl,
    an,
    at,
    back: one(r.back),
    seeded: r.seeded === 1 ? 1 : 0
  };
};
const xmasNovelRouteUnpackCur = (p, cl, an) => {
  if (!p || typeof p !== 'object' || !Array.isArray(p.c) && !Array.isArray(p.a)) return p;
  const {
    c,
    a,
    ...rest
  } = p;
  const clues = (Array.isArray(c) ? c : []).map(i => Number.isInteger(i) ? cl[i] : null).filter(x => Array.isArray(x) && typeof x[0] === 'string').map(x => ({
    n: x[0],
    d: typeof x[1] === 'string' ? x[1] : ''
  }));
  const ans = {};
  (Array.isArray(a) ? a : []).forEach(i => {
    const v = Number.isInteger(i) ? an[i] : null;
    if (Array.isArray(v) && typeof v[0] === 'string' && v[1] && typeof v[1] === 'object') ans[v[0]] = v[1];
  });
  return {
    ...rest,
    clues,
    ans
  };
};
const xmasNovelRouteNormalize = (raw, script = null) => {
  let r = raw && typeof raw === 'object' ? raw : {};
  if (r.v === 2) {
    const cl = Array.isArray(r.cl) ? r.cl : [];
    const an = Array.isArray(r.an) ? r.an : [];
    const at = {};
    if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach(k => {
      at[k] = xmasNovelRouteUnpackCur(r.at[k], cl, an);
    });
    r = {
      at,
      back: xmasNovelRouteUnpackCur(r.back, cl, an),
      seeded: r.seeded
    };
  }
  const at = {};
  if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach(k => {
    if (Object.keys(at).length >= XMAS_NOVEL_ROUTE_MAX) return;
    const m = XMAS_NOVEL_ROUTE_KEY_RE.exec(k);
    if (!m) return;
    let c = xmasNovelNormalizeCur(r.at[k], script);
    if (script && r.at[k] && typeof r.at[k] === 'object') {
      const now = c ? xmasNovelRowAt(script, c) : null;
      if (!now || now.t !== 'q') {
        const sc = c ? xmasNovelSceneById(script, c.scene) : null;
        const inScene = sc && Array.isArray(sc.rows) ? sc.rows.findIndex(x => x && x.t === 'q' && x.id === m[1]) : -1;
        const found = inScene >= 0 ? {
          scene: sc,
          idx: inScene
        } : xmasNovelFindRow(script, m[1]);
        c = found && found.scene.rows[found.idx].t === 'q' ? xmasNovelNormalizeCur({
          ...r.at[k],
          scene: found.scene.id,
          idx: found.idx
        }, script) : null;
      }
    }
    if (!c) return;
    if (script) {
      const row = xmasNovelRowAt(script, c);
      if (!row || row.t !== 'q' || row.id !== m[1]) return;
    }
    at[k] = c;
  });
  return {
    v: 1,
    at,
    back: xmasNovelNormalizeCur(r.back, script),
    seeded: r.seeded === 1 ? 1 : 0
  };
};
const xmasNovelRouteRecord = (route, script, cur) => {
  const row = xmasNovelRowAt(script, cur);
  if (!route || !row || row.t !== 'q') return route;
  const c = xmasNovelNormalizeCur(cur, script);
  if (!c) return route;
  return {
    ...route,
    at: {
      ...route.at,
      [xmasNovelRouteKeyOf(row.id, c)]: c
    }
  };
};
const xmasNovelRetryCur = (script, cur, to, seen, route) => {
  const jumped = xmasNovelJump(script, cur, to, seen);
  const row = xmasNovelRowAt(script, jumped);
  if (!row || row.t !== 'q' || !route || !route.at || typeof route.at !== 'object') return jumped;
  for (const k of [xmasNovelRouteKeyOf(row.id, jumped), `${row.id}|0`]) {
    const snap = route.at[k];
    if (snap && typeof snap === 'object' && xmasNovelRowAt(script, snap) === row) return {
      ...snap
    };
  }
  return jumped;
};
const xmasNovelRouteSeed = (script, save, route) => {
  const base = route || xmasNovelRouteNormalize(null, script);
  if (base.seeded === 1) return base;
  const read = new Set(save && Array.isArray(save.read) ? save.read : []);
  let at = {
    ...base.at
  };
  const keep = (cur, row) => {
    const k = xmasNovelRouteKeyOf(row.id, cur);
    if (!at[k] && read.has(row.k)) {
      const c = xmasNovelNormalizeCur(cur, script);
      if (c) at = {
        ...at,
        [k]: c
      };
    }
  };
  const snaps = save && save.snaps && typeof save.snaps === 'object' ? save.snaps : {};
  const sideOf = c => c && c.flags && Number.isFinite(c.flags.f_A1) && c.flags.f_A1 > 0 ? c.flags.f_A1 : 0;
  const sideOfSave = sideOf(save && save.cur) || Object.keys(snaps).map(k => sideOf(snaps[k])).find(v => v > 0) || 0;
  Object.keys(snaps).filter(k => /^C\d+$/.test(k)).forEach(chId => {
    let st = xmasNovelSettle(script, snaps[chId]);
    for (let guard = 0; st && st.row && guard < 3000; guard += 1) {
      if (!st.scene || st.scene.chapter !== chId) break;
      const r = st.row;
      if (r.t !== 'q') {
        st = xmasNovelStep(script, xmasNovelApplyRow(st.cur, r));
        continue;
      }
      keep(st.cur, r);
      if (r.once) break;
      let pick = null;
      if (r.kind === 'present') pick = (r.answer || [])[0];else if (r.kind === 'action') {
        const opts = xmasNovelOptionsOf(r, xmasNovelCtx(script, st.cur, save && save.endings || []));
        if (r.id === 'A1') {
          const o = opts.find(x => x.i === sideOfSave - 1);
          if (!o) break;
          pick = o.i;
        } else {
          const late = o => (o.set || []).some(x => /^f_late_/.test(x.k) && x.v === 1);
          const safe = opts.find(o => !(o.to && xmasNovelEndingAhead(script, o.to)) && !late(o));
          if (!safe) break;
          pick = safe.i;
        }
      }
      if (pick === null || pick === undefined) break;
      const a = xmasNovelAnswer(script, st.cur, r, pick, save && save.endings || []);
      let c = a.cur;
      (a.replies || []).forEach(x => {
        c = xmasNovelApplyRow(c, x);
      });
      st = a.then === 'next' ? xmasNovelStep(script, c) : a.then === 'retry' ? null : xmasNovelSettle(script, xmasNovelJump(script, c, a.then.to));
    }
  });
  if (save && save.cur) {
    const row = xmasNovelRowAt(script, save.cur);
    if (row && row.t === 'q') keep(save.cur, row);
  }
  return {
    ...base,
    at,
    seeded: 1
  };
};
