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
const RHYTHM_DUNGEON_SHORT_PREVIEW_KEY = 'mh_rhythm_dungeon_short_preview_proto';
const rhythmDungeonShortPreviewOn = () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(RHYTHM_DUNGEON_SHORT_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
};
const rhythmDungeonShortShown = () => rhythmDungeonShortOn(Date.now()) || rhythmDungeonShortPreviewOn();
function RhythmDungeonShortPreviewSwitch() {
  const [on, setOn] = React.useState(() => rhythmDungeonShortPreviewOn());
  const set = v => {
    try {
      if (v) localStorage.setItem(RHYTHM_DUNGEON_SHORT_PREVIEW_KEY, '1');else localStorage.removeItem(RHYTHM_DUNGEON_SHORT_PREVIEW_KEY);
    } catch (e) {}
    setOn(v);
  };
  return React.createElement("div", {
    "data-rhythm-dungeon-short-preview": true,
    className: "mt-3 border-t border-violet-400/30 pt-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold text-violet-200/90"
  }, "ダンジョンの新しい階の数を見る(週の区切りの前・この端末だけ)。入にしてから潜り始めると、初級3・中級3・上級5・HELL5階で、各階3曲から選びます(記録とランキングには入りません)。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-short-preview-pick": "off",
    "aria-pressed": !on,
    onClick: () => set(false),
    className: `min-h-[44px] rounded-xl text-xs font-black ${!on ? 'bg-violet-700 text-white ring-2 ring-violet-200' : 'bg-slate-800 text-slate-300'}`
  }, "切"), React.createElement("button", {
    type: "button",
    "data-rhythm-dungeon-short-preview-pick": "on",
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
  }, "入")), !rhythmDungeonV2Released() && React.createElement(RhythmDungeonV2PreviewSwitch, null), !RHYTHM_DUNGEON_CODEX_RELEASE && React.createElement(RhythmDungeonHsPreviewSwitch, null), !rhythmDungeonShortOn(Date.now()) && React.createElement(RhythmDungeonShortPreviewSwitch, null));
}
const RHYTHM_DUNGEON_MARK_IDS = Object.freeze(['beginner', 'middle', 'upper', 'hell', 'endless']);
const RHYTHM_DUNGEON_TIER_MARK = Object.freeze({
  beginner: Object.freeze({
    t: '初',
    c: '#34d399',
    bg: '#064e3b'
  }),
  middle: Object.freeze({
    t: '中',
    c: '#60a5fa',
    bg: '#1e3a8a'
  }),
  upper: Object.freeze({
    t: '上',
    c: '#fb923c',
    bg: '#7c2d12'
  }),
  hell: Object.freeze({
    t: 'H',
    c: '#f87171',
    bg: '#7f1d1d'
  }),
  endless: Object.freeze({
    t: '∞',
    c: '#2dd4bf',
    bg: '#134e4a'
  })
});
const RhythmDungeonTierMark = ({
  id
}) => {
  const m = RHYTHM_DUNGEON_TIER_MARK[id];
  if (!m) return null;
  return React.createElement("i", {
    className: `mhdg-mk${id === 'endless' ? ' inf' : ''}`,
    style: {
      '--mc': m.c,
      '--mb': m.bg
    }
  }, m.t);
};
const RHYTHM_DUNGEON_MARK_CSS = `
.mhdg-mk{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:8px;border:1px solid #05030f;background:var(--mc);color:#0b0620;font-style:normal;font-size:13px;font-weight:900;line-height:1;box-shadow:0 2px 0 #05030f;flex:none}
.mhdg-mk.inf{font-size:17px}
/* 段選び(5段・見る印の端末): 段の色は札そのもの(左の太い縁と淡い地)。選んでいる札は金の縁のまま */
.mhdg-tiers.five .mhdg-tier{border-left:6px solid var(--mc);background:linear-gradient(90deg,var(--mb) 0,#1e293b 70%)}
.mhdg-tiers.five .mhdg-tier .nm b{color:#f8fafc}
.mhdg-tiers.five .mhdg-tier .nm small{color:#cbd5e1}
.mhdg-tiers.five .mhdg-tier.on{border-color:#fde047;background:#3b0764}
/* 開いていない段は暗くしない。錠の一言で分かる形(字と地の差を保つ) */
.mhdg-tiers.five .mhdg-tier:disabled{opacity:1;border-left-color:#64748b;background:#1e293b}
.mhdg-tiers.five .mhdg-tier:disabled .nm b,.mhdg-tiers.five .mhdg-tier:disabled .fl2{color:#cbd5e1}
.mhdg-tiers.five .mhdg-tier:disabled .nm small{color:#fcd34d}
.mhdg-tiers.five .lk{position:relative;display:inline-block;width:9px;height:7px;margin:0 5px 0 1px;border-radius:2px;background:#fcd34d;vertical-align:-1px}
.mhdg-tiers.five .lk::before{content:'';position:absolute;left:1.5px;bottom:5px;width:6px;height:5px;border:1.5px solid #fcd34d;border-bottom:0;border-radius:4px 4px 0 0;box-sizing:border-box}
.mhdg-tiers.five .mhdg-tier:disabled .left i{background:#475569;box-shadow:0 0 0 1px #64748b}
.mhdg-tiers.five .mhdg-tier.inf{min-height:60px}
.mhdg-tiers.five .deep small .inf{font-style:normal;font-size:14px;font-weight:900;color:#5eead4;margin-right:3px}
/* 段選び(5段): 低い画面では札を詰めて、扉の窓と重ねない・潜るボタンを最初から見せる */
.mhdg-body.five > .mhdg-col{flex-shrink:0 !important}
@media (max-height:640px){.mhdg-tiers.five .mhdg-tier{min-height:44px}.mhdg-tiers.five .mhdg-tier.inf{min-height:48px}.mhdg-tiers.five{gap:4px}}
`;
const RHYTHM_DUNGEON_DOOR_ICON = React.createElement("svg", {
  viewBox: "0 0 28 28",
  width: "28",
  height: "28",
  focusable: "false"
}, React.createElement("path", {
  d: "M5 26V12a9 9 0 0 1 18 0v14Z",
  fill: "#3b0764",
  stroke: "#1e1b4b",
  strokeWidth: "2",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M9 26V13a5 5 0 0 1 10 0v13Z",
  fill: "#0b0620"
}), React.createElement("circle", {
  cx: "16.5",
  cy: "19",
  r: "1.4",
  fill: "#fde047"
}));
const RHYTHM_DUNGEON_ONE_CSS = `
.mhdg-one .marks{display:flex;gap:4px;flex:none}
@media (orientation:portrait){[data-rhythm-mode-grid] > .mhdg-one{flex-wrap:wrap!important;align-content:flex-start;row-gap:6px}[data-rhythm-mode-grid] > .mhdg-one > span.relative.min-w-0{flex:1 1 0}[data-rhythm-mode-grid] > .mhdg-one .marks{flex:0 0 100%}}
.mhdg-one .mhdg-mk{border-color:#1e1b4b}
.mhdg-one .mhms-ico{display:inline-flex;width:28px;flex:none;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
@media (max-width:359px){.mhdg-one .marks{gap:3px}.mhdg-one .mhdg-mk{width:22px;height:22px;font-size:11px}.mhdg-one .mhdg-mk.inf{font-size:15px}}
`;
const RhythmDungeonModeTiles = ({
  onDungeon,
  onEndless,
  one = false
}) => {
  const st = useRhythmDungeonStore();
  const week = rhythmDungeonWeekKey(Date.now());
  const left = RHYTHM_DUNGEON_TIER_IDS.reduce((n, id) => n + rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), id), 0);
  const e = st.best.endless;
  const depth = e && e.week === week ? e.weekDepth : 0;
  const tile = 'mhms-card mhms-in flex min-h-[64px] min-w-0 flex-col items-start justify-center gap-0.5 px-3 text-left text-white active:scale-[.97] portrait:min-h-[36px] portrait:flex-row portrait:items-center portrait:gap-1.5 portrait:py-0.5';
  if (one) {
    const leftAll = left + rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), 'endless');
    return React.createElement("button", {
      "data-rhythm-mode-dungeon": true,
      "data-rhythm-mode-dungeon-one": true,
      type: "button",
      onClick: onDungeon,
      className: "mhms-card mhms-in mhdg-one flex min-h-[58px] min-w-0 flex-row items-center gap-2 bg-gradient-to-br from-violet-300 via-purple-400 to-indigo-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px]",
      style: {
        gridColumn: '1 / -1'
      }
    }, React.createElement("style", null, RHYTHM_DUNGEON_ONE_CSS, RHYTHM_DUNGEON_MARK_CSS), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "DUNGEON"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative"
    }, RHYTHM_DUNGEON_DOOR_ICON), React.createElement("span", {
      className: "relative min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block whitespace-nowrap text-[18px] font-black italic leading-tight"
    }, "ダンジョン"), React.createElement("small", {
      className: "block whitespace-nowrap text-[11px] font-black leading-tight text-slate-900/80"
    }, "今日あと ", leftAll, "回", depth > 0 ? `・無限 B${depth}` : '')));
  }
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
const BEAT_GEAR_NONE = Object.freeze({
  none: true
});
const beatGearStrictGet = async (key, def) => {
  const v = await storeGet(key, BEAT_GEAR_NONE);
  if (v !== BEAT_GEAR_NONE) return v;
  if (typeof window === 'undefined') throw new Error('no window');
  if (!window.localStorage) {
    if (window.storage) return def;
    throw new Error('no storage');
  }
  window.localStorage.getItem(key);
  return def;
};
const beatGearStrictIo = Object.freeze({
  get: beatGearStrictGet,
  set: async (k, v) => (await storeSet(k, v)) !== false
});
const beatGearArmorStrictGet = async key => {
  try {
    const v = await storeGet(key, BEAT_GEAR_NONE);
    if (v !== BEAT_GEAR_NONE) return v;
    if (typeof window === 'undefined') throw beatGearArmorError();
    if (window.storage) {
      const r = await window.storage.get(key);
      if (r && r.value != null) return JSON.parse(r.value);
    }
    if (!window.localStorage && !window.storage) throw beatGearArmorError();
    const raw = window.localStorage ? window.localStorage.getItem(key) : null;
    return raw === null ? null : JSON.parse(raw);
  } catch (_) {
    throw beatGearArmorError();
  }
};
const beatGearArmorShellsOf = items => JSON.stringify((Array.isArray(items) ? items : []).filter(it => it && it.from === 'quest' && typeof beatQuestArmorUidOk === 'function' && beatQuestArmorUidOk(it.uid)).map(it => {
  const {
    isNew: _n,
    ...x
  } = beatGearArmorShell(it);
  return Object.entries(x).sort(([p], [q]) => p < q ? -1 : p > q ? 1 : 0);
}).sort((x, y) => JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
const beatGearMakeBag = (keys, own) => {
  let c = null;
  let chain = Promise.resolve();
  const listeners = new Set();
  const armorKey = keys.armor || '';
  let armorBroken = false;
  let armorStuck = false;
  let nonce = 0;
  const armorNonce = () => `${Date.now().toString(36)}-${(++nonce).toString(36)}-${Math.floor(Math.random() * 2 ** 40).toString(36)}`;
  const readCommon = async () => {
    const [g, l, k] = [await beatGearStrictGet(keys.gear, null), await beatGearStrictGet(keys.loadout, null), await beatGearStrictGet(keys.codex, null)];
    let raw = g,
      loadout = l,
      codex = k,
      saved = null,
      meta;
    if (armorKey) {
      try {
        meta = await beatGearArmorStrictGet(armorKey);
        const r = beatGearArmorRead(g, meta);
        raw = beatGearArmorJoin(g, r.record);
        if (!armorStuck && !(await beatGearArmorRecover(beatGearStrictIo, r, keys))) throw beatGearArmorError();
        saved = r;
        if (r.replay) {
          loadout = r.replay.loadout;
          codex = r.replay.codex;
          meta = {
            v: 1,
            current: r.record
          };
        } else if (r.abort) meta = r.record.seal ? {
          v: 1,
          current: r.record
        } : null;
      } catch (e) {
        if (!e || e.code !== 'BQ_ARMOR_META') throw e;
        saved = null;
        raw = g;
        loadout = l;
        codex = k;
      }
      armorBroken = armorStuck || !saved;
    }
    const gear = beatGearNormalize(raw);
    const state = {
      gear: {
        items: gear.items
      },
      mats: gear.mats,
      loadout: beatGearNormalizeLoadout(loadout, gear),
      codex: beatGearNormalizeCodex(codex, gear)
    };
    return {
      state,
      record: saved && !armorBroken ? saved.record : null,
      raw: {
        gear: g,
        loadout,
        codex,
        meta
      }
    };
  };
  const api = {
    ready() {
      const p = chain.then(async () => {
        if (own) {
          c = (await readCommon()).state;
          return c;
        }
        const mark = await beatGearStrictGet(BEAT_GEAR_COMMON_MIGRATED_KEY, null);
        if (!(mark && typeof mark === 'object' && mark.v === 1) && !beatGearCommonOn()) return null;
        const r = await beatGearMigrate(beatGearStrictIo);
        if (r !== 'done' && r !== 'copied') return null;
        c = (await readCommon()).state;
        return c;
      }).catch(() => null);
      chain = p.then(() => {}, () => {});
      return p;
    },
    get: () => c,
    armorState: () => !armorKey ? 'none' : armorBroken || armorStuck ? 'broken' : 'ok',
    apply(fn) {
      const p = chain.then(async () => {
        if (!c) return null;
        const read = await readCommon();
        const cur = read.state,
          n = fn(cur);
        if (!n) return null;
        let writes;
        if (armorKey && read.record) {
          const plan = beatGearArmorPlan(n, read.record, armorNonce, read.raw.gear && read.raw.gear.armorSeal || '');
          writes = [[keys.gear, plan.gear, read.raw.gear], [keys.loadout, n.loadout, read.raw.loadout], [keys.codex, n.codex, read.raw.codex]];
          if (plan.pending) {
            const outcome = await beatGearArmorWrite(beatGearStrictIo, plan, writes, read.raw.meta);
            if (outcome === 'uncertain') armorStuck = true;
            if (outcome !== 'ok') return null;
            writes = null;
          }
        } else if (armorKey) {
          if (beatGearArmorShellsOf(n.gear.items) !== beatGearArmorShellsOf(cur.gear.items) || beatGearArmorEntries(n.gear.items).length) return null;
          const seal = read.raw.gear && typeof read.raw.gear === 'object' && Object.hasOwn(read.raw.gear, 'armorSeal') ? {
            armorSeal: read.raw.gear.armorSeal
          } : {};
          writes = [[keys.gear, {
            v: 1,
            items: n.gear.items.map(beatGearArmorShell),
            mats: n.gear.mats,
            ...seal
          }, read.raw.gear], [keys.loadout, n.loadout, read.raw.loadout], [keys.codex, n.codex, read.raw.codex]];
        } else {
          writes = [[keys.gear, {
            v: 1,
            items: n.gear.items,
            mats: n.gear.mats
          }, {
            v: 1,
            items: cur.gear.items,
            mats: cur.mats
          }], [keys.loadout, n.loadout, cur.loadout], [keys.codex, n.codex, cur.codex]];
        }
        if (writes) {
          const done = [];
          for (const w of writes) {
            if (await beatGearStrictIo.set(w[0], w[1])) {
              done.push(w);
              continue;
            }
            for (const d of done) await beatGearStrictIo.set(d[0], d[2]);
            return null;
          }
        }
        c = {
          gear: {
            items: n.gear.items
          },
          mats: n.gear.mats,
          loadout: n.loadout,
          codex: n.codex
        };
        listeners.forEach(fn2 => {
          try {
            fn2(c);
          } catch (_) {}
        });
        return c;
      }).catch(() => null);
      chain = p.then(() => {}, () => {});
      return p;
    },
    restore(prev, expected) {
      return prev ? api.apply(cur => {
        if (expected && (beatGearArmorEntries(prev.gear.items).length || beatGearArmorEntries(expected.gear.items).length) && JSON.stringify(cur) !== JSON.stringify(expected)) return null;
        return {
          gear: {
            items: prev.gear.items,
            mats: prev.mats
          },
          loadout: prev.loadout,
          codex: prev.codex
        };
      }) : Promise.resolve(null);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
  return api;
};
const BEAT_GEAR_COMMON = beatGearMakeBag({
  gear: BEAT_GEAR_COMMON_KEY,
  loadout: BEAT_GEAR_COMMON_LOADOUT_KEY,
  codex: BEAT_GEAR_COMMON_CODEX_KEY
}, false);
const BEAT_QUEST_GEAR_BAG_KEYS = Object.freeze({
  gear: 'mh_beat_quest_bag_v2',
  loadout: 'mh_beat_quest_bag_loadout_v2',
  codex: 'mh_beat_quest_bag_book_v2',
  armor: BEAT_QUEST_ARMOR_META_KEY
});
const BEAT_QUEST_GEAR_BAG = beatGearMakeBag(BEAT_QUEST_GEAR_BAG_KEYS, true);
const RHYTHM_DUNGEON_STORE = (() => {
  let state = {
    best: rhythmDungeonNormalizeBest(null),
    best2: rhythmDungeonNormalizeBest(null),
    home: [],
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
  const enqueue = (where, job) => {
    const p = chain.then(job);
    chain = p.catch(e => {
      try {
        if (typeof CRASH_WATCH !== 'undefined' && CRASH_WATCH.fault) CRASH_WATCH.fault(`dungeon.${where}`, e);
      } catch (_) {}
    });
    return chain;
  };
  const today = () => typeof rhythmBuddyDayKey === 'function' ? rhythmBuddyDayKey(Date.now()) : '';
  let common = null;
  if (typeof BEAT_GEAR_COMMON !== 'undefined') BEAT_GEAR_COMMON.subscribe(c => {
    if (!common || !loaded) return;
    common = beatGearDungeonView(c);
    state = {
      ...state,
      ...common
    };
    emit();
  });
  let staleRun = null;
  const readAll = async () => {
    const [best, run0, titles, daily, gearRaw, loadoutRaw, codexRaw, best2Raw, homeRaw] = await Promise.all([storeGet(RHYTHM_DUNGEON_BEST_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_RUN_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_TITLES_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_DAILY_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_GEAR_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_LOADOUT_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_CODEX_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_BEST_SHORT_KEY, null).catch(() => null), storeGet(RHYTHM_DUNGEON_HOME_KEY, null).catch(() => null)]);
    const home = rhythmDungeonNormalizeHome(homeRaw);
    const done = run0 && typeof run0 === 'object' && rhythmDungeonHomeHas(home, run0);
    const run = done ? null : run0;
    staleRun = run ? rhythmDungeonStaleRun(run, today(), Date.now()) : null;
    const best2 = rhythmDungeonNormalizeBest(best2Raw);
    const gc = typeof BEAT_GEAR_COMMON !== 'undefined' ? await BEAT_GEAR_COMMON.ready() : null;
    common = gc ? beatGearDungeonView(gc) : null;
    if (common) return {
      best: rhythmDungeonNormalizeBest(best),
      best2,
      home,
      run: rhythmDungeonNormalizeRun(run, today()),
      titles: rhythmDungeonNormalizeTitles(titles),
      daily: rhythmDungeonNormalizeDaily(daily, today()),
      last: state.last,
      ...common
    };
    const gear = rhythmDungeonNormalizeGear(gearRaw);
    return {
      best: rhythmDungeonNormalizeBest(best),
      best2,
      home,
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
      return enqueue('load', async () => {
        let ok = false;
        try {
          state = await readAll();
          loaded = true;
          ok = true;
        } catch (_) {}
        emit();
        if (ok) api.settleStale();
      });
    },
    settleStale() {
      return api.update(s => {
        const stale = staleRun || (s.run && !s.run.next ? rhythmDungeonStaleRun(s.run, today(), Date.now()) : null);
        staleRun = null;
        if (!stale || s.run && s.run.next) return null;
        if (rhythmDungeonHomeHas(s.home, stale)) return {
          run: null
        };
        return rhythmDungeonCloseRun(s, stale);
      });
    },
    update(fn) {
      let out = null;
      return enqueue('update', async () => {
        if (!loaded) {
          try {
            state = await readAll();
            loaded = true;
          } catch (_) {
            return;
          }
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
        if ('best2' in patch) await storeSet(RHYTHM_DUNGEON_BEST_SHORT_KEY, patch.best2);
        if ('titles' in patch) await storeSet(RHYTHM_DUNGEON_TITLES_KEY, patch.titles);
        if ('daily' in patch) await storeSet(RHYTHM_DUNGEON_DAILY_KEY, patch.daily);
        let viewNow = null;
        if (common && ('gear' in patch || 'loadout' in patch || 'codex' in patch)) {
          const gcBefore = common;
          const gcPatch = Object.fromEntries(['gear', 'loadout', 'codex'].filter(f => f in patch).map(f => [f, patch[f]]));
          const c = await BEAT_GEAR_COMMON.apply(cur => beatGearDungeonApply(cur, gcBefore, gcPatch));
          if (c) viewNow = beatGearDungeonView(c);else viewNow = {
            gear: state.gear,
            loadout: state.loadout,
            codex: state.codex
          };
        } else {
          if ('gear' in patch) await storeSet(RHYTHM_DUNGEON_GEAR_KEY, patch.gear);
          if ('loadout' in patch) await storeSet(RHYTHM_DUNGEON_LOADOUT_KEY, patch.loadout);
          if ('codex' in patch) await storeSet(RHYTHM_DUNGEON_CODEX_KEY, patch.codex);
        }
        if ('home' in patch) await storeSet(RHYTHM_DUNGEON_HOME_KEY, patch.home);
        if (runVal === null) await storeSet(RHYTHM_DUNGEON_RUN_KEY, null);
        state = viewNow ? {
          ...next,
          ...viewNow
        } : next;
        if (viewNow && viewNow !== null && BEAT_GEAR_COMMON.get()) common = beatGearDungeonView(BEAT_GEAR_COMMON.get());
        out = patch;
        emit();
        if (!common && runVal === null && typeof beatGearCommonOn === 'function' && beatGearCommonOn()) {
          const gc = await BEAT_GEAR_COMMON.ready();
          if (gc) {
            common = beatGearDungeonView(gc);
            state = {
              ...state,
              ...common
            };
            emit();
          }
        }
        if (patch.last && patch.last.course === 'endless' && !patch.last.assisted && !patch.last.preview && !patch.last.crossed && submitter) {
          const snap = state;
          Promise.resolve().then(() => submitter(snap)).catch(() => {});
        }
        if (patch.last && patch.last.course === 'endless' && typeof beatQuestEndlessKeeper === 'function') void beatQuestEndlessKeeper(patch.last).catch(() => {});
      }).then(() => out);
    },
    buy(cost, fn) {
      let out = {
        ok: false,
        reason: 'shop'
      };
      return enqueue('buy', async () => {
        if (!loaded) {
          try {
            state = await readAll();
            loaded = true;
          } catch (_) {
            return;
          }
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
      }).then(() => out);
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
      setDay(d0 => {
        if (d0 !== d) RHYTHM_DUNGEON_STORE.settleStale();
        return d0 === d ? d0 : d;
      });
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
  const short = rhythmDungeonRunTotal(run) > 0;
  const best = short ? st.best : rhythmDungeonMergeBest(st.best, run, Date.now());
  const noRecord = !!(run && (run.assisted || run.preview || run.crossed));
  const recs = noRecord ? {} : short ? {
    best2: rhythmDungeonMergeBest(st.best2, run, Date.now())
  } : {
    best
  };
  const homeMarks = rhythmDungeonMarkHome(st.home, run);
  const newMarks = rhythmDungeonNewTitles(st.titles, run);
  const titles = newMarks.length ? {
    ...st.titles,
    [run.course]: [...st.titles[run.course], ...newMarks]
  } : st.titles;
  if (run && run.v2) {
    const home = rhythmDungeonBringHome(st.gear, run);
    return {
      run: null,
      ...recs,
      titles,
      home: homeMarks,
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
    ...recs,
    titles,
    home: homeMarks,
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
.mhdg-card.song img{width:48px;height:48px;border-radius:10px;object-fit:cover;flex-shrink:0}
/* 曲の3択(12/17): ジャケットを大きく・長い曲名は折り返す(札が画面の外へ伸びない) */
.mhdg-cards[data-rhythm-dungeon-choices]{grid-template-columns:minmax(0,1fr)}
.mhdg-cards[data-rhythm-dungeon-choices] .mhdg-card.song img{width:84px;height:84px;border-radius:12px}
.mhdg-cards[data-rhythm-dungeon-choices] .mhdg-card b{white-space:normal;overflow-wrap:anywhere}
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
/* 選んだ札は枠の色と光だけで示す。枠の太さ・位置は変えない(社長 12/17「札が大きくなって隣・扉・吹き出しにかぶさる」) */
.mhdg-tier.on{border-color:#fde047;background:#3b0764;box-shadow:inset 0 0 0 1px #fde047,inset 0 0 12px rgba(253,224,71,.45)}
.mhdg-tier:disabled{opacity:.5}
.mhdg-tier .nm{min-width:0;flex:1}
.mhdg-tier .nm b{display:block;font-size:13px;font-weight:900}
.mhdg-tier .nm small{display:block;font-size:11px;font-weight:700;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhdg-tier.on .nm small{color:#e9d5ff}
.mhdg-tier .fl2{font-size:16px;font-weight:900;font-style:italic;white-space:nowrap}
.mhdg-tier .left{display:flex;gap:3px}
.mhdg-tier .left i{width:10px;height:10px;border-radius:999px;background:#fde047;box-shadow:0 0 0 1px #713f12}
.mhdg-tier .left i.off{background:#334155;box-shadow:0 0 0 1px #475569}
.mhdg-tier .deep{display:flex;flex-direction:column;align-items:flex-end;line-height:1.1;white-space:nowrap}
.mhdg-tier .deep small{font-size:10px;font-weight:700;color:#99f6e4}
.mhdg-tier .deep b{font-size:20px;font-weight:900;font-style:italic;color:#fde047;font-variant-numeric:tabular-nums}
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
.mhdg-hd>.mhdg-turn{margin-left:auto}
.mhdg-hd>.mhdg-ey~.mhdg-turn{margin-left:0}
.mhdg>.mhdg-turnfloat{position:absolute;z-index:3;top:12px;right:12px}
.mhdg-foot>.mhdg-turn{align-self:center}
.mhdg-rv-a,.mhdg-rv-b{display:contents}
`;
const RHYTHM_DUNGEON_WIDE_CSS = `
.mhdg .mhdg-hd{min-height:48px;padding-top:2px}
.mhdg .mhdg-body{flex-direction:row;gap:12px;overflow-x:hidden;overflow-y:auto}
.mhdg .mhdg-body>.mhdg-col{flex:1 1 0;min-height:0}
.mhdg .mhdg-body>.mhdg-col:first-child{flex:0 0 40%}
.mhdg .mhdg-body.five>.mhdg-col{flex-shrink:1 !important}
.mhdg .mhdg-foot{padding:6px 12px 8px}
.mhdg .mhdg-body .mhdg-foot{padding:6px 0 8px}
.mhdg .mhdg-band{margin-top:6px}
.mhdg .mhdg-turnfloat{top:6px}
/* 入口: 左に扉の絵と吹き出し、右に難易度の札を縦に並べる(札が入りきらない低い画面は札の所だけ送る。潜るボタンはいつも見える) */
.mhdg[data-rhythm-dungeon="entry"] .mhdg-body>.mhdg-col:first-child,.mhdg[data-rhythm-dungeon="entry-endless"] .mhdg-body>.mhdg-col:first-child{flex:0 0 38% !important}
.mhdg .mhdg-gate{min-height:0 !important}
.mhdg .mhdg-tiers{flex:0 1 auto;min-height:0;overflow-y:auto;gap:4px}
.mhdg .mhdg-tiers .mhdg-tier{min-height:44px;flex-shrink:0}
.mhdg .mhdg-tiers.five .mhdg-tier,.mhdg .mhdg-tiers.five .mhdg-tier.inf{min-height:40px}
/* 低い横画面(高さ320など)でも5段目(無限)が隠れないよう、札は高さを分け合って縮む(字の2行ぶんより小さくはしない) */
.mhdg .mhdg-tiers{flex:1 1 auto}
.mhdg .mhdg-tiers,.mhdg .mhdg-tiers.five{gap:2px}
.mhdg .mhdg-tiers .mhdg-tier,.mhdg .mhdg-tiers.five .mhdg-tier,.mhdg .mhdg-tiers.five .mhdg-tier.inf{min-height:34px;max-height:52px;flex:1 1 0}
.mhdg .mhdg-tiers .mhdg-tier .nm b{font-size:12px;line-height:1.2}
.mhdg .mhdg-tiers .mhdg-tier .nm small{font-size:10px;line-height:1.25}
.mhdg[data-rhythm-dungeon="entry"] .mhdg-note{margin:0;font-size:10px;line-height:1.2}
.mhdg[data-rhythm-dungeon="entry"] .mhdg-col:last-child{gap:4px}
.mhdg[data-rhythm-dungeon="entry"] .mhdg-col:last-child>.mhdg-foot{padding-top:2px}
.mhdg[data-rhythm-dungeon="entry"] .mhdg-col:last-child>.mhdg-foot,.mhdg[data-rhythm-dungeon="entry-endless"] .mhdg-col:last-child>.mhdg-foot{margin-top:auto}
.mhdg .mhdg-say{max-width:calc(100% - 96px)}
/* 階の並び: 左に体力・次の階・拾った物・装備、右に階の札(B1〜)を2列 */
.mhdg .mhdg-floors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:column;grid-template-rows:repeat(4,auto);gap:4px 8px}
.mhdg .mhdg-fl{height:32px}
/* 階の始まり: 左にジャケット・曲名・難易度、右に呪いの説明と「演奏する」 */
.mhdg[data-rhythm-dungeon="reveal"]{display:grid;grid-template-columns:minmax(0,40%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:12px}
.mhdg[data-rhythm-dungeon="reveal"]>.mhdg-hd{grid-column:1 / -1}
.mhdg[data-rhythm-dungeon="reveal"] .mhdg-reveal{display:contents}
.mhdg .mhdg-rv-a{grid-column:1;grid-row:2 / 4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:0;padding:0 0 8px 12px;text-align:center}
.mhdg .mhdg-rv-a img{width:auto;height:190px;max-height:calc(100% - 64px);max-width:100%;flex-shrink:1}
.mhdg .mhdg-rv-a b{max-width:100%;overflow-wrap:anywhere;line-height:1.35}
.mhdg .mhdg-rv-b{grid-column:2;grid-row:2;display:flex;flex-direction:column;justify-content:center;gap:8px;min-height:0;overflow-y:auto;padding:0 12px 0 0}
.mhdg .mhdg-rv-b .mhdg-curse,.mhdg .mhdg-rv-b .mhdg-sayrow{width:100%;max-width:none}
.mhdg[data-rhythm-dungeon="reveal"]>.mhdg-foot{grid-column:2;grid-row:3;padding-left:0}
/* 強化を選ぶ: 3枚を横に並べる */
.mhdg .mhdg-cards{grid-template-rows:none;grid-template-columns:repeat(3,minmax(0,1fr))}
.mhdg .mhdg-cards .mhdg-card{flex-direction:column;align-items:flex-start;justify-content:center;gap:6px}
.mhdg .mhdg-cards .mhdg-card .mhdg-boon{width:52px;height:52px}
.mhdg .mhdg-cards .mhdg-card b{white-space:normal}
.mhdg .mhdg-cards[data-rhythm-dungeon-choices]{grid-template-columns:repeat(3,minmax(0,1fr))}
.mhdg .mhdg-cards[data-rhythm-dungeon-choices] .mhdg-card.song img{width:min(100%,112px);height:auto;aspect-ratio:1;flex-shrink:1;min-height:0}
.mhdg .mhdg-cards[data-rhythm-dungeon-choices] .mhdg-card b{font-size:14px;line-height:1.25}
/* 店: 左に持っているビートP・ライフ・吹き出しと「店を出る」「買う」、右に品物を縦いっぱい(品物の欄を送っても下のボタンに重ならない) */
.mhdg[data-rhythm-dungeon="shop"] .mhdg-body{display:grid;grid-template-columns:minmax(0,40%) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;column-gap:12px;row-gap:0}
.mhdg[data-rhythm-dungeon="shop"] .mhdg-body>.mhdg-col:first-child{grid-column:1;grid-row:1;overflow-y:auto}
.mhdg[data-rhythm-dungeon="shop"] .mhdg-body>.mhdg-col:last-child{display:contents}
.mhdg[data-rhythm-dungeon="shop"] .mhdg-shop{grid-column:2;grid-row:1 / 3;padding-bottom:8px}
.mhdg[data-rhythm-dungeon="shop"] .mhdg-body .mhdg-foot{grid-column:1;grid-row:2}
.mhdg .mhdg-shop .mhdg-card{min-height:52px;padding:6px 12px}
.mhdg .mhdg-shop .mhdg-card .mhdg-boon{width:40px;height:40px}
/* 番人の前室: 手放す強化を3列 */
.mhdg .mhdg-swap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.mhdg .mhdg-swap .mhdg-card{min-height:52px;padding:6px 10px;gap:8px}
.mhdg .mhdg-swap .mhdg-card .mhdg-boon{width:44px;height:40px;font-size:12px;padding:0 3px;flex-shrink:0}
.mhdg .mhdg-swap .mhdg-card b{font-size:13px;white-space:normal}
/* 分かれ道: 扉を広く */
.mhdg[data-rhythm-dungeon="doors"] .mhdg-body>.mhdg-col:first-child{flex:0 0 58% !important}
.mhdg .mhdg-doors{min-height:0;padding-bottom:8px}
.mhdg .mhdg-dr{min-height:0}
/* 結果・帰還: 左に深さと助手、右に点数とボタン */
.mhdg .mhdg-depth{flex-direction:row;gap:12px}
.mhdg .mhdg-depth b{font-size:56px}
/* 立ち絵は残りの幅に収める(狭い横画面で深さの字を左へ押し出さない) */
.mhdg .mhdg-stand{max-height:100%;height:100%;width:0;min-width:0;flex:1 1 0;object-fit:contain;object-position:50% 100%}
.mhdg .mhdg-depth-n{max-width:45%;text-align:center}
/* 体力: 狭いときは「/ 1000」をまとめて次の行へ(「/」だけ残さない) */
.mhdg .mhdg-hero b{white-space:normal}
.mhdg .mhdg-hero b small{display:inline-block;white-space:nowrap}
/* 落とし物(宝箱): 左に絵と名前、右に効果 */
.mhdg .mhdg-loot-art{min-height:0}
`;
const rhythmDungeonWideNow = () => {
  if (typeof orientationIsLandscape === 'function') return !!orientationIsLandscape();
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(orientation: landscape)').matches;
};
const useRhythmDungeonWide = () => {
  const [wide, setWide] = React.useState(rhythmDungeonWideNow);
  React.useEffect(() => {
    const on = () => setWide(rhythmDungeonWideNow());
    on();
    const mql = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(orientation: landscape)') : null;
    if (mql) {
      if (mql.addEventListener) mql.addEventListener('change', on);else if (mql.addListener) mql.addListener(on);
    }
    const off = typeof RHYTHM_VIEW_ROTATION === 'object' && RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.subscribe === 'function' ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    return () => {
      if (mql) {
        if (mql.removeEventListener) mql.removeEventListener('change', on);else if (mql.removeListener) mql.removeListener(on);
      }
      if (typeof off === 'function') off();
    };
  }, []);
  return wide;
};
const rhythmDungeonTurn = (cls = 'mhdg-turn') => typeof RhythmOrientationButton === 'function' ? React.createElement(RhythmOrientationButton, {
  className: cls
}) : null;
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
  }, "音のかけら ", rhythmDungeonNum(gear.shards), " ・ ", gear.items.length, "/", RHYTHM_DUNGEON_BAG_MAX), rhythmDungeonTurn()), React.createElement("div", {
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
  kind: kindIn = 'dungeon',
  onBack,
  onPlayFloor,
  bestRecords,
  assistantId = 'mua',
  rank = null
}) => {
  const merged = true;
  const wide = useRhythmDungeonWide();
  const [kindPick, setKindPick] = React.useState(null);
  React.useEffect(() => {
    setKindPick(null);
  }, [kindIn]);
  const kind = merged && kindPick || kindIn;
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
  const startedHere = React.useRef(false);
  const choicesFor = (r, keep = null) => rhythmDungeonPickChoices({
    songs: RHYTHM_SONGS,
    pickableIds: pickable,
    courseId: r.course,
    floor: r.floor,
    usedOwners: r.used,
    avoidOwners: Array.isArray(r.offered) ? r.offered : [],
    unlocked,
    short: !!(r.room && r.room.short),
    total: rhythmDungeonRunTotal(r),
    keep
  });
  const [songPick, setSongPick] = React.useState(-1);
  React.useEffect(() => {
    setSongPick(-1);
  }, [run && run.floor, run && run.choices && run.choices.map(x => x.owner).join()]);
  const chooseSong = act(async () => {
    if (songPick < 0) return;
    await RHYTHM_DUNGEON_STORE.update(s => s.run && Array.isArray(s.run.choices) && s.run.choices[songPick] && !s.run.next ? {
      run: rhythmDungeonChooseSong(s.run, songPick)
    } : null);
  });
  const start = act(async () => {
    if (!ready[course]) return;
    markIntro();
    await RHYTHM_DUNGEON_STORE.update(s => {
      const day = RHYTHM_DUNGEON_STORE.today();
      const daily = s.daily && s.daily.day === day ? s.daily : rhythmDungeonNormalizeDaily(null, day);
      if (rhythmDungeonLeft(daily, course) <= 0) return null;
      const fresh = rhythmDungeonNewRun(course, Date.now(), day, rhythmDungeonV2On(), rhythmDungeonShortPreviewOn());
      startedHere.current = true;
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
      const bossRoom = s.run.v2 && !s.run.room ? rhythmDungeonBossRoom(s.run) : null;
      if (rhythmDungeonRunTotal(s.run) > 0) {
        if (Array.isArray(s.run.choices) && s.run.choices.length) return null;
        const choices = choicesFor(s.run);
        return choices.length ? {
          run: {
            ...s.run,
            choices,
            ...(bossRoom ? {
              room: bossRoom
            } : {})
          }
        } : null;
      }
      const p = rhythmDungeonPickSong({
        songs: RHYTHM_SONGS,
        pickableIds: pickable,
        courseId: s.run.course,
        floor: s.run.floor,
        usedOwners: s.run.used,
        unlocked
      });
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
      if (!s.run || rhythmDungeonBoonCount(s.run.boons, 'redraw') < 1) return null;
      if (rhythmDungeonRunTotal(s.run) > 0) {
        if (s.run.next || !(Array.isArray(s.run.choices) && s.run.choices.length)) return null;
        const r2 = rhythmDungeonUseRedraw(s.run);
        const choices = choicesFor(r2);
        return choices.length ? {
          run: {
            ...r2,
            choices
          }
        } : null;
      }
      if (!s.run.next) return null;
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
    short,
    total: rhythmDungeonRunTotal(s)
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
      if (r.room && rhythmDungeonRunTotal(r) > 0) {
        const keep = r.next || null;
        const base = keep ? {
          ...r,
          next: null,
          used: r.used.filter(o => o !== keep.owner)
        } : r;
        const choices = choicesFor(base, keep);
        if (choices.length) r = {
          ...base,
          choices
        };
      } else if (r.room && !r.next) {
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
    const base = rhythmDungeonPlayConfig(run);
    const endless = rhythmDungeonIsEndless(run.course);
    const cfg = base && typeof rhythmDungeonResultInfo === 'function' ? {
      ...base,
      endless,
      resultInfo: res => rhythmDungeonResultInfo(run, res, endless)
    } : base;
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
  const css = React.createElement("style", null, wide ? RHYTHM_DUNGEON_CSS + RHYTHM_DUNGEON_WIDE_CSS : RHYTHM_DUNGEON_CSS);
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
    }, "今週 ", weekNow.slice(5).replace('-', '/'), "〜"), rhythmDungeonTurn()), React.createElement("div", {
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
    const note = last.newMarks && last.newMarks.length ? last.newMarks.includes('clear') ? `${lc.label}を初めて踏破しました` : `B${last.newMarks[last.newMarks.length - 1]} を初めて越えました` : last.stale ? `4時を過ぎたので、帰還したことにしました${last.v2 && last.brought > 0 ? `(拾った物 ${last.brought}個は持ち帰り)` : ''}` : last.assisted ? 'アシストを使った回は記録とランキングに入りません' : last.preview ? '公開前の見る印の回は記録とランキングに入りません' : last.crossed ? '週の区切り(月曜4時)をまたいだ回は記録とランキングに入りません' : last.v2 && last.brought > 0 ? `拾った物を ${last.brought}個 持ち帰った${last.overflow ? `(入りきらない ${last.overflow}個は音のかけらに)` : ''}` : '越えた階のビートPは全部もらえます';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "result",
      className: `mhdg${endless ? ' inf' : ''}`
    }, css, rhythmDungeonTurn('mhdg-turnfloat'), React.createElement("div", {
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
    }, endless ? '入口へ ▶' : 'ほかの難易度へ ▶')))));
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
      "data-rhythm-dungeon-back": true,
      onClick: merged ? () => setKindPick('dungeon') : onBack
    }, merged ? '← 難易度選びへ戻る' : '← モード選びへ戻る'), rhythmDungeonTurn()), React.createElement("div", {
      className: "mhdg-body"
    }, React.createElement("div", {
      className: "mhdg-col",
      style: {
        flex: 1
      }
    }, React.createElement("h1", {
      className: "mhdg-h1"
    }, merged ? 'ダンジョン 無限' : '無限回廊'), React.createElement("div", {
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
    const shortShown = rhythmDungeonShortShown();
    const bests = shortShown ? st.best2 || {} : st.best;
    const b = bests[course] || rhythmDungeonNormalizeBestRow(null);
    const cc = {
      ...rhythmDungeonCourse(course),
      floors: rhythmDungeonFloorsOf(course, Date.now(), shortShown)
    };
    const leftNow = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), course);
    const say = !introSeen ? 'クリアごとに強化を選んで潜るよ！' : b.clears > 0 ? `${cc.label}は踏破ずみ！` : b.depth > 0 ? `あと${cc.floors - b.depth}階で踏破！` : 'どの難易度に潜る？';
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
    }, "← モード選びへ戻る"), rhythmDungeonTurn()), React.createElement("div", {
      className: `mhdg-body${merged ? ' five' : ''}`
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
      className: `mhdg-tiers${merged ? ' five' : ''}`
    }, merged ? React.createElement("style", null, RHYTHM_DUNGEON_MARK_CSS) : null, RHYTHM_DUNGEON_TIER_IDS.map(id => {
      const k = rhythmDungeonCourseShown(id, shortShown);
      const left = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), id);
      const row = bests[id] || {};
      return React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-dungeon-course": id,
        className: `mhdg-tier${course === id ? ' on' : ''}`,
        disabled: !ready[id],
        onClick: () => setCourse(id),
        style: merged ? {
          '--mc': RHYTHM_DUNGEON_TIER_MARK[id].c,
          '--mb': RHYTHM_DUNGEON_TIER_MARK[id].bg
        } : undefined
      }, React.createElement("span", {
        className: "nm"
      }, React.createElement("b", null, k.label), React.createElement("small", null, ready[id] ? k.range : merged ? React.createElement(React.Fragment, null, React.createElement("i", {
        className: "lk",
        "aria-hidden": "true"
      }), `${k.need} の曲 ${RHYTHM_DUNGEON_MIN_SONGS}曲で開く`) : `${k.need} が開いた曲 ${RHYTHM_DUNGEON_MIN_SONGS}曲から`)), row.clears > 0 && React.createElement("span", {
        className: "clr"
      }, "踏破"), React.createElement("span", {
        className: "fl2"
      }, rhythmDungeonFloorsOf(id, Date.now(), shortShown), "階"), React.createElement("span", {
        className: "left",
        "aria-label": `今日あと${left}回`
      }, Array.from({
        length: k.perDay
      }, (_, i) => React.createElement("i", {
        key: i,
        className: i < left ? '' : 'off'
      }))));
    }), merged ? (() => {
      const eb = st.best.endless || {};
      const wk = rhythmDungeonWeekKey(Date.now());
      const el = rhythmDungeonLeft(rhythmDungeonDailyToday(st.daily), 'endless');
      return React.createElement("button", {
        type: "button",
        "data-rhythm-dungeon-course": "endless",
        className: "mhdg-tier inf",
        disabled: !ready.endless,
        onClick: () => setKindPick('endless'),
        style: {
          '--mc': RHYTHM_DUNGEON_TIER_MARK.endless.c,
          '--mb': RHYTHM_DUNGEON_TIER_MARK.endless.bg
        }
      }, React.createElement("span", {
        className: "nm"
      }, React.createElement("b", null, "無限"), React.createElement("small", null, ready.endless ? '終わりなし・1日1回' : React.createElement(React.Fragment, null, React.createElement("i", {
        className: "lk",
        "aria-hidden": "true"
      }), `HARD の曲 ${RHYTHM_DUNGEON_MIN_SONGS}曲で開く`))), React.createElement("span", {
        className: "deep",
        "data-rhythm-dungeon-endless-deep": true
      }, React.createElement("small", null, React.createElement("i", {
        className: "inf",
        "aria-hidden": "true"
      }, "∞"), "今週の最深"), React.createElement("b", null, eb.week === wk && eb.weekDepth > 0 ? `B${eb.weekDepth}` : '—')), React.createElement("span", {
        className: "left",
        "aria-label": `今日あと${el}回`
      }, React.createElement("i", {
        className: el > 0 ? '' : 'off'
      })));
    })() : null), React.createElement("p", {
      className: "mhdg-note"
    }, "1日に各", cc.perDay, "回(4時に戻る)・", shortShown ? 'ボスは最後の階・各階3曲から選ぶ' : 'ボスは5階ごと'), React.createElement("div", {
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
    }, css, rhythmDungeonTurn('mhdg-turnfloat'), React.createElement("div", {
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
    }, rhythmDungeonTurn(), React.createElement(PlateButton, {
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
    }, "B", run.cleared, " 通過"), rhythmDungeonTurn()), React.createElement("div", {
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
    }, "B", run.cleared, " 通過"), rhythmDungeonTurn()), React.createElement("div", {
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
    }, rhythmDungeonTurn(), React.createElement(PlateButton, {
      "data-rhythm-dungeon-enter": true,
      disabled: doorPick < 0 || busy,
      onClick: enterDoor
    }, "この部屋へ ▶")))));
  }
  if (!run.next && Array.isArray(run.choices) && run.choices.length) {
    const canRedraw = rhythmDungeonBoonCount(run.boons, 'redraw') > 0;
    const bossNow = rhythmDungeonRunBoss(run);
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-rhythm-dungeon": "choose",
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
    }, "B", run.floor, bossNow ? ' ボスの階' : '', " 曲を選ぶ"), React.createElement("span", {
      className: "mhdg-ey"
    }, c.label), rhythmDungeonTurn()), React.createElement("div", {
      className: "mhdg-body",
      style: {
        flexDirection: 'column'
      }
    }, run.room && run.room.curses && run.room.curses.length > 0 && React.createElement("div", {
      className: "mhdg-curse",
      "data-rhythm-dungeon-curse": run.room.curses.join(' ')
    }, React.createElement("span", {
      className: "k"
    }, "呪い"), React.createElement("p", null, run.room.curses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].name).join(' ＋ '), React.createElement("small", null, "どの曲にも掛かる"))), React.createElement("div", {
      className: "mhdg-cards",
      "data-rhythm-dungeon-choices": run.choices.length
    }, run.choices.map((p, i) => {
      const song = rhythmDungeonSongOf(p.songId);
      const thumb = song && typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
      return React.createElement("button", {
        key: p.owner,
        type: "button",
        "data-rhythm-dungeon-song": p.owner,
        className: `mhdg-card song${songPick === i ? ' on' : ''}`,
        onClick: () => setSongPick(i)
      }, thumb ? React.createElement("img", {
        src: thumb,
        alt: ""
      }) : null, React.createElement("span", {
        style: {
          minWidth: 0
        }
      }, React.createElement("b", null, song ? typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : song.displayName : p.songId), React.createElement("small", null, p.diffId, " Lv.", p.level)));
    }))), React.createElement("div", {
      className: "mhdg-foot"
    }, canRedraw && React.createElement(PlateButton, {
      thin: true,
      "data-rhythm-dungeon-redraw": true,
      disabled: busy,
      onClick: redraw
    }, "引き直す"), React.createElement(PlateButton, {
      "data-rhythm-dungeon-choose": true,
      disabled: songPick < 0 || busy,
      onClick: chooseSong
    }, "この曲で ▶")));
  }
  if (run.next) {
    const song = rhythmDungeonSongOf(run.next.songId);
    const thumb = song && typeof rhythmSongArtThumbSrc === 'function' ? rhythmSongArtThumbSrc(song) : '';
    const canRedraw = rhythmDungeonBoonCount(run.boons, 'redraw') > 0 && !(rhythmDungeonRunTotal(run) > 0);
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
    }, c.label), rhythmDungeonTurn()), React.createElement("div", {
      className: "mhdg-reveal"
    }, React.createElement("div", {
      className: "mhdg-rv-a"
    }, thumb ? React.createElement("img", {
      src: thumb,
      alt: ""
    }) : null, React.createElement("b", null, song ? typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : song.displayName : ''), React.createElement("span", {
      className: "d"
    }, run.next.diffId, " Lv.", run.next.level)), React.createElement("div", {
      className: "mhdg-rv-b"
    }, run.room && run.room.kind === 'boss' && RHYTHM_DUNGEON_BOSS_FX_BY_ID[run.room.fx] && React.createElement("div", {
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
    }, "呪い"), React.createElement("p", null, run.room.curses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].name).join(' ＋ '), React.createElement("small", null, run.room.curses.map(id => RHYTHM_DUNGEON_CURSE_BY_ID[id].desc).join('・')))))), React.createElement("div", {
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
  const storyBand = rhythmDungeonStoryOpen() ? rhythmDungeonStoryBand(run.course, run.floor, rhythmDungeonRunTotal(run)) : null;
  const shownRows = storyBand && storyBandOff !== `${run.course}:${run.floor}` ? Math.max(3, 8 - storyBand.rows.length * 2) : 8;
  const from = Math.max(1, run.floor - 3);
  const last = rhythmDungeonRunFloors(run) > 0 ? rhythmDungeonRunFloors(run) : Infinity;
  const from2 = Math.max(1, Math.min(from, last - (shownRows - 1)));
  const rows = [];
  for (let f = from2; f < from2 + shownRows && f <= last; f++) rows.push(f);
  const byFloor = Object.fromEntries(run.floors.map(r => [r.floor, r]));
  const boss = rhythmDungeonRunBoss(run);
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
  }, c.label), rhythmDungeonTurn()), React.createElement("div", {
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
  }, run.note) : null, !startedHere.current && run.floors.length > 0 ? React.createElement("p", {
    className: "mhdg-note",
    "data-rhythm-dungeon-resume": true
  }, "続きから B", run.floor, "(4時を過ぎると帰還したことになります)") : null, run.v2 ? React.createElement("div", {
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
    }, r ? RHYTHM_DUNGEON_QUIET_ROOMS.includes(r.room) && RHYTHM_DUNGEON_ROOMS[r.room] ? RHYTHM_DUNGEON_ROOMS[r.room].name : `${r.diffId} Lv.${r.level}${r.curses && r.curses.length ? ' · 呪い' : ''}` : f === run.floor ? rhythmDungeonRunBoss(run, f) ? 'ボスの階' : '次の階' : '？'), rhythmDungeonRunBoss(run, f) && React.createElement("span", {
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
