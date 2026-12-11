const DEX_IDLE_MOTION_KEY = 'mh_dex_idle_motion_v1';
const useDexIdleMotion = () => {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    let alive = true;
    storeGet(DEX_IDLE_MOTION_KEY, true).then(v => {
      if (alive) setMotion(v !== false);
    });
    return () => {
      alive = false;
    };
  }, []);
  const toggle = () => setMotion(prev => {
    const next = !prev;
    storeSet(DEX_IDLE_MOTION_KEY, next);
    return next;
  });
  return [motion, toggle];
};
const dexMasuListOf = (masuMons, monId) => {
  if (!Array.isArray(masuMons) || !monId) return [];
  const list = masuMons.filter(masu => masu && masu.baseId === monId);
  const colored = masu => {
    const c = getMasuColors(masu);
    return Array.isArray(c) && c.some(x => typeof x === 'string' && x);
  };
  return [...list.filter(colored), ...list.filter(masu => !colored(masu))];
};
const dexHasColors = colors => Array.isArray(colors) && colors.some(c => typeof c === 'string' && c);
const dexSelectedColors = (masuMons, monId, colorKey) => {
  if (!colorKey || typeof colorKey !== 'object') return null;
  if (Array.isArray(colorKey.colors)) return dexHasColors(colorKey.colors) ? colorKey.colors : null;
  if (colorKey.masuId == null) return null;
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  const colors = masu ? getMasuColors(masu) : null;
  return dexHasColors(colors) ? colors : null;
};
const dexColorLabel = (masuMons, monId, colorKey) => {
  if (!dexSelectedColors(masuMons, monId, colorKey)) return '元の色';
  if (Array.isArray(colorKey.colors)) return '染めてみた色';
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  return masu?.name || 'マスモン';
};
const DexColorSwatches = ({
  colors
}) => dexHasColors(colors) ? React.createElement("span", {
  className: "flex -space-x-1 shrink-0",
  "aria-hidden": "true"
}, colors.filter(Boolean).slice(0, 5).map((c, i) => React.createElement("span", {
  key: i,
  className: "w-3.5 h-3.5 rounded-full border border-black/40",
  style: {
    background: getColorSwatchHex(c)
  }
}))) : React.createElement("span", {
  className: "w-3.5 h-3.5 rounded-full border border-white/40 bg-gradient-to-br from-white/70 to-slate-500 shrink-0",
  "aria-hidden": "true"
});
const DexSideLabel = ({
  text
}) => {
  const i = String(text).indexOf(' ');
  const icon = i > 0 ? text.slice(0, i) : '';
  const label = i > 0 ? text.slice(i + 1) : text;
  return React.createElement(React.Fragment, null, icon && React.createElement("span", {
    className: "text-[12px] leading-none",
    "aria-hidden": "true"
  }, icon), React.createElement("span", {
    className: "text-[10px] leading-tight whitespace-nowrap"
  }, label));
};
const DexColorPickButton = ({
  masuMons,
  mon,
  value,
  onOpen
}) => React.createElement("button", {
  type: "button",
  "data-dex-color-open": true,
  "aria-label": `色の見本: ${dexColorLabel(masuMons, mon.id, value)}(押すとマスモンを選べます)`,
  onClick: () => {
    Audio_.se.tap();
    onOpen();
  },
  className: `w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black active:scale-95 ${dexSelectedColors(masuMons, mon.id, value) ? 'border-amber-300 bg-amber-700 text-white' : 'border-white/15 bg-slate-900 text-amber-100/90'}`
}, React.createElement("span", {
  className: "flex items-center gap-1 text-[10px] text-amber-200/90"
}, React.createElement(DexColorSwatches, {
  colors: dexSelectedColors(masuMons, mon.id, value)
}), "色 ▾"), React.createElement("span", {
  className: "block w-full truncate text-[10px] leading-tight"
}, dexColorLabel(masuMons, mon.id, value)));
const DexMasuColorSheet = ({
  masuMons,
  mon,
  value,
  onSelect,
  onClose
}) => {
  const list = dexMasuListOf(masuMons, mon.id);
  const current = dexSelectedColors(masuMons, mon.id, value) ? value : null;
  const row = (key, on, disabled, icon, title, sub, onClick) => React.createElement("button", {
    key: key,
    type: "button",
    "data-dex-color-choice": key,
    "aria-pressed": on,
    disabled: disabled,
    onClick: onClick,
    className: `w-full min-h-[56px] px-3 py-2 rounded-2xl border flex items-center gap-3 text-left active:scale-[.98] ${on ? 'border-amber-300 bg-amber-700/70' : 'border-white/10 bg-slate-900'} ${disabled ? 'opacity-45' : ''}`
  }, React.createElement("span", {
    className: "w-11 h-11 rounded-full overflow-hidden border border-white/20 bg-black/40 shrink-0 flex items-center justify-center"
  }, icon), React.createElement("span", {
    className: "flex-1 min-w-0"
  }, React.createElement("span", {
    className: "block text-[13px] font-black text-white truncate"
  }, title), React.createElement("span", {
    className: "mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-300 min-w-0"
  }, sub)), on && React.createElement("span", {
    className: "shrink-0 text-amber-200 text-[11px] font-black"
  }, "表示中"));
  const face = (colors, alt) => React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.iconUrl || mon.imgUrl,
    alt: alt,
    masuColors: dexHasColors(colors) ? colors : [],
    draggable: false,
    className: "w-full h-full object-cover"
  });
  const pick = key => {
    Audio_.se.tap();
    onSelect(key);
    onClose();
  };
  return React.createElement("div", {
    "data-dex-color-sheet": true,
    className: "fixed inset-0 flex items-end justify-center",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      zIndex: 31400
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "色の見本にするマスモンを選ぶ",
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-md max-h-[75dvh] flex flex-col rounded-t-3xl border-2 border-b-0 border-amber-500/70 bg-slate-950 p-4 gap-3",
    style: {
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between shrink-0"
  }, React.createElement("h3", {
    className: "text-sm font-black text-amber-100"
  }, "色の見本にするマスモン")), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll space-y-1.5"
  }, row('base', !current, false, face(null, mon.name), '元の色', React.createElement("span", null, "もとのイラストの色"), () => pick(null)), Array.isArray(value?.colors) && dexHasColors(value.colors) && row('try', true, false, face(value.colors, '染めてみた色'), '染めてみた色', React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
    colors: value.colors
  }), React.createElement("span", null, "「染めてみる」で決めた色")), () => pick(value)), list.map(masu => {
    const colors = getMasuColors(masu);
    const has = dexHasColors(colors);
    const on = !!current && current.masuId != null && String(current.masuId) === String(masu.id);
    return row(`masu-${masu.id}`, on, !has, face(colors, masu.name || mon.name), masu.name || mon.name, has ? React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
      colors: colors
    }), React.createElement("span", {
      className: "truncate"
    }, "このマスモンの色")) : React.createElement("span", null, "まだ色を付けていません"), () => pick({
      masuId: masu.id
    }));
  }), list.length === 0 && React.createElement("p", {
    className: "text-center text-[11px] font-bold text-slate-400 py-3"
  }, "この種のマスモンはまだいません。「染めてみる」で好きな色を試せます。")), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる")));
};
const DexTryDyeSheet = ({
  mon,
  draft,
  onChange,
  onCustom,
  onApply,
  onReset,
  onClose
}) => React.createElement("div", {
  "data-dex-try-dye": true,
  className: "fixed inset-0 flex items-center justify-center p-4",
  style: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    zIndex: 31500,
    paddingTop: 'calc(1rem + env(safe-area-inset-top))',
    paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
  },
  role: "dialog",
  "aria-modal": "true",
  "aria-label": `${mon.name}を染めてみる`
}, React.createElement("div", {
  className: "bg-slate-900 border-2 border-fuchsia-500 rounded-3xl p-4 w-full max-w-sm [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl [@media(orientation:landscape)_and_(max-height:500px)]:p-3 flex flex-col gap-2.5 shadow-2xl max-h-full overflow-hidden"
}, React.createElement("div", {
  className: "flex items-center justify-between shrink-0"
}, React.createElement("h3", {
  className: "text-sm font-black text-white"
}, "🎨 ", mon.name, "を染めてみる")), React.createElement("div", {
  "data-dex-try-dye-body": true,
  className: "flex-1 min-h-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:gap-3"
}, React.createElement("div", {
  className: "shrink-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:w-[40%] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement("div", {
  className: "h-36 shrink-0 flex items-center justify-center rounded-2xl bg-black/30 border border-white/5 [@media(orientation:landscape)_and_(max-height:500px)]:h-auto [@media(orientation:landscape)_and_(max-height:500px)]:flex-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement(DyedMonsterImage, {
  baseId: mon.id,
  src: mon.imgUrl || mon.iconUrl,
  alt: mon.name,
  masuColors: draft,
  draggable: false,
  className: "h-full aspect-square max-w-full object-contain"
})), React.createElement("div", {
  className: "text-[10px] text-fuchsia-200 font-bold text-center shrink-0"
}, "見るだけの機能です。マスモンの色は変わらず、アイテムも使いません。"), dyeRegionCount(mon.id) === 1 && React.createElement("div", {
  className: "text-[9px] text-slate-400 font-bold text-center shrink-0"
}, "このモンスターは全身をまとめて染めます")), React.createElement("div", {
  className: "flex-1 min-h-0 min-w-0 flex flex-col gap-2.5"
}, React.createElement("div", {
  className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
}, React.createElement(DyeRegionColorControls, {
  baseId: mon.id,
  colors: draft,
  onChange: onChange,
  onCustom: onCustom
})), React.createElement("div", {
  className: "flex gap-2 shrink-0"
}, React.createElement("button", {
  type: "button",
  onClick: onReset,
  className: "flex-1 min-h-[44px] bg-slate-800 text-slate-300 rounded-xl font-black text-xs"
}, "元の色に戻す"), React.createElement("button", {
  type: "button",
  "data-dex-try-apply": true,
  onClick: onApply,
  className: "flex-1 min-h-[44px] rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95"
}, "この色で見る")))), React.createElement("button", {
  type: "button",
  onClick: onClose,
  className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
}, "閉じる")));
function MonsterAttackPreviewScreen({
  dexMonsterId,
  dexAttackPreview,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  onMissing,
  onBackToDetail,
  onStopPreview,
  onPlayPreview
}) {
  const [idleMotion] = useDexIdleMotion();
  const monsters = dexMonsterList();
  const mon = monsters.find(m => m.id === dexMonsterId) || null;
  if (!mon || !unlockedMonsterIds.includes(mon.id)) {
    onMissing();
    return null;
  }
  const atkMotion = mon.atkMotion || 'default';
  const playing = dexAttackPreview?.monsterId === mon.id ? dexAttackPreview : null;
  const previewAnim = playing ? playing.anim : null;
  const playingKind = playing ? playing.kind : null;
  const backToDetail = () => {
    onStopPreview();
    onBackToDetail();
  };
  const playAttackPreview = async (kind, skillName = null) => {
    if (playingKind) return;
    await onPlayPreview(mon, kind, atkMotion, skillName);
  };
  const skillMotionLists = skillMotionListsOf(mon);
  const kindButton = (kind, label) => React.createElement("button", {
    key: kind,
    type: "button",
    "data-attack-preview-play": kind,
    onClick: () => {
      Audio_.se.tap();
      playAttackPreview(kind);
    },
    disabled: !!playingKind,
    className: `flex-1 min-w-0 min-h-[52px] rounded-xl border px-2 text-[12px] font-black active:scale-95 disabled:opacity-40 ${playingKind === kind ? 'border-cyan-200 bg-cyan-700 text-white' : 'border-cyan-400/60 bg-slate-900 text-cyan-100'}`
  }, playingKind === kind ? '再生中…' : label);
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: `${mon.name}の攻撃アクション`,
    accent: "text-amber-100",
    note: "Attack Action",
    onBack: backToDetail,
    backLabel: "図鑑の詳細へ戻る"
  }), React.createElement("div", {
    "data-attack-preview-stage": true,
    className: "relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-cyan-500/60 bg-gradient-to-b from-slate-900 to-slate-950"
  }, React.createElement("div", {
    "data-attack-preview-art": true,
    className: "absolute left-1/2",
    style: {
      bottom: '11%',
      width: 'clamp(132px, 44vw, 184px)',
      height: 'clamp(132px, 44vw, 184px)',
      transform: 'translateX(-50%) scale(1.15)',
      transformOrigin: 'bottom center'
    }
  }, React.createElement(BattleAttackMotionPreview, {
    image: mon.imgUrl ? withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, mon.name, false, dexSelectedColors(masuMons, mon.id, dexColorKey)), {
      enabled: idleMotion && monsterIdleAllowedDuring(previewAnim),
      fill: true,
      own: true
    }) : React.createElement(DexMonsterArt, {
      mon: mon,
      alt: mon.name
    }),
    anim: previewAnim,
    baseId: mon.id
  })), playingKind === 'unique' && previewAnim && React.createElement(SpecialMoveFx, {
    compact: true,
    slotSkill: {
      slotIndex: -1,
      name: playing.skillName || mon.unique?.names?.[0] || '必殺技',
      type: 'unique',
      sig: !playing.skillName
    },
    attackAnim: previewAnim,
    mon: mon,
    ownerId: mon.id
  }), React.createElement("span", {
    className: "absolute bottom-2 left-0 right-0 text-center text-[10px] font-bold text-slate-400"
  }, "バトルと同じ演出です（ダメージや性能は変わりません）")), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement("div", {
    className: "w-full max-w-md mx-auto flex gap-2"
  }, kindButton('normal', '通常攻撃'), kindButton('unique', '固有技')), React.createElement(SkillMotionPicker, {
    lists: skillMotionLists,
    playingName: playing?.skillName || null,
    disabled: !!playingKind,
    onPlay: (kind, name) => playAttackPreview(kind, name)
  })));
}
function MonsterTypeBadge({
  monId,
  size = 'sm',
  compact = false
}) {
  if (!monsterTypeProtoOn()) return null;
  const t = monsterTypeOf(monId);
  const chip = (key, isSub) => {
    const d = MONSTER_TYPES[key];
    const iconOnly = isSub && compact;
    return React.createElement("span", {
      key: `${isSub ? 'sub' : 'main'}-${key}`,
      "data-monster-type": key,
      "data-monster-type-sub": isSub ? 'true' : undefined,
      title: `${isSub ? 'サブ' : 'メイン'}タイプ：${d.label}(${d.note})`,
      className: `inline-flex items-center gap-0.5 rounded-full border ${compact ? 'px-1' : 'px-1.5'} py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${isSub ? 'border-white/15 bg-white/5 text-slate-300' : 'border-amber-300/50 bg-amber-500/15 text-amber-100'}`
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, cardIconNode(d.icon, 10)), iconOnly ? React.createElement("span", {
      className: "sr-only"
    }, d.label) : d.label);
  };
  return React.createElement("span", {
    "data-monster-type-badge": monId,
    className: `inline-flex max-w-full flex-wrap items-center justify-center ${compact ? 'gap-0.5' : 'gap-1'}`
  }, chip(t.main, false), t.sub && chip(t.sub, true));
}
const DEX_STATUS_STYLE = {
  owned: 'border-amber-300/60 bg-amber-500/15 text-amber-100',
  locked: 'border-sky-300/50 bg-sky-500/15 text-sky-100',
  draft: 'border-fuchsia-300/50 bg-fuchsia-500/15 text-fuchsia-100'
};
const DexStatusTag = ({
  status,
  size = 'sm',
  announced = false
}) => {
  const found = DEX_ENTRY_STATUSES.find(s => s.id === status) || DEX_ENTRY_STATUSES[0];
  const def = announced && found.id === 'draft' ? {
    ...found,
    label: '近日実装'
  } : found;
  return React.createElement("span", {
    "data-dex-status-tag": def.id,
    className: `inline-flex items-center rounded-full border px-1.5 py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${DEX_STATUS_STYLE[def.id]}`
  }, def.label);
};
const dexListScrollMemo = {
  filter: null,
  top: 0
};
function MonsterDexScreen({
  dexLineageFilter,
  unlockedMonsterIds,
  onSelectLineage,
  onOpenDetail,
  onBackToManagement
}) {
  const monsters = dexMonsterList();
  const unlockedCount = monsters.filter(mon => unlockedMonsterIds.includes(mon.id)).length;
  const entries = dexScreenEntries(unlockedMonsterIds);
  const filters = dexScreenMainLineages();
  const shown = dexLineageFilter === 'all' ? entries : entries.filter(mon => dexEntryLineageOf(mon).main.id === dexLineageFilter);
  const sections = DEX_ENTRY_STATUSES.map(s => ({
    ...s,
    list: shown.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === s.id)
  })).filter(s => s.list.length > 0);
  const chipClass = on => `shrink-0 snap-start min-h-[44px] px-3 rounded-xl border text-[11px] font-black whitespace-nowrap active:scale-95 ${on ? 'bg-amber-600 border-amber-300 text-white' : 'bg-slate-900 border-white/10 text-amber-200/80'}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      dexListScrollMemo.top = 0;
      onBackToManagement();
    },
    backLabel: "M/B管理"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "monsterDex",
    compact: true
  })), React.createElement(MbBand, {
    plate: React.createElement(React.Fragment, null, React.createElement("span", {
      "data-dex-count": true
    }, "図鑑登録数 ", React.createElement("b", {
      className: "tabular-nums"
    }, unlockedCount), " / ", entries.length), React.createElement("span", {
      "data-dex-count-breakdown": true,
      className: "text-[11px]"
    }, DEX_ENTRY_STATUSES.map(st => {
      const n = entries.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === st.id).length;
      return n > 0 ? `${st.label} ${n}` : null;
    }).filter(Boolean).join('・')))
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2 flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1",
    role: "group",
    "aria-label": "主血統で絞り込む",
    "data-dex-lineage-chips": true,
    style: {
      WebkitMaskImage: 'linear-gradient(to right,#000 82%,transparent)',
      maskImage: 'linear-gradient(to right,#000 82%,transparent)'
    }
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": dexLineageFilter === 'all',
    onClick: () => onSelectLineage('all'),
    className: chipClass(dexLineageFilter === 'all')
  }, "全て"), filters.map(lineage => React.createElement("button", {
    key: lineage.id,
    type: "button",
    "aria-pressed": dexLineageFilter === lineage.id,
    onClick: () => onSelectLineage(lineage.id),
    className: chipClass(dexLineageFilter === lineage.id)
  }, lineage.name)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0",
    ref: el => {
      if (!el || !el.parentElement || !el.previousElementSibling) return;
      el.style.width = `${Math.max(0, el.parentElement.clientWidth - el.previousElementSibling.offsetWidth - 6)}px`;
    }
  })), React.createElement("div", {
    "data-dex-list": true,
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto`,
    ref: el => {
      if (!el || el.dataset.dexScrollRestored) return;
      el.dataset.dexScrollRestored = '1';
      if (dexListScrollMemo.filter === dexLineageFilter && dexListScrollMemo.top > 0) el.scrollTop = dexListScrollMemo.top;
    }
  }, sections.map(section => React.createElement("section", {
    key: section.id,
    "data-dex-section": section.id,
    className: "pb-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2 mb-1.5"
  }, React.createElement(DexStatusTag, {
    status: section.id,
    size: "md"
  }), React.createElement("span", {
    "data-dex-section-count": true,
    className: "text-[11px] font-mono font-black text-amber-100 tabular-nums"
  }, section.list.length, React.createElement("span", {
    className: "text-slate-400 text-[10px]"
  }, "体")), React.createElement("span", {
    className: "flex-1 h-px bg-amber-500/25",
    "aria-hidden": "true"
  })), React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, section.list.map(mon => {
    const unlocked = section.id === 'owned';
    const iconSrc = mon.iconUrl || mon.imgUrl || '';
    const category = unlocked ? monsterCategoryOf(mon.id) : null;
    return React.createElement("button", {
      key: mon.id,
      type: "button",
      "data-dex-entry": true,
      "data-dex-entry-status": section.id,
      "aria-label": `${mon.name}の図鑑を見る`,
      onClick: e => {
        const list = e.currentTarget.closest('[data-dex-list]');
        dexListScrollMemo.filter = dexLineageFilter;
        dexListScrollMemo.top = list ? list.scrollTop : 0;
        onOpenDetail(mon.id);
      },
      className: `${MB_CARD_CLASS} is-tap min-h-[124px] ${section.id === 'owned' ? '' : 'opacity-80'}`
    }, React.createElement(DexMonsterIcon, {
      src: iconSrc
    }), React.createElement("div", {
      className: "text-[11px] font-black truncate w-full text-center leading-tight text-amber-100"
    }, mon.name), unlocked ? React.createElement("div", {
      className: "text-[10px] font-black text-amber-400/80 leading-tight"
    }, monsterCategoryName(category)) : React.createElement(DexStatusTag, {
      status: section.id,
      announced: dexDraftAnnounced(mon)
    }), unlocked && React.createElement(MonsterTypeBadge, {
      monId: mon.id,
      compact: true
    }));
  })))), shown.length === 0 && React.createElement(ScreenEmpty, {
    emoji: "📖",
    lines: ['この血統のモンスターはまだいません。']
  })));
}
function MonsterDexDetailScreen({
  dexMonsterId,
  dexTab,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  onSelectColor,
  tryDyeDraft,
  onOpenTryDye,
  onTryDyeChange,
  onTryDyeCustom,
  onTryDyeReset,
  onCloseTryDye,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  swipeRef,
  onMissing,
  onBackToList,
  onOpenAttackPreview,
  onSelectMonster,
  onSelectTab,
  onStopPreview
}) {
  const [idleMotion, toggleIdleMotion] = useDexIdleMotion();
  const monsters = dexScreenEntries(unlockedMonsterIds);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const index = monsters.findIndex(m => m.id === dexMonsterId);
  const mon = index >= 0 ? monsters[index] : null;
  if (!mon) {
    onMissing();
    return null;
  }
  const status = dexEntryStatusOf(mon, unlockedMonsterIds);
  const unlocked = status === 'owned';
  const {
    main,
    sub
  } = dexEntryLineageOf(mon);
  const category = dexEntryCategoryOf(mon);
  const categoryClass = category === 'rare' ? 'bg-amber-600 text-white' : category === 'pure' ? 'bg-emerald-700 text-white' : 'bg-indigo-700 text-white';
  const stopDexAttackPreview = onStopPreview;
  const go = delta => {
    stopDexAttackPreview();
    const next = monsters[(index + delta + monsters.length) % monsters.length];
    if (!next) return;
    onSelectMonster(next.id);
    Audio_.se.tap();
  };
  const lineageChip = lineage => React.createElement(DexLineageChip, {
    lineage: lineage,
    iconUrl: lineageIconUrl(lineage),
    faceMon: lineage && lineage.monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[lineage.monId] || null
  });
  const tabs = [['basic', '基本'], ['stats', '能力'], ['skills', '技']];
  const tab = tabs.some(([id]) => id === dexTab) ? dexTab : 'basic';
  const row = (label, value, {
    block = false
  } = {}) => block ? React.createElement("div", {
    className: "border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "block text-[10px] font-black text-amber-300/90"
  }, label), React.createElement("span", {
    className: "mt-1 block text-[11px] font-bold leading-relaxed text-white break-words"
  }, value)) : React.createElement("div", {
    className: "flex items-start justify-between gap-3 border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300/90 shrink-0"
  }, label), React.createElement("span", {
    className: "text-[11px] font-bold text-white min-w-0 break-words"
  }, value));
  const skillPills = (list, accent) => React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, list.map(skill => React.createElement("div", {
    key: skill.lvl,
    className: `min-w-0 rounded-xl border px-2 py-1.5 ${accent}`
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-1.5 min-w-0"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-white truncate min-w-0"
  }, skill.name), React.createElement("span", {
    className: "text-[10px] font-mono font-black text-amber-300 shrink-0"
  }, "Lv.", skill.lvl)), React.createElement("div", {
    className: "flex items-center gap-2 mt-0.5 text-[10px] font-mono font-black text-slate-400"
  }, React.createElement("span", {
    className: "text-red-300"
  }, "威力", skill.power), React.createElement("span", {
    className: "text-amber-300"
  }, "消費ガッツ", skill.guts), React.createElement("span", {
    className: "text-yellow-300"
  }, "会心", skill.crit, "%")))));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      stopDexAttackPreview();
      onBackToList();
    },
    backLabel: "図鑑一覧へ戻る",
    right: React.createElement("span", {
      className: "text-[11px] font-mono font-black text-amber-200/80 tabular-nums"
    }, index + 1, " / ", monsters.length)
  }), React.createElement("div", {
    "data-dex-body": true,
    className: "flex-1 min-h-0 flex flex-col [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:items-center [@media(orientation:landscape)_and_(max-height:500px)]:gap-2"
  }, React.createElement("div", {
    "data-dex-stage": true,
    className: "shrink-0 w-full max-w-md mx-auto flex items-center gap-1 px-1.5 py-1.5 h-[clamp(176px,26dvh,226px)] [@media(orientation:landscape)_and_(max-height:500px)]:w-[46%] [@media(orientation:landscape)_and_(max-height:500px)]:h-[clamp(176px,70dvh,240px)]",
    onTouchStart: e => {
      swipeRef.current = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    },
    onTouchEnd: e => {
      const from = swipeRef.current;
      swipeRef.current = null;
      if (from == null) return;
      const to = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : from;
      const dx = to - from;
      if (Math.abs(dx) >= 48) go(dx < 0 ? 1 : -1);
    }
  }, React.createElement("div", {
    "data-dex-side": "left",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, mon.imgUrl && monsterIdleRigOf(mon.id) ? React.createElement("button", {
    type: "button",
    "data-dex-idle-toggle": true,
    "aria-pressed": idleMotion,
    onClick: () => {
      Audio_.se.tap();
      toggleIdleMotion();
    },
    className: `w-full max-w-[124px] min-h-[44px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black shadow-lg active:scale-95 ${idleMotion ? 'border-amber-300/60 bg-slate-950/85 text-amber-100' : 'border-white/20 bg-slate-800 text-slate-300'}`
  }, React.createElement(DexSideLabel, {
    text: idleMotion ? '⏸ 動きを止める' : '▶ 動かす'
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-prev": true,
    "aria-label": "前のモンスター",
    onClick: () => go(-1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronLeft, {
    size: 22
  })), unlocked ? React.createElement(DexColorPickButton, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onOpen: () => setColorSheetOpen(true)
  }) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  })), React.createElement("div", {
    "data-dex-art": true,
    className: "relative shrink-0 aspect-square flex items-center justify-center",
    style: {
      height: 'clamp(152px, 22dvh, 190px)'
    }
  }, unlocked ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion,
    colors: dexSelectedColors(masuMons, mon.id, dexColorKey)
  }) : mon.imgUrl ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion
  }) : React.createElement(DexMonsterArt, {
    mon: mon,
    alt: "立ち絵のないモンスター",
    hidden: true
  })), React.createElement("div", {
    "data-dex-side": "right",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-attack-preview": true,
    onClick: () => {
      stopDexAttackPreview();
      Audio_.se.tap();
      onOpenAttackPreview();
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-cyan-300/60 bg-slate-950/85 font-black text-cyan-100 shadow-lg active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "▶ 攻撃アクション"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-next": true,
    "aria-label": "次のモンスター",
    onClick: () => go(1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronRight, {
    size: 22
  })), unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-color-try": true,
    onClick: () => {
      Audio_.se.tap();
      onOpenTryDye(dexSelectedColors(masuMons, mon.id, dexColorKey) || []);
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-fuchsia-400/60 bg-slate-950/85 font-black text-fuchsia-100 active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "🎨 染めてみる"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }))), unlocked && colorSheetOpen && React.createElement(DexMasuColorSheet, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onSelect: onSelectColor,
    onClose: () => setColorSheetOpen(false)
  }), unlocked && Array.isArray(tryDyeDraft) && React.createElement(DexTryDyeSheet, {
    mon: mon,
    draft: tryDyeDraft,
    onChange: onTryDyeChange,
    onCustom: onTryDyeCustom,
    onReset: () => {
      Audio_.se.tap();
      onTryDyeReset();
    },
    onClose: onCloseTryDye,
    onApply: () => {
      Audio_.se.tap();
      onSelectColor(dexHasColors(tryDyeDraft) ? {
        colors: tryDyeDraft.slice()
      } : null);
      onCloseTryDye();
    }
  }), React.createElement("div", {
    className: "flex-1 min-h-0 pt-3 [@media(orientation:landscape)_and_(max-height:500px)]:pt-0 [@media(orientation:landscape)_and_(max-height:500px)]:self-stretch [@media(orientation:landscape)_and_(max-height:500px)]:py-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-w-0"
  }, React.createElement("div", {
    className: "w-full max-w-md mx-auto h-full flex flex-col min-h-0 rounded-2xl border border-amber-500/60 bg-gradient-to-b from-amber-950/50 to-slate-950 p-3"
  }, React.createElement("div", {
    className: "shrink-0 text-center text-[17px] font-black text-amber-100 truncate"
  }, mon.name), unlocked && monsterTypeProtoOn() && React.createElement("div", {
    "data-dex-type-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(MonsterTypeBadge, {
    monId: mon.id,
    size: "md"
  })), !unlocked && React.createElement("div", {
    "data-dex-status-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(DexStatusTag, {
    status: status,
    size: "md",
    announced: dexDraftAnnounced(mon)
  })), React.createElement("div", {
    "data-dex-lineage-row": true,
    className: "shrink-0 mt-2 grid items-center gap-1.5",
    style: {
      gridTemplateColumns: 'auto minmax(0,1fr) auto minmax(0,1fr) auto'
    }
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300 shrink-0"
  }, "血統"), lineageChip(main), React.createElement("span", {
    className: "text-[12px] font-black text-amber-300 shrink-0 text-center"
  }, "×"), lineageChip(sub), React.createElement("span", {
    "data-dex-category": true,
    className: `shrink-0 min-w-[42px] text-center text-[10px] font-black px-1.5 py-1 rounded-full ${categoryClass}`
  }, monsterCategoryName(category))), React.createElement("div", {
    "data-dex-desc": true,
    className: "shrink-0 mt-2 overflow-y-auto mh-scroll text-[11px]",
    style: {
      height: 'calc(1.625em * 3)'
    }
  }, React.createElement("p", {
    className: "font-bold leading-relaxed text-slate-200 break-words whitespace-pre-line"
  }, helpWrap(dexEntryDescription(mon)))), unlocked ? React.createElement(React.Fragment, null, React.createElement(ScreenTabs, {
    className: "mt-2",
    value: tab,
    onChange: onSelectTab,
    items: tabs.map(([id, label]) => ({
      id,
      label,
      color: '#d97706'
    }))
  }), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll pr-0.5"
  }, tab === 'basic' && React.createElement("div", {
    "data-dex-tab-basic": true
  }, row('主血統', main.name), row('副血統', sub.name), row('区分', monsterCategoryName(category)), row('勇者特性', mon.trait || 'なし'), row('特性の効果', mon.traitDesc || '特性なし', {
    block: true
  })), tab === 'stats' && React.createElement("div", {
    "data-dex-tab-stats": true
  }, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1"
  }, "その種の基礎能力（育てたマスモンの値ではありません）"), row('ライフ', mon.baseHp), row('ちから', mon.baseAtk), row('丈夫さ', mon.baseDef), row('ガッツ', mon.baseGuts), React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mt-2 mb-1"
  }, "間合い適性"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, RANGE_LABELS.map((label, i) => {
    const grade = mon.distAptitude && mon.distAptitude[i] || 'C';
    return React.createElement("div", {
      key: label,
      className: "flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/30 py-1.5 text-center"
    }, React.createElement("span", {
      className: `rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${RANGE_STYLES[i].labelBg}`
    }, label), React.createElement("span", {
      className: `w-[86%] rounded-xl border py-0.5 text-[13px] font-mono font-black leading-none ${DIST_APTITUDE_COLOR[grade] || DIST_APTITUDE_COLOR.C}`
    }, grade));
  }))), tab === 'skills' && React.createElement("div", {
    "data-dex-tab-skills": true,
    className: "space-y-2"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "通常技"), skillPills(getAtkSkillLevels(mon), 'border-white/10 bg-red-950/25')), React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "固有技（進化段階）"), skillPills(getUniqueSkillLevels(mon), 'border-white/10 bg-amber-950/30'), React.createElement("div", {
    className: "text-[11px] text-slate-300 font-bold leading-relaxed mt-1.5 italic break-words"
  }, "\"", mon.unique?.effectDesc || '', "\"")), (() => {
    const heroExDef = typeof tacticsExDefOf === 'function' ? tacticsExDefOf(mon.id) : null;
    if (!heroExDef) return null;
    const supportExDef = heroExDef.supportKey ? tacticsExDefOf(heroExDef.supportKey) : null;
    const exRows = supportExDef ? [[heroExDef, '勇者のとき'], [supportExDef, '共モンのとき']] : [[heroExDef, '']];
    return React.createElement("div", {
      className: "flex flex-col gap-2"
    }, exRows.map(([exDef, roleLabel]) => {
      const durationLabel = exDef.duration === 'turns' ? `${exDef.turns}ターン` : {
        turn: 'そのターン',
        wave: 'そのWAVE',
        style: '再使用まで'
      }[exDef.duration] || String(exDef.duration || '—');
      return React.createElement("div", {
        key: exDef.id || exDef.name,
        "data-dex-ex-skill": true,
        "data-dex-ex-role": roleLabel || undefined,
        className: "rounded-xl border border-violet-400/40 bg-violet-950/25 p-2"
      }, React.createElement("div", {
        className: "flex items-center justify-between gap-2"
      }, React.createElement("div", {
        className: "text-[10px] font-black text-violet-300 tracking-widest"
      }, "EXスキル", roleLabel && React.createElement("span", {
        className: "ml-1.5 rounded-full bg-violet-800/60 px-1.5 py-0.5 text-[9px] text-violet-100 tracking-normal"
      }, roleLabel)), React.createElement("div", {
        className: "text-[9px] font-black text-violet-200/80"
      }, "タクティクス専用")), React.createElement("div", {
        className: "mt-0.5 text-[12px] font-black text-white"
      }, "EX《", exDef.name, "》"), React.createElement("div", {
        className: "mt-1 text-[10px] font-bold text-slate-200"
      }, React.createElement(ExDescText, {
        text: exDef.desc
      })), React.createElement("div", {
        className: "mt-1.5 flex flex-wrap gap-1 text-[9px] font-black text-slate-300"
      }, React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "回数 ", React.createElement("b", {
        className: "text-white"
      }, exDef.unlimited ? '無制限' : `${exDef.usesPerWave ? '各WAVE ' : 'ラン'}${exDef.maxUses}回`)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "効果時間 ", React.createElement("b", {
        className: "text-white"
      }, durationLabel)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "通常カード ", React.createElement("b", {
        className: "text-white"
      }, exDef.withCards ? '併用可' : '併用不可'))));
    }));
  })()))) : React.createElement("div", {
    className: "flex-1 min-h-0 flex items-center justify-center"
  }, React.createElement(ScreenEmpty, {
    emoji: status === 'draft' ? '🛠️' : '🔒',
    lines: status === 'draft' ? ['まだ仲間にできないモンスターです', '能力・技・特性は、まだ記録されていません。'] : ['まだ入手していないモンスターです', 'マーケットで円盤石を手に入れて解放すると、能力・技・特性が図鑑に記録されます。']
  }))))));
}
