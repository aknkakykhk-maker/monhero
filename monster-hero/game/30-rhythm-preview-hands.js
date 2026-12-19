const rhythmPreviewHandsStart = (area, opts = null) => {
  if (typeof window === 'undefined' || !area) return () => {};
  const hooks = () => window.__mhTestHooks || {};
  let stopped = false,
    raf = 0,
    k = 0,
    ids = 900;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!stopped) fn();
    }, Math.max(0, ms));
    timers.add(id);
  };
  const lineR = () => typeof RHYTHM_JUDGMENT_LINE_Y !== 'undefined' ? RHYTHM_JUDGMENT_LINE_Y.ratio : 0.82;
  const rectOf = () => typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.rectOf ? RHYTHM_VIEW_ROTATION.rectOf(area) : area.getBoundingClientRect();
  const toClient = (x, y) => {
    if (typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.unpoint) {
      const c = RHYTHM_VIEW_ROTATION.unpoint(x, y);
      return {
        x: c.clientX,
        y: c.clientY
      };
    }
    return {
      x,
      y
    };
  };
  const pt = (c, sky) => {
    const r = rectOf();
    const lr = lineR();
    const lift = sky > 0 && typeof RHYTHM_SKY_LIFT !== 'undefined' ? RHYTHM_SKY_LIFT.ratio * sky : 0;
    return {
      x: r.left + r.width * rhythmProjectBoundary(c, lr),
      y: r.top + r.height * (lr - lift)
    };
  };
  const spanAt = (n, t) => {
    if (rhythmNoteIsSlide(n)) return {
      c: rhythmSlideExpectedLane(n, t) + 0.5,
      sky: rhythmSlideHasSky(n) ? rhythmSlideSkyAt(n, t) : 0
    };
    const sky = rhythmNoteSkyHeight(n);
    if (n.subLane != null && Number.isFinite(Number(n.subLane))) {
      const sp = rhythmNoteHasHoldPoints(n) ? rhythmHoldSpanAt(n, t) : {
        subLane: Number(n.subLane),
        subLaneWidth: Number(n.subLaneWidth) || 2
      };
      return {
        c: (sp.subLane + sp.subLaneWidth / 2) / 2,
        sky
      };
    }
    return {
      c: (Number(n.lane) || 0) + 0.5,
      sky
    };
  };
  const posOf = (n, t) => {
    const s = spanAt(n, t);
    return pt(s.c, s.sky);
  };
  const send = (type, id, p) => {
    const c = toClient(p.x, p.y);
    try {
      area.dispatchEvent(new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: id,
        pointerType: 'mouse',
        isPrimary: false,
        clientX: c.x,
        clientY: c.y,
        buttons: type === 'pointerup' ? 0 : 1
      }));
    } catch (_) {}
  };
  const notes = (() => {
    try {
      const src = opts && Array.isArray(opts.notes) ? opts.notes : hooks().rhythmNotes && hooks().rhythmNotes() || [];
      return src.filter(n => n && Number.isFinite(Number(n.timeMs))).slice().sort((a, b) => a.timeMs - b.timeMs);
    } catch (_) {
      return [];
    }
  })();
  const isLong = n => (n.type === 'HOLD' || n.type === 'SLIDE') && Number(n.endTimeMs) > Number(n.timeMs);
  const flickVec = n => {
    const d = typeof rhythmFlickDir === 'function' ? rhythmFlickDir(n) : '';
    return d === 'left' ? [-1, 0] : d === 'right' ? [1, 0] : [0, -1];
  };
  const events = [],
    follows = [];
  for (const n of notes) {
    const t = Number(n.timeMs),
      id = ++ids;
    if (isLong(n)) {
      const e = Number(n.endTimeMs),
        fo = {
          id,
          n,
          from: t,
          until: n.endFlick === true ? e - 40 : e - 5,
          on: false
        };
      follows.push(fo);
      events.push({
        at: t,
        f: () => {
          fo.on = true;
          send('pointerdown', id, posOf(n, t));
        }
      });
      if (n.endFlick === true) {
        events.push({
          at: e - 40,
          f: () => {
            fo.on = false;
            const q = posOf(n, e);
            send('pointermove', id, {
              x: q.x,
              y: q.y - 30
            });
          }
        });
        events.push({
          at: e - 20,
          f: () => {
            const q = posOf(n, e);
            send('pointermove', id, {
              x: q.x,
              y: q.y - 70
            });
          }
        });
        events.push({
          at: e,
          f: () => {
            const q = posOf(n, e);
            send('pointerup', id, {
              x: q.x,
              y: q.y - 70
            });
          }
        });
      } else events.push({
        at: e - 5,
        f: () => {
          fo.on = false;
          send('pointerup', id, posOf(n, e));
        }
      });
    } else if (n.type === 'FLICK') {
      const v = flickVec(n);
      events.push({
        at: t,
        f: () => send('pointerdown', id, posOf(n, t))
      });
      events.push({
        at: t + 25,
        f: () => {
          const p = posOf(n, t);
          send('pointermove', id, {
            x: p.x + v[0] * 30,
            y: p.y + v[1] * 30
          });
        }
      });
      events.push({
        at: t + 45,
        f: () => {
          const p = posOf(n, t);
          send('pointermove', id, {
            x: p.x + v[0] * 60,
            y: p.y + v[1] * 60
          });
        }
      });
      events.push({
        at: t + 46,
        f: () => {
          const p = posOf(n, t);
          send('pointerup', id, {
            x: p.x + v[0] * 60,
            y: p.y + v[1] * 60
          });
        }
      });
    } else {
      events.push({
        at: t,
        f: () => send('pointerdown', id, posOf(n, t))
      });
      events.push({
        at: t + 40,
        f: () => send('pointerup', id, posOf(n, t))
      });
    }
  }
  events.sort((a, b) => a.at - b.at);
  let lastMs = null;
  const jumpTo = ms => {
    timers.forEach(clearTimeout);
    timers.clear();
    for (const f of follows) if (f.on) {
      f.on = false;
      send('pointerup', f.id, posOf(f.n, f.from));
    }
    k = 0;
    while (k < events.length && events[k].at < ms - 30) k++;
  };
  const tick = () => {
    if (stopped) return;
    const ms = hooks().rhythmSongMs ? hooks().rhythmSongMs() : null;
    if (ms != null && lastMs != null && (ms < lastMs - 300 || ms > lastMs + 2000)) jumpTo(ms);
    if (ms != null) lastMs = ms;
    if (ms != null) {
      while (k < events.length && events[k].at <= ms + 17) {
        const ev = events[k++];
        const wait = ev.at - ms;
        if (wait > 1) later(wait, ev.f);else ev.f();
      }
      for (const f of follows) if (f.on && ms > f.from && ms < f.until) send('pointermove', f.id, posOf(f.n, ms));
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    timers.clear();
  };
};
const DebugScreenHead = ({
  title,
  note = '',
  saves = false,
  onBack,
  backLabel = 'デバッグ設定へ戻る',
  right = null
}) => React.createElement("header", {
  className: "mb-2 flex shrink-0 items-center gap-2"
}, React.createElement("button", {
  "aria-label": backLabel,
  onClick: onBack,
  className: "p-3 text-slate-400 active:scale-90"
}, React.createElement(ArrowLeft, {
  size: 20
})), React.createElement("div", {
  className: "min-w-0"
}, React.createElement("h2", {
  className: "truncate text-sm font-black text-white"
}, title), note && React.createElement("small", {
  className: "block text-[9px] font-bold leading-snug text-slate-400 [overflow-wrap:anywhere]"
}, note)), React.createElement("span", {
  "data-debug-saves": saves ? 'yes' : 'no',
  className: `ml-auto shrink-0 rounded-full px-2.5 py-1 text-[9px] font-black ${saves ? 'bg-rose-700 text-white' : 'border border-white/15 bg-slate-900 text-slate-300'}`
}, saves ? '保存します' : '保存しません'), right);
const DEBUG_ROW_TONE = {
  go: 'border-cyan-400/50 bg-cyan-950/40 text-cyan-50',
  play: 'border-pink-400/50 bg-pink-950/40 text-pink-50',
  save: 'border-rose-400/60 bg-rose-950/50 text-rose-50'
};
const DebugMenuRow = ({
  icon = '',
  label,
  desc = '',
  tone = 'go',
  onClick,
  ...rest
}) => React.createElement("button", _extends({
  type: "button",
  onClick: onClick
}, rest, {
  className: `w-full min-h-[56px] rounded-2xl border-2 px-3 py-2 text-left font-black active:scale-95 ${DEBUG_ROW_TONE[tone] || DEBUG_ROW_TONE.go}`
}), React.createElement("span", {
  className: "flex items-center gap-2"
}, icon && React.createElement("span", {
  className: "shrink-0 text-[15px]"
}, icon), React.createElement("span", {
  className: "min-w-0 flex-1 text-[12px] leading-tight"
}, label), tone === 'save' && React.createElement("span", {
  className: "shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-[8px] text-white"
}, "保存")), desc && React.createElement("small", {
  className: "mt-0.5 block text-[9px] font-bold leading-relaxed opacity-75"
}, desc));
const DEBUG_MENU_OPEN_KEY = 'mh_debug_menu_open_v1';
const debugMenuOpenRead = () => {
  try {
    const v = JSON.parse(localStorage.getItem(DEBUG_MENU_OPEN_KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
};
const debugMenuOpenWrite = (id, open) => {
  try {
    const set = new Set(debugMenuOpenRead());
    if (open) set.add(id);else set.delete(id);
    localStorage.setItem(DEBUG_MENU_OPEN_KEY, JSON.stringify([...set].slice(-40)));
  } catch (e) {}
};
let debugMenuFiltering = false;
const DebugMenuGroup = ({
  id,
  icon = '',
  title,
  desc = '',
  open = false,
  tone = 'slate',
  children
}) => {
  const [startOpen] = useState(() => open || debugMenuOpenRead().includes(id));
  const toneClass = tone === 'pin' ? 'border-amber-400/60 bg-amber-950/25' : tone === 'trial' ? 'border-lime-400/50 bg-lime-950/20' : 'border-white/10 bg-slate-900/70';
  return React.createElement("details", {
    "data-debug-group": id,
    open: startOpen,
    onToggle: e => {
      if (!open && !debugMenuFiltering) debugMenuOpenWrite(id, e.currentTarget.open);
    },
    className: `rounded-2xl border ${toneClass}`
  }, React.createElement("summary", {
    className: "flex min-h-[52px] cursor-pointer select-none items-center gap-2 px-3 py-2"
  }, icon && React.createElement("span", {
    className: "shrink-0 text-[16px]",
    "aria-hidden": "true"
  }, icon), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[13px] font-black leading-tight text-white"
  }, title), desc && React.createElement("small", {
    className: "mt-0.5 block text-[9px] font-bold leading-snug text-slate-400"
  }, desc))), React.createElement("div", {
    className: "space-y-2 px-3 pb-3"
  }, children));
};
const debugMenuApplyFilter = (root, query) => {
  if (!root) return 0;
  const q = String(query || '').trim().toLowerCase();
  const remembered = debugMenuOpenRead();
  debugMenuFiltering = !!q;
  let hits = 0;
  root.querySelectorAll('[data-debug-group]').forEach(group => {
    const items = [...group.querySelectorAll(':scope > div button, :scope > div [data-debug-trial]')].filter(el => !el.closest('[data-debug-trial]') || el.matches('[data-debug-trial]'));
    let groupHits = 0;
    items.forEach(el => {
      const ok = !q || (el.innerText || el.textContent || '').toLowerCase().includes(q);
      el.hidden = !ok;
      if (ok) groupHits += 1;
    });
    group.querySelectorAll(':scope > div details').forEach(d => {
      const any = [...d.querySelectorAll('button')].some(b => !b.hidden);
      d.hidden = !!q && !any;
      if (q && any) d.open = true;
    });
    group.hidden = !!q && groupHits === 0;
    if (q) group.open = groupHits > 0;else group.open = group.dataset.debugGroup === 'pinned' || remembered.includes(group.dataset.debugGroup);
    hits += groupHits;
  });
  return hits;
};
const DebugMenuSearch = ({
  rootRef
}) => {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState(null);
  useEffect(() => {
    const n = debugMenuApplyFilter(rootRef.current, query);
    setHits(query.trim() ? n : null);
  }, [query]);
  return React.createElement("div", {
    className: "mb-2 shrink-0"
  }, React.createElement("label", {
    className: "flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/15 bg-slate-900 px-3"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[14px]"
  }, "🔎"), React.createElement("input", {
    "data-debug-menu-search": true,
    type: "search",
    value: query,
    onChange: e => setQuery(e.target.value),
    placeholder: "名前で探す(例: 染色・ジャック・未読)",
    className: "min-w-0 flex-1 bg-transparent text-[13px] font-bold text-white outline-none placeholder:text-slate-500"
  }), query && React.createElement("button", {
    type: "button",
    "data-debug-menu-search-clear": true,
    onClick: () => setQuery(''),
    className: "shrink-0 rounded-full bg-slate-700 px-2 py-1 text-[10px] font-black text-slate-100"
  }, "消す")), hits !== null && React.createElement("p", {
    "data-debug-menu-search-hits": true,
    className: "mt-1 text-[10px] font-bold text-slate-400"
  }, hits ? `${hits}件 見つかりました` : '見つかりませんでした'));
};
const BEAT_QUEST_TRIAL_RANKS = Object.freeze([Object.freeze({
  label: '地上・交互押し',
  counts: [1, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 2, 1, 2, 2, 1]
}), Object.freeze({
  label: '地上・フリック',
  counts: [1, 2, 2, 1, 2, 2, 2, 3, 1, 2, 2, 1, 2, 2, 2, 2, 1]
}), Object.freeze({
  label: '空中・緩い加速',
  counts: [2, 2, 3, 2, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 2, 1]
}), Object.freeze({
  label: '停止・急加速',
  counts: [2, 3, 3, 2, 3, 3, 2, 3, 2, 3, 3, 3, 2, 3, 3, 3, 1]
}), Object.freeze({
  label: '逆走・急加速',
  counts: [3, 3, 4, 3, 3, 4, 3, 3, 4, 3, 4, 3, 4, 3, 3, 4, 1]
})]);
const beatQuestTrialRankTotal = row => row.counts.reduce((sum, count) => sum + count, 0);
const BEAT_QUEST_TRIAL_EXTRA_GRID = Object.freeze({
  black_shout: Object.freeze({
    bpm: 185.07,
    zeroMs: 2285.8,
    startMs: 74906.97,
    endMs: 109188
  }),
  brand_new_sky: Object.freeze({
    bpm: 146.143,
    zeroMs: 438.1,
    startMs: 138385.18,
    endMs: 150024
  }),
  close_to_your_heart: Object.freeze({
    bpm: 129.967,
    zeroMs: 570.5,
    startMs: 17190.1,
    endMs: 120204
  }),
  kiki_issen: Object.freeze({
    bpm: 155.011,
    zeroMs: 188.4,
    startMs: 189078.22,
    endMs: 261841
  }),
  emerald_rush: Object.freeze({
    bpm: 151.507,
    zeroMs: 487.8,
    startMs: 87612.49,
    endMs: 146052
  }),
  makutsu_no_senritsu: Object.freeze({
    bpm: 143.903,
    zeroMs: 38,
    startMs: 28390.43,
    endMs: 148584
  }),
  monster_hero_another: Object.freeze({
    bpm: 171.097,
    zeroMs: 1268.3,
    startMs: 72806.67,
    endMs: 154720
  }),
  mou_hitotsu_no_sekai_e: Object.freeze({
    bpm: 187.5,
    zeroMs: 384.1,
    startMs: 145024.1,
    endMs: 226980
  }),
  seasons_of_a_little_plaza: Object.freeze({
    bpm: 169.505,
    zeroMs: 417.8,
    startMs: 25903.77,
    endMs: 149304
  }),
  senjou_no_shippuu: Object.freeze({
    bpm: 139.966,
    zeroMs: 321.3,
    startMs: 15753.62,
    endMs: 193593
  }),
  six_eternel_remix: Object.freeze({
    bpm: 162.641,
    zeroMs: 1452.6,
    startMs: 70807.81,
    endMs: 150408
  }),
  the_kiosk_beat: Object.freeze({
    bpm: 196.98,
    zeroMs: 1082.2,
    startMs: 113174.8,
    endMs: 185760
  }),
  winter_fall: Object.freeze({
    bpm: 166.09,
    zeroMs: 2010,
    startMs: 38134.99,
    endMs: 291866
  }),
  anima: Object.freeze({
    bpm: 183.5,
    zeroMs: 200,
    startMs: 59055.59,
    endMs: 115344
  }),
  monster: Object.freeze({
    bpm: 135.01,
    zeroMs: 494,
    startMs: 238698.58,
    endMs: 265068
  }),
  crazy_party_night_full: Object.freeze({
    bpm: 127.992,
    zeroMs: 456,
    startMs: 186092.6,
    endMs: 245160
  }),
  mf_ichika_mix: Object.freeze({
    bpm: 169,
    zeroMs: 40,
    startMs: 12821.07,
    endMs: 144640
  }),
  kindan_no_resistance: Object.freeze({
    bpm: 179.997,
    zeroMs: 76.1,
    startMs: 36076.7,
    endMs: 163440
  }),
  the_city_beneath_the_comets: Object.freeze({
    bpm: 170.466,
    zeroMs: 1054.3,
    startMs: 110870.92,
    endMs: 160020
  }),
  pandora_boss_remix: Object.freeze({
    bpm: 161.718,
    zeroMs: 452.7,
    startMs: 117693.82,
    endMs: 199414
  }),
  crossing_field: Object.freeze({
    bpm: 178.97,
    zeroMs: 792.7,
    startMs: 12861.76,
    endMs: 89208
  }),
  big_bridge_no_shitou: Object.freeze({
    bpm: 177.72,
    zeroMs: 349.6,
    startMs: 97581.2,
    endMs: 144612
  }),
  lamia: Object.freeze({
    bpm: 199.03,
    zeroMs: 155.9,
    startMs: 12214.38,
    endMs: 143491
  })
});
const beatQuestTrialRankSongs = owned => {
  const listed = new Set((typeof rhythmDemoSongs === 'function' ? rhythmDemoSongs(RHYTHM_SONGS) : RHYTHM_SONGS).map(song => song.songId));
  const out = [];
  for (const songId of [...Object.keys(BEAT_QUEST_SONG_GRID), ...Object.keys(BEAT_QUEST_TRIAL_EXTRA_GRID)]) {
    const grid = BEAT_QUEST_SONG_GRID[songId],
      track = RHYTHM_SONGS.find(song => song.songId === songId);
    if (grid && grid.bgm && !track) {
      out.push({
        songId,
        name: grid.name || songId
      });
      continue;
    }
    if (!track || !listed.has(songId)) continue;
    if (typeof rhythmSongLocked === 'function' && rhythmSongLocked(songId, owned)) continue;
    out.push({
      songId,
      name: track.displayName || songId
    });
  }
  return out.sort((a, z) => a.songId === 'sheriruth' ? -1 : z.songId === 'sheriruth' ? 1 : a.name.localeCompare(z.name, 'ja'));
};
const beatQuestTrialRankSong = (rank, songId = 'sheriruth') => {
  const sample = BEAT_QUEST_TRIAL_RANKS[rank - 1];
  const technique = ASSISTANT_MASMON_TECHS.species.Mocchi.find(t => t.id === 'sk-0400');
  const extra = BEAT_QUEST_TRIAL_EXTRA_GRID[songId],
    grid = BEAT_QUEST_SONG_GRID[songId];
  const listed = RHYTHM_SONGS.find(song => song.songId === songId);
  const track = listed ? {
    bgmTrackId: listed.bgmTrackId,
    artwork: listed.artwork,
    name: listed.displayName
  } : grid && grid.bgm ? {
    bgmTrackId: grid.bgm,
    artwork: '',
    name: grid.name || songId
  } : null;
  const difficulty = RHYTHM_DIFFICULTIES.find(d => d.id === 'EXPERT');
  if (!sample || !technique || !track || !difficulty) return null;
  const extraBeat = extra ? 60000 / extra.bpm : 0;
  const base = extra ? {
    section: {
      startMs: extra.startMs,
      endMs: extra.startMs + 20 * extraBeat,
      beatMs: extraBeat,
      bars: 5
    },
    level: 1,
    durationMs: Math.round(extra.startMs + 20 * extraBeat),
    laneCount: 6
  } : beatQuestTechChart(technique, songId, 3, false);
  if (!base) return null;
  const original = base.section,
    beat = original.beatMs;
  const section = songId === 'sheriruth' ? original : {
    ...original,
    bars: Math.max(5, original.bars || 0),
    endMs: Math.max(original.endMs, original.startMs + 20 * beat)
  };
  const start = section.startMs + BEAT_QUEST_TURN_LEAD_BEATS * beat;
  let step = 0;
  const notes = sample.counts.flatMap((n, k) => {
    const chord = rank >= 2 && n === 2 && (k === 1 || k === 9);
    const times = chord ? [0, 0] : n === 1 ? [0] : n === 2 ? [0, .5] : n === 3 ? k % 2 ? [0, .25, .5] : [0, .5, .75] : [0, .25, .5, .75];
    return times.map((delta, i) => {
      const hand = step++ % 2,
        timeMs = Math.round(start + (k + (songId !== 'sheriruth' && rank === 5 && beat < 320 && k === 5 && delta === .5 ? .375 : delta)) * beat);
      const air = rank >= 3 && (k === 6 || k === 7 || rank >= 4 && (k === 12 || k === 13) || rank === 5 && k === 3 && (songId === 'sheriruth' || beat >= 320));
      const lane = (rank === 1 ? (k >> 2) % 2 : (k + i + Math.floor(k / 4)) % 3) + 3 * hand;
      const flick = rank >= 2 && !air && !chord && i === 0 && (k === 4 || k === 12 || rank > 2 && k === 8);
      if (flick) {
        const subLane = hand ? 7 : 2;
        return {
          type: 'FLICK',
          timeMs,
          lane: Math.floor((subLane + 1) / 2),
          subLane,
          subLaneWidth: 3,
          flickDir: hand ? 'right' : 'left'
        };
      }
      return {
        type: 'TAP',
        timeMs,
        lane,
        subLane: lane * 2,
        subLaneWidth: 2,
        ...(air ? {
          skyHeight: 1
        } : {})
      };
    });
  });
  const fx = rank <= 2 ? [] : rank === 3 ? beatQuestTechFx({
    ...technique,
    habit: 'sure',
    rank: 1
  }, section, 1, false, 1) : rank === 4 ? beatQuestTechFx({
    ...technique,
    rank: 1
  }, section, 1, false, 1) : beatQuestTechFx({
    ...technique,
    rank: 5
  }, section, 5, false, 2);
  const chart = beatQuestWithFx({
    ...base,
    section,
    durationMs: Math.round(section.endMs),
    notes,
    totalNotes: notes.length,
    fx
  });
  const song = {
    songId: 'beat_quest_debug_rank_trial',
    displayName: `${track.name}・技ランク${rank}`,
    bgmTrackId: track.bgmTrackId,
    artwork: track.artwork,
    chunkAudio: true,
    playDurationMs: notes[notes.length - 1].timeMs + 700,
    difficulties: {
      [difficulty.id]: chart
    }
  };
  return {
    rank,
    songId,
    song,
    difficulty,
    atMs: Math.max(0, Math.round(section.startMs - 400))
  };
};
const beatQuestTrialRankResult = result => {
  const counts = result?.judgments || {};
  const total = RHYTHM_JUDGMENT_IDS.reduce((sum, id) => sum + (Number(counts[id]) || 0), 0);
  return {
    total,
    marvelous: Number(counts.MARVELOUS) || 0,
    misses: Number(counts.MISS) || 0,
    rate: beatQuestRateOf(result)
  };
};
const BeatQuestTrialRankScreen = ({
  settings,
  onClose
}) => {
  const [active, setActive] = useState(null),
    [results, setResults] = useState({}),
    [error, setError] = useState(false);
  const lock = useRef(false),
    runBgm = useRef(null);
  const owned = useRhythmOwnedSongs();
  const songs = useMemo(() => beatQuestTrialRankSongs(owned), [owned]);
  const [songId, setSongId] = useState('sheriruth');
  const pick = songs.some(x => x.songId === songId) ? songId : songs[0] && songs[0].songId || 'sheriruth';
  const songName = (songs.find(x => x.songId === pick) || {}).name || 'Sheriruth';
  const choose = rank => {
    if (lock.current) return;
    const plan = beatQuestTrialRankSong(rank, pick);
    if (!plan) {
      setError(true);
      return;
    }
    lock.current = true;
    runBgm.current = Audio_.currentBgmKey();
    setError(false);
    setActive(plan);
  };
  const returnFromPlay = () => {
    lock.current = false;
    setActive(null);
    const previous = runBgm.current;
    runBgm.current = null;
    if (previous && !Audio_.currentBgmKey()) void Audio_.playBGM(previous);
  };
  const complete = result => {
    if (!active || !lock.current) return;
    const values = beatQuestTrialRankResult(result);
    const key = `${active.songId}:${active.rank}`;
    setResults(prev => ({
      ...prev,
      [key]: {
        ...values,
        plays: (prev[key]?.plays || 0) + 1
      }
    }));
    returnFromPlay();
  };
  if (active) return React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col",
    "data-bq-rank-trial-play": active.rank
  }, React.createElement(RhythmTapTest, {
    song: active.song,
    difficulty: active.difficulty,
    settings: settings,
    monsterEntries: [],
    rankTrialAtMs: active.atMs,
    debugPlay: true,
    onComplete: complete,
    onExit: returnFromPlay
  }));
  const pct = value => `${(100 * value).toFixed(1)}%`;
  return React.createElement("main", {
    "data-bq-rank-trial": true,
    className: "flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-slate-100",
    "aria-label": "技ランク譜面の試し打ち"
  }, React.createElement("header", {
    className: "flex shrink-0 items-center gap-3 border-b border-amber-100/25 px-3 pb-2",
    style: {
      paddingTop: 'max(6px, env(safe-area-inset-top))'
    }
  }, React.createElement("button", {
    type: "button",
    "data-bq-rank-trial-close": true,
    onClick: onClose,
    "aria-label": "デバッグ設定へ戻る",
    className: "flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-500 bg-slate-900"
  }, React.createElement(ArrowLeft, {
    size: 20
  })), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("h2", {
    className: "text-base font-black text-amber-100"
  }, "技ランク譜面の試し打ち"), React.createElement("p", {
    className: "text-[11px] text-slate-300"
  }, songName, "・同じ区間を5つの譜面で"))), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto px-3 pt-2",
    style: {
      paddingBottom: 'max(12px, env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "mx-auto max-w-2xl"
  }, React.createElement("label", {
    className: "mb-2 block text-xs text-slate-300"
  }, "曲(", songs.length, "曲)", React.createElement("select", {
    "data-bq-rank-trial-song": true,
    value: pick,
    onChange: e => setSongId(e.target.value),
    className: "mt-1 block w-full min-h-[44px] rounded-lg border border-amber-100/35 bg-slate-900 px-2 text-sm text-amber-50"
  }, songs.map(x => React.createElement("option", {
    key: x.songId,
    value: x.songId
  }, x.name)))), React.createElement("p", {
    className: "mb-2 text-xs text-slate-300"
  }, "曲とランクごとの直近の成績。保存・送信はしません。"), React.createElement("table", {
    className: "w-full table-fixed border-collapse text-left text-xs"
  }, React.createElement("colgroup", null, React.createElement("col", {
    style: {
      width: '49%'
    }
  }), React.createElement("col", {
    style: {
      width: '27%'
    }
  }), React.createElement("col", {
    style: {
      width: '14%'
    }
  }), React.createElement("col", {
    style: {
      width: '10%'
    }
  })), React.createElement("thead", {
    className: "border-y border-slate-600 bg-slate-900 text-[11px] text-slate-200"
  }, React.createElement("tr", null, React.createElement("th", {
    scope: "col",
    className: "p-1.5"
  }, "試す譜面"), React.createElement("th", {
    scope: "col"
  }, "マーベラス"), React.createElement("th", {
    scope: "col"
  }, "成績"), React.createElement("th", {
    scope: "col"
  }, "ミス"))), React.createElement("tbody", null, BEAT_QUEST_TRIAL_RANKS.map((row, index) => {
    const rank = index + 1,
      score = results[`${pick}:${rank}`],
      n = beatQuestTrialRankTotal(row);
    return React.createElement("tr", {
      "data-bq-rank-trial-row": rank,
      key: rank,
      className: "border-b border-slate-700"
    }, React.createElement("th", {
      scope: "row",
      className: "py-1 pr-1"
    }, React.createElement("button", {
      type: "button",
      "data-bq-rank-trial-start": rank,
      onClick: () => choose(rank),
      className: "w-full min-h-[44px] rounded-lg border border-amber-100/35 bg-slate-900 px-2 text-left text-amber-50 active:bg-slate-800"
    }, React.createElement("b", {
      className: "text-xs"
    }, "ランク", rank, "\u3000", n, "ノーツ"), React.createElement("small", {
      className: "block text-[11px] font-normal text-slate-300"
    }, row.label))), React.createElement("td", {
      "data-bq-rank-trial-marvelous": true,
      className: "tabular-nums"
    }, score?.total ? React.createElement(React.Fragment, null, React.createElement("b", {
      className: "block text-white"
    }, pct(score.marvelous / score.total)), React.createElement("small", {
      className: "text-[10px] text-slate-300"
    }, score.marvelous, "/", score.total)) : '—'), React.createElement("td", {
      "data-bq-rank-trial-rate": true,
      className: "tabular-nums"
    }, score?.total ? pct(score.rate) : '—'), React.createElement("td", {
      "data-bq-rank-trial-miss": true,
      className: "tabular-nums"
    }, score ? score.misses : '—'));
  }))), React.createElement("p", {
    className: "mt-2 text-[11px] text-slate-300"
  }, "何度でも打ち直せます。閉じると成績は消えます。"), error && React.createElement("p", {
    role: "alert",
    className: "mt-2 text-xs text-red-200"
  }, "試し打ちの曲を用意できませんでした。"))));
};
