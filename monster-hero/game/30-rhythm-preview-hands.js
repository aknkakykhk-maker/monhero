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
