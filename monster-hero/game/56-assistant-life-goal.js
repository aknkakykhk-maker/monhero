const ASSISTANT_LIFE_GOAL_KEY = 'mh_assistant_life_goal_v1';
const ASSISTANT_LIFE_GOAL_MIGRATED_KEY = 'mh_assistant_life_goal_migrated_v1';
const ASSISTANT_LIFE_GOAL_KINDS = Object.freeze(['watch', 'talk', 'give', 'play']);
const ASSISTANT_LIFE_GOAL_NEED = 3;
const ASSISTANT_LIFE_GOAL_DAYS = 7;
const ASSISTANT_LIFE_GOAL_LABEL = Object.freeze({
  watch: '👀 見る',
  talk: '💬 話す',
  give: '🎁 贈る',
  play: '🎵 誘う'
});
const assistantLifeGoalDay = () => {
  try {
    if (typeof assistantLifePerkDay === 'function') return assistantLifePerkDay();
  } catch (_) {}
  try {
    if (typeof jstDayKey4 === 'function') return jstDayKey4();
  } catch (_) {}
  return '';
};
const assistantLifeGoalCount = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
const normalizeAssistantLifeGoal = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const d = o.done && typeof o.done === 'object' && !Array.isArray(o.done) ? o.done : {};
  const done = {};
  for (const k of ASSISTANT_LIFE_GOAL_KINDS) done[k] = d[k] === true;
  return {
    v: 1,
    day: typeof o.day === 'string' ? o.day : '',
    done,
    streak: assistantLifeGoalCount(o.streak),
    basket: assistantLifeGoalCount(o.basket)
  };
};
const assistantLifeGoalToday = (st, day) => {
  const s = normalizeAssistantLifeGoal(st);
  if (s.day === day) return s;
  const done = {};
  for (const k of ASSISTANT_LIFE_GOAL_KINDS) done[k] = false;
  return {
    ...s,
    day,
    done
  };
};
const assistantLifeGoalDoneCount = st => ASSISTANT_LIFE_GOAL_KINDS.filter(k => st && st.done && st.done[k] === true).length;
const assistantLifeGoalAchieved = st => assistantLifeGoalDoneCount(st) >= ASSISTANT_LIFE_GOAL_NEED;
const assistantLifeGoalMark = (st, kind, day) => {
  const s = assistantLifeGoalToday(st, day);
  if (!ASSISTANT_LIFE_GOAL_KINDS.includes(kind) || s.done[kind]) return {
    st: s,
    added: false,
    achieved: false
  };
  const before = assistantLifeGoalAchieved(s);
  const next = {
    ...s,
    done: {
      ...s.done,
      [kind]: true
    }
  };
  const now = assistantLifeGoalAchieved(next);
  const achieved = !before && now;
  return {
    st: achieved ? {
      ...next,
      streak: next.streak + 1
    } : next,
    added: true,
    achieved
  };
};
const assistantLifeGoalFromDaily = daily => {
  const d = typeof assistantLifeDailyNormalize === 'function' ? assistantLifeDailyNormalize(daily) : {
    days: [],
    claims: 0
  };
  const g = normalizeAssistantLifeGoal(null);
  return {
    ...g,
    streak: Math.min(ASSISTANT_LIFE_GOAL_DAYS, Array.isArray(d.days) ? d.days.length : 0),
    basket: assistantLifeGoalCount(d.claims)
  };
};
const ASSISTANT_LIFE_GOAL_STORE = {
  loaded: false,
  p: null,
  state: normalizeAssistantLifeGoal(null),
  subs: new Set(),
  async load() {
    if (this.loaded) return this.state;
    if (!this.p) this.p = (async () => {
      try {
        const [cur, migrated] = await Promise.all([storeGet(ASSISTANT_LIFE_GOAL_KEY, null, false), storeGet(ASSISTANT_LIFE_GOAL_MIGRATED_KEY, null, false)]);
        if (migrated === true) {
          this.state = normalizeAssistantLifeGoal(cur);
        } else if (cur && typeof cur === 'object') {
          this.state = normalizeAssistantLifeGoal(cur);
          try {
            await storeSet(ASSISTANT_LIFE_GOAL_MIGRATED_KEY, true, false);
          } catch (_) {}
        } else {
          const daily = typeof ASSISTANT_LIFE_DAILY_KEY !== 'undefined' ? await storeGet(ASSISTANT_LIFE_DAILY_KEY, null, false) : null;
          this.state = assistantLifeGoalFromDaily(daily);
          try {
            await storeSet(ASSISTANT_LIFE_GOAL_KEY, this.state, false);
            await storeSet(ASSISTANT_LIFE_GOAL_MIGRATED_KEY, true, false);
          } catch (_) {}
        }
      } catch (_) {
        this.state = normalizeAssistantLifeGoal(null);
      }
      this.loaded = true;
      this.subs.forEach(f => {
        try {
          f(this.state);
        } catch (_) {}
      });
      return this.state;
    })();
    return this.p;
  }
};
const assistantLifeGoalNote = async kind => {
  const S = ASSISTANT_LIFE_GOAL_STORE;
  await S.load();
  const r = assistantLifeGoalMark(S.state, kind, assistantLifeGoalDay());
  S.state = r.st;
  if (r.added) {
    try {
      await storeSet(ASSISTANT_LIFE_GOAL_KEY, r.st, false);
    } catch (_) {}
    S.subs.forEach(f => {
      try {
        f(r.st);
      } catch (_) {}
    });
  }
  return {
    added: r.added,
    achieved: r.achieved,
    st: r.st
  };
};
const assistantLifeGoalView = (st = ASSISTANT_LIFE_GOAL_STORE.state, day = assistantLifeGoalDay()) => {
  const s = assistantLifeGoalToday(st, day);
  const count = assistantLifeGoalDoneCount(s);
  return {
    day: s.day,
    done: s.done,
    count,
    need: ASSISTANT_LIFE_GOAL_NEED,
    achieved: count >= ASSISTANT_LIFE_GOAL_NEED,
    streak: s.streak,
    days: ASSISTANT_LIFE_GOAL_DAYS,
    basket: s.basket
  };
};
const ALU_CSS = `
.alu{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;color:#fff;font-weight:700;font-size:13px;line-height:1.5;
  background:linear-gradient(180deg,#1d1740 0,#151130 45%,#0f0d24 100%);word-break:auto-phrase;-webkit-text-size-adjust:100%}
.alu *{box-sizing:border-box}
.alu button{font:inherit;color:inherit;cursor:pointer}
.alu .alu-h{font-size:16px;font-weight:900;line-height:1.35}
.alu .alu-t{font-size:13px}
.alu .alu-n{font-size:11px;font-weight:700;color:#cbd5e1;line-height:1.45}
.alu .alu-num{font-size:20px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}
.alu .alu-nw{white-space:nowrap}
.alu-top{flex:none;box-sizing:content-box!important;height:48px;display:flex;align-items:center;gap:8px;padding:var(--mh-sa-top,0px) calc(10px + var(--mh-sa-right,0px)) 0 calc(10px + var(--mh-sa-left,0px));background:#151130;border-bottom:1px solid #3b3566}
.alu-top .bk{flex:none;min-width:72px;height:44px;padding:0 12px;border-radius:999px;background:#2b3348;border:1px solid #475569;font-size:13px;font-weight:900;white-space:nowrap}
.alu-top .ti{flex:1;min-width:0;text-align:center;font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.alu-top .ck{flex:none;min-width:72px;text-align:right;line-height:1.2}
.alu-top .ck b{display:block;font-size:13px;font-weight:900;white-space:nowrap}
.alu-top .ck small{display:block;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.alu-body{flex:1;min-height:0;display:flex;padding-left:var(--mh-sa-left,0px);padding-right:var(--mh-sa-right,0px)}
.alu-main{flex:1;min-width:0;overflow-y:auto;overflow-x:hidden;padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.alu-scene{flex:none;position:relative;border-radius:14px;overflow:hidden;background:#1e1a36;border:1px solid #3b3566}
.alu[data-alu-wide="1"] .alu-body{gap:12px;padding:12px calc(12px + var(--mh-sa-right,0px)) 0 calc(12px + var(--mh-sa-left,0px))}
.alu[data-alu-wide="1"] .alu-scene{flex:1.35 1 0;min-width:0;align-self:stretch;margin-bottom:12px}
.alu[data-alu-wide="1"] .alu-main{flex:1 1 0;padding:0 0 12px;max-width:560px}
.alu-tabs{flex:none;display:flex;box-sizing:content-box!important;height:56px;background:#151130;border-top:1px solid #3b3566;padding-bottom:var(--alu-sab,var(--mh-sa-bottom,0px));padding-left:var(--mh-sa-left,0px);padding-right:var(--mh-sa-right,0px)}
.alu-tabs button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:none;border:0;border-top:3px solid transparent;color:#cbd5e1;font-size:13px;font-weight:900;white-space:nowrap}
.alu-tabs button.on{background:#2a2350;border-top-color:#f472b6;color:#fff}
.alu-card{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:10px 12px}
.alu-card:empty{display:none}
.alu-card.gold{border-color:#fde047;background:#2e2614}
.alu .alu-go{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-width:120px;min-height:52px;padding:8px 14px;border:0;border-radius:999px;
  background:linear-gradient(90deg,#f472b6,#fb923c);box-shadow:0 4px 0 #9d174d66;color:#fff;font-size:16px;font-weight:900;text-align:center;line-height:1.3}
.alu .alu-go .gain,.alu .alu-btn .gain{font-size:11px;font-weight:900;opacity:.85}
.alu .alu-go:active,.alu .alu-btn:active{transform:translateY(2px)}
.alu .alu-go:disabled{filter:grayscale(.8);opacity:.6}
.alu .alu-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:44px;min-width:64px;padding:6px 12px;border-radius:999px;background:#f8fafc;border:1px solid #cbd5e1;color:#1e1b4b !important;font-size:13px;font-weight:900;white-space:nowrap}
/* 板のボタン(41-game-buttons.jsx の PlateButton・見た目の決まり §3)を .alu の中で使うとき、上の「.alu button{font:inherit;color:inherit}」に字の大きさと色を消されないようにする */
.alu button.mhg-plate{font-size:16px;font-weight:900;line-height:1;color:var(--pl-ink)}
.alu button.mhg-plate.thin{font-size:13px}
.alu .alu-btn.quiet{background:#2b3348;border-color:#475569;color:#fff !important}
.alu-row{display:flex;align-items:center;gap:10px;min-height:56px}
.alu-row .pic{flex:none;width:44px;height:44px;border-radius:50%;overflow:hidden;background:#312e5a;display:grid;place-items:center;font-size:20px}
.alu-row .tx{flex:1;min-width:0}
.alu-chip{display:inline-flex;align-items:center;gap:3px;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:900;background:#0f172a;border:1px solid #475569;color:#cbd5e1;white-space:nowrap}
.alu-chip.ok{background:#064e3b;border-color:#34d399;color:#a7f3d0}
.alu-goal{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}
.alu-goal span,.alu .alu-goal button{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;margin-bottom:2px;border-radius:10px;background:linear-gradient(180deg,#2a3350 0 54%,#222a44 54% 100%);border:1px solid #55618a;box-shadow:0 2px 0 #0c1020;font-size:13px;font-weight:900;color:#eef2ff;white-space:nowrap}
.alu .alu-goal button:active{transform:translateY(2px);box-shadow:none}
.alu-goal span.on,.alu .alu-goal button.on{background:#064e3b;border-color:#34d399;box-shadow:inset 0 2px 0 #022c22;color:#d1fae5}
.alu-mask{position:absolute;inset:0;z-index:30;background:rgba(8,6,20,.72);display:flex;align-items:flex-end;justify-content:center}
.alu[data-alu-wide="1"] .alu-mask{align-items:center}
.alu[data-alu-wide="1"] .alu-sheet .sb{padding-bottom:14px}
.alu-sheet{position:relative;width:100%;max-width:560px;max-height:88%;display:flex;flex-direction:column;background:#1e1a36;border:1px solid #f472b6aa;border-radius:18px 18px 0 0;box-shadow:0 -8px 24px #0009}
.alu[data-alu-wide="1"] .alu-sheet{border-radius:18px;max-height:92%}
.alu-sheet .sh{flex:none;display:flex;align-items:flex-start;gap:8px;padding:12px 6px 8px 14px;border-bottom:1px solid #3b3566}
.alu-sheet .sh .tt{flex:1;min-width:0}
.alu-sheet .x{flex:none;width:44px;height:44px;margin-top:-6px;border-radius:999px;background:none;border:0;font-size:20px;font-weight:900;color:#e2e8f0}
.alu-sheet .q{flex:none;width:44px;height:44px;margin-top:-6px;border-radius:999px;background:none;border:0;font-size:16px;font-weight:900;color:#cbd5e1}
.alu-sheet .sb{flex:1;min-height:0;overflow-y:auto;padding:10px 14px calc(14px + var(--alu-sab,var(--mh-sa-bottom,0px)));display:flex;flex-direction:column;gap:10px}
.alu-sheet .help{background:#0f172a;border-radius:10px;padding:8px 10px}
.alu-gains{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.alu-gains>div{min-width:88px;padding:8px 10px;border-radius:12px;background:#0f172a;border:1px solid #475569;text-align:center}
.alu-gains>div b{display:block}
.alu-ph{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:12px;color:#94a3b8;
  background:repeating-linear-gradient(135deg,#1e1a36 0 12px,#231e40 12px 24px)}
`;
const ALU_TABS = Object.freeze([Object.freeze({
  key: 'house',
  icon: '🏡',
  label: '家'
}), Object.freeze({
  key: 'where',
  icon: '🗺',
  label: '町'
}), Object.freeze({
  key: 'friends',
  icon: '🤝',
  label: '友情'
}), Object.freeze({
  key: 'visit',
  icon: '🏠',
  label: 'フレンド'
}), Object.freeze({
  key: 'masmon',
  icon: '🐾',
  label: 'マスモン'
})]);
const ALU_WIDE_MIN = 700;
const aluClock = (now = Date.now()) => {
  const parts = typeof timeOfDayJstParts === 'function' ? timeOfDayJstParts(now) : {
    h: new Date(now).getHours(),
    m: 0
  };
  const slot = typeof timeOfDayAt === 'function' ? timeOfDayAt(now) : {
    label: ''
  };
  const clock = typeof timeOfDayClockText === 'function' ? timeOfDayClockText(now) : `${parts.h}:${String(parts.m).padStart(2, '0')}`;
  const next = (Math.floor(parts.h / 2) * 2 + 2) % 24;
  return {
    clock,
    label: slot.label || '',
    next: `${next}:00`
  };
};
const useAluWide = () => {
  const ref = React.useRef(null);
  const [box, setBox] = React.useState({
    wide: false,
    h: 0,
    w: 0
  });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const sab = () => {
      try {
        el.style.removeProperty('--alu-sab');
        const tabs = el.querySelector('[data-alu-tabs]');
        if (!tabs) return;
        const sa = parseFloat(getComputedStyle(tabs).paddingBottom) || 0;
        if (!sa) return;
        const gap = Math.max(0, Math.round((window.innerHeight || 0) - el.getBoundingClientRect().bottom));
        if (gap > 0) el.style.setProperty('--alu-sab', `${Math.max(0, sa - gap)}px`);
      } catch (_) {}
    };
    const measure = () => {
      sab();
      const w = el.clientWidth,
        h = el.clientHeight;
      const wide = w >= ALU_WIDE_MIN && w > h * 1.15;
      setBox(b => b.wide === wide && b.h === h && b.w === w ? b : {
        wide,
        h,
        w
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, box.wide, box.h, box.w];
};
const AluTopBar = ({
  title,
  onBack,
  now,
  backProps = null
}) => {
  const c = aluClock(now);
  return React.createElement("div", {
    className: "alu-top",
    "data-alu-top": true
  }, React.createElement("button", _extends({
    type: "button",
    className: "bk",
    "data-alu-back": true,
    "data-assistant-life-close": true,
    "aria-label": "戻る",
    onClick: onBack
  }, backProps || {}), "← 戻る"), React.createElement("div", {
    className: "ti",
    "data-alu-title": true
  }, title), React.createElement("div", {
    className: "ck",
    "data-alu-clock": true
  }, React.createElement("b", null, c.clock, " ", c.label), React.createElement("small", null, "次に動く ", c.next)));
};
const AluTabBar = ({
  tab,
  onTab,
  tabs = ALU_TABS
}) => React.createElement("div", {
  className: "alu-tabs",
  role: "tablist",
  "data-alu-tabs": true,
  "data-assistant-life-icons": true
}, tabs.map(t => React.createElement("button", {
  key: t.key,
  type: "button",
  role: "tab",
  "aria-selected": tab === t.key,
  className: tab === t.key ? 'on' : '',
  "data-alu-tab": t.key,
  "data-assistant-life-icon": t.key,
  onClick: () => onTab && onTab(t.key)
}, t.label)));
const AluFrame = ({
  title,
  onBack,
  backProps,
  tab,
  onTab,
  tabs,
  now,
  head,
  scene,
  sceneH = 300,
  sceneFill = 0,
  children,
  overlay,
  ...rest
}) => {
  const [ref, wide, frameH, frameW] = useAluWide();
  const findFrameId = typeof useAssistantLifeFindFrame === 'function' ? useAssistantLifeFindFrame() : 0;
  const fit = typeof scene === 'function';
  const sceneHeight = frameH ? Math.max(140, Math.min(sceneH, Math.round(frameH * 0.3))) : sceneH;
  const avail = Math.max(0, frameW - 36),
    mainW = Math.min(560, avail / 2.35);
  const sceneNode = !scene ? null : !fit ? scene : wide ? scene({
    wide: true,
    w: Math.floor(avail - mainW),
    h: Math.max(0, frameH - 48 - 56 - 24)
  }) : scene({
    wide: false,
    w: Math.max(0, frameW - 24),
    h: Math.max(140, Math.round(frameH * 0.42))
  });
  return React.createElement("div", _extends({
    className: "alu",
    ref: ref,
    "data-alu-frame": true,
    "data-alu-wide": wide ? '1' : undefined
  }, rest), React.createElement("style", null, ALU_CSS), React.createElement(AluTopBar, {
    title: title,
    onBack: onBack,
    now: now,
    backProps: backProps
  }), React.createElement("div", {
    className: "alu-body"
  }, wide && scene ? React.createElement("div", {
    className: "alu-scene",
    "data-alu-scene": true
  }, frameW ? sceneNode : null) : null, React.createElement("div", {
    className: "alu-main",
    "data-alu-main": true
  }, head || null, !wide && scene ? React.createElement("div", {
    className: "alu-scene",
    "data-alu-scene": true,
    style: sceneFill ? {
      flex: `1 1 ${Math.round((frameH || 600) * sceneFill)}px`,
      minHeight: Math.round((frameH || 600) * sceneFill * 0.55)
    } : fit ? undefined : {
      height: sceneHeight
    }
  }, frameW ? sceneNode : null) : null, children)), findFrameId && typeof AssistantLifeFindCard === 'function' ? React.createElement("div", {
    "data-alu-find": true,
    style: {
      flex: '0 0 auto',
      paddingLeft: 'var(--mh-sa-left,0px)',
      paddingRight: 'var(--mh-sa-right,0px)'
    }
  }, React.createElement("div", {
    style: {
      maxWidth: 480,
      margin: '0 auto'
    }
  }, React.createElement(AssistantLifeFindCard, {
    frameId: findFrameId
  }))) : null, React.createElement(AluTabBar, {
    tab: tab,
    onTab: onTab,
    tabs: tabs || ALU_TABS
  }), overlay);
};
const AluGo = ({
  children,
  onClick,
  disabled,
  ...rest
}) => React.createElement("button", _extends({
  type: "button",
  className: "alu-go",
  "data-alu-go": true,
  onClick: onClick,
  disabled: disabled
}, rest), children);
const AluBtn = ({
  children,
  onClick,
  disabled,
  ...rest
}) => React.createElement("button", _extends({
  type: "button",
  className: "alu-btn",
  onClick: onClick,
  disabled: disabled
}, rest), children);
const AluRow = ({
  pic,
  text,
  note,
  action
}) => React.createElement("div", {
  className: "alu-row",
  "data-alu-row": true
}, pic != null ? React.createElement("div", {
  className: "pic"
}, pic) : null, React.createElement("div", {
  className: "tx"
}, React.createElement("div", {
  className: "alu-t"
}, text), note ? React.createElement("div", {
  className: "alu-n"
}, note) : null), action || null);
const AluSheet = ({
  title,
  gain,
  help,
  onClose,
  children
}) => {
  const [open, setOpen] = React.useState(false);
  return React.createElement("div", {
    className: "alu-mask",
    "data-alu-mask": true,
    onClick: e => {
      if (e.target === e.currentTarget && onClose) onClose();
    }
  }, React.createElement("div", {
    className: "alu-sheet",
    role: "dialog",
    "aria-label": title,
    "data-alu-sheet": true
  }, React.createElement("div", {
    className: "sh"
  }, React.createElement("div", {
    className: "tt"
  }, React.createElement("div", {
    className: "alu-h"
  }, title), gain ? React.createElement("div", {
    className: "alu-n",
    "data-alu-sheet-gain": true
  }, "上がる物: ", gain) : null), help ? React.createElement("button", {
    type: "button",
    className: "q",
    "aria-label": "説明",
    "aria-expanded": open,
    "data-alu-sheet-help": true,
    onClick: () => setOpen(v => !v)
  }, "?") : null, React.createElement("button", {
    type: "button",
    className: "x",
    "aria-label": "閉じる",
    "data-alu-sheet-close": true,
    onClick: onClose
  }, "✕")), React.createElement("div", {
    className: "sb"
  }, open && help ? React.createElement("div", {
    className: "help alu-n",
    "data-alu-sheet-help-text": true
  }, help) : null, children)));
};
const AluResult = ({
  title = '結果',
  line,
  gains = [],
  finds = [],
  next,
  onClose
}) => React.createElement(AluSheet, {
  title: title,
  onClose: onClose
}, line ? React.createElement("div", {
  className: "alu-t",
  "data-alu-result-line": true
}, line) : null, React.createElement("div", {
  className: "alu-gains",
  "data-alu-result-gains": true
}, gains.map((g, i) => React.createElement("div", {
  key: i
}, React.createElement("span", {
  className: "alu-n"
}, cardIconNode(g.icon, 14), " ", g.label), React.createElement("b", {
  className: "alu-num"
}, "+", g.v)))), finds.length ? React.createElement("div", {
  className: "alu-t",
  "data-alu-result-finds": true
}, "🧺 拾い物: ", finds.join('・')) : null, next ? React.createElement(AluGo, {
  onClick: next.onClick,
  "data-alu-result-next": true
}, next.label) : null);
const AluNextReward = ({
  rest,
  text
}) => React.createElement("div", {
  className: "alu-card gold",
  "data-alu-next-reward": true
}, React.createElement("div", {
  className: "alu-t"
}, "次のごほうび", rest != null ? React.createElement(React.Fragment, null, "まで あと ", React.createElement("b", {
  className: "alu-num"
}, rest)) : null), text ? React.createElement("div", {
  className: "alu-n"
}, text) : null);
const AluGoalCard = ({
  view,
  onKind,
  below,
  extra
}) => {
  const v = view || (typeof assistantLifeGoalView === 'function' ? assistantLifeGoalView() : null);
  if (!v) return null;
  const labels = typeof ASSISTANT_LIFE_GOAL_LABEL !== 'undefined' ? ASSISTANT_LIFE_GOAL_LABEL : {};
  const kinds = typeof ASSISTANT_LIFE_GOAL_KINDS !== 'undefined' ? ASSISTANT_LIFE_GOAL_KINDS : Object.keys(v.done || {});
  const word = k => String(labels[k] || k).replace(/^[^\p{L}\p{N}]+\s*/u, '');
  return React.createElement("div", {
    className: "alu-card",
    "data-alu-goal": true
  }, React.createElement("div", {
    className: "alu-t"
  }, "今日の目標 ", React.createElement("b", {
    className: "alu-num"
  }, Math.min(v.count, v.need)), "/", v.need, v.achieved ? ' ✓ 達成' : ''), React.createElement("div", {
    className: "alu-goal"
  }, kinds.map(k => onKind ? React.createElement("button", {
    type: "button",
    key: k,
    className: v.done && v.done[k] ? 'on' : '',
    "data-alu-goal-kind": k,
    onClick: () => onKind(k)
  }, v.done && v.done[k] ? '✓ ' : '', word(k)) : React.createElement("span", {
    key: k,
    className: v.done && v.done[k] ? 'on' : ''
  }, v.done && v.done[k] ? '✓ ' : '', word(k)))), React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: 6
    }
  }, "4つのうち3つで達成", extra ? React.createElement(React.Fragment, null, " · ", extra) : null), below || null);
};
const AluCond = ({
  id,
  sleeping,
  hour,
  face
}) => {
  const f = face || (typeof assistantLifeCondFaceOf === 'function' ? assistantLifeCondFaceOf(id, {
    sleeping,
    hour
  }) : null);
  if (!f) return null;
  return React.createElement("span", {
    className: "alu-chip",
    "data-alu-cond": f.key
  }, f.emoji, " ", f.label, f.mark ? ` ${f.mark}` : '');
};
const AluEase = ({
  id,
  abs,
  ease
}) => {
  const e = ease || (typeof assistantLifePlanEaseOf === 'function' ? assistantLifePlanEaseOf(id, abs) : null);
  if (!e) return null;
  return React.createElement("span", {
    className: "alu-chip",
    "data-alu-ease": e.mark
  }, e.mark, " ", e.label);
};
const AssistantLifeUiSample = ({
  kind = 'house',
  now
}) => {
  const [tab, setTab] = React.useState('house');
  const who = id => (typeof assistantById === 'function' ? assistantById(id) : null) || {
    id,
    name: id
  };
  const face = id => typeof AssistantFace === 'function' ? React.createElement(AssistantFace, {
    who: who(id),
    size: 44
  }) : '🙂';
  const a = who('mua'),
    b = who('atsu');
  const goal = {
    count: 1,
    need: 3,
    achieved: false,
    done: {
      watch: true,
      talk: false,
      give: false,
      play: false
    },
    streak: 4,
    days: 7
  };
  const scene = React.createElement("div", {
    className: "alu-ph alu-n"
  }, "場面の絵(段7〜9で入る)");
  const overlay = kind === 'sheet' ? React.createElement(AluSheet, {
    title: `🎁 ${a.name}に贈る`,
    gain: "💗 仲良し度 · 🤝 友情",
    help: "道具を1つ選んで贈ります。好きな物だと 💗 が多く上がります。今日はあと3回。",
    onClose: () => {}
  }, React.createElement(AluRow, {
    pic: "🍪",
    text: "クッキー",
    note: "好き · 持っている数 2",
    action: React.createElement(AluBtn, null, "贈る")
  }), React.createElement(AluRow, {
    pic: "🧸",
    text: "モンスターのぬいぐるみ",
    note: "まだ分からない · 300P",
    action: React.createElement(AluBtn, null, "贈る")
  }), React.createElement(AluRow, {
    pic: "🌸",
    text: "花かざり",
    note: "ふつう · 持っている数 1",
    action: React.createElement(AluBtn, null, "贈る")
  })) : kind === 'result' ? React.createElement(AluResult, {
    title: "👀 見た",
    line: `${a.name}と${b.name}が、おやつの最後の1個を半分こした。`,
    gains: [{
      icon: '💗',
      label: '仲良し度',
      v: 5
    }, {
      icon: '🤝',
      label: '友情',
      v: 3
    }],
    finds: ['星のかけら'],
    next: {
      label: `💬 ${b.name}と話す`,
      onClick: () => {}
    },
    onClose: () => {}
  }) : null;
  return React.createElement(AluFrame, {
    title: "家",
    onBack: () => {},
    tab: tab,
    onTab: setTab,
    now: now,
    scene: scene,
    sceneH: 250,
    overlay: overlay,
    head: React.createElement(AluNextReward, {
      rest: 120,
      text: `${a.name} Lv5 で 呼び方が1つ増える`
    })
  }, React.createElement(AluGo, null, "👀 見る — ", a.name, "と", b.name, "の話"), React.createElement(AluGoalCard, {
    view: goal,
    extra: "達成した日 4/7(7日でおやつのバスケット)"
  }), React.createElement("div", {
    className: "alu-card"
  }, React.createElement("div", {
    className: "alu-h"
  }, "今日あったこと"), React.createElement(AluRow, {
    pic: face('mua'),
    text: `🤝 ${a.name}と${b.name}が仲直り`,
    note: "10:00 · 読むと 💗 +2",
    action: React.createElement(AluBtn, null, "読む")
  }), React.createElement(AluRow, {
    pic: face('dra'),
    text: `💢 ${who('dra').name}と${who('kyuko').name}が喧嘩`,
    note: "12:00 · 読むと 💗 +2",
    action: React.createElement(AluBtn, null, "読む")
  }), React.createElement(AluRow, {
    pic: face('kiki'),
    text: `🎵 ${who('kiki').name}とモンヒロビート`,
    note: "13:00 · 誘った",
    action: React.createElement(AluBtn, null, "見る")
  }), React.createElement(AluRow, {
    pic: face('atsu'),
    text: `🧺 ${b.name}が拾い物`,
    note: React.createElement("span", null, "星のかけら ", React.createElement(AluCond, {
      id: "atsu",
      face: {
        key: 'genki',
        emoji: '😊',
        label: '元気',
        mark: ''
      }
    }), " ", React.createElement(AluEase, {
      id: "atsu",
      ease: {
        mark: '◎',
        label: '聞いてくれそう'
      }
    })),
    action: React.createElement(AluBtn, null, "見る")
  })));
};
const ASSISTANT_LIFE_GUIDE_KEY = 'mh_assistant_life_guide_seen_v1';
function assistantLifeBondOpens(id, nextLevel) {
  let opens = [];
  try {
    if (typeof assistantBondRewardRows !== 'function') return opens;
    const row = (assistantBondRewardRows(id) || []).find(r => r.level === nextLevel);
    if (row) {
      if (row.title) opens.push(`「${row.title}」の話し方`);
      if (row.callStyle) opens.push('呼び方の相談');
      if (row.frames && row.frames.length) opens.push('飾り枠');
      opens = opens.concat((row.rewards || []).slice(0, 2));
    }
  } catch (_) {
    opens = [];
  }
  return opens;
}
function assistantLifeMasmonNextLv(lv) {
  try {
    if (typeof assistantMasmonWelcomeLv !== 'function' || !Number.isFinite(lv)) return null;
    const max = typeof ASSISTANT_MASMON_DRAW_MAX === 'number' ? ASSISTANT_MASMON_DRAW_MAX : 8;
    for (let slot = 1; slot <= max; slot++) {
      const w = assistantMasmonWelcomeLv(slot);
      if (w > lv) return w;
    }
  } catch (_) {}
  return null;
}
function assistantLifeRewardItems(ids, peerSt) {
  const bond = [],
    masmon = [];
  let maxed = 0;
  for (const id of ids || []) {
    const pts = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
    if (!Number.isFinite(pts) || typeof assistantBondNext !== 'function' || typeof assistantBondLevel !== 'function') continue;
    const lv = assistantBondLevel(pts),
      next = assistantBondNext(pts);
    const mLv = assistantLifeMasmonNextLv(lv);
    if (next) {
      const opens = assistantLifeBondOpens(id, next.level);
      if (mLv === next.level) opens.push('新しいマスモン');
      bond.push({
        k: `bond-${id}`,
        kind: 'bond',
        id,
        lv,
        nextLv: next.level,
        remain: next.remain,
        opens
      });
    } else maxed++;
    if (mLv != null && (!next || mLv !== next.level)) {
      const need = typeof assistantBondLevelsOf === 'function' ? (assistantBondLevelsOf(id).find(s => s.level === mLv) || {}).need : null;
      if (Number.isFinite(need) && need > pts) masmon.push({
        k: `masmon-${id}`,
        kind: 'masmon',
        id,
        lv,
        nextLv: mLv,
        remain: need - pts,
        opens: ['新しいマスモン']
      });
    }
  }
  const peer = [];
  const levels = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  if (peerSt && levels.length && typeof assistantPeerPoints === 'function' && typeof assistantPeerLevel === 'function') {
    const list = (ids || []).filter(Boolean);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i],
        b = list[j];
      const pts = assistantPeerPoints(peerSt, a, b),
        lv = assistantPeerLevel(peerSt, a, b);
      const nextStage = levels.find(s => s.level === lv + 1);
      if (!nextStage) continue;
      const opens = typeof assistantLifePeerNextOpens === 'function' ? assistantLifePeerNextOpens(a, b, nextStage.level) : '';
      peer.push({
        k: `peer-${a}-${b}`,
        kind: 'peer',
        a,
        b,
        lv,
        nextLv: nextStage.level,
        remain: nextStage.min - pts,
        opens: opens ? opens.split('・') : []
      });
    }
  }
  const byRemain = (x, y) => x.remain - y.remain;
  return {
    bond: bond.sort(byRemain),
    masmon: masmon.sort(byRemain),
    peer: peer.sort(byRemain),
    maxed
  };
}
function assistantLifeNearestReward(ids) {
  const r = assistantLifeRewardItems(ids, null);
  return r.bond[0] || null;
}
function AssistantLifeBenefitLine({
  k,
  tag,
  children,
  sub = '',
  onClick = null,
  land = false,
  go = true
}) {
  const inner = React.createElement(React.Fragment, null, React.createElement("span", {
    className: "w-[54px] shrink-0 text-center text-[11px] font-black leading-tight text-amber-200"
  }, tag), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: `block ${land ? 'text-[11.5px]' : 'text-[12.5px]'} font-bold leading-snug text-white`,
    style: {
      wordBreak: 'auto-phrase'
    }
  }, children), sub && React.createElement("span", {
    className: "block text-[11px] font-bold leading-snug text-emerald-300",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, sub)), onClick && go && React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-amber-200",
    "aria-hidden": "true"
  }, "▶"));
  return onClick ? React.createElement("button", {
    type: "button",
    "data-assistant-life-benefit-row": k,
    onClick: onClick,
    className: "mt-1 flex min-h-[44px] w-full items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-1.5 py-1 text-left active:scale-[.98]"
  }, inner) : React.createElement("div", {
    "data-assistant-life-benefit-row": k,
    className: "mt-1 flex min-h-[44px] w-full items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-1.5 py-1"
  }, inner);
}
function AssistantLifeBenefitBoard({
  life,
  ids,
  nameOf,
  land = false,
  onGo,
  watchNow = 0,
  watchDone = false,
  giveLeft = 0,
  giveGroupLeft = null,
  giveSoloLeft = null,
  onWatch = null,
  onGive = null,
  onRoad = null,
  onGuide = null,
  fold = false,
  below = null
}) {
  const [more, setMore] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const rows = typeof assistantLifePerkRows === 'function' ? assistantLifePerkRows(life, ids, nameOf) : [];
  const first = rows[0] || null;
  const rest = rows.length - 1;
  const near = assistantLifeNearestReward(ids);
  const slotTo = (() => {
    try {
      const s = assistantLifeSlotAt();
      return s && Number.isFinite(s.to) ? s.to % 24 : null;
    } catch (_) {
      return null;
    }
  })();
  const todayClick = watchNow > 0 && onWatch ? onWatch : giveLeft > 0 && onGive ? onGive : null;
  const todayParts = [watchNow > 0 ? `👀 見守る 今${watchNow}組` : watchDone ? '👀 見守る ✓ 済み(次の時間帯に)' : '👀 見守る いまは無し', giveLeft > 0 ? Number.isFinite(giveGroupLeft) && Number.isFinite(giveSoloLeft) ? `🎁 贈る 2人に${giveGroupLeft}・1人に${giveSoloLeft}回` : `🎁 贈る 今日あと${giveLeft}回` : '🎁 贈る ✓ 今日は済み'];
  const shown = more ? rows : rows.slice(0, 1);
  return React.createElement("section", {
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} rounded-2xl border border-amber-300/60 bg-slate-950/85 p-1.5 text-white`,
    "data-assistant-life-benefit": true
  }, React.createElement("p", {
    className: "flex items-center gap-2 px-1 text-[13px] font-black text-amber-200"
  }, "✨ 助手ライフの得", onGuide && React.createElement("button", {
    type: "button",
    "data-assistant-life-guide-open": true,
    onClick: onGuide,
    className: "ml-auto min-h-[44px] rounded-lg px-2 text-[11.5px] font-black text-amber-100 active:scale-95",
    style: {
      marginTop: -8,
      marginBottom: -8
    }
  }, "❓ 見かた")), rows.length > 0 ? React.createElement("div", {
    "data-assistant-life-now-perks": rows.length
  }, shown.map((r, i) => React.createElement("button", {
    key: r.k,
    type: "button",
    "data-assistant-life-now-perk": r.k,
    "data-assistant-life-benefit-row": i === 0 ? 'now' : 'now-more',
    disabled: typeof r.go !== 'function',
    onClick: () => {
      if (typeof r.go === 'function') onGo(r.go);
    },
    className: "mt-1 flex min-h-[44px] w-full items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-1.5 py-1 text-left active:scale-[.98] disabled:opacity-60"
  }, React.createElement("span", {
    className: "w-[54px] shrink-0 text-center text-[11px] font-black leading-tight text-amber-200"
  }, i === 0 ? '⏰ いま' : ''), React.createElement("span", {
    className: "w-5 shrink-0 text-center text-[17px] leading-none",
    "aria-hidden": "true"
  }, cardIconNode(r.icon, 17)), React.createElement("span", {
    className: `min-w-0 flex-1 ${land ? 'text-[11.5px]' : 'text-[12.5px]'} font-bold leading-snug`,
    style: {
      wordBreak: 'auto-phrase'
    }
  }, r.text), typeof r.go === 'function' && React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-amber-200",
    "aria-hidden": "true"
  }, "▶"))), rest > 0 && !more && React.createElement("button", {
    type: "button",
    "data-assistant-life-now-perks-more": true,
    className: "min-h-[44px] w-full text-right text-[11.5px] font-black text-amber-200",
    onClick: () => setMore(true)
  }, "ほか ", rest, " 件 ▼")) : React.createElement(AssistantLifeBenefitLine, {
    k: "now",
    tag: "⏰ いま",
    land: land
  }, "いまは特別な得はありません", slotTo != null ? `(助手が動く ${slotTo}時に変わります)` : ''), fold && React.createElement("button", {
    type: "button",
    "data-assistant-life-benefit-fold": open ? 'open' : 'closed',
    "aria-expanded": open,
    onClick: () => setOpen(v => !v),
    className: "min-h-[44px] w-full text-right text-[11.5px] font-black text-amber-200"
  }, "📅 今日 ・ 🌱 次のごほうび ", open ? '▲' : '▼'), (!fold || open) && React.createElement(React.Fragment, null, React.createElement(AssistantLifeBenefitLine, {
    k: "today",
    tag: "📅 今日",
    land: land,
    onClick: todayClick,
    sub: "→ 🤝 友情Lv・💗 仲良し度が上がる"
  }, todayParts.join(' ・ ')), near ? React.createElement(AssistantLifeBenefitLine, {
    k: "next",
    tag: "🌱 次の ごほうび",
    land: land,
    onClick: onRoad,
    sub: near.opens.length ? `→ ${near.opens.join('・')}` : ''
  }, nameOf(near.id), "の 💗 仲良し度 Lv", near.nextLv, " まで ", React.createElement("b", {
    className: "text-amber-200"
  }, "あと ", near.remain)) : React.createElement(AssistantLifeBenefitLine, {
    k: "next",
    tag: "🌱 次の ごほうび",
    land: land,
    onClick: onRoad
  }, "見守る・贈る・おしゃべりで 💗 仲良し度が上がると、ごほうびが届きます")), below);
}
function AssistantLifeRewardRow({
  it,
  nameOf,
  onOpen = null
}) {
  const isPeer = it.kind === 'peer';
  const who = id => typeof assistantById === 'function' ? assistantById(id) : null;
  const w = isPeer ? who(it.a) : who(it.id);
  const title = isPeer ? `${nameOf(it.a)} × ${nameOf(it.b)}` : nameOf(it.id);
  const what = it.kind === 'bond' ? `💗 仲良し度 Lv${it.lv} → Lv${it.nextLv}` : it.kind === 'masmon' ? `🐾 新しいマスモン(💗 Lv${it.nextLv}で迎える)` : `🤝 友情Lv ${it.lv} → ${it.nextLv}`;
  const body = React.createElement(React.Fragment, null, w && typeof AssistantFace === 'function' && React.createElement("span", {
    className: "shrink-0"
  }, React.createElement(AssistantFace, {
    who: w,
    size: 34,
    accent: w.accent
  })), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "flex items-baseline gap-2"
  }, React.createElement("b", {
    className: "min-w-0 truncate text-[13px] text-white"
  }, title), React.createElement("span", {
    className: "ml-auto shrink-0 text-[12px] font-black text-amber-200"
  }, "あと ", it.remain)), React.createElement("span", {
    className: "block text-[11.5px] font-bold leading-snug text-pink-100",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, what), it.opens.length > 0 && it.kind !== 'masmon' && React.createElement("span", {
    className: "block text-[11.5px] font-bold leading-snug text-emerald-300",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, "→ ", it.opens.join('・'))));
  const cls = 'mt-1 flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-2 py-1 text-left';
  return onOpen ? React.createElement("button", {
    type: "button",
    "data-assistant-life-reward-item": it.k,
    onClick: () => onOpen(it.id),
    className: `${cls} active:scale-[.98]`
  }, body) : React.createElement("div", {
    "data-assistant-life-reward-item": it.k,
    className: cls
  }, body);
}
function AssistantLifeRewardRoad({
  ids,
  peerSt,
  nameOf,
  onRoom = null
}) {
  const [all, setAll] = React.useState(false);
  const r = assistantLifeRewardItems(ids, peerSt);
  const total = r.bond.length + r.masmon.length;
  if (!total) return null;
  const cut = (list, n) => all ? list : list.slice(0, n);
  const hidden = r.bond.length - Math.min(3, r.bond.length) + (r.masmon.length - Math.min(2, r.masmon.length));
  const sec = (title, list, n, open) => list.length > 0 && React.createElement("div", {
    key: title
  }, React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-slate-200"
  }, title), cut(list, n).map(it => React.createElement(AssistantLifeRewardRow, {
    key: it.k,
    it: it,
    nameOf: nameOf,
    onOpen: open
  })));
  return React.createElement("section", {
    className: "mb-2 rounded-2xl border border-pink-300/60 bg-slate-950/90 p-2.5",
    "data-assistant-life-reward-road": total
  }, React.createElement("p", {
    className: "text-[14px] font-black text-pink-100"
  }, "🤝 きずな ", React.createElement("span", {
    className: "text-[12px] text-pink-200/90"
  }, "・ 🎁 ごほうびの道のり")), React.createElement("p", {
    className: "text-[11.5px] font-bold leading-snug text-slate-200",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, "💗 仲良し度=あなたと助手。見守る・贈る・おしゃべりで上がります。「あと」が小さい順です。助手どうしの友情Lvは、下にあります。"), sec('💗 仲良し度(あなたと助手)', r.bond, 3, onRoom), sec('🐾 次に迎えるマスモン', r.masmon, 2, onRoom), r.maxed > 0 && React.createElement("p", {
    className: "mt-1.5 text-[11.5px] font-bold text-slate-300"
  }, "💗 ", r.maxed, "人は、仲良し度がいちばん上まで来ました"), hidden > 0 && React.createElement("button", {
    type: "button",
    "data-assistant-life-reward-more": true,
    "aria-expanded": all,
    onClick: () => setAll(v => !v),
    className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-white/20 text-[12px] font-black text-slate-100 active:scale-[.98]"
  }, all ? '近い所だけにする ▲' : `全部見る(あと ${hidden} 件)▼`));
}
function AssistantLifeFirstGuide({
  land = false,
  canWatch = false,
  onClose,
  onWatch = null
}) {
  const Item = ({
    n,
    head,
    text
  }) => React.createElement("li", {
    className: "flex items-start gap-2"
  }, React.createElement("span", {
    className: "grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-300 text-[12px] font-black text-slate-900",
    "aria-hidden": "true"
  }, n), React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-bold leading-snug text-slate-100",
    style: {
      wordBreak: 'auto-phrase'
    }
  }, React.createElement("b", {
    className: "text-white"
  }, head), text));
  return React.createElement("section", {
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} rounded-2xl border-2 border-amber-300 bg-slate-950/95 p-2.5 text-white`,
    "data-assistant-life-guide": true
  }, React.createElement("p", {
    className: "text-[14px] font-black text-amber-200"
  }, "🏡 助手ライフは、助手と過ごすと得する場所です"), React.createElement("ol", {
    className: "mt-1.5 space-y-1.5"
  }, React.createElement(Item, {
    n: "1",
    head: "👀 見守る・🎁 贈る・💬 おしゃべり",
    text: " で、助手たちと過ごす"
  }), React.createElement(Item, {
    n: "2",
    head: "💗 仲良くなるとごほうび",
    text: " が届く(ダイヤ・飾り枠・話し方・マスモン)"
  }), React.createElement(Item, {
    n: "3",
    head: "🎮 ほかの遊びも得に",
    text: ` なる(モンヒロビートは券なし・カードはごほうび${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : 'アップ'})`
  })), React.createElement("p", {
    className: "mt-1.5 text-[11.5px] font-bold text-amber-100"
  }, "まずは 光っている「👀 見守る」を押してみよう"), React.createElement("div", {
    className: "mt-1.5 flex gap-1.5"
  }, canWatch && onWatch && React.createElement("button", {
    type: "button",
    "data-assistant-life-guide-watch": true,
    onClick: onWatch,
    className: "min-h-[44px] flex-1 rounded-xl border border-amber-200 bg-amber-400/90 px-2 text-[12.5px] font-black text-slate-900 active:scale-[.98]"
  }, "👀 見守ってみる"), React.createElement("button", {
    type: "button",
    "data-assistant-life-guide-close": true,
    onClick: onClose,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/25 bg-slate-800 px-2 text-[12.5px] font-black text-slate-100 active:scale-[.98]"
  }, "分かった")));
}
const assistantLifePartnerOk = id => {
  try {
    return !(typeof assistantPartnerLockedNow === 'function' && assistantPartnerLockedNow(id) === true);
  } catch (_) {
    return true;
  }
};
const assistantLifePartnerProgress = id => {
  try {
    const p = typeof assistantPartnerProgressNow === 'function' ? assistantPartnerProgressNow(id) : null;
    if (!p || typeof p !== 'object') return null;
    const need = Number.isFinite(Number(p.need)) && Number(p.need) > 0 ? Math.floor(Number(p.need)) : 40;
    const count = Number.isFinite(Number(p.count)) ? Math.max(0, Math.min(need, Math.floor(Number(p.count)))) : 0;
    return {
      count,
      need,
      cardName: typeof p.cardName === 'string' ? p.cardName : '',
      cardOwned: p.cardOwned !== false
    };
  } catch (_) {
    return null;
  }
};
const ASSISTANT_LIFE_TOWN_PERSON_LINES = Object.freeze({
  mua: 'やっほー♪ あたしはまだ町でぶらぶら中ｗ カードいっぱい使ってくれたら、隣いっちゃうかも！',
  kiki: 'こんにちは。いまは町でのんびりしていまつ( ˘ω˘) 私のカード、使ってもらえたらうれしいでつ',
  momosuke: 'ふーん、来たんだ？ ももはまだ見てるだけw でも、ちょっと気になってるよ？♡',
  dra: 'おう、町でぶらぶらしてるぞ。おでのカード使ってくれたら、手伝いに行けるんだけどな、えへへ',
  atsu: 'よっ、まだ町の人やってるわ笑 挑発、使ってくれたら考えるよ？',
  kyuko: 'ほい、俺はまだ町でのんびり中〜笑 カード使ってくれたら、隣いくねぇ',
  sorashido: 'こんにちは、自分はまだ町の人です笑 カードを使った回数、ちゃんと数えておきますね！',
  erubin: 'やあ。俺はまだ町で見守ってるよ。ゆっくりでいいからね'
});
const ASSISTANT_LIFE_TOWN_PERSON = {
  id: null,
  subs: new Set()
};
const assistantLifeShowTownPerson = id => {
  ASSISTANT_LIFE_TOWN_PERSON.id = id || null;
  for (const f of ASSISTANT_LIFE_TOWN_PERSON.subs) {
    try {
      f(ASSISTANT_LIFE_TOWN_PERSON.id);
    } catch (_) {}
  }
};
const assistantLifeTownPersonGuard = id => {
  if (!id || assistantLifePartnerOk(id)) return false;
  assistantLifeShowTownPerson(id);
  return true;
};
function AssistantLifeTownPersonCard({
  life = null,
  land = false
}) {
  const [id, setId] = React.useState(ASSISTANT_LIFE_TOWN_PERSON.id);
  React.useEffect(() => {
    const f = v => setId(v);
    ASSISTANT_LIFE_TOWN_PERSON.subs.add(f);
    return () => {
      ASSISTANT_LIFE_TOWN_PERSON.subs.delete(f);
    };
  }, []);
  React.useEffect(() => () => {
    ASSISTANT_LIFE_TOWN_PERSON.id = null;
  }, []);
  const who = id && typeof assistantById === 'function' ? assistantById(id) : null;
  if (!who) return null;
  const close = () => assistantLifeShowTownPerson(null);
  const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
  const d = w && typeof ASSISTANT_LIFE_DOINGS !== 'undefined' ? ASSISTANT_LIFE_DOINGS[w.doing] : null;
  const placeText = !w ? '' : w.place === 'home' ? `いまは 🏡 部屋で${d ? d.label : '過ごしています'}` : `いまは ${typeof ASSISTANT_LIFE_PLACE_ICON !== 'undefined' && ASSISTANT_LIFE_PLACE_ICON[w.place] || '🚶'} ${typeof assistantLifePlaceShow === 'function' ? assistantLifePlaceShow(w.place) : ''}にいます`;
  const line = ASSISTANT_LIFE_TOWN_PERSON_LINES[id] || '';
  const p = assistantLifePartnerProgress(id);
  const jw = t => typeof jaWrap === 'function' ? jaWrap(t) : t;
  const ja = typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined;
  const lock = (k, label) => React.createElement("button", {
    key: k,
    type: "button",
    disabled: true,
    "data-assistant-life-town-lock": k,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/10 bg-slate-800/80 text-[12.5px] font-black text-slate-400"
  }, label, " 🔒");
  return React.createElement("div", {
    className: "absolute inset-0 z-[40] flex items-end justify-center bg-black/60",
    "data-assistant-life-town-person": id,
    onClick: close
  }, React.createElement("div", {
    className: "w-full max-w-[480px] rounded-t-2xl border border-white/15 bg-slate-950 p-3",
    style: {
      paddingBottom: land ? 12 : 'calc(12px + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation(),
    role: "dialog",
    "aria-label": `${who.name}(町の人)`
  }, React.createElement("div", {
    className: "flex items-center gap-2.5"
  }, React.createElement("span", {
    className: "shrink-0",
    style: {
      filter: 'grayscale(.55) brightness(.85)'
    }
  }, typeof AssistantFace === 'function' && React.createElement(AssistantFace, {
    who: who,
    size: 52,
    accent: "#64748b",
    expression: "normal"
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "flex flex-wrap items-center gap-1.5 text-[15px] font-black",
    style: {
      color: who.accent
    }
  }, who.name, React.createElement("span", {
    className: "rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-black text-slate-100",
    "data-assistant-life-town-tag": true
  }, "町の人・まだ助手ではありません")), placeText && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, placeText)), React.createElement("button", {
    type: "button",
    "data-assistant-life-town-close": true,
    onClick: close,
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3 text-[12px] font-black text-slate-200 active:bg-white/10"
  }, "閉じる")), line && React.createElement("p", {
    "data-assistant-life-town-line": true,
    className: "mt-2 rounded-xl bg-slate-800/90 px-3 py-2 text-[12.5px] font-bold leading-relaxed text-slate-100",
    style: ja
  }, jw(`${who.name}「${line}」`)), p && React.createElement("div", {
    className: "mt-2",
    "data-assistant-life-town-progress": `${p.count}/${p.need}`
  }, React.createElement("p", {
    className: "text-[11.5px] font-bold leading-snug text-slate-200",
    style: ja
  }, jw(`${p.cardName ? `「${p.cardName}」` : `${who.name}のアシストカード`}をモンヒロバトルで ${p.need}回 使うと、助手として選べるようになります(いま ${p.count} / ${p.need}${p.cardOwned ? '' : '・カードはマーケットで手に入ります'})`)), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("i", {
    className: "block h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-500",
    style: {
      width: `${Math.round(p.count / p.need * 100)}%`
    }
  }))), React.createElement("div", {
    className: "mt-2.5 flex gap-1.5"
  }, lock('talk', '💬 話す'), lock('give', '🎁 贈る'), lock('room', '🏠 部屋'))));
}
const ASSISTANT_LIFE_PROFILE_SEEN_KEY = 'mh_assistant_life_profile_seen_v1';
const assistantLifeProfileOn = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeProfile === true;
const assistantLifeProfileRoster = () => (typeof ASSISTANT_LIST !== 'undefined' && Array.isArray(ASSISTANT_LIST) ? ASSISTANT_LIST : []).filter(w => w && typeof assistantReleased === 'function' && assistantReleased(w.id));
const normalizeAssistantLifeProfileSeen = v => {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [id, x] of Object.entries(v)) {
    const n = x && typeof x === 'object' ? Number(x.n) : NaN;
    if (typeof id === 'string' && id.length <= 24 && Number.isFinite(n) && n >= 0) out[id] = {
      n: Math.floor(n)
    };
  }
  return out;
};
const assistantLifeProfileBond = (id, levelOf) => {
  let points = 0;
  try {
    const b = typeof _assistantLifeCardBonds !== 'undefined' && _assistantLifeCardBonds ? _assistantLifeCardBonds[id] : null;
    const p = typeof normalizeAssistantBond === 'function' ? normalizeAssistantBond(b).points : 0;
    points = Number.isFinite(p) ? p : 0;
  } catch (_) {
    points = 0;
  }
  let lv = typeof assistantBondLevel === 'function' ? assistantBondLevel(points) : 1;
  const fromProp = typeof levelOf === 'function' ? Number(levelOf(id)) : NaN;
  if (Number.isFinite(fromProp) && fromProp > lv) lv = fromProp;
  let stage = null;
  try {
    stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, id) : null;
  } catch (_) {
    stage = null;
  }
  const next = typeof assistantBondNext === 'function' ? assistantBondNext(points) : null;
  const cur = (typeof ASSISTANT_BOND_LEVELS !== 'undefined' ? ASSISTANT_BOND_LEVELS : []).find(s => s.level === lv);
  const rate = next && cur && next.need > cur.need ? Math.max(0, Math.min(1, (points - cur.need) / (next.need - cur.need))) : 1;
  return {
    lv,
    title: stage && stage.title || '',
    tone: stage && stage.tone || '',
    next: next && next.level > lv ? next : null,
    rate
  };
};
const assistantLifeProfileCall = id => {
  try {
    return typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(id) : 'あなた';
  } catch (_) {
    return 'あなた';
  }
};
const assistantLifeProfileItem = key => {
  const def = typeof assistantLifeAnyGiftDef === 'function' ? assistantLifeAnyGiftDef(key) : null;
  if (!def) return null;
  const item = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : []).find(x => x && x.id === def.itemId) || {};
  return {
    key,
    name: item.name || '',
    emoji: item.emoji || '🎁'
  };
};
const assistantLifeProfileLikes = (id, giftSt) => {
  const known = k => typeof assistantLifeGiftKnown === 'function' && assistantLifeGiftKnown(id, k, giftSt);
  const rows = [];
  const push = (label, likes, of) => {
    if (!likes) return;
    const cells = [...(likes.like || []).map(k => ({
      k,
      like: true
    })), ...(likes.bad || []).map(k => ({
      k,
      like: false
    }))].map(c => {
      const shown = known(c.k);
      const it = shown ? of(c.k) : null;
      return {
        ...c,
        shown: !!(shown && it),
        it
      };
    });
    if (cells.length) rows.push({
      label,
      cells
    });
  };
  push('道具', typeof ASSISTANT_LIFE_GIFT_LIKES !== 'undefined' ? ASSISTANT_LIFE_GIFT_LIKES[id] : null, assistantLifeProfileItem);
  if (typeof assistantLifeSoloOn === 'function' && assistantLifeSoloOn()) push('1人に', typeof ASSISTANT_LIFE_SOLO_LIKES !== 'undefined' ? ASSISTANT_LIFE_SOLO_LIKES[id] : null, assistantLifeProfileItem);
  if (typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled()) push('家具', typeof ASSISTANT_LIFE_FURN_LIKES !== 'undefined' ? ASSISTANT_LIFE_FURN_LIKES[id] : null, k => typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(k) : null);
  const cells = rows.flatMap(r => r.cells);
  const hints = typeof ASSISTANT_LIFE_GIFT_HINT_LINES !== 'undefined' && ASSISTANT_LIFE_GIFT_HINT_LINES[id] ? ASSISTANT_LIFE_GIFT_HINT_LINES[id] : {};
  const hintCell = cells.find(c => c.like && !c.shown && hints[c.k] && typeof hints[c.k].t === 'string');
  const plan = typeof assistantMasmonBasePlanOf === 'function' ? assistantMasmonBasePlanOf(id) : null;
  const monOf = x => {
    const m = x && typeof assistantMasmonMon === 'function' ? assistantMasmonMon(x.monster) : null;
    return m ? {
      id: x.monster,
      name: m.name,
      icon: m.faceIconUrl || m.iconUrl || '',
      emoji: m.emoji || '🐾',
      grown: x.grown === true
    } : null;
  };
  const monLike = plan && Array.isArray(plan.likeMon) ? plan.likeMon.map(monOf).filter(Boolean) : [];
  const monBad = plan && Array.isArray(plan.dislikeMon) ? plan.dislikeMon.map(monOf).filter(Boolean) : [];
  return {
    rows,
    known: cells.filter(c => c.shown).length,
    total: cells.length,
    hint: hintCell ? hints[hintCell.k] : null,
    monLike,
    monBad,
    recent: typeof assistantLifeTasteRecent === 'function' ? assistantLifeTasteRecent(id, 14) : []
  };
};
const assistantLifeProfileMinBond = line => {
  const b = line && line.bond;
  if (Array.isArray(b)) return Number.isFinite(b[0]) ? b[0] : 1;
  return Number.isFinite(b) ? b : 1;
};
const assistantLifeProfileVoices = (id, lv, giftSt) => {
  const call = assistantLifeProfileCall(id);
  const fill = (t, extra = {}) => {
    let s = String(t || '').replace(/\{name\}/g, call);
    for (const [k, v] of Object.entries(extra)) s = s.split(`{${k}}`).join(v);
    return /[{}]/.test(s) ? '' : s;
  };
  const groups = [];
  try {
    const def = typeof ASSISTANT_SCENES !== 'undefined' ? ASSISTANT_SCENES.home : null;
    const list = def && typeof filterAssistantLines === 'function' ? filterAssistantLines(def.lines || [], id) : [];
    const all = list.map(l => ({
      e: l.e,
      t: fill(l.t),
      min: assistantLifeProfileMinBond(l)
    })).filter(l => l.t);
    const seen = new Set();
    const uniq = all.filter(l => seen.has(l.t) ? false : (seen.add(l.t), true));
    const open = uniq.filter(l => l.min <= lv);
    const later = uniq.filter(l => l.min > lv);
    const at = later.length ? Math.min(...later.map(l => l.min)) : null;
    if (uniq.length) groups.push({
      key: 'home',
      label: 'あいさつ',
      open,
      lockedAt: at,
      lockedN: later.length
    });
  } catch (_) {}
  try {
    const out = [];
    const add = table => {
      const mine = table && table[id] ? table[id] : {};
      for (const [k, rows] of Object.entries(mine)) {
        if (!(typeof assistantLifeGiftKnown === 'function' && assistantLifeGiftKnown(id, k, giftSt))) continue;
        const it = assistantLifeProfileItem(k);
        for (const r of Array.isArray(rows) ? rows : []) {
          const t = fill(r && r.t, {
            item: it ? it.name : ''
          });
          if (t) out.push({
            e: r.e,
            t
          });
        }
      }
    };
    add(typeof ASSISTANT_LIFE_GIFT_LINES !== 'undefined' ? ASSISTANT_LIFE_GIFT_LINES : null);
    if (typeof assistantLifeSoloOn === 'function' && assistantLifeSoloOn()) add(typeof ASSISTANT_LIFE_SOLO_LINES !== 'undefined' ? ASSISTANT_LIFE_SOLO_LINES : null);
    groups.push({
      key: 'gift',
      label: '贈ったとき',
      open: out,
      lockedAt: null,
      lockedN: 0,
      emptyNote: '贈ると、ここで聞けるようになります'
    });
  } catch (_) {}
  try {
    const talks = typeof ASSISTANT_LIFE_SLEEP_TALKS !== 'undefined' ? ASSISTANT_LIFE_SLEEP_TALKS : [];
    const mine = talks.filter(x => x && x.who === id && x.line === 'talk' && Array.isArray(x.lines) && x.lines[0]).map(x => ({
      e: x.lines[0].e,
      t: fill(x.lines[0].t),
      min: Number.isFinite(x.lv) ? x.lv : 1
    })).filter(l => l.t);
    const open = mine.filter(l => l.min <= lv),
      later = mine.filter(l => l.min > lv);
    if (mine.length) groups.push({
      key: 'sleep',
      label: '寝言',
      open,
      lockedAt: later.length ? Math.min(...later.map(l => l.min)) : null,
      lockedN: later.length
    });
  } catch (_) {}
  return groups;
};
const assistantLifeProfileCount = (id, lv, giftSt) => {
  try {
    const likes = assistantLifeProfileLikes(id, giftSt);
    const voices = assistantLifeProfileVoices(id, lv, giftSt);
    return likes.known + voices.reduce((a, g) => a + g.open.length, 0);
  } catch (_) {
    return 0;
  }
};
const assistantLifeProfileRhythm = id => {
  const r = typeof ASSISTANT_LIFE_RHYTHM !== 'undefined' ? ASSISTANT_LIFE_RHYTHM[id] : null;
  if (!r) return '';
  const h = n => Number.isFinite(n) ? `${n}時` : '';
  return `${r.label}(${h(r.bed)}ごろ寝て、${h(r.wake)}ごろ起きる)`;
};
const ASSISTANT_FULLBODY_PRELOADED = new Set();
let assistantFullBodyPreloadTimer = null;
function assistantLifePreloadFullBodies(metIds) {
  try {
    if (typeof Image === 'undefined' || typeof assistantFullBodyImage !== 'function' || typeof assistantById !== 'function') return;
    const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
    const todo = [];
    (metIds || []).forEach(id => {
      const who = assistantById(id);
      const src = who ? assistantFullBodyImage(who, 'happy') : null;
      if (src && !ASSISTANT_FULLBODY_PRELOADED.has(src) && !todo.includes(src)) todo.push(src);
    });
    if (!todo.length || assistantFullBodyPreloadTimer) return;
    const later = fn => typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, {
      timeout: 8000
    }) : setTimeout(fn, 2500);
    const next = () => {
      const src = todo.shift();
      if (!src) {
        assistantFullBodyPreloadTimer = null;
        return;
      }
      ASSISTANT_FULLBODY_PRELOADED.add(src);
      const im = new Image();
      im.decoding = 'async';
      try {
        im.fetchPriority = 'low';
      } catch (_) {}
      im.onload = im.onerror = () => {
        assistantFullBodyPreloadTimer = later(next);
      };
      im.src = src;
    };
    assistantFullBodyPreloadTimer = later(next);
  } catch (_) {}
}
const ASSISTANT_LIFE_PROFILE_FACE_ORDER = Object.freeze([['normal', 'ふつう'], ['happy', 'うれしい'], ['excited', 'わくわく'], ['wink', 'ウインク'], ['surprise', 'おどろき'], ['troubled', 'こまり'], ['angry', 'おこる'], ['crying', 'なみだ']]);
const ASSISTANT_LIFE_PROFILE_FACE_LINES = Object.freeze({
  mua: ['いいの！ 楽しいのがいちばんぢゃんｗ', 'ちょ、待って！ あたしも行きたいんだけど！', 'あたしたち、天才ぢゃん♪', 'えっ、どしたの急に', '起きたら髪ぼさぼさだったら、どうしよｗ', 'あたしが楽しみにとっといたやつぢゃん！ もー！', 'なにそれ、うれしすぎるんだけど…！'],
  kiki: ['私はチョコがいいでつ♪ 半分こしましょうか', '「火力の上げ方」という本を見つけました', 'これからも、たくさん話しかけてくださいね♪', 'あれま…。そんなふうに思ってくれてたんでつね', '私、守りは苦手でつ…がんばります', '…もう1回お願いします。今のは、火力が足りませんでした', 'うれしくて、ちょっと泣いてしまいまつ…'],
  momosuke: ['もちろんだよ♡ ももにまかせて', 'でも、ぜんぶ覚えた！！ もも、天才かも♡', 'えへ、知ってる〜w', 'え、ききちゃん普通にうまくない？', 'ももだって、ほんとはもっとおしゃべりしたいのにさ〜', 'ももだって食べたかったもん！！', 'くやしい〜！！ 次は負けないから！！'],
  dra: ['半分かよ！ でも、うれしいわ', '100点！？ やったぁ、えへへ', 'えへへ、ばれたか', 'お、おう？ 急にどうしたんだよ', '長靴じゃ勝てないか…次は本物を釣るぞ', 'おでの昼寝は大事なんだぞ', '…やめろよ、おで泣くだろ'],
  atsu: ['次も期待してるわ！', 'あと1曲、いや3曲いこ笑', 'できるって。俺ら組んだら強いから！', 'まじ？ じゃあもう1回！', '今日はちょっとうまくいかないなー笑', '今のはたまたま！ もう1回！', '…やば、ちょっと泣きそう。ありがと！'],
  kyuko: ['ありがとん笑 心強いよぉ', '新しい組み方、3つ思いついた！', 'ほい！ じゃあこれからも一緒に上目指そ笑', 'えっ、ばれてた？ 笑', 'え〜、ちょっとこわいよぉ', 'ぐぬぬぬ…そこはゆずれないよぉ', 'うぅ…うれしすぎて泣けるよぉ🥺'],
  sorashido: ['でーじうれしいです笑', 'やる気出ました・・・！ ちばりよー、自分！', 'グラフもつけておきました・・・！', '100回！？ ・・・やってみせます・・・！', 'は、はい。かっこ悪いですよね笑', '今の判定、自分の勝ちですよね！', 'うぉぉぉ！ 負けました！ くやしい！'],
  erubin: ['ふふ、いつも元気をもらってるよ', 'ちょうどいいところに来たね。今の組み方、試してみたい', 'ふふ、そう言ってくれると思ったよ', 'わ、すごく明るい部屋になったね', 'ばれちゃったかな…笑 好きなんだよね', 'みんな、ずっと待ってたんだよ', '…ありがとう。ちょっと、うるっときちゃった']
});
const assistantLifeProfileFace = (id, greeting, k) => {
  const i = ((Number(k) || 0) % 8 + 8) % 8,
    [e, label] = ASSISTANT_LIFE_PROFILE_FACE_ORDER[i];
  const lines = ASSISTANT_LIFE_PROFILE_FACE_LINES[id];
  return {
    e,
    label,
    n: i + 1,
    t: i === 0 || !lines || !lines[i - 1] ? greeting : lines[i - 1]
  };
};
const ASSISTANT_LIFE_PROFILE_FULL_MAX_H = Object.freeze({
  atsu: 779
});
const ASSISTANT_LIFE_PROFILE_FULL_NH = new Map();
const assistantLifeProfileFullMaxH = src => {
  const m = /\/fullbody\/(.+?)__[a-z]+\.(?:png|webp)/.exec(String(src || ''));
  return m && ASSISTANT_LIFE_PROFILE_FULL_MAX_H[m[1]] || 0;
};
function AssistantLifeProfileStand({
  who,
  head = 0.32,
  top = 0.16,
  expr = 'happy'
}) {
  const src = typeof assistantFullImage === 'function' ? assistantFullImage(who, expr) : '';
  const boxRef = React.useRef(null);
  const [size, setSize] = React.useState(null);
  const [art, setArt] = React.useState(() => typeof ASSISTANT_LIFE_STAND_BOX !== 'undefined' && ASSISTANT_LIFE_STAND_BOX.get(src) || null);
  React.useEffect(() => {
    let alive = true;
    if (typeof assistantLifeStandBox === 'function') assistantLifeStandBox(src).then(b => {
      if (alive) setArt(b);
    });
    return () => {
      alive = false;
    };
  }, [src]);
  React.useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const f = () => setSize(prev => {
      const n = {
        w: el.clientWidth,
        h: el.clientHeight
      };
      return prev && prev.w === n.w && prev.h === n.h ? prev : n;
    });
    f();
    let ro = null;
    try {
      ro = typeof ResizeObserver === 'function' ? new ResizeObserver(f) : null;
      if (ro) ro.observe(el);
    } catch (_) {
      ro = null;
    }
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('resize', f);
      if (ro) ro.disconnect();
    };
  }, []);
  const fullSrc = typeof assistantFullBodyImage === 'function' ? assistantFullBodyImage(who, expr) : null;
  const [fullH, setFullH] = React.useState(() => ASSISTANT_LIFE_PROFILE_FULL_NH.get(fullSrc) || 0);
  React.useEffect(() => {
    setFullH(ASSISTANT_LIFE_PROFILE_FULL_NH.get(fullSrc) || 0);
  }, [fullSrc]);
  if (fullSrc) {
    const maxH = assistantLifeProfileFullMaxH(fullSrc);
    const sized = maxH && fullH;
    const onLoad = e => {
      const h = e.currentTarget.naturalHeight;
      if (h > 0) {
        ASSISTANT_LIFE_PROFILE_FULL_NH.set(fullSrc, h);
        setFullH(h);
      }
    };
    return React.createElement("div", {
      ref: boxRef,
      className: "pointer-events-none absolute inset-0 overflow-hidden",
      "data-assistant-life-profile-stand": who.id,
      "data-assistant-life-profile-fullbody": fullSrc
    }, sized ? React.createElement("img", {
      src: fullSrc,
      alt: who.name,
      draggable: false,
      onLoad: onLoad,
      className: "absolute max-w-none",
      style: {
        left: '50%',
        bottom: '2%',
        width: 'auto',
        height: `${(96 * Math.min(1, fullH / maxH)).toFixed(2)}%`,
        transform: 'translateX(-50%)'
      }
    }) : React.createElement("img", {
      src: fullSrc,
      alt: who.name,
      draggable: false,
      onLoad: onLoad,
      className: "absolute",
      style: {
        left: 0,
        right: 0,
        bottom: '2%',
        width: '100%',
        height: '96%',
        objectFit: 'contain',
        objectPosition: 'center bottom'
      }
    }));
  }
  const face = typeof assistantLifeStandFace === 'function' ? assistantLifeStandFace(who.id, src) : null;
  const len = typeof ASSISTANT_LIFE_STAND_FACE_LEN !== 'undefined' ? ASSISTANT_LIFE_STAND_FACE_LEN : 2.63;
  const rule = size && size.h > 0 && art && face && typeof assistantLifeStandRule === 'function' ? assistantLifeStandRule({
    face,
    box: art,
    F: size.h * head / len,
    topY: size.h * top,
    cx: size.w / 2
  }) : null;
  return React.createElement("div", {
    ref: boxRef,
    className: "pointer-events-none absolute inset-0 overflow-hidden",
    "data-assistant-life-profile-stand": who.id
  }, rule && (() => {
    const mask = rule.fade ? `linear-gradient(#000 ${Math.round(rule.fade[0] * 100)}%, transparent ${Math.round(rule.fade[1] * 100)}%)` : undefined;
    return React.createElement("img", {
      src: src,
      alt: who.name,
      draggable: false,
      className: "absolute",
      style: {
        top: rule.top,
        left: rule.left,
        width: rule.width,
        height: rule.height,
        maxWidth: 'none',
        objectFit: 'contain',
        WebkitMaskImage: mask,
        maskImage: mask
      }
    });
  })());
}
function AssistantLifeProfilePage({
  metIds,
  bondLevelOf = null,
  land = false,
  onMasmon = null,
  viewOnly = false,
  ownerName = '',
  tierOf = null,
  typed = false
}) {
  const giftStAll = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const giftSt = viewOnly ? null : giftStAll;
  const [seen, setSeen] = React.useState(null);
  const [openId, setOpenId] = React.useState(null);
  const boxRef = React.useRef(null);
  const roster = assistantLifeProfileRoster();
  const met = new Set(Array.isArray(metIds) ? metIds : []);
  const metList = roster.filter(w => met.has(w.id));
  const counts = {};
  if (!viewOnly) for (const w of metList) counts[w.id] = assistantLifeProfileCount(w.id, assistantLifeProfileBond(w.id, bondLevelOf).lv, giftSt);
  React.useEffect(() => {
    if (viewOnly) {
      setSeen({});
      return undefined;
    }
    let alive = true;
    Promise.resolve(typeof storeGet === 'function' ? storeGet(ASSISTANT_LIFE_PROFILE_SEEN_KEY, null, false) : null).then(v => {
      if (alive) setSeen(normalizeAssistantLifeProfileSeen(v));
    }).catch(() => {
      if (alive) setSeen({});
    });
    return () => {
      alive = false;
    };
  }, []);
  const save = next => {
    setSeen(next);
    if (viewOnly) return;
    try {
      if (typeof storeSet === 'function') void storeSet(ASSISTANT_LIFE_PROFILE_SEEN_KEY, next, false);
    } catch (_) {}
  };
  const giftReady = typeof ASSISTANT_LIFE_GIFT_STORE === 'undefined' || ASSISTANT_LIFE_GIFT_STORE.loaded === true;
  React.useEffect(() => {
    if (viewOnly || !seen || !giftReady) return;
    const miss = metList.filter(w => !seen[w.id]);
    if (!miss.length) return;
    const next = {
      ...seen
    };
    for (const w of miss) next[w.id] = {
      n: counts[w.id] || 0
    };
    save(next);
  }, [seen, giftReady, metList.map(w => w.id).join(',')]);
  const isNew = id => !viewOnly && !!(giftReady && seen && seen[id] && (counts[id] || 0) > seen[id].n);
  const open = id => {
    if (!met.has(id)) return;
    if (seen && giftReady) save({
      ...seen,
      [id]: {
        n: counts[id] || 0
      }
    });
    setOpenId(id);
  };
  const face = land ? 48 : 60;
  return React.createElement("div", {
    ref: boxRef,
    className: "px-3 pb-3 pt-1",
    "data-assistant-life-profile-list": true
  }, React.createElement("div", {
    className: "mb-2 flex items-center gap-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, typed ? null : React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "📖 助手紹介"), React.createElement("p", {
    className: "text-[11px] font-bold text-indigo-200"
  }, viewOnly && ownerName ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap"
  }, ownerName, "さんが会った助手です。"), " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "選ぶと人となりが分かります")) : '選ぶと、その助手のことが分かります')), React.createElement("span", {
    "data-assistant-life-profile-count": `${metList.length}/${roster.length}`,
    className: "shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-1 text-[11px] font-black text-slate-100"
  }, "会った助手 ", metList.length, "/", roster.length)), React.createElement("div", {
    className: `grid gap-2 ${land ? 'grid-cols-4' : 'grid-cols-2'}`
  }, roster.map(w => {
    if (!met.has(w.id)) return React.createElement("div", {
      key: w.id,
      "data-assistant-life-profile-card": "unmet",
      "aria-label": "まだ会っていない助手",
      className: "rounded-2xl border-2 border-slate-600 bg-slate-950/70 p-2"
    }, React.createElement("div", {
      className: "flex items-center justify-center rounded-full border-2 border-dashed border-slate-500 font-black text-slate-500",
      style: {
        width: face,
        height: face,
        fontSize: face / 2
      }
    }, "？"), React.createElement("p", {
      className: `mt-1 ${typed ? 'text-[16px]' : 'text-[15px]'} font-black text-slate-400`
    }, "？？？"), React.createElement("p", {
      className: "text-[11px] font-bold text-slate-400"
    }, "まだ会っていません"));
    const b = viewOnly ? null : assistantLifeProfileBond(w.id, bondLevelOf);
    return React.createElement("button", {
      key: w.id,
      type: "button",
      "data-assistant-life-profile-card": w.id,
      onClick: () => open(w.id),
      "aria-label": `${w.name}の紹介を見る`,
      className: "relative overflow-hidden rounded-2xl border-2 bg-slate-900/85 p-2 text-left active:scale-[.98]",
      style: {
        borderColor: w.accent,
        backgroundImage: `linear-gradient(160deg, ${w.accent}44, transparent 65%)`
      }
    }, isNew(w.id) && React.createElement("span", {
      "data-assistant-life-profile-new": true,
      className: `absolute right-1.5 top-1.5 rounded-full bg-amber-300 px-1.5 py-0.5 ${typed ? 'text-[11px]' : 'text-[10px]'} font-black text-slate-950`
    }, "NEW"), typeof AssistantFace === 'function' && React.createElement(AssistantFace, {
      who: w,
      size: face,
      accent: w.accent,
      expression: "happy"
    }), React.createElement("p", {
      className: `mt-1 ${typed ? 'text-[16px]' : 'text-[15px]'} font-black text-white`
    }, w.name), React.createElement("p", {
      className: `${typed ? 'text-[11px]' : 'text-[10.5px]'} font-bold leading-snug text-slate-200`,
      style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
    }, typeof jaWrap === 'function' ? jaWrap(w.tagline || '') : w.tagline || ''), b && React.createElement("span", {
      className: `mt-1 inline-block rounded-full bg-slate-950/80 px-2 py-0.5 ${typed ? 'text-[11px]' : 'text-[10.5px]'} font-black text-pink-100`
    }, "💗 Lv", b.lv), viewOnly && typeof tierOf === 'function' && tierOf(w.id) && React.createElement("span", {
      "data-assistant-life-profile-tier": w.id,
      className: "mt-1 inline-block whitespace-nowrap rounded-full bg-slate-950/80 px-2 py-0.5 text-[10.5px] font-black text-pink-100"
    }, "💗 ", tierOf(w.id)));
  })), React.createElement("p", {
    className: `mt-2 ${typed ? 'text-[11px]' : 'text-[10.5px]'} font-bold leading-snug text-slate-300`
  }, viewOnly ? metList.length < roster.length ? 'まだ会っていない助手は、この家の人も会うと紹介が開きます。' : '' : React.createElement(React.Fragment, null, "💗 好きなものは、贈ると分かって紹介に残ります。", metList.length < roster.length ? 'まだ会っていない助手は、お話で出会うと紹介が開きます。' : '')), openId && (() => {
    const sheet = React.createElement(AssistantLifeProfileSheet, {
      id: openId,
      bondLevelOf: bondLevelOf,
      land: land,
      giftSt: giftSt,
      onMasmon: onMasmon,
      viewOnly: viewOnly,
      onClose: () => setOpenId(null)
    });
    const host = boxRef.current && boxRef.current.closest ? boxRef.current.closest('[data-assistant-life-screen]') : null;
    return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(sheet, host) : sheet;
  })());
}
function AssistantLifeProfileSheet({
  id,
  bondLevelOf = null,
  land = false,
  giftSt = null,
  onMasmon = null,
  viewOnly = false,
  onClose
}) {
  const who = typeof assistantById === 'function' ? assistantById(id) : null;
  const [vKey, setVKey] = React.useState('home');
  const [vIdx, setVIdx] = React.useState(0);
  const [faceN, setFaceN] = React.useState(0);
  const scrollRef = React.useRef(null);
  const refs = {
    who: React.useRef(null),
    likes: React.useRef(null),
    bond: React.useRef(null),
    voice: React.useRef(null)
  };
  if (!who) return null;
  const b = viewOnly ? {
    lv: 0,
    title: '',
    tone: '',
    next: null,
    rate: 0
  } : assistantLifeProfileBond(id, bondLevelOf);
  const likes = viewOnly ? null : assistantLifeProfileLikes(id, giftSt);
  const voices = viewOnly ? [] : assistantLifeProfileVoices(id, b.lv, giftSt);
  const vg = voices.find(g => g.key === vKey) || voices[0] || null;
  const vLine = vg && vg.open.length ? vg.open[vIdx % vg.open.length] : null;
  const team = typeof assistantLifeMasmonTeamOf === 'function' ? assistantLifeMasmonTeamOf(id) : [];
  const teamShow = [...team.filter(t => t.lead), ...team.filter(t => !t.lead)].slice(0, 3);
  const mat = typeof assistantLifeCardMaterial === 'function' ? assistantLifeCardMaterial(id) : null;
  const oshi = mat && mat.core && typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES[mat.core] ? MONSTER_LINEAGES[mat.core] : null;
  const oshiMon = oshi && typeof assistantMasmonMon === 'function' ? assistantMasmonMon(oshi.monId) : null;
  const call = assistantLifeProfileCall(id);
  const greeting = String(who.greeting || '').replace(/\{name\}/g, call);
  const face = assistantLifeProfileFace(id, greeting, faceN);
  const faceText = String(face.t || '').replace(/\{name\}/g, call);
  const jump = k => {
    try {
      const box = scrollRef.current,
        el = refs[k].current;
      if (box && el) box.scrollTo({
        top: el.offsetTop - 8,
        behavior: 'smooth'
      });
    } catch (_) {}
  };
  const card = 'rounded-2xl border border-white/10 bg-slate-800/90 px-3 py-2.5';
  const h3 = 'mb-1.5 flex items-center justify-between gap-2 text-[13.5px] font-black text-white';
  const jw = t => typeof t === 'string' && typeof jaWrap === 'function' ? jaWrap(t) : t;
  const kv = (k, v) => React.createElement("div", {
    className: "grid gap-x-3 py-0.5 text-[12px] leading-relaxed",
    style: {
      gridTemplateColumns: 'max-content 1fr'
    }
  }, React.createElement("span", {
    className: "whitespace-nowrap font-bold text-slate-400"
  }, k), React.createElement("span", {
    className: "font-bold text-slate-100",
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, jw(v)));
  const chip = (c, i) => React.createElement("span", {
    key: i,
    "data-assistant-life-profile-like": c.shown ? c.like ? 'like' : 'bad' : 'unknown',
    className: `inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-[11.5px] font-black ${!c.shown ? 'border-dashed border-slate-600 text-slate-500' : c.like ? 'border-pink-400 text-pink-100' : 'border-sky-400 text-sky-100'}`
  }, c.like ? '💗' : '💧', " ", c.shown ? `${c.it.emoji} ${c.it.name}` : '？');
  const monChip = (m, like) => React.createElement("span", {
    key: `${like}-${m.id}`,
    className: `inline-flex items-center gap-1 rounded-xl border px-1.5 py-1 text-[11.5px] font-black ${like ? 'border-pink-400 text-pink-100' : 'border-sky-400 text-sky-100'}`
  }, like ? '💗' : '💧', m.icon ? React.createElement("img", {
    src: m.icon,
    alt: "",
    className: "h-5 w-5 rounded-md object-contain"
  }) : m.emoji, " ", m.name, m.grown && React.createElement("em", {
    "data-assistant-life-taste-new": true,
    className: "whitespace-nowrap rounded-md bg-amber-300 px-1 text-[9.5px] font-black not-italic text-slate-900"
  }, "✨ 新しく"));
  const hero = React.createElement("div", {
    className: "relative overflow-hidden",
    "data-assistant-life-profile-hero": true,
    style: {
      height: land ? '100%' : 300,
      backgroundImage: `linear-gradient(160deg, ${who.accent}55, #0f172a 72%)`
    }
  }, React.createElement("div", {
    className: "absolute bottom-0 right-0",
    style: land ? {
      left: '40%',
      top: 0
    } : {
      top: 0,
      width: '62%'
    }
  }, React.createElement(AssistantLifeProfileStand, {
    who: who,
    head: land ? 0.22 : 0.34,
    top: land ? 0.3 : 0.12,
    expr: face.e
  })), React.createElement("div", {
    className: "absolute left-3.5 z-[2]",
    style: {
      top: land ? 56 : 14,
      width: land ? 150 : 210
    }
  }, React.createElement("p", {
    className: "text-[28px] font-black leading-tight text-white",
    style: {
      textShadow: '0 2px 6px #000'
    }
  }, who.name), React.createElement("p", {
    className: "text-[12.5px] font-black leading-snug",
    style: {
      color: who.accent,
      textShadow: '0 1px 3px #000',
      ...(typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : {})
    }
  }, typeof jaWrap === 'function' ? jaWrap(who.tagline || '') : who.tagline), !viewOnly && React.createElement("span", {
    className: "mt-1.5 inline-block rounded-full border border-white/15 bg-slate-950/80 px-2 py-0.5 text-[11px] font-black text-white"
  }, "💗 Lv", b.lv, " ", b.title)), greeting && React.createElement("button", {
    type: "button",
    "data-assistant-life-profile-greeting": true,
    "data-assistant-life-profile-face": face.e,
    onClick: () => setFaceN(n => (n + 1) % 8),
    "aria-label": `ひとこと。押すと表情が変わります(${face.n}/8 ${face.label})`,
    className: "absolute bottom-3 left-3 z-[2] rounded-2xl border-2 bg-white px-3 py-2 text-left text-[12px] font-bold leading-relaxed text-slate-800 shadow-lg active:scale-[.98]",
    style: {
      borderColor: who.accent,
      width: land ? 170 : 205
    }
  }, React.createElement("span", {
    className: "flex items-center justify-between gap-1"
  }, React.createElement("span", {
    className: "text-[10px] font-black",
    style: {
      color: who.accent
    }
  }, "ひとこと"), React.createElement("span", {
    "data-assistant-life-profile-face-chip": true,
    className: "whitespace-nowrap rounded-full bg-slate-100 px-1.5 text-[9.5px] font-black leading-[16px] text-slate-500"
  }, "👆 タップで表情 ", face.n, "/8")), React.createElement("span", {
    className: "block",
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, jw(faceText))));
  const jumps = React.createElement("div", {
    className: "flex gap-1.5 border-b border-white/10 bg-slate-950/90 px-2.5 py-2",
    "data-assistant-life-profile-jump": true
  }, (viewOnly ? [['who', '人となり']] : [['who', '人となり'], ['likes', '好き・苦手'], ['bond', 'きずな'], ['voice', '台詞']]).map(([k, l]) => React.createElement("button", {
    key: k,
    type: "button",
    onClick: () => jump(k),
    className: "min-h-[36px] flex-1 rounded-xl border border-white/10 bg-slate-800 text-[11.5px] font-black text-slate-100 active:scale-95"
  }, l)));
  const secWho = React.createElement("div", {
    ref: refs.who,
    className: card,
    "data-assistant-life-profile-sec": "who"
  }, React.createElement("p", {
    className: h3
  }, who.emoji || '🌟', " 人となり"), who.intro && kv('性格', who.intro), assistantLifeProfileRhythm(id) && kv('生活', assistantLifeProfileRhythm(id)), b.tone && kv('話し方(いま)', b.tone));
  const secLikes = viewOnly ? null : React.createElement("div", {
    ref: refs.likes,
    className: card,
    "data-assistant-life-profile-sec": "likes"
  }, React.createElement("p", {
    className: h3
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, land ? '💗 好き・💧 苦手' : '💗 好きなもの・💧 苦手なもの'), likes.total > 0 && React.createElement("em", {
    className: "whitespace-nowrap text-[10.5px] font-bold not-italic text-slate-400"
  }, "分かったもの ", likes.known, "/", likes.total)), likes.recent.length > 0 && (() => {
    const x = likes.recent[0];
    return React.createElement("p", {
      "data-assistant-life-taste-say": true,
      className: "my-1.5 rounded-xl bg-slate-950/80 px-2 py-1.5 text-[11.5px] font-bold leading-snug text-pink-100"
    }, "🗨 ", who.name, "「", assistantLifeTasteSay(x).map((t, i) => React.createElement("span", {
      key: i,
      className: "inline-block whitespace-nowrap"
    }, t)), "」");
  })(), likes.rows.map(r => React.createElement("div", {
    key: r.label,
    className: "my-1 flex flex-wrap items-center gap-1"
  }, React.createElement("span", {
    className: "w-[4.6em] shrink-0 whitespace-nowrap text-[11px] font-bold text-slate-400"
  }, r.label), r.cells.map(chip))), (likes.monLike.length > 0 || likes.monBad.length > 0) && React.createElement("div", {
    className: "my-1 flex flex-wrap items-center gap-1"
  }, React.createElement("span", {
    className: "w-[4.6em] shrink-0 whitespace-nowrap text-[11px] font-bold text-slate-400"
  }, "モンスター"), likes.monLike.map(m => monChip(m, true)), likes.monBad.map(m => monChip(m, false))), likes.recent.length > 0 && React.createElement("div", {
    "data-assistant-life-taste-log": true,
    className: "mt-1.5 rounded-xl border border-white/10 px-2 py-1.5"
  }, React.createElement("p", {
    className: "mb-0.5 text-[11px] font-black text-slate-300"
  }, "🌱 最近の変化"), likes.recent.slice(0, 3).map((x, i) => React.createElement("p", {
    key: i,
    className: "text-[10.5px] font-bold leading-snug text-slate-300"
  }, React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, x.day.slice(5).replace('-', '/')), " ", React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, x.name, ":"), " ", React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, {
    like: '好き',
    dislike: '苦手',
    normal: 'ふつう'
  }[x.from], " →"), " ", React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, {
    like: '好き',
    dislike: '苦手',
    normal: 'ふつう'
  }[x.to])))), likes.hint && React.createElement("p", {
    "data-assistant-life-profile-hint": true,
    className: "mt-1.5 rounded-xl bg-slate-950/80 px-2 py-1.5 text-[11px] font-bold leading-snug text-slate-200"
  }, "💭 ", who.name, "の話から:「", String(likes.hint.t).replace(/\{name\}/g, call), "」"), likes.total > 0 && React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-slate-400"
  }, "？は贈ると分かります。分かった好みはここに残ります。"));
  const secBond = viewOnly ? null : React.createElement("div", {
    ref: refs.bond,
    className: card,
    "data-assistant-life-profile-sec": "bond"
  }, React.createElement("p", {
    className: h3
  }, "🤝 いまのきずな"), React.createElement("div", {
    className: "flex flex-wrap items-baseline justify-between gap-x-2"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[14px] font-black text-white"
  }, "💗 仲良し度 Lv", b.lv, " ", React.createElement("span", {
    className: "text-[11px] text-pink-200"
  }, b.title)), b.next && React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-bold text-slate-400"
  }, "あと ", b.next.remain, " で Lv", b.next.level)), React.createElement("div", {
    className: "my-1.5 h-2 overflow-hidden rounded-full bg-slate-700"
  }, React.createElement("i", {
    className: "block h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500",
    style: {
      width: `${Math.round(b.rate * 100)}%`
    }
  })), kv('呼び方', call), oshi && kv('推し', React.createElement("span", {
    className: "inline-flex items-center gap-1"
  }, oshiMon && (oshiMon.faceIconUrl || oshiMon.iconUrl) ? typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
    baseId: oshiMon.id,
    src: oshiMon.imgUrl,
    faceSrc: oshiMon.faceIconUrl || oshiMon.iconUrl,
    alt: "",
    className: "h-5 w-5 rounded-md object-contain"
  }) : React.createElement("img", {
    src: oshiMon.faceIconUrl || oshiMon.iconUrl,
    alt: "",
    className: "h-5 w-5 rounded-md object-contain"
  }) : null, oshi.name, "種")), teamShow.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mb-1 mt-2 text-[11px] font-bold text-slate-400"
  }, "マスモン", team.length > teamShow.length ? `(${team.length}体のうち${teamShow.length}体)` : ''), React.createElement("div", {
    className: "flex gap-1.5"
  }, teamShow.map((t, i) => {
    const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.monster) : null;
    return React.createElement("div", {
      key: i,
      className: `flex-1 rounded-xl border bg-slate-950/80 px-1 py-1.5 text-center ${t.lead ? 'border-amber-300' : 'border-white/10'}`
    }, m && (m.faceIconUrl || m.iconUrl) ? typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
      baseId: m.id,
      src: m.imgUrl,
      faceSrc: m.faceIconUrl || m.iconUrl,
      masuColors: t && Array.isArray(t.colors) ? t.colors : null,
      alt: "",
      className: "mx-auto h-10 w-10 rounded-lg object-contain"
    }) : React.createElement("img", {
      src: m.faceIconUrl || m.iconUrl,
      alt: "",
      className: "mx-auto h-10 w-10 rounded-lg object-contain"
    }) : React.createElement("span", {
      className: "block text-[24px]"
    }, m && m.emoji || '🐾'), React.createElement("b", {
      className: "block truncate text-[11px] text-white"
    }, t.nick || m && m.name || ''), React.createElement("span", {
      className: "text-[10px] font-bold text-slate-300"
    }, t.lead ? '👑 勇者モン' : m && m.name || ''));
  })), onMasmon && React.createElement("button", {
    type: "button",
    "data-assistant-life-profile-masmon": true,
    onClick: () => {
      onClose();
      onMasmon(id);
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl bg-slate-700 text-[12.5px] font-black text-white active:scale-[.98]"
  }, "🐾 マスモンをくわしく見る ›")));
  const secVoice = viewOnly ? null : React.createElement("div", {
    ref: refs.voice,
    className: card,
    "data-assistant-life-profile-sec": "voice"
  }, React.createElement("p", {
    className: h3
  }, React.createElement("span", null, "🔊 台詞を聞く"), vg && React.createElement("em", {
    className: "whitespace-nowrap text-[10.5px] font-bold not-italic text-slate-400"
  }, "聞ける台詞 ", voices.reduce((a, g) => a + g.open.length, 0))), React.createElement("div", {
    className: "flex items-start gap-2"
  }, typeof AssistantFace === 'function' && React.createElement("span", {
    className: "shrink-0"
  }, React.createElement(AssistantFace, {
    who: who,
    size: 52,
    accent: who.accent,
    expression: vLine && vLine.e || 'happy'
  })), React.createElement("p", {
    "data-assistant-life-profile-voice-line": true,
    className: "min-h-[52px] flex-1 rounded-2xl bg-white px-3 py-2 text-[12px] font-bold leading-relaxed text-slate-800"
  }, React.createElement("span", {
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, jw(vLine ? vLine.t : vg && vg.emptyNote || 'まだ聞ける台詞がありません')))), React.createElement("div", {
    className: "mt-2 flex flex-wrap gap-1.5"
  }, voices.map(g => React.createElement("button", {
    key: g.key,
    type: "button",
    "data-assistant-life-profile-voice-tab": g.key,
    "aria-pressed": vg && vg.key === g.key,
    onClick: () => {
      setVKey(g.key);
      setVIdx(0);
    },
    className: `min-h-[34px] rounded-full border px-2.5 text-[11px] font-black ${vg && vg.key === g.key ? 'text-white' : 'border-white/10 bg-slate-950/80 text-slate-200'}`,
    style: vg && vg.key === g.key ? {
      borderColor: who.accent,
      backgroundColor: `${who.accent}33`
    } : undefined
  }, g.label, " ", g.open.length)), vg && vg.lockedAt && React.createElement("span", {
    "data-assistant-life-profile-voice-lock": true,
    className: "inline-flex min-h-[34px] items-center rounded-full border border-white/10 bg-slate-950/80 px-2.5 text-[11px] font-black text-slate-500"
  }, "🔒 Lv", vg.lockedAt, " から あと", vg.lockedN)), React.createElement("button", {
    type: "button",
    "data-assistant-life-profile-voice-next": true,
    disabled: !vg || vg.open.length < 2,
    onClick: () => setVIdx(i => i + 1),
    className: "mt-2 min-h-[44px] w-full rounded-xl text-[13px] font-black text-white active:scale-[.98] disabled:opacity-40",
    style: {
      backgroundColor: who.accent
    }
  }, "▶ もう1つ聞く"), React.createElement("p", {
    className: "mt-1.5 text-[10.5px] font-bold leading-snug text-slate-400"
  }, "表情つきで台詞が出ます(ボイスはまだありません)。仲良し度が上がると、聞ける台詞が増えます。"));
  const top = React.createElement("div", {
    className: "flex items-center gap-2 border-b border-white/10 bg-slate-950 px-3 py-2",
    style: {
      paddingTop: land ? 8 : 'calc(8px + var(--mh-sa-top, env(safe-area-inset-top)))'
    }
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-profile-close": true,
    onClick: onClose,
    className: "min-h-[44px] shrink-0 rounded-xl border border-white/15 bg-slate-800 px-3 text-[13px] font-black text-white active:scale-95"
  }, "← 戻る"), React.createElement("p", {
    className: "min-w-0 truncate text-[17px] font-black text-white"
  }, who.name, "のこと"));
  return React.createElement("div", {
    className: "absolute inset-0 z-[60] flex bg-slate-950",
    "data-assistant-life-profile": id,
    role: "dialog",
    "aria-label": `${who.name}の紹介`,
    style: {
      flexDirection: land ? 'row' : 'column',
      paddingLeft: 'var(--mh-sa-left, 0px)',
      paddingRight: 'var(--mh-sa-right, 0px)'
    }
  }, land ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "relative h-full w-[34%] max-w-[320px] shrink-0"
  }, hero, React.createElement("button", {
    type: "button",
    "data-assistant-life-profile-close": true,
    onClick: onClose,
    className: "absolute left-2 top-2 z-[3] min-h-[44px] rounded-xl border border-white/15 bg-slate-800/90 px-3 text-[13px] font-black text-white active:scale-95"
  }, "← 戻る")), React.createElement("div", {
    className: "flex min-w-0 flex-1 flex-col"
  }, jumps, React.createElement("div", {
    ref: scrollRef,
    className: "mh-scroll relative min-h-0 flex-1 overflow-y-auto p-2.5"
  }, React.createElement("div", {
    className: "grid grid-cols-2 items-start gap-2.5"
  }, React.createElement("div", {
    className: "flex flex-col gap-2.5"
  }, secWho, !viewOnly && secLikes), React.createElement("div", {
    className: "flex flex-col gap-2.5"
  }, !viewOnly && secBond, !viewOnly && secVoice))))) : React.createElement(React.Fragment, null, top, React.createElement("div", {
    ref: scrollRef,
    className: "mh-scroll relative min-h-0 flex-1 overflow-y-auto",
    style: {
      paddingBottom: 'env(safe-area-inset-bottom)'
    }
  }, hero, React.createElement("div", {
    className: "sticky top-0 z-[3]"
  }, jumps), React.createElement("div", {
    className: "flex flex-col gap-2.5 p-3"
  }, secWho, !viewOnly && secLikes, !viewOnly && secBond, !viewOnly && secVoice))));
}
const ASSISTANT_LIFE_REL_CAUSES = Object.freeze({
  tidy: '片づけ',
  snack: 'おやつ',
  song: '曲の好み',
  win: '負けず嫌い',
  late: '寝坊・遅刻',
  promise: '約束を忘れた'
});
const ASSISTANT_LIFE_REL_KEY = 'mh_assistant_life_rel_v1';
const ASSISTANT_LIFE_REL_COOL_DAYS = 2;
const ASSISTANT_LIFE_REL_CHANCE = 0.3;
const ASSISTANT_LIFE_REL_JEALOUS_CHANCE = 0.35;
const assistantLifeRelDayOk = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const normalizeAssistantLifeRel = v => {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const src = o.mended && typeof o.mended === 'object' && !Array.isArray(o.mended) ? o.mended : {};
  const mended = {};
  for (const [k, x] of Object.entries(src)) {
    if (!/^[a-z]+-[a-z]+$/.test(k) || !x || typeof x !== 'object' || !assistantLifeRelDayOk(x.day)) continue;
    mended[k] = {
      day: x.day,
      abs: Number.isFinite(x.abs) ? x.abs : null
    };
  }
  return {
    mended
  };
};
const ASSISTANT_LIFE_REL_STORE = {
  state: {
    loaded: false,
    mended: {}
  },
  loading: null,
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      let v = null;
      try {
        v = await storeGet(ASSISTANT_LIFE_REL_KEY, null, false);
      } catch {}
      this.state = {
        ...normalizeAssistantLifeRel(v),
        loaded: true
      };
      return this.state;
    })();
    return this.loading;
  },
  save() {
    try {
      storeSet(ASSISTANT_LIFE_REL_KEY, {
        mended: this.state.mended
      }, false);
    } catch {}
  }
};
const assistantLifeRelDayDiff = (a, b) => {
  if (!assistantLifeRelDayOk(a) || !assistantLifeRelDayOk(b)) return Infinity;
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
};
const assistantLifeRelCooling = (pairKey, now = Date.now()) => {
  const m = ASSISTANT_LIFE_REL_STORE.state.mended[pairKey];
  if (!m) return false;
  const d = assistantLifeRelDayDiff(m.day, assistantLifeDayKey(now));
  return d >= 0 && d <= ASSISTANT_LIFE_REL_COOL_DAYS;
};
let assistantLifeRelCache = null;
const assistantLifeRelSet = () => {
  if (assistantLifeRelCache) return assistantLifeRelCache;
  const raw = typeof ASSISTANT_LIFE_REL_TALKS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_REL_TALKS) ? ASSISTANT_LIFE_REL_TALKS : [];
  const by = {};
  for (const t of raw) (by[t.kind] = by[t.kind] || []).push(t);
  const key2 = t => assistantLifePairKey(t.ppl[0], t.ppl[1]);
  const base = (t, extra) => ({
    id: t.id,
    keys: t.keys || {},
    lines: t.lines,
    lv: 1,
    scene: 'any',
    life: true,
    rel: t.kind,
    ...extra
  });
  const out = {
    quarrel: [],
    mend: [],
    mend3: [],
    jealous: [],
    pair: [],
    byId: {}
  };
  for (const t of by.fight || []) {
    const pair = [...t.ppl].sort();
    out.quarrel.push(base(t, {
      pair,
      kind: 'quarrel',
      lv: 2,
      scene: 'home',
      makeupId: `${t.id}m`,
      distance: t.distance || [],
      cause: t.keys.cause
    }));
    out.quarrel.push(base(t, {
      id: `${t.id}m`,
      pair,
      kind: 'makeup',
      lv: 2,
      scene: 'home',
      quarrelId: t.id,
      lines: t.makeup,
      cause: t.keys.cause
    }));
  }
  for (const t of by.mend || []) out.mend.push(base(t, {
    pair: [...t.ppl].sort(),
    pk: key2(t),
    how: t.keys.how
  }));
  for (const t of by.mend3 || []) out.mend3.push(base(t, {
    mediator: t.ppl[0],
    pair: [t.ppl[1], t.ppl[2]].sort(),
    pk: assistantLifePairKey(t.ppl[1], t.ppl[2])
  }));
  for (const t of by.jealous || []) out.jealous.push(base(t, {
    kind: 'trio',
    trio: [...t.ppl].sort(),
    watcher: t.ppl[0],
    pk: assistantLifePairKey(t.ppl[1], t.ppl[2])
  }));
  for (const k of ['secret', 'consult', 'tease', 'rival', 'awkward']) for (const t of by[k] || []) out.pair.push(base(t, {
    pair: [...t.ppl].sort(),
    pk: key2(t),
    from: t.ppl[0],
    to: t.ppl[1]
  }));
  for (const list of [out.quarrel, out.mend, out.mend3, out.jealous, out.pair]) for (const t of list) out.byId[t.id] = t;
  assistantLifeRelCache = out;
  return out;
};
const assistantLifeRelQuarrelTalks = () => assistantLifeRelSet().quarrel;
let assistantLifeRelLifeQuarrelCache = null;
const assistantLifeRelLifeQuarrels = () => {
  if (assistantLifeRelLifeQuarrelCache) return assistantLifeRelLifeQuarrelCache;
  const raw = typeof ASSISTANT_LIFE_TALKS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_TALKS) ? ASSISTANT_LIFE_TALKS : [];
  const okLines = a => Array.isArray(a) && a.length > 0 && a.every(l => l && typeof l.who === 'string' && typeof l.t === 'string');
  const out = [];
  for (const t of raw) {
    if (!t || t.kind !== 'quarrel' || typeof t.id !== 'string' || !okLines(t.lines) || !Array.isArray(t.pair)) continue;
    const keys = t.keys && typeof t.keys === 'object' ? t.keys : {};
    const base = {
      id: t.id,
      keys,
      lines: t.lines,
      lv: 1,
      scene: 'any',
      life: true,
      at: assistantLifeTalkAt(t, keys),
      tods: assistantLifeTalkTods(t)
    };
    const pair = [...t.pair].sort();
    out.push({
      ...base,
      pair,
      kind: 'quarrel',
      lv: 2,
      scene: 'home',
      makeupId: `${t.id}m`,
      distance: okLines(t.distance) ? t.distance : []
    });
    if (okLines(t.makeup)) out.push({
      ...base,
      id: `${t.id}m`,
      pair,
      kind: 'makeup',
      lv: 2,
      scene: 'home',
      quarrelId: t.id,
      lines: t.makeup
    });
  }
  assistantLifeRelLifeQuarrelCache = out;
  return out;
};
const assistantLifeRelQuarrels = on => {
  const out = [];
  const rewrite = typeof assistantPeerRewrite === 'function' ? assistantPeerRewrite : t => t;
  for (const q0 of typeof ASSISTANT_PEER_QUARRELS !== 'undefined' && Array.isArray(ASSISTANT_PEER_QUARRELS) ? ASSISTANT_PEER_QUARRELS : []) {
    const q = rewrite(q0);
    const pair = [...q.pair].sort();
    out.push({
      id: q.id,
      pair,
      kind: 'quarrel',
      lv: 2,
      scene: 'home',
      makeupId: `${q.id}m`,
      lines: q.lines,
      distance: q.distance || []
    });
    out.push({
      id: `${q.id}m`,
      pair,
      kind: 'makeup',
      lv: 2,
      scene: 'home',
      quarrelId: q.id,
      lines: q.makeup
    });
  }
  if (on) out.push(...assistantLifeRelLifeQuarrels(), ...assistantLifeRelQuarrelTalks());
  return out;
};
const assistantLifeRelAlbumTalks = () => {
  const x = assistantLifeRelSet();
  return [...x.mend.map(t => ({
    ...t,
    kind: 'makeup'
  })), ...x.mend3.map(t => ({
    ...t,
    kind: 'makeup'
  })), ...x.jealous, ...x.pair];
};
const assistantLifeRelCauseOf = quarrelId => {
  const t = assistantLifeRelSet().byId[quarrelId];
  return t && t.cause ? ASSISTANT_LIFE_REL_CAUSES[t.cause] || null : null;
};
const ASSISTANT_LIFE_REL_FIGHT_TITLES = Object.freeze({
  snack: '💢 おやつのことで言い合い',
  tidy: '💢 片づけのことで言い合い',
  song: '💢 曲の好みで言い合い',
  win: '💢 勝ち負けで言い合い',
  late: '💢 寝坊・遅刻で言い合い',
  promise: '💢 約束のことで言い合い'
});
const ASSISTANT_LIFE_REL_FIGHT_TITLE_ANY = '💢 ちょっとした言い合い';
const assistantLifeRelMendTitle = how => {
  const m = String(how || '').match(/^mediator:([a-z]+)$/);
  if (m) return `🤝 ${assistantLifeName(m[1])}が間に入って仲直り`;
  return how === 'gift' ? `🤝 ${assistantLifeRelGiftName()}で仲直り` : how === 'apology' ? '🤝 ごめんねで仲直り' : how === 'player' ? '🤝 あなたが取り持って仲直り' : '🤝 自分たちで仲直り';
};
const assistantLifeRelViewOf = (tid, how = null) => {
  if (typeof tid !== 'string' || !tid) return null;
  const X = assistantLifeRelSet();
  let t = X.byId[tid] || null;
  if (!t && typeof assistantPeerExtraTalks === 'function') {
    try {
      t = (assistantPeerExtraTalks().quarrels || []).find(x => x.id === tid) || null;
    } catch {
      t = null;
    }
  }
  if (!t || !Array.isArray(t.lines) || !t.lines.length) return null;
  const ids = Array.isArray(t.pair) ? [...t.pair] : [];
  if (t.kind === 'quarrel') {
    const lines = [...t.lines, ...(Array.isArray(t.distance) ? t.distance : [])];
    const title = t.cause && ASSISTANT_LIFE_REL_FIGHT_TITLES[t.cause] || ASSISTANT_LIFE_REL_FIGHT_TITLE_ANY;
    return {
      talk: {
        ...t,
        lines
      },
      title,
      ids
    };
  }
  const h = how || (t.mediator ? `mediator:${t.mediator}` : t.how) || 'self';
  return {
    talk: {
      ...t,
      kind: 'makeup'
    },
    title: assistantLifeRelMendTitle(h),
    ids: t.mediator ? [t.mediator, ...ids] : ids
  };
};
const assistantLifeRelGiftName = () => {
  try {
    const x = typeof assistantLifeItemInfo === 'function' ? assistantLifeItemInfo('gift') : null;
    return x && x.name || '差し入れ';
  } catch (_) {
    return '差し入れ';
  }
};
const assistantLifeRelPending = (peerSt = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null) => {
  const q = peerSt && peerSt.quarrel && peerSt.quarrel.pending;
  return q && q.pair ? {
    ...q,
    ids: String(q.pair).split('-')
  } : null;
};
const assistantLifeRelFresh = (list, seen, rand) => {
  if (!list.length) return null;
  const fresh = list.filter(t => !(seen && seen[t.id]));
  const pool = fresh.length ? fresh : list;
  return pool[Math.floor(rand() * pool.length)];
};
const assistantLifeRelAsMakeup = (t, pending, extra = {}) => t ? {
  ...t,
  kind: 'makeup',
  quarrelId: pending.id,
  pair: [...pending.ids].sort(),
  ...extra
} : null;
const assistantLifeRelOwnMakeup = pending => {
  const qs = typeof assistantPeerExtraTalks === 'function' ? assistantPeerExtraTalks().quarrels : assistantLifeRelQuarrels(true);
  return qs.find(t => t.kind === 'makeup' && t.quarrelId === pending.id) || null;
};
const assistantLifeRelPickMend = (pending, group, peerSt, seen = {}, rand = Math.random) => {
  if (!pending || !assistantLifeEnabled()) return null;
  const X = assistantLifeRelSet();
  const ids = group && group.ids || pending.ids;
  if (!pending.ids.every(id => ids.includes(id))) return null;
  const others = ids.filter(id => !pending.ids.includes(id));
  if (others.length) {
    const m3 = X.mend3.filter(t => t.pk === pending.pair && others.includes(t.mediator));
    const t = assistantLifeRelFresh(m3, seen, rand);
    if (t) return assistantLifeRelAsMakeup(t, pending, {
      mediator: t.mediator,
      trio: [...new Set([t.mediator, ...pending.ids])].sort()
    });
  }
  if (rand() < 0.5) {
    const t = assistantLifeRelFresh(X.mend.filter(m => m.pk === pending.pair && m.how === 'apology'), seen, rand);
    if (t) return assistantLifeRelAsMakeup(t, pending);
  }
  return null;
};
const assistantLifeRelOnMakeup = (talk, {
  now = Date.now()
} = {}) => {
  const how = talk && talk.how || null;
  if (!talk || !Array.isArray(talk.pair) || !assistantLifeEnabled()) return;
  const pk = assistantLifePairKey(talk.pair[0], talk.pair[1]);
  void (async () => {
    await ASSISTANT_LIFE_REL_STORE.load();
    const abs = assistantLifeSlotAt(now).abs;
    ASSISTANT_LIFE_REL_STORE.state = {
      ...ASSISTANT_LIFE_REL_STORE.state,
      mended: {
        ...ASSISTANT_LIFE_REL_STORE.state.mended,
        [pk]: {
          day: assistantLifeDayKey(now),
          abs
        }
      }
    };
    ASSISTANT_LIFE_REL_STORE.save();
    try {
      ASSISTANT_LIFE_STORE.emit();
    } catch {}
    const [a, b] = talk.pair.map(assistantLifeName);
    const by = talk.mediator ? `(${assistantLifeName(talk.mediator)}が間に)` : how === 'gift' ? `(${assistantLifeRelGiftName()}で)` : '';
    if (typeof assistantLifeDiaryAdd === 'function') void assistantLifeDiaryAdd(`🤝 ${a}・${b}が仲直り${by}`, [...talk.pair, ...(talk.mediator ? [talk.mediator] : [])], {
      kind: 'makeup',
      now,
      tid: talk.id,
      how: talk.mediator ? `mediator:${talk.mediator}` : how || 'self'
    });
    if (talk.mediator && typeof assistantPeerGain === 'function') for (const id of talk.pair) await assistantPeerGain(talk.mediator, id, 'mediate');
  })();
};
const assistantLifeRelMediate = async (id, now = Date.now()) => {
  if (!assistantLifeEnabled() || typeof ASSISTANT_PEER_STORE === 'undefined') return null;
  await ASSISTANT_PEER_STORE.load();
  await ASSISTANT_LIFE_REL_STORE.load();
  const pending = assistantLifeRelPending(ASSISTANT_PEER_STORE.state);
  if (!pending || !pending.ids.includes(id)) return null;
  const seen = ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.seen || {};
  const pick = assistantLifeRelFresh(assistantLifeRelSet().mend.filter(m => m.pk === pending.pair && m.how === 'player'), seen, Math.random);
  const talk = pick ? assistantLifeRelAsMakeup(pick, pending, {
    how: 'player'
  }) : assistantLifeRelOwnMakeup(pending);
  if (!talk) return null;
  return assistantLifeRelFinishMakeup(talk, 'player', now);
};
const assistantLifeRelOnGift = async (kind, pair, now = Date.now()) => {
  if (kind !== 'gift' || !assistantLifeEnabled() || !Array.isArray(pair) || pair.length !== 2) return null;
  const pending = assistantLifeRelPending(ASSISTANT_PEER_STORE.state);
  if (!pending || pending.pair !== assistantLifePairKey(pair[0], pair[1])) return null;
  await ASSISTANT_LIFE_REL_STORE.load();
  const seen = ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.seen || {};
  const pick = assistantLifeRelFresh(assistantLifeRelSet().mend.filter(m => m.pk === pending.pair && m.how === 'gift'), seen, Math.random);
  const talk = pick ? assistantLifeRelAsMakeup(pick, pending, {
    how: 'gift'
  }) : assistantLifeRelOwnMakeup(pending);
  return talk ? assistantLifeRelFinishMakeup(talk, 'gift', now) : null;
};
const assistantLifeRelFinishMakeup = async (talk, how, now = Date.now()) => {
  if (!assistantPeerMakeupDone({
    ...talk,
    how
  })) return null;
  await assistantPeerGain(talk.pair[0], talk.pair[1], 'makeup');
  if (how !== 'self') {
    try {
      assistantPeerAddPlayerBond(talk.pair, 'peerMakeup');
    } catch {}
  }
  if (how !== 'self') {
    try {
      assistantPeerMarkShown(talk, {
        scene: 'life',
        special: false,
        now
      });
    } catch {}
  }
  try {
    assistantPeerAlbumAdd(talk);
  } catch {}
  return talk;
};
const assistantLifeRelTick = async (now = Date.now()) => {
  if (!assistantLifeEnabled() || typeof ASSISTANT_PEER_STORE === 'undefined') return false;
  await ASSISTANT_PEER_STORE.load();
  const pending = assistantLifeRelPending(ASSISTANT_PEER_STORE.state);
  if (!pending || !Number.isFinite(pending.at) || assistantLifeDayKey(pending.at) === assistantLifeDayKey(now)) return false;
  await ASSISTANT_LIFE_REL_STORE.load();
  const talk = assistantLifeRelOwnMakeup(pending) || {
    id: `${pending.id}m`,
    kind: 'makeup',
    quarrelId: pending.id,
    pair: [...pending.ids].sort(),
    lines: []
  };
  return !!(await assistantLifeRelFinishMakeup(talk, 'self', now));
};
const assistantLifeRelPickPair = (pair, group, peerSt, life, seen = {}, rand = Math.random) => {
  if (!assistantLifeEnabled() || !Array.isArray(pair) || pair.length !== 2) return null;
  const [a, b] = [...pair].sort();
  const pk = assistantLifePairKey(a, b);
  if (assistantLifeAirOf(life, a, b) === 'after') return null;
  const lv = assistantLifeLevelOf(peerSt, a, b);
  const moods = life && life.moods || {};
  const look = assistantLifeLookNow();
  const night = look === 'night' || life && assistantLifeSlotAt().i === 0;
  const doing = group && group.doing;
  const seenRecent = (life && life.recent || []).some(r => r && r.pair === pk);
  const ok = t => {
    if (t.pk !== pk || seen && seen[t.id]) return false;
    if (t.rel === 'secret') return lv >= 5 && night;
    if (t.rel === 'consult') return lv >= 3 && moods[t.from] === t.keys.mood;
    if (t.rel === 'tease') return lv >= 3;
    if (t.rel === 'rival') return lv >= 2 && (t.keys.game === 'beat' && doing === 'practice' || t.keys.game === 'card' && doing === 'cards');
    if (t.rel === 'awkward') return lv >= 2 && !seenRecent;
    return false;
  };
  const cands = assistantLifeRelSet().pair.filter(ok);
  if (!cands.length) return null;
  const strong = cands.filter(t => t.rel === 'consult' || t.rel === 'rival');
  if (rand() >= (strong.length ? ASSISTANT_LIFE_REL_CHANCE * 2 : ASSISTANT_LIFE_REL_CHANCE)) return null;
  const t = (strong.length ? strong : cands)[Math.floor(rand() * (strong.length || cands.length))];
  return {
    ...t,
    pair: [a, b]
  };
};
const assistantLifeRelPickGroup = (group, peerSt, life, seen = {}, rand = Math.random) => {
  if (!assistantLifeEnabled() || !group || !Array.isArray(group.ids) || group.ids.length < 3) return null;
  const ids = group.ids;
  const pending = assistantLifeRelPending(peerSt);
  if (pending && pending.ids.every(id => ids.includes(id))) {
    return assistantLifeRelPickMend(pending, group, peerSt, seen, rand) || assistantLifeRelOwnMakeup(pending);
  }
  if (ids.length !== 3) return null;
  const band = lv => lv >= 7 ? '7-10' : lv >= 4 ? '4-6' : null;
  const cands = assistantLifeRelSet().jealous.filter(t => t.trio.every(id => ids.includes(id)) && !(seen && seen[t.id]) && (() => {
    const [x, y] = t.pk.split('-');
    const bd = band(assistantLifeLevelOf(peerSt, x, y));
    return bd && (!t.keys.lv || t.keys.lv === bd);
  })());
  if (!cands.length || rand() >= ASSISTANT_LIFE_REL_JEALOUS_CHANCE) return null;
  return cands[Math.floor(rand() * cands.length)];
};
const assistantLifeRelDecorateRooms = (rooms, life, peerSt) => {
  if (!assistantLifeEnabled() || !rooms || !life) return rooms;
  const pending = assistantLifeRelPending(peerSt);
  const nm = assistantLifeName;
  if (pending) {
    const [a, b] = pending.ids;
    const living = assistantLifeRelLivingPair(life, peerSt);
    for (const id of pending.ids) {
      const other = id === a ? b : a;
      const r = rooms[id];
      if (!r) continue;
      const w = assistantLifeWhereOf(life, id);
      if (living) {
        rooms[id] = {
          tag: ['🛋️ みんなの居間に', `💢 ${nm(other)}と喧嘩中`, null],
          rel: 'living'
        };
        continue;
      }
      if (r.in && w && w.place === 'home' && !w.group && w.doing !== 'sleep') rooms[id] = {
        ...r,
        after: true,
        door: true,
        bub: ['🚪 そっとして', 'おいて'],
        rel: 'door'
      };else if (r.in && !r.sleep) rooms[id] = {
        ...r,
        after: true,
        bub: [`💢 ${nm(other)}と`, '喧嘩中'],
        rel: 'quarrel'
      };else if (r.tag) rooms[id] = {
        ...r,
        tag: [r.tag[0], `💢 ${nm(other)}と喧嘩中`, r.tag[2] || null],
        rel: 'quarrel'
      };
    }
  }
  const cur = life && Number.isFinite(life.abs) ? life.abs : assistantLifeSlotAt().abs;
  for (const [pk, m] of Object.entries(ASSISTANT_LIFE_REL_STORE.state.mended || {})) {
    if (m.abs !== cur || pending && pending.pair === pk) continue;
    const [a, b] = pk.split('-');
    for (const id of [a, b]) {
      const r = rooms[id];
      if (!r || r.rel) continue;
      const other = id === a ? b : a;
      if (r.in) rooms[id] = {
        ...r,
        after: false,
        mend: other,
        bub: r.sleep ? r.bub : ['🤝 仲直り！'],
        rel: 'mend'
      };else if (r.tag) rooms[id] = {
        ...r,
        mend: other,
        tag: [r.tag[0], `🤝 ${nm(other)}と仲直り`, r.tag[2] || null],
        rel: 'mend'
      };
    }
  }
  const groups = life && life.groups || [];
  for (const t of assistantLifeRelSet().jealous) {
    const r = rooms[t.watcher];
    if (!r || !r.in || r.sleep || r.rel || r.door) continue;
    const w = assistantLifeWhereOf(life, t.watcher);
    if (!w || w.group || w.place !== 'home') continue;
    const [x, y] = t.pk.split('-');
    if (!rooms[x] || !rooms[y] || !groups.some(g => g.ids.includes(x) && g.ids.includes(y))) continue;
    if (assistantLifeLevelOf(peerSt, x, y) < 4) continue;
    rooms[t.watcher] = {
      ...r,
      lonely: false,
      bub: ['💭 …いいなぁ'],
      jealous: [x, y],
      rel: 'jealous'
    };
  }
  return rooms;
};
const assistantLifeRelSoloTalk = (id, roomState) => {
  if (!assistantLifeEnabled() || !roomState || !Array.isArray(roomState.jealous)) return null;
  const pk = assistantLifePairKey(roomState.jealous[0], roomState.jealous[1]);
  const t = assistantLifeRelSet().jealous.find(x => x.watcher === id && x.pk === pk);
  if (!t) return null;
  const lines = t.lines.filter(l => l.who === id).slice(0, 1);
  return lines.length ? {
    id: `${t.id}-solo`,
    kind: 'life-solo',
    pair: [id],
    trio: undefined,
    lines,
    lv: 1,
    scene: 'any',
    life: true,
    rel: 'jealous-solo'
  } : null;
};
const assistantLifeRelLivingPair = (life, peerSt) => {
  const pending = assistantLifeRelPending(peerSt);
  if (!pending || !life) return null;
  const g = (life.groups || []).find(x => x.place === 'home' && x.ids.length === 2 && pending.ids.every(id => x.ids.includes(id)));
  return g && g.doing !== 'sleep' ? [...pending.ids] : null;
};
function AssistantLifeRelLiving({
  life,
  peerSt,
  width,
  lh,
  land
}) {
  const pair = assistantLifeRelLivingPair(life, peerSt);
  if (!pair) return null;
  const size = land ? 28 : 32;
  const boardW = Math.min(width * (land ? .42 : .52), 240);
  return React.createElement(React.Fragment, null, pair.map((id, i) => {
    const who = assistantById(id);
    return who ? React.createElement("span", {
      key: id,
      className: "mhl-rel-sit",
      "data-assistant-life-rel-sit": id,
      style: i === 0 ? {
        left: boardW + 16,
        bottom: 5
      } : {
        right: 8,
        bottom: 5
      }
    }, React.createElement(AssistantFace, {
      who: who,
      size: size,
      accent: who.accent
    }), React.createElement("i", {
      "aria-hidden": "true"
    }, i === 0 ? '💢' : '…')) : null;
  }));
}
function AssistantLifeRelRoomLayer({
  state,
  h
}) {
  if (!state) return null;
  return React.createElement(React.Fragment, null, state.door && React.createElement("div", {
    className: "mhl-rel-shut",
    "data-assistant-life-rel-door": true,
    style: {
      height: Math.max(30, Math.min(64, h - 13 - 26))
    }
  }), state.mend && state.in && React.createElement("span", {
    className: "mhl-rel-mend",
    "data-assistant-life-rel-mend": true,
    "aria-hidden": "true"
  }, [[18, 30, 0], [46, 18, .2], [70, 34, .4], [30, 60, .6], [62, 58, .3]].map(([x, y, d], i) => React.createElement("i", {
    key: i,
    style: {
      left: `${x}%`,
      top: `${y}%`,
      animationDelay: `${d}s`
    }
  }, "✦"))));
}
const ASSISTANT_LIFE_REL_CSS = `
.mhl-rel-shut{position:absolute;left:40%;bottom:13px;width:26%;min-width:34px;max-width:56px;z-index:4;border-radius:14px 14px 0 0;background:linear-gradient(90deg,#7a4b22,#a0703c 45%,#7a4b22);border:2px solid #3b2412;box-shadow:inset 0 0 0 3px #6b4423,0 2px 6px #0007}
.mhl-rel-shut:after{content:"";position:absolute;right:5px;top:55%;width:5px;height:5px;border-radius:50%;background:#fde68a;box-shadow:0 0 3px #fde68a}
.mhl-room:has(.mhl-rel-shut) .pp{visibility:hidden}
.mhl-rel-mend{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden}
.mhl-rel-mend i{position:absolute;font-style:normal;font-size:11px;color:#fdba74;text-shadow:0 0 6px #fb923c;opacity:0;animation:mhlRelSpark 1.4s ease-out both}
@keyframes mhlRelSpark{0%{opacity:0;transform:translateY(6px) scale(.4)}30%{opacity:1;transform:translateY(-4px) scale(1.2)}100%{opacity:0;transform:translateY(-14px) scale(.8)}}
.mhl-room:has(.mhl-rel-mend) .bb{background:linear-gradient(#fff7ed,#fed7aa);color:#7c2d12;box-shadow:inset 0 0 0 1.5px #ea580c,0 0 10px #fb923c;animation:mhlRelMend .9s ease-out both}
@keyframes mhlRelMend{0%{transform:scale(.5);opacity:0}45%{transform:scale(1.15);opacity:1}100%{transform:scale(1)}}
.mhl-rel-sit{position:absolute;z-index:3;border-radius:50%;box-shadow:0 0 0 2.5px #7dd3fc,0 2px 6px #0008}
.mhl-rel-sit i{position:absolute;top:-8px;right:-8px;font-style:normal;font-size:12px;line-height:1;background:#fff;color:#334155;border-radius:8px;padding:1px 3px;box-shadow:0 1px 3px #0006;font-weight:900}
@media (prefers-reduced-motion:reduce){.mhl-rel-mend i,.mhl-room:has(.mhl-rel-mend) .bb{animation:none}.mhl-rel-mend{display:none}}
`;
function AssistantLifeRelStyle() {
  return React.createElement("style", null, ASSISTANT_LIFE_REL_CSS);
}
function AssistantLifeRelSheetRow({
  id,
  state,
  peerSt,
  onMediate,
  onView = null
}) {
  const pending = assistantLifeRelPending(peerSt);
  const nm = assistantLifeName;
  if (pending && pending.ids.includes(id)) {
    const other = pending.ids.find(x => x !== id);
    const cause = assistantLifeRelCauseOf(pending.id);
    return React.createElement("div", {
      className: "mt-1 rounded-xl border border-sky-300/50 bg-sky-950/60 px-2.5 py-1.5",
      "data-assistant-life-rel-row": "quarrel"
    }, React.createElement("p", {
      className: "text-[11.5px] font-black text-sky-100"
    }, "💢 いま ", nm(other), "と喧嘩中", cause ? React.createElement("span", {
      className: "whitespace-nowrap"
    }, "(原因: ", cause, ")") : null), React.createElement("p", {
      className: "text-[10px] font-bold leading-snug text-sky-200"
    }, ['朝4時までには、', '自分たちで', '仲直りします。', '取り持つか、', `2人に${assistantLifeRelGiftName()}を`, '渡すと、', 'すぐ仲直り'].map((x, i) => React.createElement(React.Fragment, {
      key: i
    }, i ? React.createElement("wbr", null) : null, React.createElement("span", {
      className: "whitespace-nowrap"
    }, x)))), onView && assistantLifeRelViewOf(pending.id) && React.createElement("button", {
      type: "button",
      className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-sky-300/60 bg-sky-500/20 text-[13px] font-black text-sky-50 active:scale-[.98]",
      "data-assistant-life-rel-view": pending.id,
      onClick: () => onView(pending.id)
    }, "💢 喧嘩の様子を見る"), onMediate && React.createElement("button", {
      type: "button",
      className: "mhl-btn mt-1.5 w-full",
      "data-assistant-life-room-act": "mediate",
      style: {
        background: 'linear-gradient(90deg,#fb923c,#f472b6)'
      },
      onClick: () => onMediate(id)
    }, "🤝 取り持つ(無料)"));
  }
  if (state && state.mend) return React.createElement("p", {
    className: "mt-1 text-[11px] font-black text-orange-200",
    "data-assistant-life-rel-row": "mend"
  }, "🤝 ", nm(state.mend), "と仲直りしたところ");
  if (state && state.jealous) return React.createElement("p", {
    className: "mt-1 text-[11px] font-black text-amber-200",
    "data-assistant-life-rel-row": "jealous"
  }, "💭 ", state.jealous.map(nm).join('と'), "が一緒なのが、ちょっと気になる");
  return null;
}
const ASSISTANT_LIFE_GIFT_DAY_KEY = 'mh_assistant_life_gift_day_v1';
const ASSISTANT_LIFE_GIFT_LIKES_KEY = 'mh_assistant_life_likes_v1';
const ASSISTANT_LIFE_GIFT_CHEKI_KEY = 'mh_assistant_life_cheki_v1';
const ASSISTANT_LIFE_GIFT_CHEKI_MAX = 60;
const ASSISTANT_LIFE_SOLO_GIFT_KEY = 'mh_assistant_life_solo_gift_v1';
const ASSISTANT_LIFE_GIFT_WRAP = Object.freeze({
  basket: ['おやつ', 'バスケット'],
  misanga: ['おそろいの', 'ミサンガ'],
  cake: ['半分こ', 'ケーキ'],
  onigiri: ['ほかほか', 'おにぎり'],
  tea: ['午後の', 'ティーセット'],
  earphone: ['片耳', 'イヤホン'],
  puzzle: ['2人で解く', 'パズル'],
  sleeve: ['おそろい', 'スリーブ'],
  cheki: ['思い出', 'チェキ'],
  flower: ['小さな', '花束'],
  letter: ['手書きの', '手紙'],
  candy: ['ひとつぶ', 'キャンディ'],
  omamori: ['小さな', 'お守り'],
  monplush: ['モンスターの', 'ぬいぐるみ']
});
const assistantLifeGiftWrapName = g => {
  const w = g && ASSISTANT_LIFE_GIFT_WRAP[g.key];
  if (w && w.join('') === g.name) return w;
  const name = g ? String(g.name || '') : '';
  const m = name.match(/^(.+?)([ァ-ヴー]{2,})$/u) || name.match(/^(.+?の)(.+)$/u);
  return m ? [m[1], m[2]] : [name];
};
const ASSISTANT_LIFE_GIFT_LABEL = Object.freeze({
  like: '💗 好き',
  mid: 'ふつう',
  bad: '💧 苦手',
  unknown: '?'
});
const assistantLifeGiftDefs = () => typeof ASSISTANT_LIFE_GIFTS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_GIFTS) ? ASSISTANT_LIFE_GIFTS : [];
const assistantLifeSoloDefs = () => typeof ASSISTANT_LIFE_SOLO_GIFTS !== 'undefined' && Array.isArray(ASSISTANT_LIFE_SOLO_GIFTS) ? ASSISTANT_LIFE_SOLO_GIFTS : [];
const assistantLifeSoloOn = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeSolo === true;
const assistantLifeAnyGiftDef = kindOrKey => assistantLifeGiftDefs().find(x => x.kind === kindOrKey || x.key === kindOrKey) || assistantLifeSoloDefs().find(x => x.kind === kindOrKey || x.key === kindOrKey) || null;
const assistantLifeIsSoloOnly = kindOrKey => !!assistantLifeSoloDefs().find(x => x.kind === kindOrKey || x.key === kindOrKey);
const assistantLifeSoloKinds = () => assistantLifeSoloOn() ? [...assistantLifeGiftDefs(), ...assistantLifeSoloDefs()].filter(g => !(typeof assistantLifeTasteGiftHidden === 'function' && assistantLifeTasteGiftHidden(g))) : [];
const assistantLifeGiftKinds = () => {
  const all = assistantLifeGiftDefs();
  return typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() ? all : all.filter(g => g.kind === 'gift' || g.kind === 'token');
};
const assistantLifeGiftOf = kindOrKey => {
  const g = assistantLifeAnyGiftDef(kindOrKey);
  if (!g) return null;
  const item = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : []).find(x => x && x.id === g.itemId) || {};
  const offer = (typeof RHYTHM_EVENT_POINT_SHOP_OFFERS !== 'undefined' ? RHYTHM_EVENT_POINT_SHOP_OFFERS : []).find(x => x.itemId === g.itemId) || {};
  return {
    ...g,
    solo: assistantLifeIsSoloOnly(g.key),
    name: item.name || offer.name || '',
    emoji: item.emoji || offer.emoji || '🎁',
    cost: Number.isFinite(offer.cost) ? offer.cost : null
  };
};
const assistantLifeShopNoteOf = itemId => {
  const id = String(itemId || '');
  if (/^furn_/.test(id)) {
    const f = typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(id) : null;
    if (!f) return null;
    const base = typeof ASSISTANT_LIFE_FURN_PLAYER !== 'undefined' ? ASSISTANT_LIFE_FURN_PLAYER : 27;
    return {
      tone: 'f',
      mark: '🪑 家具',
      lines: [`💗 +${base}`, '初回だけ']
    };
  }
  const g = [...assistantLifeGiftDefs(), ...assistantLifeSoloDefs()].find(x => x.itemId === id);
  if (!g) return null;
  return assistantLifeIsSoloOnly(g.key) ? {
    tone: 'p',
    mark: '💗 1人に',
    lines: [`💗 +${g.player}`, '1人用']
  } : {
    tone: 'a',
    mark: '🤝 2人に',
    lines: [`友情Lv +${g.peer}`, `💗 +${g.player}`]
  };
};
const assistantLifeGiftCounts = ownedItems => {
  const o = {};
  for (const g of [...assistantLifeGiftDefs(), ...assistantLifeSoloDefs()]) {
    const n = ownedItems && typeof ownedItems === 'object' ? Number(ownedItems[g.itemId]) : 0;
    o[g.kind] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  return o;
};
const assistantLifeGiftLike = (who, kindOrKey) => {
  const g = assistantLifeAnyGiftDef(kindOrKey);
  const solo = g && assistantLifeIsSoloOnly(g.key);
  const t = solo ? typeof ASSISTANT_LIFE_SOLO_LIKES !== 'undefined' ? ASSISTANT_LIFE_SOLO_LIKES[who] : null : typeof ASSISTANT_LIFE_GIFT_LIKES !== 'undefined' ? ASSISTANT_LIFE_GIFT_LIKES[who] : null;
  if (!g || !t) return 'mid';
  if ((t.like || []).includes(g.key)) return 'like';
  if ((t.bad || []).includes(g.key)) return 'bad';
  return 'mid';
};
const assistantLifeGiftMult = like => {
  const m = typeof ASSISTANT_LIFE_GIFT_MULT !== 'undefined' ? ASSISTANT_LIFE_GIFT_MULT[like] : null;
  return Number.isFinite(m) ? m : 1;
};
const assistantLifeGiftAmounts = (kindOrKey, pair) => {
  const g = assistantLifeGiftOf(kindOrKey);
  if (!g || !Array.isArray(pair) || pair.length !== 2) return null;
  const likes = pair.map(id => assistantLifeGiftLike(id, g.key));
  const mults = likes.map(assistantLifeGiftMult);
  return {
    likes,
    peer: Math.round(g.peer * (mults[0] + mults[1]) / 2),
    player: mults.map(m => Math.round(g.player * m)),
    range: {
      player: [Math.round(g.player * assistantLifeGiftMult('bad')), Math.round(g.player * assistantLifeGiftMult('like'))],
      peer: [Math.round(g.peer * assistantLifeGiftMult('bad')), Math.round(g.peer * assistantLifeGiftMult('like'))]
    }
  };
};
const assistantLifeGiftPeerShown = (g, shownLikes, o = null) => {
  const opts = shownLikes.map(s => (s === 'unknown' ? o && o.range ? ['bad', 'like'] : ['mid'] : [s]).map(assistantLifeGiftMult));
  const lo = Math.round(g.peer * (Math.min(...opts[0]) + Math.min(...opts[1])) / 2),
    hi = Math.round(g.peer * (Math.max(...opts[0]) + Math.max(...opts[1])) / 2);
  return lo === hi ? `+${lo}` : `+${lo}〜${hi}`;
};
const assistantLifeItemRange = info => {
  const g = info && assistantLifeGiftOf(info.kind);
  if (!g) return {
    peer: '',
    player: ''
  };
  return {
    peer: `+${g.peer}`,
    player: `+${g.player}`
  };
};
const normalizeAssistantLifeGiftDay = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const used = {};
  if (r.used && typeof r.used === 'object' && !Array.isArray(r.used)) for (const [k, v] of Object.entries(r.used)) if (typeof v === 'string' && v) used[k] = v;
  return {
    day: typeof r.day === 'string' ? r.day : null,
    used
  };
};
const normalizeAssistantLifeGiftLikes = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const known = {};
  if (r.known && typeof r.known === 'object' && !Array.isArray(r.known)) {
    for (const [who, m] of Object.entries(r.known)) {
      if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
      const o = {};
      for (const [k, v] of Object.entries(m)) if (v === 'gift' || v === 'told') o[k] = v;
      known[who] = o;
    }
  }
  const told = Array.isArray(r.told) ? r.told.filter(x => x && typeof x.who === 'string' && typeof x.key === 'string').slice(-8) : [];
  return {
    known,
    told
  };
};
const normalizeAssistantLifeGiftCheki = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const o = {};
  for (const [k, v] of Object.entries(r)) if (Array.isArray(v)) o[k] = v.filter(d => typeof d === 'string').slice(-ASSISTANT_LIFE_GIFT_CHEKI_MAX);
  return o;
};
const ASSISTANT_LIFE_GIFT_STORE = {
  state: {
    day: normalizeAssistantLifeGiftDay(null),
    solo: normalizeAssistantLifeGiftDay(null),
    likes: normalizeAssistantLifeGiftLikes(null),
    cheki: {},
    room: {}
  },
  loaded: false,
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
    if (this.loaded) return Promise.resolve(this.state);
    if (!this.loading) this.loading = (async () => {
      try {
        const [d, l, c, r, so] = await Promise.all([storeGet(ASSISTANT_LIFE_GIFT_DAY_KEY, null, false), storeGet(ASSISTANT_LIFE_GIFT_LIKES_KEY, null, false), storeGet(ASSISTANT_LIFE_GIFT_CHEKI_KEY, null, false), storeGet('mh_assistant_life_room_v1', null, false), storeGet(ASSISTANT_LIFE_SOLO_GIFT_KEY, null, false)]);
        this.state = {
          day: normalizeAssistantLifeGiftDay(d),
          solo: normalizeAssistantLifeGiftDay(so),
          likes: normalizeAssistantLifeGiftLikes(l),
          cheki: normalizeAssistantLifeGiftCheki(c),
          room: normalizeAssistantLifeRoom(r)
        };
      } catch {}
      this.loaded = true;
      this.emit();
      return this.state;
    })();
    return this.loading;
  }
};
const useAssistantLifeGiftState = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_GIFT_STORE.state);
  React.useEffect(() => {
    const fn = s => setSt(s);
    ASSISTANT_LIFE_GIFT_STORE.listeners.add(fn);
    void ASSISTANT_LIFE_GIFT_STORE.load().then(() => setSt(ASSISTANT_LIFE_GIFT_STORE.state));
    return () => {
      ASSISTANT_LIFE_GIFT_STORE.listeners.delete(fn);
    };
  }, []);
  return st;
};
const assistantLifeGiftToday = () => typeof assistantPeerDayKey === 'function' ? assistantPeerDayKey() : typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey() : '';
const assistantLifeGiftUsedMap = (peerSt, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const day = assistantLifeGiftToday();
  const used = st.day && st.day.day === day ? {
    ...st.day.used
  } : {};
  const g = peerSt && peerSt.gift;
  if (g && g.day === day) {
    if (g.gift && !used.gift) used.gift = g.gift;
    if (g.token && !used.token) used.token = g.token;
  }
  return used;
};
const assistantLifeGiftLeft = (peerSt, st) => {
  const max = typeof ASSISTANT_LIFE_GIFT_DAILY_MAX !== 'undefined' && Number.isFinite(ASSISTANT_LIFE_GIFT_DAILY_MAX) ? ASSISTANT_LIFE_GIFT_DAILY_MAX : 3;
  return Math.max(0, max - Object.keys(assistantLifeGiftUsedMap(peerSt, st)).length);
};
const assistantLifeGiftReason = (kind, peerSt, have = 1, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  if (!assistantLifeGiftKinds().some(g => g.kind === kind)) return 'この道具はまだ贈れません';
  const lifeOn = typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
  const usedOld = typeof assistantPeerItemUsedToday === 'function' && peerSt && (kind === 'gift' || kind === 'token') && assistantPeerItemUsedToday(peerSt, kind);
  if (!lifeOn) return usedOld ? '今日はもう使いました(朝4時に戻ります)' : have <= 0 ? '持っていません(ビートP交換所で手に入ります)' : '';
  const used = assistantLifeGiftUsedMap(peerSt, st);
  const usedSolo = st.solo && st.solo.day === assistantLifeGiftToday() && st.solo.used && st.solo.used[kind];
  if (used[kind] || usedOld || usedSolo) return '今日はもうこの道具を贈りました(朝4時に戻ります)';
  if (assistantLifeGiftLeft(peerSt, st) <= 0) return '今日はもう3回贈りました(朝4時に戻ります)';
  if (have <= 0) return '持っていません(ビートP交換所で手に入ります)';
  return '';
};
const assistantLifeGiftKeyOf = kindOrKey => {
  const g = assistantLifeAnyGiftDef(kindOrKey);
  if (g) return {
    key: g.key,
    furniture: false
  };
  const f = (typeof ASSISTANT_LIFE_FURNITURE !== 'undefined' && Array.isArray(ASSISTANT_LIFE_FURNITURE) ? ASSISTANT_LIFE_FURNITURE : []).find(x => x.key === kindOrKey);
  return f ? {
    key: f.key,
    furniture: true
  } : null;
};
const assistantLifeGiftKnown = (who, kindOrKey, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const k = assistantLifeGiftKeyOf(kindOrKey);
  return !!(k && st.likes.known[who] && st.likes.known[who][k.key]);
};
const assistantLifeGiftShownLike = (who, kindOrKey, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  if (!assistantLifeGiftKnown(who, kindOrKey, st)) return 'unknown';
  const k = assistantLifeGiftKeyOf(kindOrKey);
  return k.furniture ? assistantLifeFurnLike(who, k.key) : assistantLifeGiftLike(who, kindOrKey);
};
const assistantLifeGiftRecord = async (kind, pair) => {
  await ASSISTANT_LIFE_GIFT_STORE.load();
  const g = assistantLifeGiftOf(kind);
  if (!g) return;
  const day = assistantLifeGiftToday();
  const st = ASSISTANT_LIFE_GIFT_STORE.state;
  const pk = typeof assistantPeerPairKey === 'function' ? assistantPeerPairKey(pair[0], pair[1]) : [...pair].sort().join('-');
  const nextDay = {
    day,
    used: {
      ...(st.day.day === day ? st.day.used : {}),
      [kind]: pk
    }
  };
  const known = {
    ...st.likes.known
  };
  for (const id of pair) known[id] = {
    ...(known[id] || {}),
    [g.key]: 'gift'
  };
  const likes = {
    ...st.likes,
    known
  };
  const patch = {
    day: nextDay,
    likes
  };
  if (g.key === 'cheki') patch.cheki = {
    ...st.cheki,
    [pk]: [...(st.cheki[pk] || []), day].slice(-ASSISTANT_LIFE_GIFT_CHEKI_MAX)
  };
  ASSISTANT_LIFE_GIFT_STORE.set(patch);
  try {
    storeSet(ASSISTANT_LIFE_GIFT_DAY_KEY, nextDay, false);
  } catch {}
  try {
    storeSet(ASSISTANT_LIFE_GIFT_LIKES_KEY, likes, false);
  } catch {}
  if (patch.cheki) {
    try {
      storeSet(ASSISTANT_LIFE_GIFT_CHEKI_KEY, patch.cheki, false);
    } catch {}
  }
};
const assistantLifeGiftLine = (who, g, like, rand = Math.random) => {
  const real = typeof ASSISTANT_LIFE_GIFT_LINES !== 'undefined' && ASSISTANT_LIFE_GIFT_LINES[who] && ASSISTANT_LIFE_GIFT_LINES[who][g.key];
  const list = Array.isArray(real) ? real.filter(x => x && x.t) : [];
  const temp = typeof ASSISTANT_LIFE_GIFT_TEMP_LINES !== 'undefined' && ASSISTANT_LIFE_GIFT_TEMP_LINES[who] ? ASSISTANT_LIFE_GIFT_TEMP_LINES[who][like] : null;
  const pick = list.length ? list[Math.floor(rand() * list.length) % list.length] : temp;
  return pick ? {
    who,
    e: pick.e || 'happy',
    t: String(pick.t).split('{item}').join(g.name)
  } : null;
};
const assistantLifeGiftTalk = (kind, pair, rand = Math.random) => {
  const g = assistantLifeGiftOf(kind);
  if (!g || !Array.isArray(pair) || pair.length !== 2) return null;
  const lines = pair.map(id => assistantLifeGiftLine(id, g, assistantLifeGiftLike(id, g.key), rand)).filter(Boolean);
  const pk = typeof assistantPeerPairKey === 'function' ? assistantPeerPairKey(pair[0], pair[1]) : [...pair].sort().join('-');
  return lines.length === 2 ? {
    id: `gift-${g.key}-${pk}`,
    pair: [...pair],
    lv: 1,
    scene: 'any',
    reaction: kind,
    gift: g.key,
    likes: pair.map(id => assistantLifeGiftLike(id, g.key)),
    lines
  } : null;
};
const assistantLifeSoloUsedMap = (st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const day = assistantLifeGiftToday();
  return st.solo && st.solo.day === day ? {
    ...st.solo.used
  } : {};
};
const assistantLifeSoloLeft = (st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const max = typeof ASSISTANT_LIFE_SOLO_DAILY_MAX !== 'undefined' && Number.isFinite(ASSISTANT_LIFE_SOLO_DAILY_MAX) ? ASSISTANT_LIFE_SOLO_DAILY_MAX : 3;
  return Math.max(0, max - Object.keys(assistantLifeSoloUsedMap(st)).length);
};
const assistantLifeSoloReason = (kind, peerSt, have = 1, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  if (!assistantLifeSoloOn() || !assistantLifeSoloKinds().some(g => g.kind === kind)) return 'この道具はまだ贈れません';
  if (assistantLifeSoloUsedMap(st)[kind] || assistantLifeGiftUsedMap(peerSt, st)[kind]) return '今日はもうこの道具を贈りました(朝4時に戻ります)';
  if (assistantLifeSoloLeft(st) <= 0) return '今日はもう1人に3回贈りました(朝4時に戻ります)';
  if (have <= 0) return '持っていません(ビートP交換所で手に入ります)';
  return '';
};
const assistantLifeSoloAmount = (who, kindOrKey) => {
  const g = assistantLifeAnyGiftDef(kindOrKey);
  return g ? Math.round(g.player * assistantLifeGiftMult(assistantLifeGiftLike(who, g.key))) : 0;
};
const assistantLifeSoloLine = (who, g, like, rand = Math.random) => {
  const real = typeof ASSISTANT_LIFE_SOLO_LINES !== 'undefined' && ASSISTANT_LIFE_SOLO_LINES[who] && ASSISTANT_LIFE_SOLO_LINES[who][g.key];
  const list = Array.isArray(real) ? real.filter(x => x && x.t) : [];
  const temp = typeof ASSISTANT_LIFE_SOLO_TEMP_LINES !== 'undefined' && ASSISTANT_LIFE_SOLO_TEMP_LINES[who] ? ASSISTANT_LIFE_SOLO_TEMP_LINES[who][like] : null;
  const pick = list.length ? list[Math.floor(rand() * list.length) % list.length] : temp;
  return pick ? {
    who,
    e: pick.e || 'happy',
    t: String(pick.t).split('{item}').join(g.name)
  } : null;
};
const assistantLifeAddBondWithFx = (who, actionKey, amount) => {
  if (typeof assistantPeerPlayerBondAdder === 'undefined' || !assistantPeerPlayerBondAdder) return;
  const before = assistantLifeBondPointsOf(who);
  try {
    assistantPeerPlayerBondAdder(who, actionKey, amount);
  } catch {
    return;
  }
  const after = assistantLifeBondPointsOf(who);
  if (Number.isFinite(before) && Number.isFinite(after) && after > before && typeof growthFxAssistantBond === 'function') {
    try {
      growthFxAssistantBond(who, before, after);
    } catch {}
  }
};
const assistantLifeSoloGive = async (who, kind, rand = Math.random) => {
  await ASSISTANT_LIFE_GIFT_STORE.load();
  const g = assistantLifeGiftOf(kind);
  if (!g || !who) return null;
  const st = ASSISTANT_LIFE_GIFT_STORE.state;
  const day = assistantLifeGiftToday();
  const solo = {
    day,
    used: {
      ...assistantLifeSoloUsedMap(st),
      [kind]: String(who)
    }
  };
  const known = {
    ...st.likes.known,
    [who]: {
      ...(st.likes.known[who] || {}),
      [g.key]: 'gift'
    }
  };
  const likes = {
    ...st.likes,
    known
  };
  const patch = {
    solo,
    likes
  };
  if (g.key === 'cheki') patch.cheki = {
    ...st.cheki,
    [who]: [...(st.cheki[who] || []), day].slice(-ASSISTANT_LIFE_GIFT_CHEKI_MAX)
  };
  ASSISTANT_LIFE_GIFT_STORE.set(patch);
  try {
    storeSet(ASSISTANT_LIFE_SOLO_GIFT_KEY, solo, false);
  } catch {}
  try {
    storeSet(ASSISTANT_LIFE_GIFT_LIKES_KEY, likes, false);
  } catch {}
  if (patch.cheki) {
    try {
      storeSet(ASSISTANT_LIFE_GIFT_CHEKI_KEY, patch.cheki, false);
    } catch {}
  }
  const like = assistantLifeGiftLike(who, g.key);
  const amount = assistantLifeSoloAmount(who, g.key);
  assistantLifeAddBondWithFx(who, 'lifeGift', amount);
  if (typeof assistantLifeDiaryAdd === 'function') void assistantLifeDiaryAdd(`${typeof assistantLifeName === 'function' ? assistantLifeName(who) : who}に${g.name}を贈った`, [who], {
    kind: 'give'
  });
  const line = assistantLifeSoloLine(who, g, like, rand);
  const call = typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(who) : 'あなた';
  const out = line ? {
    id: `solo-${g.key}-${who}`,
    pair: [who],
    lv: 1,
    scene: 'any',
    reaction: kind,
    gift: g.key,
    solo: true,
    like,
    amount,
    lines: [{
      ...line,
      t: line.t.split('{name}').join(call)
    }]
  } : null;
  return typeof assistantLifeTasteGiftApply === 'function' ? assistantLifeTasteGiftApply(who, g, out) : out;
};
const assistantLifeGiftOnBondLevel = async (who, level, rand = Math.random) => {
  if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled()) return null;
  const t = typeof ASSISTANT_LIFE_GIFT_LIKES !== 'undefined' ? ASSISTANT_LIFE_GIFT_LIKES[who] : null;
  if (!t) return null;
  await ASSISTANT_LIFE_GIFT_STORE.load();
  const st = ASSISTANT_LIFE_GIFT_STORE.state;
  const ft = assistantLifeFurnEnabled() && typeof ASSISTANT_LIFE_FURN_LIKES !== 'undefined' ? ASSISTANT_LIFE_FURN_LIKES[who] : null;
  const so = assistantLifeSoloOn() && typeof ASSISTANT_LIFE_SOLO_LIKES !== 'undefined' ? ASSISTANT_LIFE_SOLO_LIKES[who] : null;
  const left = [...(t.like || []), ...(so && so.like || []), ...(ft && ft.like || [])].filter(k => !(st.likes.known[who] && st.likes.known[who][k]));
  if (!left.length) return null;
  const key = left[Math.floor(rand() * left.length) % left.length];
  const known = {
    ...st.likes.known,
    [who]: {
      ...(st.likes.known[who] || {}),
      [key]: 'told'
    }
  };
  const likes = {
    known,
    told: [...st.likes.told, {
      who,
      key,
      day: assistantLifeGiftToday(),
      lv: Number(level) || null
    }].slice(-8)
  };
  ASSISTANT_LIFE_GIFT_STORE.set({
    likes
  });
  try {
    storeSet(ASSISTANT_LIFE_GIFT_LIKES_KEY, likes, false);
  } catch {}
  const g = assistantLifeGiftOf(key) || assistantLifeFurnOf(key);
  if (g && typeof assistantLifeDiaryAdd === 'function') void assistantLifeDiaryAdd(`${typeof assistantLifeName === 'function' ? assistantLifeName(who) : who}が好きなものを教えてくれた(${g.emoji} ${g.name})`, [who], {
    kind: 'gift'
  });
  return key;
};
const assistantLifeGiftToldSeen = who => {
  const st = ASSISTANT_LIFE_GIFT_STORE.state;
  if (!st.likes.told.some(x => x.who === who)) return;
  const likes = {
    ...st.likes,
    told: st.likes.told.filter(x => x.who !== who)
  };
  ASSISTANT_LIFE_GIFT_STORE.set({
    likes
  });
  try {
    storeSet(ASSISTANT_LIFE_GIFT_LIKES_KEY, likes, false);
  } catch {}
};
const assistantLifeGiftHintLine = (who, key) => {
  const g = assistantLifeGiftOf(key) || assistantLifeFurnOf(key);
  const real = typeof ASSISTANT_LIFE_GIFT_HINT_LINES !== 'undefined' && ASSISTANT_LIFE_GIFT_HINT_LINES[who] && ASSISTANT_LIFE_GIFT_HINT_LINES[who][key];
  const temp = typeof ASSISTANT_LIFE_GIFT_HINT_TEMP !== 'undefined' ? ASSISTANT_LIFE_GIFT_HINT_TEMP[who] : null;
  const pick = real && real.t ? real : temp;
  if (!g || !pick) return null;
  const t = String(pick.t).split('{item}').join(g.name);
  const call = typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(who) : 'あなた';
  return {
    e: pick.e || 'happy',
    t: t.split('{name}').join(call)
  };
};
function AssistantLifeGiftLikesRow({
  id,
  compact = false
}) {
  const st = useAssistantLifeGiftState();
  const [open, setOpen] = React.useState(false);
  if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled()) return null;
  const gifts = [...assistantLifeGiftKinds(), ...(assistantLifeSoloOn() ? assistantLifeSoloDefs() : [])].filter(g => g.key !== 'monplush').map(g => assistantLifeGiftOf(g.kind)).filter(Boolean);
  const known = gifts.filter(g => assistantLifeGiftKnown(id, g.key, st)).length;
  const liked = gifts.filter(g => assistantLifeGiftShownLike(id, g.key, st) === 'like');
  const told = st.likes.told.filter(x => x.who === id).slice(-1)[0] || null;
  const hint = told ? assistantLifeGiftHintLine(id, told.key) : null;
  const cls = {
    like: 'border-pink-300 bg-pink-500/30 text-white',
    mid: 'border-slate-500 bg-slate-700/60 text-slate-100',
    bad: 'border-cyan-300 bg-cyan-700/40 text-white',
    unknown: 'border-white/15 bg-slate-800/70 text-slate-400'
  };
  const showAll = !compact || open;
  return React.createElement("div", {
    className: compact ? 'py-1' : 'py-1.5',
    "data-assistant-life-gift-likes": id
  }, React.createElement("button", {
    type: "button",
    className: "flex w-full items-center gap-1 text-left text-[10.5px] font-black text-slate-300",
    onClick: () => compact && setOpen(v => !v),
    "aria-expanded": showAll
  }, React.createElement("span", {
    className: "shrink-0"
  }, "🎁 贈り物の好み"), compact && React.createElement("span", {
    className: "min-w-0 truncate text-[11px]"
  }, liked.length ? liked.map(g => g.emoji).join('') : ''), React.createElement("span", {
    className: "ml-auto shrink-0 text-[10px] font-bold text-slate-400"
  }, gifts.length, "種類のうち ", known, " 分かった", compact ? showAll ? ' ▲' : ' ▼' : '')), hint && React.createElement("button", {
    type: "button",
    "data-assistant-life-gift-told": told.key,
    onClick: () => assistantLifeGiftToldSeen(id),
    className: "mt-1 block w-full rounded-xl bg-white px-2 py-1 text-left text-[11px] font-black leading-snug text-slate-800"
  }, React.createElement("span", {
    className: `${compact ? 'mr-1 inline' : 'block'} text-[9.5px] text-pink-600`
  }, "💡", compact ? '' : ' 教えてくれた(タップで閉じる)'), hint.t), React.createElement("div", {
    className: `mt-1 flex flex-wrap gap-1 ${showAll ? '' : 'hidden'}`
  }, gifts.map(g => {
    const s = assistantLifeGiftShownLike(id, g.key, st);
    return React.createElement("span", {
      key: g.key,
      "data-assistant-life-gift-like": `${g.key}:${s}`,
      title: `${g.name} ${ASSISTANT_LIFE_GIFT_LABEL[s]}`,
      className: `inline-flex items-center gap-0.5 whitespace-nowrap rounded-lg border px-1 text-[10px] font-black leading-[18px] ${cls[s]}`
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, g.emoji), s === 'like' ? '💗' : s === 'bad' ? '💧' : s === 'unknown' ? '?' : '');
  })));
}
let assistantLifeBondPointsReader = null;
const assistantLifeSetBondPointsReader = fn => {
  assistantLifeBondPointsReader = typeof fn === 'function' ? fn : null;
};
const assistantLifeBondPointsOf = id => {
  try {
    const p = assistantLifeBondPointsReader ? assistantLifeBondPointsReader(id) : null;
    return Number.isFinite(p) ? p : null;
  } catch {
    return null;
  }
};
const ASSISTANT_LIFE_PEER_LV_GAIN = Object.freeze({
  2: '2人のおしゃべりが増える',
  3: '関係図で線が結ばれ、ミニイベントが起きる',
  4: '息の合ったおしゃべりが加わる',
  5: '2人の特別なお話が流れる',
  6: 'ミニイベントが起きやすくなる',
  7: '3人のおしゃべりに出やすくなる',
  8: 'おしゃべりがさらに増える',
  9: 'おしゃべりがさらに増える',
  10: '特別なお話の続きが流れる'
});
const assistantLifeBondLvGain = lv => lv === 3 ? '呼び方が変わり、ごほうびが届く' : lv === 6 ? '呼び方を選べるようになり、ごほうびが届く' : '話し方が近くなり、ごほうびが届く';
const assistantLifeWeightOf = (pts, lo, hi, levels, key) => {
  if (!Number.isFinite(pts) || !Array.isArray(levels) || !levels.length) return null;
  let cur = levels[0];
  for (const s of levels) if (pts >= s[key]) cur = s;
  const next = levels.find(s => s.level === cur.level + 1);
  if (!next) return {
    lv: cur.level,
    max: true
  };
  const span = Math.max(1, next[key] - cur[key]),
    left = Math.max(0, next[key] - pts);
  const pct = v => Math.max(1, Math.round(Math.min(v, span) / span * 100));
  return {
    lv: cur.level,
    next: next.level,
    left,
    now: Math.max(0, Math.min(1, (pts - cur[key]) / span)),
    add: Math.min(lo, left) / span,
    reach: lo >= left,
    maybe: hi >= left && lo < left,
    pct: pct(lo) === pct(hi) ? `${pct(lo)}%` : `${pct(lo)}〜${pct(hi)}%`
  };
};
function AssistantLifeGiftWeight({
  w,
  tone,
  gainText,
  kind
}) {
  if (!w) return null;
  const col = tone === 'peer' ? ['bg-orange-400', 'bg-orange-200'] : ['bg-pink-500', 'bg-pink-200'];
  if (w.max) return React.createElement("p", {
    "data-assistant-life-give-weight": `${kind}:max`,
    className: "mt-0.5 text-[10px] font-bold leading-snug text-slate-300"
  }, "Lv", w.lv, "(1番上の段)");
  return React.createElement("div", {
    "data-assistant-life-give-weight": `${kind}:${w.lv}`,
    className: "mt-0.5"
  }, React.createElement("div", {
    className: "flex h-[6px] overflow-hidden rounded-full bg-slate-950/80",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: col[0],
    style: {
      width: `${w.now * 100}%`
    }
  }), React.createElement("span", {
    className: `${col[1]} animate-pulse`,
    style: {
      width: `${Math.min(1 - w.now, w.add) * 100}%`
    }
  })), React.createElement("p", {
    className: "mt-0.5 text-[11px] font-bold leading-snug text-slate-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, w.reach ? React.createElement("b", {
    className: "text-amber-200"
  }, "この1回で Lv", w.next, " に！") : React.createElement("span", {
    className: "inline-block"
  }, "あと", w.left, "で Lv", w.next, w.maybe ? React.createElement("b", {
    className: "text-amber-200"
  }, "(好きなら この1回で届く)") : ''), gainText ? React.createElement(React.Fragment, null, ' ', React.createElement("span", {
    className: "inline-block text-slate-400"
  }, "→ ", gainText)) : null));
}
let assistantLifeShopOpener = null;
const assistantLifeSetShopOpener = fn => {
  assistantLifeShopOpener = typeof fn === 'function' ? fn : null;
};
const assistantLifeCanOpenShop = () => !!assistantLifeShopOpener;
const assistantLifeOpenShop = (tab = 'item', who = null) => {
  if (!assistantLifeShopOpener) return;
  const back = tab === 'furniture' && who ? {
    tab: 'house',
    room: who,
    furn: true
  } : {
    tab: 'items'
  };
  if (typeof ASSISTANT_LIFE_STORE !== 'undefined') ASSISTANT_LIFE_STORE.set({
    open: false,
    shopBack: back
  });
  assistantLifeShopOpener(tab === 'furniture' ? 'furniture' : 'item');
};
const assistantLifeBackFromShop = () => {
  if (typeof ASSISTANT_LIFE_STORE === 'undefined' || !ASSISTANT_LIFE_STORE.state.shopBack) return false;
  ASSISTANT_LIFE_STORE.set({
    open: true
  });
  return true;
};
function AssistantLifeShopButton({
  tab = 'item',
  who = null,
  label = '🛒 交換所で手に入れる',
  small = false
}) {
  if (!assistantLifeCanOpenShop()) return null;
  return React.createElement("button", {
    type: "button",
    "data-assistant-life-shop": tab,
    onClick: ev => {
      ev.stopPropagation();
      assistantLifeOpenShop(tab, who);
    },
    className: `${small ? 'min-h-[32px] px-2 text-[10.5px]' : 'min-h-[40px] w-full px-3 text-[12px]'} shrink-0 whitespace-nowrap rounded-xl border border-violet-300/70 bg-[#2e1065] font-black text-violet-100 shadow-md active:scale-[.97]`
  }, label);
}
let assistantLifeBuyer = null;
const assistantLifeSetBuyer = fn => {
  assistantLifeBuyer = typeof fn === 'function' ? fn : null;
};
const assistantLifeCanBuy = item => !!(assistantLifeBuyer && item && item.itemId && Number.isFinite(item.cost) && item.cost > 0);
const ASSISTANT_LIFE_BEATP = {
  n: null,
  listeners: new Set(),
  async refresh() {
    try {
      const v = typeof loadRhythmEventPoints === 'function' ? await loadRhythmEventPoints() : null;
      this.n = Number.isFinite(v) ? Math.max(0, Math.floor(v)) : null;
    } catch {
      this.n = null;
    }
    for (const fn of this.listeners) {
      try {
        fn(this.n);
      } catch {}
    }
    return this.n;
  }
};
const useAssistantLifeBeatPoints = () => {
  const [n, setN] = React.useState(ASSISTANT_LIFE_BEATP.n);
  React.useEffect(() => {
    const fn = v => setN(v);
    ASSISTANT_LIFE_BEATP.listeners.add(fn);
    void ASSISTANT_LIFE_BEATP.refresh();
    return () => {
      ASSISTANT_LIFE_BEATP.listeners.delete(fn);
    };
  }, []);
  return n;
};
const assistantLifeBuyOne = async itemId => {
  if (!assistantLifeBuyer) return {
    ok: false,
    reason: 'none'
  };
  let r = null;
  try {
    r = await assistantLifeBuyer(itemId);
  } catch {
    r = null;
  }
  void ASSISTANT_LIFE_BEATP.refresh();
  return r && r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r && r.reason || 'save'
  };
};
const assistantLifeGiftGainsFor = (kind, pair, nameOf, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const g = assistantLifeGiftOf(kind),
    amt = g && assistantLifeGiftAmounts(kind, pair);
  if (!amt) return [];
  const shown = pair.map(id => assistantLifeGiftShownLike(id, g.key, st));
  return [...pair.map((id, i) => ({
    text: `💗 ${nameOf(id)}との仲良し度 ${shown[i] === 'unknown' ? `+${g.player}(好みで変わる)` : `+${amt.player[i]}`}`
  })), {
    text: `🤝 2人の友情Lv ${assistantLifeGiftPeerShown(g, shown)}`,
    cls: 'text-orange-300'
  }];
};
const assistantLifeBuyLabel = item => `🛒 ${item.cost}P で買って贈る`;
function AssistantLifeBuyConfirm({
  item,
  to,
  gains = [],
  check,
  give,
  onClose
}) {
  const points = useAssistantLifeBeatPoints();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  if (!item) return null;
  const known = Number.isFinite(points);
  const short = known ? Math.max(0, item.cost - points) : 0;
  const reason = typeof check === 'function' ? check() : '';
  const go = async () => {
    if (busy) return;
    const r0 = typeof check === 'function' ? check() : '';
    if (r0) {
      setErr(r0);
      return;
    }
    setBusy(true);
    setErr('');
    const r = await assistantLifeBuyOne(item.itemId);
    if (!r.ok) {
      setBusy(false);
      setErr(r.reason === 'points' ? 'ビートPが足りません' : r.reason === 'busy' ? 'ほかの交換を待っています。少ししてからもう1度押してください' : '買えませんでした。ビートPと持ち物はそのままです');
      return;
    }
    try {
      if (typeof give === 'function') await give();
    } finally {
      setBusy(false);
      if (typeof onClose === 'function') onClose();
    }
  };
  return React.createElement("div", {
    "data-assistant-life-buy-confirm": item.itemId,
    className: "absolute inset-0 flex items-center justify-center bg-black/70 px-4",
    style: {
      zIndex: 45
    },
    onClick: ev => {
      ev.stopPropagation();
      if (!busy) onClose();
    }
  }, React.createElement("div", {
    className: "max-h-full w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-violet-300/70 bg-slate-900 p-3",
    onClick: ev => ev.stopPropagation()
  }, React.createElement("p", {
    className: "text-[13px] font-black text-violet-200"
  }, "🛒 買って贈る"), React.createElement("div", {
    className: "mt-1.5 flex items-center gap-2"
  }, React.createElement("span", {
    className: "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/5 text-[30px]",
    "aria-hidden": "true"
  }, item.emoji), React.createElement("p", {
    className: "min-w-0 flex-1 text-[15px] font-black leading-snug text-white",
    "data-assistant-life-buy-name": true
  }, item.name)), React.createElement("p", {
    className: "mt-2 text-[12px] font-black leading-snug text-white",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    },
    "data-assistant-life-buy-text": true
  }, "ビートP ", item.cost, " で買って、", React.createElement("wbr", null), "そのまま ", to, " に贈ります"), React.createElement("p", {
    className: "mt-1.5 rounded-xl bg-slate-800 px-2 py-1 text-[11.5px] font-black text-slate-200",
    "data-assistant-life-buy-points": known ? `${points}-${points - item.cost}` : ''
  }, "所持ビートP ", known ? React.createElement(React.Fragment, null, points.toLocaleString(), " → ", React.createElement("span", {
    className: short > 0 ? 'text-rose-300' : 'text-amber-200'
  }, short > 0 ? '−' : (points - item.cost).toLocaleString())) : '…'), gains.length > 0 && React.createElement("div", {
    className: "mt-1.5 space-y-0.5",
    "data-assistant-life-buy-gains": true
  }, gains.map((x, i) => React.createElement("p", {
    key: i,
    className: `text-[11px] font-black leading-snug ${x.cls || 'text-pink-200'}`
  }, x.text))), short > 0 && React.createElement("p", {
    "data-assistant-life-buy-short": short,
    className: "mt-1.5 rounded-xl bg-rose-500/15 px-2 py-1 text-[11.5px] font-black text-rose-200"
  }, "ビートPが足りません(あと", short.toLocaleString(), "P)"), (err || reason) && React.createElement("p", {
    "data-assistant-life-buy-err": true,
    className: "mt-1.5 rounded-xl bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-300"
  }, err || reason), React.createElement("div", {
    className: "mt-2.5 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-buy-cancel": true,
    disabled: busy,
    onClick: onClose,
    className: "min-h-[44px] flex-1 rounded-xl border border-slate-600 text-[12px] font-black text-slate-300 active:scale-[.98] disabled:opacity-40"
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    "data-assistant-life-buy-go": true,
    disabled: busy || !known || short > 0 || !!reason,
    onClick: go,
    className: "min-h-[44px] flex-[2] rounded-xl border border-violet-300/80 bg-violet-600 text-[13px] font-black text-white active:scale-[.98] disabled:opacity-40"
  }, busy ? '…' : '🛒 買って贈る'))));
}
function AssistantLifeGiftExplain({
  compact = false
}) {
  return React.createElement("div", {
    "data-assistant-life-gift-explain": true,
    className: `rounded-xl bg-slate-950/85 px-2 py-1 leading-snug ${compact ? 'text-[11px]' : 'text-[10.5px]'}`,
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, React.createElement("p", null, React.createElement("b", {
    className: "text-orange-300"
  }, "🤝 友情Lv"), React.createElement("span", {
    className: "text-slate-200"
  }, "=贈った2人の助手どうしの仲。", React.createElement("wbr", null), "上がると2人の掛け合いや特別なお話が増える")), React.createElement("p", null, React.createElement("b", {
    className: "text-pink-200"
  }, "💗 仲良し度"), React.createElement("span", {
    className: "text-slate-200"
  }, "=あなたとその助手の仲。", React.createElement("wbr", null), "上がると呼び方や会話が変わり、ごほうびが届く")));
}
function AssistantLifeGiftRules({
  solo = false
}) {
  const like = assistantLifeGiftMult('like'),
    bad = assistantLifeGiftMult('bad');
  const rows = [['🤝 2人に贈る', '2人の友情Lv と、2人それぞれの仲良し度が上がる'], ...(solo ? [['💗 1人に贈る', 'その助手の仲良し度だけが上がる(量は2人に贈ったときの1人ぶんと同じ)']] : []), ['回数', solo ? '2人に1⁠日3回・1人に1⁠日3回(別々に数える)' : '合わせて1⁠日3回'], ['同じ道具', solo ? '1⁠日1回(2人に贈っても1人に贈っても、その日はおしまい)' : '1⁠日1回'], ['好み', `💗好きな物は ×${like}・💧苦手な物は ×${bad}(それでも必ず上がる)。好みは贈ると分かる`], ['戻る時刻', '回数は朝4時に戻る']];
  return React.createElement("div", {
    "data-assistant-life-gift-rules": true,
    className: "mt-1 rounded-xl bg-slate-950/85 px-2 py-1 text-[11px] leading-snug text-slate-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, rows.map(([k, v]) => React.createElement("p", {
    key: k,
    className: "flex gap-1.5"
  }, React.createElement("b", {
    className: "w-[5.2rem] shrink-0 text-amber-200"
  }, k), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, v))));
}
function AssistantLifeItemRow({
  x,
  solo = false,
  have = 0,
  used = false,
  action = null
}) {
  const g = assistantLifeGiftOf(x.kind);
  if (!g) return null;
  return React.createElement("div", {
    "data-assistant-life-item": x.kind,
    className: `mt-1.5 flex items-center gap-2 rounded-2xl border bg-slate-900/85 px-2 py-1.5 ${solo ? 'border-pink-300/30' : 'border-amber-300/30'}`
  }, React.createElement("span", {
    className: "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-[24px]",
    "aria-hidden": "true"
  }, x.emoji), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[12.5px] font-black leading-snug text-white",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, x.name, " ", React.createElement("span", {
    className: `whitespace-nowrap text-[11px] ${used ? 'text-slate-400' : have > 0 ? 'text-amber-200' : 'text-slate-400'}`
  }, used && have > 0 ? '今日は済み' : `持ち ${have}`)), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug"
  }, !solo && React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap text-orange-300"
  }, "🤝 友情Lv +", g.peer), React.createElement("span", {
    className: "text-slate-300"
  }, "・")), React.createElement("span", {
    className: "whitespace-nowrap text-pink-200",
    "data-assistant-life-item-solo-amt": solo ? '' : undefined
  }, "💗 仲良し度 +", g.player))), action);
}
function AssistantLifeItemsHelp({
  solo = false
}) {
  const [open, setOpen] = React.useState(false);
  return React.createElement("div", {
    className: "mt-1.5",
    "data-assistant-life-items-help": true
  }, React.createElement("p", {
    className: "rounded-xl bg-slate-950/85 px-2 py-1 text-[11px] font-bold leading-snug text-slate-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "数は「ふつう」のときの量。", React.createElement("wbr", null), "💗好きな物は多め・", React.createElement("wbr", null), "💧苦手な物は少なめ(好みは贈ると分かる)。", React.createElement("wbr", null), "道具はビートP交換所で手に入ります"), React.createElement("button", {
    type: "button",
    "data-assistant-life-items-help-toggle": true,
    "aria-expanded": open,
    onClick: () => setOpen(v => !v),
    className: "mt-1.5 flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/20 bg-slate-950/85 px-3 text-left text-[12px] font-black text-slate-100 active:scale-[.98]"
  }, React.createElement("span", null, "？ 友情Lv・仲良し度と、贈るきまり"), React.createElement("span", null, open ? '▲' : '▼')), open && React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AssistantLifeGiftExplain, {
    compact: true
  }), React.createElement(AssistantLifeGiftRules, {
    solo: solo
  })));
}
function AssistantLifeGiftSheet({
  give,
  setGive,
  life,
  peerSt,
  haveOf,
  nameOf,
  onGive
}) {
  const st = useAssistantLifeGiftState();
  const beatP = useAssistantLifeBeatPoints();
  const [buying, setBuying] = React.useState(false);
  const [help, setHelp] = React.useState(false);
  const soloOn = assistantLifeSoloOn();
  const soloWho = soloOn && give.solo ? give.solo : null;
  const gifts = (soloWho ? assistantLifeSoloKinds() : assistantLifeGiftKinds()).map(g => assistantLifeGiftOf(g.kind)).filter(Boolean);
  const info = gifts.find(x => x.kind === give.kind) || gifts[0];
  if (!info) return null;
  const pair = soloWho ? [] : give.pair || [];
  const people = soloWho ? [soloWho] : pair;
  const hint = pair.length === 2 && typeof assistantLifePairHint === 'function' ? assistantLifePairHint(peerSt, life, pair[0], pair[1]) : null;
  const left = hint && hint.next ? hint.next.min - hint.pts : null;
  const have = haveOf(info.kind);
  const reason = soloWho ? assistantLifeSoloReason(info.kind, peerSt, have, st) : assistantLifeGiftReason(info.kind, peerSt, have, st);
  const lifeOn = typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
  const reasonOf = () => {
    const s2 = ASSISTANT_LIFE_GIFT_STORE.state;
    return soloWho ? assistantLifeSoloReason(info.kind, peerSt, 1, s2) : assistantLifeGiftReason(info.kind, peerSt, 1, s2);
  };
  const buyable = lifeOn && have <= 0 && !reasonOf() && assistantLifeCanBuy(info) && (!!soloWho || pair.length === 2);
  const leftToday = lifeOn ? soloWho ? assistantLifeSoloLeft(st) : assistantLifeGiftLeft(peerSt, st) : null;
  const pairs = [];
  for (let i = 0; i < give.ids.length; i++) for (let j = i + 1; j < give.ids.length; j++) pairs.push([give.ids[i], give.ids[j]]);
  const samePair = p => !soloWho && pair.length === 2 && p.every(id => pair.includes(id));
  const toPair = p => setGive({
    ...give,
    pair: p,
    solo: null,
    kind: assistantLifeIsSoloOnly(give.kind) ? (assistantLifeGiftKinds()[0] || {}).kind : give.kind
  });
  const toSolo = id => setGive({
    ...give,
    solo: id
  });
  const amt = pair.length === 2 ? assistantLifeGiftAmounts(info.kind, pair) : null;
  const shown = people.map(id => lifeOn ? assistantLifeGiftShownLike(id, info.key, st) : 'mid');
  const soloRange = [Math.round(info.player * assistantLifeGiftMult('bad')), Math.round(info.player * assistantLifeGiftMult('like'))];
  const tagCls = {
    like: 'bg-pink-600 text-white',
    mid: 'bg-slate-600 text-white',
    bad: 'bg-cyan-700 text-white',
    unknown: 'bg-slate-700 text-slate-200'
  };
  const playerText = i => soloWho ? shown[i] === 'unknown' ? `+${info.player}` : `+${assistantLifeSoloAmount(soloWho, info.key)}` : !amt ? '' : shown[i] === 'unknown' ? `+${info.player}` : `+${amt.player[i]}`;
  const vary = i => lifeOn && shown[i] === 'unknown' ? '(好みで変わる)' : '';
  const peerText = !amt ? '' : lifeOn ? assistantLifeGiftPeerShown(info, shown) : `+${amt.peer}`;
  const bondLv = typeof ASSISTANT_BOND_LEVELS !== 'undefined' ? ASSISTANT_BOND_LEVELS : [];
  const peerLv = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  const playerW = i => {
    if (soloWho) {
      const n = assistantLifeSoloAmount(soloWho, info.key);
      const [lo, hi] = shown[i] === 'unknown' ? soloRange : [n, n];
      return assistantLifeWeightOf(assistantLifeBondPointsOf(soloWho), lo, hi, bondLv, 'need');
    }
    if (!amt) return null;
    const [lo, hi] = shown[i] === 'unknown' ? amt.range.player : [amt.player[i], amt.player[i]];
    return assistantLifeWeightOf(assistantLifeBondPointsOf(pair[i]), lo, hi, bondLv, 'need');
  };
  const peerNums = String(amt && lifeOn ? assistantLifeGiftPeerShown(info, shown, {
    range: true
  }) : peerText).replace(/\+/g, '').split('〜').map(Number).filter(Number.isFinite);
  const peerW = amt && hint && peerNums.length ? assistantLifeWeightOf(hint.pts, peerNums[0], peerNums[peerNums.length - 1], peerLv, 'min') : null;
  const pairLeft = lifeOn ? assistantLifeGiftLeft(peerSt, st) : null;
  const soloLeft = lifeOn && soloOn ? assistantLifeSoloLeft(st) : null;
  const usedToday = lifeOn ? {
    ...assistantLifeGiftUsedMap(peerSt, st),
    ...(soloOn ? assistantLifeSoloUsedMap(st) : {})
  } : {};
  const anyUnknown = lifeOn && shown.includes('unknown');
  const short = buyable && Number.isFinite(beatP) && info.cost > beatP ? info.cost - beatP : 0;
  const leftPill = (on, n, text, attr) => React.createElement("span", _extends({}, attr, {
    className: `shrink-0 whitespace-nowrap rounded-full px-2 text-[11px] font-black leading-[24px] ${on ? n > 0 ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/70' : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-300/60' : 'bg-slate-800 text-slate-400'}`
  }), text, " ", n > 0 ? `あと${n}回` : '今日はおしまい');
  return React.createElement("div", {
    "data-assistant-life-give-sheet": info.kind,
    className: "absolute inset-0 flex items-end justify-center bg-black/70",
    style: {
      zIndex: 30
    },
    onClick: () => setGive(null)
  }, React.createElement("div", {
    className: "max-h-full w-full max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-amber-300/60 bg-slate-900 p-3",
    style: {
      paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))'
    },
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(AssistantLifeFaces, {
    ids: people,
    size: 30
  }), React.createElement("p", {
    className: "min-w-0 flex-1 text-[15px] font-black leading-tight text-white",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    },
    "data-assistant-life-give-title": true
  }, "🎁 ", soloWho ? `${nameOf(soloWho)}に贈る` : pair.length === 2 ? React.createElement(React.Fragment, null, nameOf(pair[0]), "と", React.createElement("wbr", null), nameOf(pair[1]), "に贈る") : '2人に贈る'), lifeOn && React.createElement("button", {
    type: "button",
    "data-assistant-life-give-help": true,
    "aria-expanded": help,
    onClick: () => setHelp(v => !v),
    className: `min-h-[44px] shrink-0 rounded-full border px-3 text-[12px] font-black active:scale-95 ${help ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-white/25 text-slate-200'}`
  }, "？ きまり")), lifeOn && React.createElement("div", {
    className: "mt-1.5 flex flex-wrap items-center gap-1.5",
    "data-assistant-life-give-lefts": true
  }, leftPill(!soloWho, pairLeft, '🤝 2人に', soloWho ? {
    'data-assistant-life-give-left-other': pairLeft
  } : {
    'data-assistant-life-give-left': pairLeft
  }), soloLeft != null && leftPill(!!soloWho, soloLeft, '💗 1人に', soloWho ? {
    'data-assistant-life-give-left': soloLeft
  } : {
    'data-assistant-life-give-left-other': soloLeft
  }), React.createElement("span", {
    className: "text-[11px] font-bold text-slate-400"
  }, "同じ道具は1⁠日1回・朝4時に戻る")), !lifeOn && leftToday != null && React.createElement("span", {
    "data-assistant-life-give-left": leftToday,
    className: "mt-1 inline-block rounded-full bg-slate-800 px-2 text-[11px] font-black leading-[22px] text-amber-200"
  }, "今日あと ", leftToday, "回"), lifeOn && help && React.createElement("div", {
    className: "mt-1.5",
    "data-assistant-life-give-help-body": true
  }, React.createElement(AssistantLifeGiftExplain, {
    compact: true
  }), React.createElement(AssistantLifeGiftRules, {
    solo: soloOn
  })), (pairs.length > 1 || soloOn && give.ids.length >= 1 && (pairs.length || give.ids.length > 1)) && React.createElement("div", {
    className: "mt-2",
    "data-assistant-life-give-who": true
  }, React.createElement("p", {
    className: "text-[11px] font-black text-slate-300"
  }, "だれに贈る？"), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, pairs.map(p => React.createElement("button", {
    key: p.join('-'),
    type: "button",
    "data-assistant-life-give-pair": p.join('-'),
    "aria-pressed": samePair(p),
    onClick: () => toPair(p),
    className: `min-h-[44px] rounded-full border px-3 text-[12px] font-black active:scale-95 ${samePair(p) ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-white/15 text-slate-300'}`
  }, "🤝 ", p.map(nameOf).join('と'), "に")), soloOn && give.ids.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "data-assistant-life-give-solo": id,
    "aria-pressed": soloWho === id,
    onClick: () => toSolo(id),
    className: `min-h-[44px] rounded-full border px-3 text-[12px] font-black active:scale-95 ${soloWho === id ? 'border-pink-300 bg-pink-400/25 text-white' : 'border-white/15 text-slate-300'}`
  }, "💗 ", nameOf(id), "だけに")))), React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-slate-300"
  }, "どれを贈る？"), React.createElement("div", {
    className: "mt-1 grid grid-cols-4 gap-1 min-[380px]:grid-cols-5",
    role: "tablist"
  }, gifts.map(x => {
    const on = x.kind === info.kind;
    const n = haveOf(x.kind);
    const done = !!usedToday[x.kind];
    const ls = people.map(id => lifeOn ? assistantLifeGiftShownLike(id, x.key, st) : 'mid');
    const marks = ls.some(l => l === 'like' || l === 'bad') ? ls.map(l => l === 'like' ? '💗' : l === 'bad' ? '💧' : '・').join('') : '';
    return React.createElement("button", {
      key: x.kind,
      type: "button",
      role: "tab",
      "aria-selected": on,
      "data-assistant-life-give-kind": x.kind,
      "data-assistant-life-give-kind-state": done ? 'done' : n > 0 ? 'have' : 'none',
      onClick: () => setGive({
        ...give,
        kind: x.kind
      }),
      className: `relative min-h-[64px] rounded-xl border px-0.5 pb-0.5 pt-1 text-center active:scale-[.97] ${on ? 'border-amber-300 bg-amber-400/20' : 'border-white/10 bg-slate-800/60'}`
    }, React.createElement("span", {
      className: `block text-[20px] leading-none ${done || n <= 0 ? 'opacity-50' : ''}`,
      "aria-hidden": "true"
    }, x.emoji), React.createElement("span", {
      className: `mt-0.5 block text-[10px] font-black leading-[1.15] ${done || n <= 0 ? 'text-slate-400' : 'text-white'}`,
      style: {
        wordBreak: 'keep-all',
        minHeight: '2.3em'
      },
      "data-assistant-life-give-kind-name": true
    }, assistantLifeGiftWrapName(x).map((w, i) => React.createElement(React.Fragment, {
      key: i
    }, i > 0 && React.createElement("wbr", null), React.createElement("span", {
      className: "whitespace-nowrap"
    }, w)))), React.createElement("span", {
      className: `block whitespace-nowrap text-[10px] font-black leading-tight ${done ? 'text-slate-400' : n > 0 ? 'text-amber-200' : 'text-violet-300'}`
    }, done ? '今日は済み' : n > 0 ? `持ち ${n}` : lifeOn && x.cost != null ? `🛒${x.cost}P` : '持ち 0'), marks && React.createElement("em", {
      className: "absolute right-0.5 top-0.5 rounded-full bg-slate-950/90 px-1 text-[10px] font-black not-italic leading-[14px]"
    }, marks));
  })), React.createElement("div", {
    className: "mt-2 flex items-center gap-2"
  }, React.createElement("span", {
    className: "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/5 text-[28px] [[data-assistant-life-land='1']_&]:hidden",
    "aria-hidden": "true"
  }, info.emoji), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[14px] font-black text-white"
  }, React.createElement("span", {
    "data-assistant-life-give-name": true
  }, info.name), " ", React.createElement("span", {
    className: `whitespace-nowrap text-[11px] ${have > 0 ? 'text-amber-200' : 'text-violet-300'}`,
    "data-assistant-life-give-have": have
  }, have > 0 ? `持っている ${have}個` : '持っていない'), info.cost != null && React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-bold text-slate-400"
  }, " ビートP交換所 ", info.cost, "P")), React.createElement("p", {
    className: "text-[11px] leading-snug text-slate-300 [[data-assistant-life-land='1']_&]:hidden"
  }, soloWho && info.key === 'cheki' ? `その場で写真が出るカメラ。思い出アルバムに${nameOf(soloWho)}ひとりの1枚が増えます` : info.what))), soloWho && info.key === 'monplush' && typeof AssistantLifeTasteGiftPicker === 'function' && React.createElement(AssistantLifeTasteGiftPicker, {
    who: soloWho,
    nameOf: nameOf
  }), React.createElement("div", {
    className: "mt-1.5 space-y-1 text-[12px]"
  }, people.map((id, i) => React.createElement("div", {
    key: id,
    className: "rounded-lg bg-slate-800/80 px-2 py-1",
    "data-assistant-life-give-person": `${id}:${shown[i]}`
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "min-w-0 shrink truncate font-black text-white"
  }, nameOf(id)), lifeOn && React.createElement("span", {
    className: `shrink-0 rounded-full px-1.5 text-[11px] font-black ${tagCls[shown[i]]}`
  }, shown[i] === 'unknown' ? '好み ？' : ASSISTANT_LIFE_GIFT_LABEL[shown[i]]), React.createElement("span", {
    className: "ml-auto whitespace-nowrap font-black text-pink-200"
  }, "💗 あなたとの仲良し度 ", React.createElement("b", {
    className: "text-[14px] text-white"
  }, playerText(i)), vary(i) && React.createElement("span", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, vary(i)))), lifeOn && React.createElement(AssistantLifeGiftWeight, {
    w: playerW(i),
    tone: "player",
    kind: `player-${id}`,
    gainText: (() => {
      const w = playerW(i);
      return w && !w.max ? assistantLifeBondLvGain(w.next) : '';
    })()
  }))), !soloWho && React.createElement("div", {
    className: "rounded-lg bg-slate-800/80 px-2 py-1",
    "data-assistant-life-give-peer": true
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "min-w-0 truncate font-black text-white"
  }, pair.length === 2 ? pair.map(nameOf).join('と') : '2人'), React.createElement("span", {
    className: "ml-auto whitespace-nowrap font-black text-orange-300"
  }, "🤝 2人の友情Lv ", React.createElement("b", {
    className: "text-[14px] text-white"
  }, peerText), anyUnknown && React.createElement("span", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, "(好みで変わる)"), !lifeOn && hint && left != null ? `(あと${left}で Lv${hint.lv + 1})` : '')), lifeOn && React.createElement(AssistantLifeGiftWeight, {
    w: peerW,
    tone: "peer",
    kind: "peer",
    gainText: peerW && !peerW.max ? ASSISTANT_LIFE_PEER_LV_GAIN[peerW.next] || '' : ''
  }))), anyUnknown && React.createElement("p", {
    "data-assistant-life-give-unknown": true,
    className: "mt-1 text-[11px] font-bold leading-snug text-slate-300 [[data-assistant-life-land='1']_&]:hidden"
  }, "「好み ？」の助手は、贈ると好みが分かります(💗好きなら多め・💧苦手なら少なめ)"), soloWho && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold leading-snug text-slate-400 [[data-assistant-life-land='1']_&]:hidden"
  }, "1人に贈ると、上がるのは仲良し度だけです(友情Lv は2人に贈ると上がります)"), !lifeOn && React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-400"
  }, "1⁠日1回(朝4時に戻る)・持っている ", have, "個"), buyable && (short > 0 ? React.createElement("p", {
    "data-assistant-life-give-buy-hint": true,
    "data-assistant-life-give-buy-short": short,
    className: "mt-1.5 rounded-xl bg-rose-500/15 px-2 py-1 text-[11.5px] font-black leading-snug text-rose-200"
  }, "ビートPが足りません(所持 ", beatP.toLocaleString(), "P・あと", short.toLocaleString(), "P)。ビートPはモンヒロビートやバトルカードで貯まります") : React.createElement("p", {
    "data-assistant-life-give-buy-hint": true,
    className: "mt-1.5 rounded-xl bg-violet-500/15 px-2 py-1 text-[11.5px] font-black leading-snug text-violet-100"
  }, "持っていない道具も、ここで買ってそのまま贈れます(所持ビートP ", Number.isFinite(beatP) ? beatP.toLocaleString() : '…', ")")), reason && !buyable && React.createElement("p", {
    "data-assistant-life-give-reason": true,
    className: "mt-1.5 rounded-xl bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-300"
  }, reason), lifeOn && have <= 0 && !buyable && React.createElement("div", {
    className: "mt-1.5"
  }, React.createElement(AssistantLifeShopButton, {
    tab: "item"
  })), React.createElement("div", {
    className: "sticky -mx-3 mt-2 flex gap-2 bg-slate-900 px-3 pb-3 pt-1.5",
    "data-assistant-life-give-actions": true,
    style: {
      bottom: 'calc(-0.75rem - env(safe-area-inset-bottom))',
      marginBottom: 'calc(-0.75rem - env(safe-area-inset-bottom))',
      paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-give-cancel": true,
    "data-mhl-sheet-close": true,
    onClick: () => setGive(null),
    className: "min-h-[44px] flex-1 rounded-xl border border-slate-600 text-[12px] font-black text-slate-300 active:scale-[.98]"
  }, "キャンセル"), buyable ? React.createElement("button", {
    type: "button",
    "data-assistant-life-give-buy": info.kind,
    disabled: short > 0,
    onClick: () => setBuying(true),
    className: "min-h-[44px] flex-[2] rounded-xl border border-violet-300/80 bg-violet-600 text-[14px] font-black text-white active:scale-[.98] disabled:opacity-40"
  }, assistantLifeBuyLabel(info)) : React.createElement("button", {
    type: "button",
    "data-assistant-life-give-go": true,
    disabled: !!reason || !soloWho && pair.length !== 2,
    onClick: () => onGive(),
    className: "min-h-[44px] flex-[2] rounded-xl border border-amber-300/70 bg-amber-400/20 text-[14px] font-black text-amber-100 active:scale-[.98] disabled:opacity-40"
  }, info.emoji, " 贈る"))), buying && React.createElement(AssistantLifeBuyConfirm, {
    item: info,
    to: soloWho ? nameOf(soloWho) : pair.map(nameOf).join('と'),
    onClose: () => setBuying(false),
    gains: [...people.map((id, i) => ({
      text: `💗 ${nameOf(id)}との仲良し度 ${playerText(i)}${vary(i)}`
    })), ...(!soloWho ? [{
      text: `🤝 2人の友情Lv ${peerText}${anyUnknown ? '(好みで変わる)' : ''}`,
      cls: 'text-orange-300'
    }] : [])],
    check: reasonOf,
    give: () => onGive({
      bought: info
    })
  }));
}
function AssistantLifeChekiRow({
  pair
}) {
  const st = useAssistantLifeGiftState();
  if (!Array.isArray(pair) || pair.length !== 2 && pair.length !== 1) return null;
  const pk = pair.length === 1 ? String(pair[0]) : typeof assistantPeerPairKey === 'function' ? assistantPeerPairKey(pair[0], pair[1]) : [...pair].sort().join('-');
  const days = st.cheki && st.cheki[pk] || [];
  if (!days.length) return null;
  const show = days.slice(-6).reverse();
  return React.createElement("div", {
    className: "mt-2",
    "data-assistant-life-cheki": pk
  }, React.createElement("p", {
    className: "text-[11px] font-black text-amber-200"
  }, "📸 チェキ ", days.length, "枚"), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5"
  }, show.map((d, i) => React.createElement("div", {
    key: `${d}-${i}`,
    className: "rounded-md bg-white p-1 pb-0.5 shadow",
    style: {
      transform: `rotate(${i % 2 ? 2 : -2}deg)`
    }
  }, React.createElement("div", {
    className: "flex aspect-square items-center justify-center rounded-sm bg-gradient-to-br from-pink-200 to-sky-200"
  }, React.createElement(AssistantLifeFaces, {
    ids: pair,
    size: 28
  })), React.createElement("p", {
    className: "text-center text-[9px] font-black text-slate-700"
  }, String(d).slice(5).replace('-', '/'))))));
}
const ASSISTANT_LIFE_ROOM_KEY = 'mh_assistant_life_room_v1';
const ASSISTANT_LIFE_FURN_SLOTS = Object.freeze({
  ceil: Object.freeze({
    label: '天井',
    x: 0.36,
    y: 0,
    w: 0.2,
    h: 0.2
  }),
  wall: Object.freeze({
    label: '壁',
    x: 0.02,
    y: 0.28,
    w: 0.2,
    h: 0.26
  }),
  floor: Object.freeze({
    label: '床',
    x: 0.42,
    y: 0.56,
    w: 0.2,
    h: 0.32
  })
});
const assistantLifeFurnEnabled = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeFurniture === true;
const assistantLifeFurnDefs = () => typeof ASSISTANT_LIFE_FURNITURE !== 'undefined' && Array.isArray(ASSISTANT_LIFE_FURNITURE) ? ASSISTANT_LIFE_FURNITURE : [];
const assistantLifeFurnOf = key => {
  const f = assistantLifeFurnDefs().find(x => x.key === key || x.itemId === key);
  if (!f) return null;
  const item = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && Array.isArray(BREEDER_MARKET_ITEMS) ? BREEDER_MARKET_ITEMS : []).find(x => x && x.id === f.itemId) || {};
  const offer = (typeof RHYTHM_EVENT_POINT_SHOP_OFFERS !== 'undefined' ? RHYTHM_EVENT_POINT_SHOP_OFFERS : []).find(x => x.itemId === f.itemId) || {};
  return {
    ...f,
    furniture: true,
    name: item.name || offer.name || '',
    emoji: item.emoji || offer.emoji || '🪑',
    cost: Number.isFinite(offer.cost) ? offer.cost : null
  };
};
const assistantLifeFurnCounts = ownedItems => {
  const o = {};
  for (const f of assistantLifeFurnDefs()) {
    const n = ownedItems && typeof ownedItems === 'object' ? Number(ownedItems[f.itemId]) : 0;
    o[f.key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  return o;
};
const assistantLifeFurnLike = (who, key) => {
  const t = typeof ASSISTANT_LIFE_FURN_LIKES !== 'undefined' ? ASSISTANT_LIFE_FURN_LIKES[who] : null;
  if (!t) return 'mid';
  return (t.like || []).includes(key) ? 'like' : (t.bad || []).includes(key) ? 'bad' : 'mid';
};
const assistantLifeFurnAmount = (who, key) => {
  const raw = Math.round((typeof ASSISTANT_LIFE_FURN_PLAYER !== 'undefined' ? ASSISTANT_LIFE_FURN_PLAYER : 27) * assistantLifeGiftMult(assistantLifeFurnLike(who, key)));
  const act = typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS ? ASSISTANT_BOND_ACTIONS.lifeFurn : null;
  const cap = act && Number.isFinite(act.amount) ? act.amount : 40;
  return Math.max(0, Math.min(cap, raw));
};
const normalizeAssistantLifeRoomOne = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const keys = new Set(assistantLifeFurnDefs().map(f => f.key));
  const slotOf = k => (assistantLifeFurnDefs().find(f => f.key === k) || {}).slot;
  const put = {
    ceil: null,
    wall: null,
    floor: null
  };
  if (r.put && typeof r.put === 'object') for (const s of Object.keys(put)) {
    const k = r.put[s];
    if (typeof k === 'string' && keys.has(k) && slotOf(k) === s) put[s] = k;
  }
  const got = {};
  if (r.got && typeof r.got === 'object' && !Array.isArray(r.got)) for (const [k, d] of Object.entries(r.got)) if (keys.has(k) && typeof d === 'string') got[k] = d;
  const placed = new Set(Object.values(put).filter(Boolean));
  const kept = [...new Set((Array.isArray(r.kept) ? r.kept : []).filter(k => typeof k === 'string' && keys.has(k) && !placed.has(k)))];
  return {
    put,
    kept,
    got
  };
};
const normalizeAssistantLifeRoom = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const o = {};
  for (const [who, v] of Object.entries(r)) if (/^[a-z]+$/.test(who)) o[who] = normalizeAssistantLifeRoomOne(v);
  return o;
};
const assistantLifeRoomOf = (who, st = ASSISTANT_LIFE_GIFT_STORE.state) => normalizeAssistantLifeRoomOne((st.room || {})[who]);
const assistantLifeFurnGiveState = (roomSt, who, key, day) => {
  const f = assistantLifeFurnDefs().find(x => x.key === key);
  const cur = normalizeAssistantLifeRoomOne((roomSt || {})[who]);
  if (!f || cur.got[key]) return null;
  const put = {
      ...cur.put
    },
    kept = [...cur.kept];
  const placed = !put[f.slot];
  if (placed) put[f.slot] = key;else kept.push(key);
  return {
    room: {
      ...(roomSt || {}),
      [who]: {
        put,
        kept,
        got: {
          ...cur.got,
          [key]: day
        }
      }
    },
    placed
  };
};
const assistantLifeFurnMoveState = (roomSt, who, key, toPut) => {
  const f = assistantLifeFurnDefs().find(x => x.key === key);
  const cur = normalizeAssistantLifeRoomOne((roomSt || {})[who]);
  if (!f || !cur.got[key]) return null;
  const put = {
    ...cur.put
  };
  let kept = cur.kept.filter(k => k !== key);
  if (toPut) {
    if (put[f.slot] && put[f.slot] !== key) kept.push(put[f.slot]);
    put[f.slot] = key;
  } else {
    if (put[f.slot] === key) put[f.slot] = null;
    kept.push(key);
  }
  return {
    ...(roomSt || {}),
    [who]: {
      put,
      kept: [...new Set(kept)],
      got: cur.got
    }
  };
};
const assistantLifeRoomSave = room => {
  ASSISTANT_LIFE_GIFT_STORE.set({
    room
  });
  try {
    storeSet(ASSISTANT_LIFE_ROOM_KEY, room, false);
  } catch {}
};
const assistantLifeFurnTalk = (who, key, rand = Math.random) => {
  const f = assistantLifeFurnOf(key);
  if (!f) return null;
  const like = assistantLifeFurnLike(who, key);
  const real = typeof ASSISTANT_LIFE_FURN_LINES !== 'undefined' && ASSISTANT_LIFE_FURN_LINES[who] && ASSISTANT_LIFE_FURN_LINES[who][key];
  const list = Array.isArray(real) ? real.filter(x => x && Array.isArray(x.lines) && x.lines.length) : [];
  const pick = list.length ? list[Math.floor(rand() * list.length) % list.length].lines : null;
  const temp = typeof ASSISTANT_LIFE_GIFT_TEMP_LINES !== 'undefined' && ASSISTANT_LIFE_GIFT_TEMP_LINES[who] ? ASSISTANT_LIFE_GIFT_TEMP_LINES[who][like] : null;
  const lines = (pick || (temp ? [{
    e: temp.e,
    t: String(temp.t).split('{item}').join(f.name).replace(/\{c\}[、とに]?/g, '')
  }] : [])).map(x => ({
    who,
    e: x.e || 'happy',
    t: x.t
  }));
  return lines.length ? {
    id: `furn-${key}-${who}`,
    pair: [who],
    lv: 1,
    scene: 'any',
    furniture: key,
    like,
    lines
  } : null;
};
const assistantLifeFurnGive = async (who, key) => {
  if (!assistantLifeFurnEnabled()) return null;
  await ASSISTANT_LIFE_GIFT_STORE.load();
  const st = ASSISTANT_LIFE_GIFT_STORE.state;
  const r = assistantLifeFurnGiveState(st.room, who, key, assistantLifeGiftToday());
  if (!r) return null;
  assistantLifeRoomSave(r.room);
  if (typeof missionNotify === 'function') missionNotify('assistantTouch');
  const known = {
    ...st.likes.known,
    [who]: {
      ...(st.likes.known[who] || {}),
      [key]: 'gift'
    }
  };
  const likes = {
    ...st.likes,
    known
  };
  ASSISTANT_LIFE_GIFT_STORE.set({
    likes
  });
  try {
    storeSet(ASSISTANT_LIFE_GIFT_LIKES_KEY, likes, false);
  } catch {}
  const amount = assistantLifeFurnAmount(who, key);
  assistantLifeAddBondWithFx(who, 'lifeFurn', amount);
  const f = assistantLifeFurnOf(key);
  if (typeof assistantLifeDiaryAdd === 'function') void assistantLifeDiaryAdd(`${typeof assistantLifeName === 'function' ? assistantLifeName(who) : who}の部屋に${f.name}を贈った`, [who], {
    kind: 'give'
  });
  const talk = assistantLifeFurnTalk(who, key);
  const layoutOn = typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled();
  if (layoutOn && typeof assistantLifeLayoutOnGive === 'function') assistantLifeLayoutOnGive(who, key);
  return talk ? {
    ...talk,
    amount,
    placed: layoutOn ? true : r.placed
  } : null;
};
const assistantLifeFurnMove = async (who, key, toPut) => {
  await ASSISTANT_LIFE_GIFT_STORE.load();
  const next = assistantLifeFurnMoveState(ASSISTANT_LIFE_GIFT_STORE.state.room, who, key, toPut);
  if (next) assistantLifeRoomSave(next);
  return !!next;
};
const ASSISTANT_LIFE_FURN_SHORT = Object.freeze({
  sofa: 'ソファ',
  bear: 'くま',
  plant: '植物',
  record: 'レコード',
  nyacushion: 'クッション',
  starpic: '星空の絵',
  trophy: 'トロフィー',
  bookshelf: '本棚',
  heartmirror: '鏡',
  lantern: 'ランタン',
  mirrorball: 'ミラーボール',
  windbell: '風鈴',
  clock: '振り子時計',
  map: '地図',
  guitar: 'ギター',
  tv: 'テレビ',
  windowflower: '窓辺の花',
  fishbowl: '金魚鉢',
  pendant: 'ライト',
  garland: 'ガーランド'
});
const assistantLifeFurnPlaced = (who, st = ASSISTANT_LIFE_GIFT_STORE.state) => typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled() && typeof assistantLifeLayoutOf === 'function' && ASSISTANT_LIFE_LAYOUT_STORE.loaded ? assistantLifeLayoutOf(who, undefined, st).map(it => it.k) : Object.values(assistantLifeRoomOf(who, st).put).filter(Boolean);
const assistantLifeBubSplit = text => {
  const t = String(text || '');
  if (t.length <= 8) return [t];
  let best = -1;
  for (let i = 2; i < t.length - 1; i++) if ('でをにのがと、'.includes(t[i - 1]) && (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
  const at = best > 0 ? best : Math.ceil(t.length / 2);
  return [t.slice(0, at), t.slice(at)];
};
const assistantLifeFurnUseBub = (who, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  if (!assistantLifeFurnEnabled()) return null;
  const lines = typeof ASSISTANT_LIFE_FURNUSE_LINES !== 'undefined' ? ASSISTANT_LIFE_FURNUSE_LINES[who] : null;
  if (!lines) return null;
  const key = assistantLifeFurnPlaced(who, st).find(k => lines[k] && assistantLifeFurnLike(who, k) === 'like');
  if (!key) return null;
  const f = assistantLifeFurnOf(key);
  const [a, b] = assistantLifeBubSplit(lines[key]);
  return {
    key,
    bub: [`${f ? f.emoji : ''} ${a}`, ...(b ? [b] : [])]
  };
};
const assistantLifeFurnVisitOf = (host, ids, st = ASSISTANT_LIFE_GIFT_STORE.state) => {
  if (!assistantLifeFurnEnabled() || !Array.isArray(ids) || ids.length < 2) return null;
  const all = typeof ASSISTANT_LIFE_VISITFURN_LINES !== 'undefined' && Array.isArray(ASSISTANT_LIFE_VISITFURN_LINES) ? ASSISTANT_LIFE_VISITFURN_LINES : [];
  const placed = assistantLifeFurnPlaced(host, st);
  const v = all.find(x => x.host === host && x.guest !== host && ids.includes(x.guest) && placed.includes(x.item));
  return v ? assistantLifeFurnVisitTalk(v) : null;
};
const assistantLifeFurnVisitTalk = v => ({
  id: `visitfurn-${v.guest}-${v.host}-${v.item}`,
  pair: [v.guest, v.host],
  lv: 1,
  scene: 'any',
  furnVisit: v.item,
  lines: v.lines.map(x => ({
    who: x.who,
    e: x.e || 'happy',
    t: x.t
  }))
});
const assistantLifeFurnVisitBub = talk => {
  const k = talk && talk.furnVisit,
    f = k && assistantLifeFurnOf(k);
  return f ? [`${f.emoji} ${ASSISTANT_LIFE_FURN_SHORT[k] || f.name}の話を`, 'してる'] : null;
};
const assistantLifeFurnAlbumTalks = () => assistantLifeFurnEnabled() && typeof ASSISTANT_LIFE_VISITFURN_LINES !== 'undefined' && Array.isArray(ASSISTANT_LIFE_VISITFURN_LINES) ? ASSISTANT_LIFE_VISITFURN_LINES.map(assistantLifeFurnVisitTalk) : [];
function AssistantLifeRoomFurn(props) {
  if ((!props.put || Array.isArray(props.layoutItems)) && typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled() && typeof AssistantLifeRoomLayoutMini === 'function') return React.createElement(AssistantLifeRoomLayoutMini, {
    id: props.id,
    w: props.w,
    h: props.h,
    given: Array.isArray(props.layoutItems) ? props.layoutItems : null
  });
  const {
    layoutItems,
    ...rest
  } = props;
  return React.createElement(AssistantLifeRoomFurnSlots, rest);
}
function AssistantLifeRoomFurnSlots({
  id,
  w,
  h,
  faces = 0,
  baseCount = 2,
  put = null
}) {
  const st = useAssistantLifeGiftState();
  const marker = React.useRef(null);
  const [moved, setMoved] = React.useState({});
  const on = assistantLifeFurnEnabled();
  const room = put ? {
    put: {
      ceil: put.ceil || null,
      wall: put.wall || null,
      floor: put.floor || null
    }
  } : assistantLifeRoomOf(id, st);
  const size = Math.round(Math.max(16, Math.min(26, h * 0.26, w * 0.17)));
  const faceSize = Math.round(Math.min(40, h * 0.44));
  const faceLeft = faces > 0 ? w * 0.9 - faceSize - (faces - 1) * (faceSize - 10) : w * 0.9;
  const baseRight = 5 + baseCount * 21 + 2;
  const g = Math.round(size * 1.25);
  const wide = faceLeft - baseRight >= g + 4;
  const pos = slot => {
    if (wide) {
      if (slot === 'ceil') return {
        left: Math.round(w * 0.3),
        top: 3
      };
      if (slot === 'wall') return {
        left: Math.round(w * 0.52),
        top: Math.round(h * 0.1)
      };
      return {
        left: Math.round((baseRight + faceLeft) / 2 - g / 2),
        top: Math.round(h - 13 - g)
      };
    }
    if (slot === 'wall') return {
      left: 6,
      top: Math.max(24, Math.round(h - 38 - g))
    };
    if (slot === 'ceil') return {
      left: Math.round(w * 0.31),
      top: 3
    };
    return {
      left: Math.round(w * 0.31) + g + 2,
      top: Math.round(h * 0.13)
    };
  };
  const measure = React.useRef(null);
  measure.current = () => {
    if (!on) return;
    const roomEl = marker.current && marker.current.parentElement;
    if (!roomEl) return;
    const rr = roomEl.getBoundingClientRect();
    if (!rr.width) return;
    const rel = el => {
      const r = el.getBoundingClientRect();
      return {
        l: r.left - rr.left,
        t: r.top - rr.top,
        r: r.right - rr.left,
        b: r.bottom - rr.top
      };
    };
    const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const pick = sel => [...roomEl.querySelectorAll(sel)].filter(el => el.getClientRects().length).map(rel);
    const must = pick('.pl, .lv, .pp > span, .fu, [data-assistant-life-room-bub]'),
      soft = pick('.tag');
    const next = {},
      taken = [];
    for (const el of roomEl.querySelectorAll('[data-assistant-life-room-furn]')) {
      const slot = el.dataset.assistantLifeRoomFurn.split(':')[1];
      const base = pos(slot);
      const cs = moved[slot] && moved[slot].scale || 1;
      const er = el.getBoundingClientRect(),
        gr = (el.lastElementChild || el).getBoundingClientRect();
      const dx0 = (gr.left - er.left) / cs,
        dy0 = (gr.top - er.top) / cs,
        gw0 = Math.max(g, gr.width / cs),
        gh0 = Math.max(g, gr.height / cs);
      let best = null,
        scale = 1,
        bestBox = null;
      for (const sc of [1, 0.8, 0.65]) {
        const dx = dx0 * sc,
          dy = dy0 * sc,
          gw = gw0 * sc + 2,
          gh = gh0 * sc + 2;
        const box = q => ({
          l: q.left + dx - 1,
          t: q.top + dy - 1,
          r: q.left + dx + gw,
          b: q.top + dy + gh
        });
        const freeOf = blocks => q => {
          const bx = box(q);
          return bx.l >= 1 && bx.t >= 1 && bx.r <= w - 1 && bx.b <= h - 8 && !blocks.some(b => hit(bx, b)) && !taken.some(b => hit(bx, b));
        };
        const strict = freeOf([...must, ...soft]),
          loose = freeOf(must);
        let found = strict(base) ? base : null;
        if (!found) {
          const step = Math.max(2, Math.round(g * sc / 4)),
            cands = [];
          for (let y = 1; y <= h; y += step) for (let x = 1; x <= w; x += step) cands.push({
            left: x,
            top: y
          });
          cands.sort((a, b) => Math.hypot(a.left - base.left, a.top - base.top) - Math.hypot(b.left - base.left, b.top - base.top));
          found = cands.find(strict) || (loose(base) ? base : cands.find(loose)) || null;
        }
        if (found) {
          best = found;
          scale = sc;
          bestBox = box(found);
          break;
        }
        if (sc === 0.65 && !soft.length) {
          best = base;
          scale = 0;
          bestBox = {
            l: 0,
            t: 0,
            r: 0,
            b: 0
          };
          break;
        }
        if (sc === 0.65) {
          const only = freeOf([]);
          const cands = [];
          for (let y = 1; y <= h; y += 2) for (let x = 1; x <= w; x += 2) cands.push({
            left: x,
            top: y
          });
          cands.sort((a, b) => Math.hypot(a.left - base.left, a.top - base.top) - Math.hypot(b.left - base.left, b.top - base.top));
          best = cands.find(only) || base;
          scale = sc;
          bestBox = box(best);
        }
      }
      taken.push(bestBox);
      if (best !== base || scale !== 1) next[slot] = {
        left: Math.round(best.left),
        top: Math.round(best.top),
        scale
      };
    }
    setMoved(prev => JSON.stringify(next) === JSON.stringify(prev) ? prev : next);
  };
  React.useLayoutEffect(() => {
    if (measure.current) measure.current();
  });
  React.useEffect(() => {
    if (!on) return undefined;
    const run = () => {
      if (measure.current) measure.current();
    };
    let t = 0,
      left = 0;
    const settle = () => {
      left = 6;
      if (!t) t = setInterval(() => {
        run();
        if (--left <= 0) {
          clearInterval(t);
          t = 0;
        }
      }, 700);
    };
    settle();
    const roomEl = marker.current && marker.current.parentElement;
    let raf = 0;
    const soon = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(run);
      settle();
    };
    const notPet = m => {
      const el = m.target && (m.target.nodeType === 1 ? m.target : m.target.parentElement);
      return !(el && el.closest && el.closest('.mhm-pet'));
    };
    const mo = roomEl && typeof MutationObserver !== 'undefined' ? new MutationObserver(list => {
      if (list.some(notPet)) soon();
    }) : null;
    if (mo) mo.observe(roomEl, {
      childList: true,
      subtree: true,
      characterData: true
    });
    const ro = roomEl && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(soon) : null;
    if (ro) {
      ro.observe(roomEl);
      for (const el of roomEl.querySelectorAll('[data-assistant-life-room-bub]')) ro.observe(el);
    }
    const fonts = typeof document !== 'undefined' && document.fonts && document.fonts.addEventListener ? document.fonts : null;
    if (fonts) fonts.addEventListener('loadingdone', soon);
    window.addEventListener('resize', soon);
    return () => {
      if (t) clearInterval(t);
      cancelAnimationFrame(raf);
      if (mo) mo.disconnect();
      if (ro) ro.disconnect();
      if (fonts) fonts.removeEventListener('loadingdone', soon);
      window.removeEventListener('resize', soon);
    };
  }, [on]);
  if (!on) return null;
  return React.createElement(React.Fragment, null, React.createElement("span", {
    ref: marker,
    hidden: true
  }), Object.entries(room.put).filter(([, k]) => k).map(([slot, k]) => {
    const f = assistantLifeFurnOf(k);
    if (!f || !ASSISTANT_LIFE_FURN_SLOTS[slot]) return null;
    const p = moved[slot] || pos(slot);
    const sc = moved[slot] && Number.isFinite(moved[slot].scale) ? moved[slot].scale : 1;
    const sz = Math.max(1, Math.round(size * (sc || 1)));
    return React.createElement("span", {
      key: slot,
      "data-assistant-life-room-furn": `${id}:${slot}:${k}`,
      "data-assistant-life-room-furn-moved": moved[slot] ? '1' : '0',
      "data-assistant-life-room-furn-hidden": sc === 0 ? '1' : '0',
      "aria-hidden": "true",
      style: {
        display: sc === 0 ? 'none' : undefined,
        position: 'absolute',
        left: p.left,
        top: p.top,
        width: sz,
        height: sz,
        zIndex: 2,
        fontSize: sz,
        lineHeight: 1,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 2px 2px #0006)'
      }
    }, slot === 'ceil' && p.top <= 6 && React.createElement("span", {
      style: {
        position: 'absolute',
        bottom: '100%',
        left: '50%',
        width: 1,
        height: Math.round(sz * 0.3),
        background: '#7c5a3a'
      }
    }), React.createElement("span", null, f.emoji));
  }));
}
function AssistantLifeFurnSheet({
  id,
  furnItems,
  onGiveFurn,
  onClose,
  onTalk,
  land = false,
  onLayout = null
}) {
  const st = useAssistantLifeGiftState();
  const laySt = typeof useAssistantLifeLayoutState === 'function' ? useAssistantLifeLayoutState() : null;
  const layoutOn = !!laySt && typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled();
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [buyKey, setBuyKey] = React.useState(null);
  const who = typeof assistantById === 'function' ? assistantById(id) : null;
  if (!assistantLifeFurnEnabled() || !who) return null;
  const room = assistantLifeRoomOf(id, st);
  const all = assistantLifeFurnDefs().map(f => assistantLifeFurnOf(f.key)).filter(Boolean);
  const mine = all.filter(f => room.got[f.key]);
  const layKeys = layoutOn ? new Set(assistantLifeLayoutOf(id, laySt, st).map(it => it.k)) : null;
  const isPut = f => layoutOn ? layKeys.has(f.key) : room.put[f.slot] === f.key;
  const movePut = (f, toPut) => layoutOn ? assistantLifeLayoutPut(id, f.key, toPut) : assistantLifeFurnMove(id, f.key, toPut);
  const canGive = all.filter(f => !room.got[f.key] && (Number(furnItems && furnItems[f.key]) || 0) > 0);
  const toBuy = all.filter(f => !room.got[f.key] && !((Number(furnItems && furnItems[f.key]) || 0) > 0) && assistantLifeCanBuy(f));
  const furnGainText = k => {
    const s = shown(k);
    if (s !== 'unknown') return `+${assistantLifeFurnAmount(id, k)}`;
    const base = typeof ASSISTANT_LIFE_FURN_PLAYER !== 'undefined' ? ASSISTANT_LIFE_FURN_PLAYER : 27;
    return `+${base}(好みで変わる)`;
  };
  const shown = k => assistantLifeGiftShownLike(id, k, st);
  const give = async (k, bought = false) => {
    if (busy) return;
    setBusy(true);
    const talk = typeof onGiveFurn === 'function' ? await onGiveFurn(id, k) : null;
    setBusy(false);
    const f = assistantLifeFurnOf(k);
    if (!talk) {
      setMsg(`いまは贈れません(持っている数を見てください)${bought && f ? `。買った${f.name}は持ち物に残っています` : ''}`);
      return;
    }
    const likeText = talk.like === 'like' ? '💗 好きな家具！' : talk.like === 'bad' ? '💧 ちょっと苦手…' : '';
    const text = `${who.name}に${f.emoji} ${f.name}を贈った。💗 仲良し度 +${talk.amount}${likeText ? ` ・ ${likeText}` : ''}${talk.placed ? '' : `(${ASSISTANT_LIFE_FURN_SLOTS[f.slot].label}はふさがっているので押し入れへ)`}`;
    setMsg(text);
    if (typeof onTalk === 'function') onTalk(talk, text);
  };
  const tagCls = {
    like: 'bg-pink-600 text-white',
    mid: 'bg-slate-600 text-white',
    bad: 'bg-cyan-700 text-white',
    unknown: 'bg-slate-700 text-slate-200'
  };
  const row = (f, act, gain = false) => {
    const s = shown(f.key);
    return React.createElement("div", {
      key: f.key,
      className: "flex items-center gap-2 rounded-xl bg-slate-800/80 px-2 py-1",
      "data-assistant-life-furn-row": f.key
    }, React.createElement("span", {
      className: "text-[24px] leading-none",
      "aria-hidden": "true"
    }, f.emoji), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("p", {
      className: "text-[12.5px] font-black leading-snug text-white",
      style: {
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere'
      }
    }, f.name), React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-slate-300"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, ASSISTANT_LIFE_FURN_SLOTS[f.slot].label, "に置く"), gain && React.createElement(React.Fragment, null, "・", React.createElement("span", {
      className: "whitespace-nowrap text-pink-200"
    }, "💗 ", furnGainText(f.key))), " ", React.createElement("span", {
      className: `whitespace-nowrap rounded-full px-1.5 text-[10.5px] font-black ${tagCls[s]}`
    }, s === 'unknown' ? '好み ？' : ASSISTANT_LIFE_GIFT_LABEL[s]))), act);
  };
  const btn = (label, onClick, cls, data) => React.createElement("button", _extends({
    type: "button"
  }, data, {
    disabled: busy,
    onClick: onClick,
    className: `min-h-[44px] min-w-[56px] shrink-0 rounded-xl border px-2 text-[11.5px] font-black active:scale-95 disabled:opacity-40 ${cls}`
  }), label);
  return React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 32
    },
    "data-assistant-life-furn-sheet": id
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/60",
    onClick: onClose
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '46%',
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px',
      borderTop: 0,
      borderLeft: '2px solid #fbbf24',
      paddingTop: 10
    } : {
      borderTopColor: '#fbbf24'
    }
  }, React.createElement("p", {
    className: "mhl-en"
  }, "FURNITURE · ", String(id).toUpperCase()), React.createElement("p", {
    className: "text-[18px] font-black text-white"
  }, "🪑 ", who.name, "の部屋の家具"), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "家具を贈ると、", React.createElement("wbr", null), "その家具の初めての1回だけ ", React.createElement("b", {
    className: "text-pink-200"
  }, "💗 仲良し度"), "が上がります", React.createElement("wbr", null), "(好きな家具は多め)。", React.createElement("wbr", null), layoutOn ? React.createElement(React.Fragment, null, "贈った家具は、", React.createElement("wbr", null), "部屋の好きな所に置けます。", React.createElement("wbr", null), "「模様替え」で指でつまんで動かせます") : React.createElement(React.Fragment, null, "置けるのは 天井・壁・床に1つずつ。", React.createElement("wbr", null), "ほかは押し入れにしまえます")), React.createElement("p", {
    "data-assistant-life-furn-rule": true,
    className: "mt-1 flex flex-wrap gap-1 text-[11px] font-black"
  }, React.createElement("span", {
    className: "whitespace-nowrap rounded-full bg-amber-400/20 px-2 leading-[22px] text-amber-100"
  }, "🪑 家具は1⁠日に何個でも贈れる"), React.createElement("span", {
    className: "whitespace-nowrap rounded-full bg-slate-800 px-2 leading-[22px] text-slate-200"
  }, "同じ家具は1人に1つ")), layoutOn && onLayout && React.createElement("button", {
    type: "button",
    "data-assistant-life-furn-layout": true,
    onClick: onLayout,
    className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-[13px] font-black text-white shadow active:scale-[.98]"
  }, "🛠 模様替え(指でつまんで動かす・", who.name, "におまかせ)"), msg && React.createElement("p", {
    "data-assistant-life-furn-msg": true,
    className: "mt-1.5 rounded-xl bg-amber-300/15 px-2 py-1 text-[11px] font-black leading-snug text-amber-100"
  }, msg), React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-amber-200"
  }, "🎁 贈れる家具"), React.createElement("div", {
    className: "mt-1 space-y-1"
  }, canGive.length ? canGive.map(f => row(f, React.createElement(React.Fragment, null, React.createElement("span", {
    className: "shrink-0 whitespace-nowrap text-[11px] font-bold text-amber-200"
  }, "持ち ", furnItems[f.key]), btn('贈る', () => give(f.key), 'border-amber-300/70 bg-amber-400/20 text-amber-100', {
    'data-assistant-life-furn-give': f.key
  })), true)) : React.createElement("p", {
    className: "rounded-xl bg-slate-800/80 px-2 py-1 text-[11px] font-bold text-slate-300"
  }, toBuy.length ? '持っている家具はありません。下の「まだ持っていない家具」から、買ってそのまま贈れます' : '贈れる家具がありません。モンヒロビートの「ビートP交換所」の「家具」で手に入ります')), toBuy.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-violet-200"
  }, "🛒 まだ持っていない家具 ", React.createElement("span", {
    className: "text-slate-300"
  }, "(買ってそのまま贈れます)")), React.createElement("div", {
    className: "mt-1 space-y-1",
    "data-assistant-life-furn-tobuy": true
  }, toBuy.map(f => row(f, btn(React.createElement(React.Fragment, null, "🛒 ", f.cost, "P", React.createElement("br", null), "で買って贈る"), () => setBuyKey(f.key), 'border-violet-300/80 bg-violet-600 leading-tight text-white', {
    'data-assistant-life-furn-buy': f.key,
    'aria-label': `${f.name}を${f.cost}Pで買って贈る`
  }), true)))), React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AssistantLifeShopButton, {
    tab: "furniture",
    who: id,
    label: "🛒 交換所の家具の棚へ"
  })), React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-amber-200"
  }, "🏠 部屋に置いてある家具 ", React.createElement("span", {
    className: "text-slate-300"
  }, "(", mine.length, "/", all.length, "持っている)")), React.createElement("div", {
    className: "mt-1 space-y-1",
    "data-assistant-life-furn-placed": true
  }, mine.filter(isPut).length ? mine.filter(isPut).map(f => row(f, btn('しまう', () => movePut(f, false), 'border-slate-500 text-slate-200', {
    'data-assistant-life-furn-keep': f.key
  }))) : React.createElement("p", {
    className: "rounded-xl bg-slate-800/80 px-2 py-1 text-[11px] font-bold text-slate-300"
  }, "まだありません")), mine.some(f => !isPut(f)) && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-amber-200"
  }, "📦 押し入れ"), React.createElement("div", {
    className: "mt-1 space-y-1",
    "data-assistant-life-furn-kept": true
  }, mine.filter(f => !isPut(f)).map(f => row(f, btn(!layoutOn && room.put[f.slot] ? '入れかえる' : '置く', () => movePut(f, true), 'border-pink-300/70 bg-pink-400/15 text-pink-100', {
    'data-assistant-life-furn-put': f.key
  }))))), React.createElement("button", {
    type: "button",
    "data-assistant-life-furn-close": true,
    "data-mhl-sheet-close": true,
    onClick: onClose,
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-slate-600 text-[12px] font-black text-slate-300 active:scale-[.98]"
  }, "閉じる")), buyKey && (() => {
    const f = assistantLifeFurnOf(buyKey);
    return f ? React.createElement(AssistantLifeBuyConfirm, {
      item: f,
      to: who.name,
      onClose: () => setBuyKey(null),
      gains: [{
        text: `💗 ${who.name}との仲良し度 ${furnGainText(f.key)}(1つの家具は1回)`
      }],
      check: () => assistantLifeRoomOf(id).got[f.key] ? 'この家具はもう贈りました' : '',
      give: () => give(f.key, true)
    }) : null;
  })());
}
const ASSISTANT_LIFE_LAYOUT_KEY = 'mh_assistant_life_room_layout_v1';
const ASSISTANT_LIFE_LAYOUT_MIGRATED_KEY = 'mh_assistant_life_room_layout_migrated_v1';
const ASSISTANT_LIFE_LAYOUT_FLOOR = 0.56;
const ASSISTANT_LIFE_LAYOUT_MAX = 40;
const ASSISTANT_LIFE_LAYOUT_S = Object.freeze([0.5, 2.4]);
const assistantLifeLayoutColorFilter = it => `${it.h ? `hue-rotate(${it.h}deg) ` : ''}${it.g !== 1 ? `saturate(${it.g}) ` : ''}${it.l !== 1 ? `brightness(${it.l}) ` : ''}`;
const ASSISTANT_LIFE_LAYOUT_HUE_BAR = 'linear-gradient(90deg,#f87171,#facc15,#4ade80,#22d3ee,#60a5fa,#c084fc,#f472b6,#f87171)';
const ASSISTANT_LIFE_LAYOUT_SLOT_POS = Object.freeze({
  ceil: Object.freeze({
    x: 0.47,
    y: 0.05
  }),
  wall: Object.freeze({
    x: 0.13,
    y: 0.2
  }),
  floor: Object.freeze({
    x: 0.13,
    y: 0.5
  })
});
const assistantLifeRoomEditEnabled = () => typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeRoomEdit === true;
const assistantLifeLayoutClamp = (v, lo, hi, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
};
const normalizeAssistantLifeLayoutItem = (raw, keys) => {
  if (!raw || typeof raw !== 'object' || typeof raw.k !== 'string' || !keys.has(raw.k)) return null;
  return {
    k: raw.k,
    x: assistantLifeLayoutClamp(raw.x, 0, 1, 0.5),
    y: assistantLifeLayoutClamp(raw.y, 0, 1, 0.3),
    s: assistantLifeLayoutClamp(raw.s, ASSISTANT_LIFE_LAYOUT_S[0], ASSISTANT_LIFE_LAYOUT_S[1], 1),
    r: Math.round(assistantLifeLayoutClamp(raw.r, -180, 180, 0)),
    f: raw.f === true,
    h: Math.round(assistantLifeLayoutClamp(raw.h, 0, 359, 0)),
    l: Math.round(assistantLifeLayoutClamp(raw.l, 0.5, 1.5, 1) * 100) / 100,
    g: Math.round(assistantLifeLayoutClamp(raw.g, 0, 2, 1) * 100) / 100,
    a: raw.a === true,
    z: Math.round(assistantLifeLayoutClamp(raw.z, -9999, 9999, 0))
  };
};
const normalizeAssistantLifeLayoutOne = raw => {
  const keys = new Set((typeof assistantLifeFurnDefs === 'function' ? assistantLifeFurnDefs() : []).map(f => f.key));
  const seen = new Set(),
    items = [];
  for (const it of raw && typeof raw === 'object' && Array.isArray(raw.items) ? raw.items : []) {
    const n = normalizeAssistantLifeLayoutItem(it, keys);
    if (!n || seen.has(n.k) || items.length >= ASSISTANT_LIFE_LAYOUT_MAX) continue;
    seen.add(n.k);
    items.push(n);
  }
  return {
    items
  };
};
const normalizeAssistantLifeLayout = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const o = {};
  for (const [who, v] of Object.entries(r)) if (/^[a-z]+$/.test(who)) o[who] = normalizeAssistantLifeLayoutOne(v);
  return o;
};
const assistantLifeLayoutFromRoom = (room, layout) => {
  const out = {
    ...(layout || {})
  };
  for (const [who, v] of Object.entries(room || {})) {
    if (out[who] && Array.isArray(out[who].items) && out[who].items.length) continue;
    const items = [];
    for (const slot of ['ceil', 'wall', 'floor']) {
      const k = v && v.put ? v.put[slot] : null;
      const p = ASSISTANT_LIFE_LAYOUT_SLOT_POS[slot];
      if (typeof k === 'string' && k) items.push({
        k,
        x: p.x,
        y: p.y,
        s: 1,
        r: 0,
        f: false,
        h: 0,
        l: 1,
        g: 1,
        a: false,
        z: items.length
      });
    }
    if (items.length) out[who] = {
      items
    };
  }
  return out;
};
const ASSISTANT_LIFE_LAYOUT_STORE = {
  state: {
    layout: {}
  },
  loaded: false,
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {}
    }
  },
  set(layout) {
    this.state = {
      layout
    };
    this.emit();
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    if (!assistantLifeRoomEditEnabled()) return Promise.resolve(this.state);
    if (!this.loading) this.loading = (async () => {
      try {
        const [raw, migrated, gift] = await Promise.all([storeGet(ASSISTANT_LIFE_LAYOUT_KEY, null, false), storeGet(ASSISTANT_LIFE_LAYOUT_MIGRATED_KEY, null, false), ASSISTANT_LIFE_GIFT_STORE.load()]);
        let layout = normalizeAssistantLifeLayout(raw);
        if (migrated !== true && migrated !== 1) {
          layout = normalizeAssistantLifeLayout(assistantLifeLayoutFromRoom(gift && gift.room || {}, layout));
          try {
            await storeSet(ASSISTANT_LIFE_LAYOUT_KEY, layout, false);
            await storeSet(ASSISTANT_LIFE_LAYOUT_MIGRATED_KEY, true, false);
          } catch {}
        }
        this.state = {
          layout
        };
        this.loaded = true;
      } catch {
        this.loading = null;
      }
      this.emit();
      return this.state;
    })();
    return this.loading;
  }
};
const useAssistantLifeLayoutState = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_LAYOUT_STORE.state);
  React.useEffect(() => {
    const fn = s => setSt(s);
    ASSISTANT_LIFE_LAYOUT_STORE.listeners.add(fn);
    void ASSISTANT_LIFE_LAYOUT_STORE.load().then(() => setSt(ASSISTANT_LIFE_LAYOUT_STORE.state));
    return () => {
      ASSISTANT_LIFE_LAYOUT_STORE.listeners.delete(fn);
    };
  }, []);
  return st;
};
const assistantLifeLayoutOf = (who, st = ASSISTANT_LIFE_LAYOUT_STORE.state, giftSt = ASSISTANT_LIFE_GIFT_STORE.state) => {
  const got = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(who, giftSt).got : {};
  return normalizeAssistantLifeLayoutOne((st.layout || {})[who]).items.filter(it => got[it.k]).sort((a, b) => a.z - b.z);
};
const assistantLifeLayoutSave = (who, items) => {
  if (!assistantLifeRoomEditEnabled() || !ASSISTANT_LIFE_LAYOUT_STORE.loaded) return;
  const layout = {
    ...ASSISTANT_LIFE_LAYOUT_STORE.state.layout,
    [who]: normalizeAssistantLifeLayoutOne({
      items
    })
  };
  ASSISTANT_LIFE_LAYOUT_STORE.set(layout);
  try {
    storeSet(ASSISTANT_LIFE_LAYOUT_KEY, layout, false);
  } catch {}
};
const assistantLifeLayoutNewItem = (key, items) => {
  const f = typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(key) : null;
  const p = ASSISTANT_LIFE_LAYOUT_SLOT_POS[f && f.slot || 'floor'] || ASSISTANT_LIFE_LAYOUT_SLOT_POS.floor;
  let x = p.x,
    n = 0;
  while (n < 10 && items.some(it => Math.abs(it.x - x) < 0.06 && Math.abs(it.y - p.y) < 0.06)) {
    x = Math.min(0.94, x + 0.13);
    n++;
  }
  return {
    k: key,
    x,
    y: p.y,
    s: 1,
    r: 0,
    f: false,
    h: 0,
    l: 1,
    g: 1,
    a: false,
    z: items.reduce((m, it) => Math.max(m, it.z), 0) + 1
  };
};
const assistantLifeLayoutPut = async (who, key, toPut) => {
  await ASSISTANT_LIFE_LAYOUT_STORE.load();
  const cur = assistantLifeLayoutOf(who);
  if (toPut) {
    if (!cur.some(it => it.k === key)) assistantLifeLayoutSave(who, [...cur, assistantLifeLayoutNewItem(key, cur)]);
  } else assistantLifeLayoutSave(who, cur.filter(it => it.k !== key));
};
const assistantLifeLayoutOnGive = (who, key) => {
  if (assistantLifeRoomEditEnabled()) void assistantLifeLayoutPut(who, key, true);
};
const assistantLifeLayoutPack = who => {
  if (!assistantLifeRoomEditEnabled() || !ASSISTANT_LIFE_LAYOUT_STORE.loaded) return null;
  const items = assistantLifeLayoutOf(who);
  return items.length ? items.map(it => [it.k, Math.round(it.x * 1000), Math.round(it.y * 1000), Math.round(it.s * 100), it.r, it.f ? 1 : 0, it.h, Math.round(it.l * 100), Math.round(it.g * 100), it.a ? 1 : 0, it.z]) : null;
};
const assistantLifeLayoutUnpack = raw => {
  if (!Array.isArray(raw)) return null;
  const items = raw.filter(Array.isArray).map(a => ({
    k: a[0],
    x: Number(a[1]) / 1000,
    y: Number(a[2]) / 1000,
    s: Number(a[3]) / 100,
    r: a[4],
    f: a[5] === 1,
    h: a[6],
    l: Number(a[7]) / 100,
    g: Number(a[8]) / 100,
    a: a[9] === 1,
    z: a[10]
  }));
  return normalizeAssistantLifeLayoutOne({
    items
  }).items.sort((p, q) => p.z - q.z);
};
const ASSISTANT_LIFE_LAYOUT_HABITS = Object.freeze({
  mua: Object.freeze({
    hero: 'bear',
    pull: 0.22,
    low: 0,
    tilt: 0,
    big: 1.15,
    line: 'できたー♪ くまさんは真ん中がいいのっ✨'
  }),
  kiki: Object.freeze({
    hero: 'bookshelf',
    pull: 0,
    low: 0,
    tilt: 0,
    big: 1.05,
    line: '本は手の届く所、植物は窓のそば。きっちり並べたよ'
  }),
  momosuke: Object.freeze({
    hero: 'record',
    pull: 0.12,
    low: 0,
    tilt: 10,
    big: 1.25,
    line: 'にぎやかにしてみた！ ここで歌ったら最高ぢゃない？'
  }),
  dra: Object.freeze({
    hero: 'sofa',
    pull: 0.05,
    low: 0.1,
    tilt: 6,
    big: 1.2,
    line: 'ぜんぶ低い所に寄せた…ごろごろできる…'
  }),
  atsu: Object.freeze({
    hero: 'trophy',
    pull: 0,
    low: 0,
    tilt: 0,
    big: 1.2,
    line: 'トロフィーはいちばん目立つとこ！ いい部屋になったっしょ笑'
  }),
  kyuko: Object.freeze({
    hero: 'starpic',
    pull: -0.04,
    low: 0,
    tilt: 0,
    big: 1.05,
    line: 'ほい、できたよぉ。すっきりさせてみた笑'
  }),
  sorashido: Object.freeze({
    hero: 'lantern',
    pull: 0.08,
    low: -0.03,
    tilt: 0,
    big: 1.2,
    line: '星の物は上に集めました。角度も計算済みです笑'
  }),
  erubin: Object.freeze({
    hero: 'plant',
    pull: -0.06,
    low: 0,
    tilt: 0,
    big: 1.1,
    line: '窓のそばに緑を置いたよ。落ち着く部屋になったと思う'
  })
});
const ASSISTANT_LIFE_LAYOUT_SEATS = Object.freeze({
  ceil: [[0.47, 0.05], [0.17, 0.04], [0.76, 0.03], [0.32, 0.03], [0.62, 0.04]],
  wall: [[0.13, 0.24], [0.34, 0.2], [0.12, 0.41], [0.9, 0.43], [0.53, 0.19], [0.25, 0.33]],
  floor: [[0.13, 0.57], [0.87, 0.57], [0.08, 0.72], [0.92, 0.72], [0.33, 0.6], [0.67, 0.6], [0.24, 0.72], [0.76, 0.72], [0.5, 0.58]]
});
const assistantLifeLayoutOmakase = (who, owned, rand = Math.random) => {
  const h = ASSISTANT_LIFE_LAYOUT_HABITS[who] || ASSISTANT_LIFE_LAYOUT_HABITS.mua;
  const like = k => typeof assistantLifeFurnLike === 'function' ? assistantLifeFurnLike(who, k) : 'mid';
  const rank = k => k === h.hero ? 0 : like(k) === 'like' ? 1 : 2;
  const keys = [...new Set(owned)].filter(k => like(k) !== 'bad').sort((a, b) => rank(a) - rank(b));
  const used = {
      ceil: 0,
      wall: 0,
      floor: 0
    },
    items = [];
  for (const k of keys) {
    const f = typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(k) : null;
    const slot = f && ASSISTANT_LIFE_LAYOUT_SEATS[f.slot] ? f.slot : 'floor';
    const seat = ASSISTANT_LIFE_LAYOUT_SEATS[slot][used[slot]++];
    if (!seat) continue;
    const i = items.length;
    const x = seat[0] + (0.5 - seat[0]) * h.pull,
      y = seat[1] + (slot === 'ceil' ? 0 : h.low);
    items.push({
      k,
      x: Math.max(0.06, Math.min(0.94, x)),
      y: Math.max(0.03, Math.min(0.72, y)),
      s: k === h.hero ? h.big + 0.15 : like(k) === 'like' ? h.big : 0.95,
      r: h.tilt && slot !== 'ceil' ? i % 2 ? -h.tilt : h.tilt : 0,
      f: seat[0] > 0.5,
      h: 0,
      l: 1,
      g: 1,
      a: slot === 'floor',
      z: i
    });
  }
  const L = typeof ASSISTANT_LIFE_LAYOUT_LINES !== 'undefined' && ASSISTANT_LIFE_LAYOUT_LINES[who] || {};
  const pool = k => Array.isArray(L[k]) ? L[k].filter(t => typeof t === 'string' && t) : [];
  const hasHero = items.some(it => it.k === h.hero);
  const list = items.length <= 2 && pool('few').length ? pool('few') : hasHero && pool('hero').length && (rand() < 0.5 || !pool('done').length) ? pool('hero') : pool('done');
  const line = list.length ? list[Math.floor(rand() * list.length) % list.length] : h.line;
  return {
    items,
    line,
    kept: [...new Set(owned)].filter(k => !items.some(it => it.k === k))
  };
};
const assistantLifeLayoutPx = (it, g) => ({
  left: it.x * g.W,
  top: it.y <= ASSISTANT_LIFE_LAYOUT_FLOOR ? g.top + it.y / ASSISTANT_LIFE_LAYOUT_FLOOR * (g.floorY - g.top) : g.floorY + (it.y - ASSISTANT_LIFE_LAYOUT_FLOOR) / (1 - ASSISTANT_LIFE_LAYOUT_FLOOR) * (g.bottom - g.floorY)
});
const assistantLifeLayoutFromPx = (left, top, g) => ({
  x: Math.max(0.02, Math.min(0.98, left / g.W)),
  y: Math.max(0.01, Math.min(0.99, top <= g.floorY ? (top - g.top) / Math.max(1, g.floorY - g.top) * ASSISTANT_LIFE_LAYOUT_FLOOR : ASSISTANT_LIFE_LAYOUT_FLOOR + (top - g.floorY) / Math.max(1, g.bottom - g.floorY) * (1 - ASSISTANT_LIFE_LAYOUT_FLOOR)))
});
const assistantLifeLayoutBase = g => Math.round(Math.max(34, Math.min(56, g.W * 0.12)));
const assistantLifeLayoutStyle = (it, g) => {
  const p = assistantLifeLayoutPx(it, g);
  return {
    position: 'absolute',
    left: p.left,
    top: p.top,
    fontSize: Math.round(assistantLifeLayoutBase(g) * it.s),
    lineHeight: 1,
    transform: `translate(-50%,-50%) rotate(${it.r}deg) scaleX(${it.f ? -1 : 1})`,
    filter: `${assistantLifeLayoutColorFilter(it)}drop-shadow(0 5px 4px #0005)`
  };
};
function AssistantLifeRoomLayoutLayer({
  who,
  items = null,
  geom,
  front = false,
  onTip = null
}) {
  const st = useAssistantLifeLayoutState();
  const giftSt = useAssistantLifeGiftState();
  return React.useMemo(() => {
    const list = (items || assistantLifeLayoutOf(who, st, giftSt)).filter(it => !!it.a === front);
    return React.createElement(React.Fragment, null, list.map(it => {
      const f = assistantLifeFurnOf(it.k);
      if (!f) return null;
      return React.createElement("button", {
        key: it.k,
        type: "button",
        "data-assistant-life-roomview-furn": it.k,
        "data-assistant-life-layout-item": `${it.k}:${front ? 'front' : 'back'}`,
        "aria-label": f.name,
        onClick: () => {
          if (onTip) onTip(`${f.emoji} ${f.name}`);
        },
        style: assistantLifeLayoutStyle(it, geom)
      }, f.emoji);
    }));
  }, [who, st, giftSt, items, front, onTip, geom.W, geom.top, geom.floorY, geom.bottom]);
}
function AssistantLifeRoomLayoutHandles({
  items,
  geom,
  sel,
  onSelect,
  onMove,
  onDrop,
  onScale = null
}) {
  const drag = React.useRef(null);
  const live = React.useRef(null);
  live.current = {
    items,
    sel,
    onScale,
    onDrop
  };
  const touches = React.useRef(new Map());
  React.useEffect(() => {
    const pts = touches.current;
    let pinch = null;
    const dist = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const inRoom = e => !!(e.target && e.target.closest && e.target.closest('[data-assistant-life-roomview]'));
    const down = e => {
      if (e.pointerType === 'mouse' || !inRoom(e)) return;
      pts.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });
      const c = live.current;
      const it = c.items.find(x => x.k === c.sel);
      if (pts.size === 2 && it && c.onScale) {
        pinch = {
          k: it.k,
          s0: it.s,
          d0: Math.max(10, dist())
        };
        drag.current = null;
      }
    };
    const move = e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });
      if (pinch && pts.size === 2) {
        const c = live.current;
        const s = Math.max(ASSISTANT_LIFE_LAYOUT_S[0], Math.min(ASSISTANT_LIFE_LAYOUT_S[1], Math.round(pinch.s0 * (dist() / pinch.d0) * 100) / 100));
        if (c.onScale) c.onScale(pinch.k, s);
      }
    };
    const up = e => {
      if (!pts.delete(e.pointerId)) return;
      if (pinch) {
        const k = pinch.k;
        pinch = null;
        const c = live.current;
        if (c.onDrop) c.onDrop(k);
      }
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
    };
  }, []);
  const down = (e, it) => {
    e.preventDefault();
    e.stopPropagation();
    if (touches.current.size >= 2 || drag.current && drag.current.id !== e.pointerId) return;
    onSelect(it.k);
    const p = assistantLifeLayoutPx(it, geom);
    drag.current = {
      k: it.k,
      id: e.pointerId,
      dx: p.left - e.clientX,
      dy: p.top - e.clientY,
      moved: false
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };
  const move = e => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.moved = true;
    const q = assistantLifeLayoutFromPx(e.clientX + d.dx, e.clientY + d.dy, geom);
    onMove(d.k, q.x, q.y);
  };
  const up = e => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved && onDrop) onDrop(d.k);
  };
  return React.createElement(React.Fragment, null, items.map(it => {
    const f = assistantLifeFurnOf(it.k);
    if (!f) return null;
    const p = assistantLifeLayoutPx(it, geom);
    const size = Math.max(44, Math.round(assistantLifeLayoutBase(geom) * it.s * 1.15));
    return React.createElement("button", {
      key: it.k,
      type: "button",
      "data-assistant-life-layout-handle": it.k,
      "aria-label": `${f.name}を動かす`,
      "aria-pressed": sel === it.k,
      onPointerDown: e => down(e, it),
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: up,
      style: {
        position: 'absolute',
        left: p.left,
        top: p.top,
        width: size,
        height: size,
        transform: 'translate(-50%,-50%)',
        zIndex: 20 + (sel === it.k ? 1 : 0),
        touchAction: 'none',
        cursor: 'grab',
        borderRadius: 12,
        border: sel === it.k ? '2.5px dashed #f472b6' : '1.5px dashed #ffffff90',
        background: sel === it.k ? '#ffffff38' : 'transparent'
      }
    });
  }));
}
function AssistantLifeRoomLayoutMini({
  id,
  w,
  h,
  given = null
}) {
  const st = useAssistantLifeLayoutState();
  const giftSt = useAssistantLifeGiftState();
  return React.useMemo(() => {
    const items = Array.isArray(given) ? given : assistantLifeLayoutOf(id, st, giftSt);
    const g = {
      W: w,
      top: 2,
      floorY: Math.round(h * 0.62),
      bottom: h - 4
    };
    const base = Math.max(11, Math.min(20, h * 0.2, w * 0.13));
    return React.createElement(React.Fragment, null, items.map(it => {
      const f = assistantLifeFurnOf(it.k);
      if (!f) return null;
      const p = assistantLifeLayoutPx(it, g);
      return React.createElement("span", {
        key: it.k,
        "aria-hidden": "true",
        "data-assistant-life-room-furn": `${id}:layout:${it.k}`,
        style: {
          position: 'absolute',
          left: p.left,
          top: p.top,
          zIndex: 0,
          pointerEvents: 'none',
          lineHeight: 1,
          fontSize: Math.round(base * Math.min(1.6, it.s)),
          transform: `translate(-50%,-50%) rotate(${it.r}deg) scaleX(${it.f ? -1 : 1})`,
          filter: assistantLifeLayoutColorFilter(it).trim() || undefined
        }
      }, f.emoji);
    }));
  }, [id, st, giftSt, given, w, h]);
}
function AssistantLifeRoomEditor({
  id,
  land = false,
  room = {},
  onClose
}) {
  const st = useAssistantLifeLayoutState();
  const giftSt = useAssistantLifeGiftState();
  const who = assistantById(id);
  const saved = assistantLifeLayoutOf(id, st, giftSt);
  const [items, setItems] = React.useState(null);
  const draft = React.useRef(null);
  const first = React.useRef(null);
  const [sel, setSel] = React.useState(null);
  const [colorOpen, setColorOpen] = React.useState(false);
  const [line, setLine] = React.useState('');
  const loaded = ASSISTANT_LIFE_LAYOUT_STORE.loaded;
  React.useEffect(() => {
    if (loaded && first.current === null) first.current = saved;
  }, [loaded]);
  React.useEffect(() => {
    if (!line) return undefined;
    const t = setTimeout(() => setLine(''), 5000);
    return () => clearTimeout(t);
  }, [line]);
  if (!who || !assistantLifeRoomEditEnabled()) return null;
  const cur = items || saved;
  const got = Object.keys(assistantLifeRoomOf(id, giftSt).got || {});
  const kept = got.filter(k => !cur.some(it => it.k === k));
  const commit = next => {
    draft.current = null;
    setItems(null);
    assistantLifeLayoutSave(id, next);
  };
  const live = fn => {
    const next = (draft.current || cur).map(fn);
    draft.current = next;
    setItems(next);
  };
  const settle = () => {
    if (draft.current) commit(draft.current);
  };
  const patch = (k, p) => commit(cur.map(it => it.k === k ? {
    ...it,
    ...p
  } : it));
  const selIt = cur.find(it => it.k === sel) || null;
  const zs = cur.map(it => it.z);
  const tool = (key, label, fn, dis = false, aria = null) => React.createElement("button", {
    key: key,
    type: "button",
    "data-assistant-life-layout-tool": key,
    "aria-label": aria || undefined,
    disabled: dis,
    onClick: fn,
    className: "min-h-[40px] min-w-[44px] shrink-0 rounded-lg border border-slate-500 bg-slate-800 px-2 text-[12px] font-black text-white active:scale-95 disabled:opacity-35"
  }, label);
  const chip = (k, placed) => {
    const f = assistantLifeFurnOf(k);
    if (!f) return null;
    return React.createElement("button", {
      key: k,
      type: "button",
      "data-assistant-life-layout-chip": `${k}:${placed ? 'put' : 'kept'}`,
      "aria-label": placed ? `${f.name}を選ぶ` : `${f.name}を部屋に置く`,
      "aria-pressed": sel === k,
      onClick: () => {
        if (placed) {
          setSel(sel === k ? null : k);
        } else {
          const it = {
            ...assistantLifeLayoutNewItem(k, cur),
            x: 0.5,
            y: 0.3,
            a: true
          };
          commit([...cur, it]);
          setSel(k);
        }
        setColorOpen(false);
      },
      className: `relative h-[44px] w-[44px] shrink-0 rounded-xl border-2 text-[22px] leading-none active:scale-95 ${sel === k ? 'border-pink-400 bg-pink-500/30' : placed ? 'border-slate-500 bg-slate-800' : 'border-dashed border-amber-300/80 bg-slate-900'}`
    }, React.createElement("span", {
      style: {
        opacity: placed ? 1 : 0.55
      }
    }, f.emoji), !placed && React.createElement("span", {
      className: "absolute -right-1 -top-1 rounded-full bg-amber-400 px-1 text-[10px] font-black leading-[14px] text-slate-900"
    }, "＋"));
  };
  const omakase = () => {
    const r = assistantLifeLayoutOmakase(id, got);
    commit(r.items);
    setSel(null);
    setColorOpen(false);
    setLine(r.line);
  };
  const panel = React.createElement("div", {
    className: "flex flex-col gap-1.5 bg-slate-950 px-3 pt-2",
    style: {
      paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
      ...(land ? {
        width: '44%',
        height: '100%',
        overflowY: 'auto',
        paddingTop: 8
      } : {})
    },
    "data-assistant-life-layout-panel": true
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("p", {
    className: "min-w-0 flex-1 truncate text-[12px] font-black text-white"
  }, selIt ? `${assistantLifeFurnOf(selIt.k).emoji} ${assistantLifeFurnOf(selIt.k).name}` : '家具を指でつまんで動かす'), React.createElement("span", {
    className: "shrink-0 text-[10.5px] font-bold text-slate-300",
    "data-assistant-life-layout-count": true
  }, "置いてある ", cur.length, " / ", got.length)), colorOpen && selIt ? React.createElement("div", {
    className: "flex flex-col gap-2 py-1",
    "data-assistant-life-layout-colors": true
  }, React.createElement("style", null, `.mhl-layout-range{-webkit-appearance:none;appearance:none;height:16px;border-radius:999px;border:1.5px solid #ffffff55;outline-offset:3px}
.mhl-layout-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;border:3px solid #f472b6;box-shadow:0 1px 4px #000a}
.mhl-layout-range::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fff;border:3px solid #f472b6;box-shadow:0 1px 4px #000a}`), [['h', '色あい', 0, 359, 1, ASSISTANT_LIFE_LAYOUT_HUE_BAR], ['l', '明るさ', 0.5, 1.5, 0.01, 'linear-gradient(90deg,#1f2937,#9ca3af,#ffffff)'], ['g', 'あざやかさ', 0, 2, 0.01, 'linear-gradient(90deg,#9ca3af,#f472b6,#e11d48)']].map(([key, label, lo, hi, step, bar]) => React.createElement("label", {
    key: key,
    className: "flex items-center gap-2 text-[11px] font-black text-slate-200"
  }, React.createElement("span", {
    className: "w-[64px] shrink-0"
  }, label), React.createElement("input", {
    type: "range",
    "data-assistant-life-layout-color": key,
    "aria-label": label,
    min: lo,
    max: hi,
    step: step,
    value: selIt[key],
    onChange: e => {
      const v = Number(e.target.value);
      live(it => it.k === sel ? {
        ...it,
        [key]: v
      } : it);
    },
    onPointerUp: settle,
    onKeyUp: settle,
    onBlur: settle,
    className: "mhl-layout-range min-w-0 flex-1",
    style: {
      background: bar,
      touchAction: 'none'
    }
  }))), React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, tool('colorreset', 'もとの色', () => patch(sel, {
    h: 0,
    l: 1,
    g: 1
  }), selIt.h === 0 && selIt.l === 1 && selIt.g === 1), tool('colorclose', '← 道具へ戻る', () => setColorOpen(false)))) : React.createElement("div", {
    className: "flex flex-wrap items-center gap-1.5 pb-0.5",
    "data-assistant-life-layout-tools": true
  }, tool('small', '小', () => patch(sel, {
    s: Math.max(ASSISTANT_LIFE_LAYOUT_S[0], Math.round((selIt.s - 0.15) * 100) / 100)
  }), !selIt || selIt.s <= ASSISTANT_LIFE_LAYOUT_S[0], '小さくする'), tool('big', '大', () => patch(sel, {
    s: Math.min(ASSISTANT_LIFE_LAYOUT_S[1], Math.round((selIt.s + 0.15) * 100) / 100)
  }), !selIt || selIt.s >= ASSISTANT_LIFE_LAYOUT_S[1], '大きくする'), tool('flip', '↔', () => patch(sel, {
    f: !selIt.f
  }), !selIt, '左右を返す'), tool('rotl', '↺', () => patch(sel, {
    r: (selIt.r - 15 + 540) % 360 - 180
  }), !selIt, '左へ回す'), tool('rotr', '↻', () => patch(sel, {
    r: (selIt.r + 15 + 540) % 360 - 180
  }), !selIt, '右へ回す'), tool('color', '🎨 色', () => setColorOpen(true), !selIt), tool('front', '前へ', () => patch(sel, {
    z: Math.max(...zs) + 1
  }), !selIt), tool('back', '後ろへ', () => patch(sel, {
    z: Math.min(...zs) - 1
  }), !selIt), tool('layer', selIt && selIt.a ? '助手の後ろへ' : '助手の前へ', () => patch(sel, {
    a: !selIt.a
  }), !selIt), tool('keep', 'しまう', () => {
    commit(cur.filter(it => it.k !== sel));
    setSel(null);
  }, !selIt)), React.createElement("div", {
    className: "flex items-center gap-1.5 overflow-x-auto pb-0.5",
    "data-assistant-life-layout-chips": true
  }, cur.map(it => chip(it.k, true)), kept.map(k => chip(k, false)), got.length === 0 && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300"
  }, "まだ家具がありません。「🪑 家具」から贈ると、ここに並びます")), React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-layout-omakase": true,
    disabled: got.length === 0,
    onClick: omakase,
    className: "min-h-[44px] flex-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-2 text-[12.5px] font-black text-white shadow active:scale-95 disabled:opacity-40"
  }, "🎀 ", who.name, "におまかせ"), React.createElement("button", {
    type: "button",
    "data-assistant-life-layout-undo": true,
    onClick: () => {
      if (first.current) commit(first.current);
      setSel(null);
    },
    className: "min-h-[44px] shrink-0 rounded-xl border border-slate-500 px-2.5 text-[12px] font-black text-slate-200 active:scale-95"
  }, "元に戻す"), React.createElement("button", {
    type: "button",
    "data-assistant-life-layout-done": true,
    "data-mh-back": true,
    onClick: onClose,
    className: "min-h-[44px] shrink-0 rounded-xl bg-emerald-600 px-3 text-[12.5px] font-black text-white shadow active:scale-95"
  }, "✓ できた")));
  return React.createElement("div", {
    className: `absolute inset-0 flex ${land ? 'flex-row' : 'flex-col'} bg-slate-950`,
    style: {
      zIndex: 34
    },
    "data-assistant-life-layout-editor": id
  }, React.createElement("div", {
    className: "relative min-h-0 min-w-0 flex-1",
    style: {
      touchAction: 'none'
    }
  }, React.createElement(AssistantLifeRoomScene, _extends({}, room, {
    id: id,
    land: land,
    title: `${who.name}の部屋の模様替え`,
    sub: land ? 'つまんで動かす・指2本で大きさ・道具で向きと色' : 'つまんで動かす・指2本で大きさ・下の道具で向きと色',
    bubble: "",
    padLeft: 78,
    dock: null,
    onBack: null,
    onPerson: null,
    onMasmon: null,
    layoutWho: id,
    layoutEdit: {
      items: cur,
      sel,
      onSelect: k => {
        setSel(k);
        setColorOpen(false);
      },
      onMove: (k, x, y) => live(it => it.k === k ? {
        ...it,
        x,
        y
      } : it),
      onDrop: settle,
      onScale: (k, sc) => live(it => it.k === k ? {
        ...it,
        s: sc
      } : it)
    }
  })), line && React.createElement("p", {
    className: "pointer-events-none absolute left-1/2 max-w-[86%] -translate-x-1/2 rounded-2xl border-2 border-pink-400 bg-white px-3 py-1.5 text-center text-[12.5px] font-black leading-snug text-slate-900 shadow",
    style: {
      bottom: 12,
      zIndex: 30,
      wordBreak: 'auto-phrase'
    },
    "data-assistant-life-layout-line": true
  }, who.name, "「", line, "」")), panel);
}
