function MasuAutoEnhanceScreen({
  applyAutoEnhanceNow,
  askConfirm,
  autoEnhanceLog,
  getMasuMon,
  masuMonDetail,
  moveAutoEnhanceOrder,
  onBack,
  onMissing,
  onOpenNormalEnhance,
  onOpenTranscendEnhance,
  renderPowerBadge,
  updateAutoEnhance
}) {
  const [limitDraft, setLimitDraft] = useState(null);
  const [draftSettings, setDraftSettings] = useState(null);
  const [appliedLines, setAppliedLines] = useState(null);
  const masu = getMasuMon(masuMonDetail.id) || masuMonDetail;
  const base = ALL_PLAYER_MONSTERS[masu.baseId];
  if (!base) {
    onMissing();
    return null;
  }
  const savedSettings = normalizeMasuAutoEnhance(masu.autoEnhance);
  const settings = draftSettings || savedSettings;
  const dirty = !!draftSettings;
  const points = Math.max(0, Math.floor(Number(masu.distAptPoints) || 0));
  const resolvedApt = resolveMasuDistAptitude(masu, base);
  const baseApt = masuTranscendBaseAptitude(masu, base);
  const individual = resolveMasuIndividualStats(masu, base);
  const statTargets = dirty ? settings.statTargets : autoEnhanceStatTargetsOf(masu, base);
  const baseStatOf = key => Math.max(0, Math.floor(Number(individual[key]) || 0));
  const spentStatOf = key => Math.max(0, Number(masu.statPoints?.[key]) || 0);
  const currentStatOf = key => baseStatOf(key) + spentStatOf(key);
  const hasTarget = dirty ? settings.statTargets && Object.values(settings.statTargets).some(v => v === null || v > 0) || settings.aptLimits.some(v => v !== null) : autoEnhanceHasTarget(masu, base);
  const awaitsReset = masuAwaitsBondResetReallocation(masu);
  const planned = buildMasuAutoEnhancePlan({
    ...masu,
    autoEnhance: {
      ...settings,
      enabled: true
    }
  }, base);
  const plannedLines = planned ? describeAutoEnhancePlan(planned.plan) : [];
  const log = (autoEnhanceLog || []).filter(entry => String(entry.masuId) === String(masu.id));
  const statTargetText = key => {
    if (limitDraft && limitDraft.key === key) return limitDraft.text;
    const goal = statTargets[key];
    return goal === null ? '' : String(goal);
  };
  const updateDraft = patch => {
    const from = draftSettings || {
      ...savedSettings,
      statTargets: autoEnhanceStatTargetsOf(masu, base)
    };
    setDraftSettings(normalizeMasuAutoEnhance({
      ...from,
      ...patch,
      version: AUTO_ENHANCE_SETTINGS_VERSION
    }));
    setAppliedLines(null);
  };
  const commitStatTarget = key => {
    if (!limitDraft || limitDraft.key !== key) return;
    const text = limitDraft.text.trim();
    setLimitDraft(null);
    const digits = text.replace(/[^0-9]/g, '');
    updateDraft({
      statTargets: {
        ...statTargets,
        [key]: digits === '' ? null : Number(digits)
      }
    });
  };
  const setStatTarget = (key, value) => {
    setLimitDraft(null);
    updateDraft({
      statTargets: {
        ...statTargets,
        [key]: value
      }
    });
  };
  const setAptLimit = (index, grade) => {
    const aptLimits = [...settings.aptLimits];
    aptLimits[index] = grade;
    updateDraft({
      aptLimits
    });
  };
  const captureCurrent = () => {
    const captured = buildAutoEnhanceLimitsFromCurrent(masu, base);
    if (captured) {
      setLimitDraft(null);
      updateDraft(captured);
    }
  };
  const applyPreset = kind => {
    setLimitDraft(null);
    const allStat = {
      hp: null,
      atk: null,
      def: null,
      guts: null
    };
    const noStat = {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    };
    const allApt = ['M', 'M', 'M', 'M'];
    const noApt = [null, null, null, null];
    const patch = kind === 'all' ? {
      statTargets: allStat,
      aptLimits: allApt
    } : kind === 'stat' ? {
      statTargets: allStat,
      aptLimits: noApt
    } : {
      statTargets: noStat,
      aptLimits: allApt
    };
    updateDraft({
      enabled: true,
      ...patch
    });
  };
  const toggleEnabled = () => {
    if (!settings.enabled && !hasTarget) {
      applyPreset('all');
      return;
    }
    updateDraft({
      enabled: !settings.enabled
    });
  };
  const clearAll = () => {
    setLimitDraft(null);
    updateDraft({
      statTargets: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      },
      aptLimits: [null, null, null, null]
    });
  };
  const moveOrder = (target, direction) => {
    const from = settings.order.indexOf(target);
    const to = from + (direction < 0 ? -1 : 1);
    if (from < 0 || to < 0 || to >= settings.order.length) return;
    const order = [...settings.order];
    [order[from], order[to]] = [order[to], order[from]];
    updateDraft({
      order
    });
  };
  const confirmDraft = () => {
    if (!draftSettings) return;
    const lines = draftSettings.enabled && planned && !awaitsReset ? plannedLines : [];
    updateAutoEnhance(masu.id, {
      enabled: draftSettings.enabled,
      statTargets: draftSettings.statTargets,
      aptLimits: draftSettings.aptLimits,
      order: draftSettings.order,
      distribution: draftSettings.distribution
    });
    setDraftSettings(null);
    setLimitDraft(null);
    setAppliedLines(lines);
  };
  const cancelDraft = () => {
    setDraftSettings(null);
    setLimitDraft(null);
    setAppliedLines(null);
  };
  const leave = async go => {
    if (dirty && !(await askConfirm({
      title: '変更を確定せずに戻りますか？',
      message: '確定していない設定の変更は消えます。残したいときは「確定する」を押してください。',
      confirmLabel: '破棄して戻る',
      danger: true
    }))) return;
    go();
  };
  const plannedGainOf = target => {
    if (!planned) return 0;
    const aptIndex = autoEnhanceAptIndexOf(target);
    return aptIndex != null ? planned.plan.apt[aptIndex] : (planned.plan.stat[target] || 0) * (STAT_POINT_GAIN[target] || 1);
  };
  const rowLabel = target => {
    const aptIndex = autoEnhanceAptIndexOf(target);
    return aptIndex != null ? `${RANGE_LABELS[aptIndex]}間合い適性` : STAT_POINT_KEYS[target];
  };
  const aptChoices = index => {
    const from = Math.max(0, DIST_APTITUDE_GRADES.indexOf(resolvedApt[index] || 'C'));
    return DIST_APTITUDE_GRADES.slice(from + 1);
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    style: {
      position: "absolute",
      inset: 0,
      backgroundColor: "#020617",
      zIndex: 30000
    },
    className: `absolute inset-0 overflow-hidden ${SCREEN_SHELL_CLASS}`,
    "data-auto-enhance": masu.id
  }, React.createElement(ScreenHead, {
    title: "オート強化",
    accent: "text-lime-300",
    onBack: () => leave(onBack),
    backLabel: "マスモン詳細へ戻る"
  }), React.createElement(EnhanceModeTabs, {
    current: "auto",
    onNormal: () => leave(onOpenNormalEnhance),
    onTranscend: () => leave(onOpenTranscendEnhance),
    autoOn: settings.enabled
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "masuAutoEnhance",
    compact: true
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3`
  }, React.createElement("div", {
    className: "flex items-center gap-3 bg-slate-900 border border-lime-500/40 rounded-2xl p-3"
  }, React.createElement("div", {
    className: "w-16 h-16 shrink-0 rounded-full overflow-hidden border border-lime-400/40"
  }, React.createElement(DyedMonsterImage, {
    baseId: masu.baseId,
    src: base.iconUrl,
    alt: masu.name,
    masuColors: getMasuColors(masu),
    className: "w-full h-full object-cover"
  })), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("h3", {
    className: "text-base font-black text-white truncate"
  }, masu.name), React.createElement("div", {
    className: "text-[10px] text-lime-300 font-black flex items-center gap-1"
  }, React.createElement(Sparkles, {
    size: 10
  }), "未使用の強化P ", points), React.createElement("div", {
    className: "mt-1"
  }, renderPowerBadge(masuPowerOf(masu), {
    dense: true,
    size: 'sm'
  })))), dirty && React.createElement("div", {
    "data-auto-enhance-draft": true,
    className: "rounded-2xl border-2 border-amber-400/70 bg-amber-950/30 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-amber-200"
  }, "設定を変えています（まだ保存していません）"), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold text-slate-200 leading-relaxed"
  }, !settings.enabled ? '確定するとオート強化をOFFにします。いまは何も振りません。' : awaitsReset ? '絆ポイントリセットの直後なので、確定しても自動では振りません。' : plannedLines.length > 0 ? '確定すると、いまの強化ポイントがこう上がります。' : '確定しても、いまの強化ポイントで振る先はありません。次に強化ポイントが入ったときから、この設定で振ります。'), settings.enabled && !awaitsReset && plannedLines.length > 0 && React.createElement("div", {
    className: "mt-1 space-y-0.5"
  }, plannedLines.map((line, idx) => React.createElement("div", {
    key: idx,
    className: "text-[12px] font-black text-white"
  }, "・", line)), React.createElement("div", {
    className: "text-[10px] font-bold text-slate-400"
  }, planned.used, "P を使い、", points - planned.used, "P が残ります。")), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-auto-enhance-confirm": true,
    onClick: confirmDraft,
    className: "min-h-[52px] rounded-xl bg-gradient-to-r from-lime-500 to-emerald-500 text-slate-950 font-black text-[13px] active:scale-95"
  }, "確定する"), React.createElement("button", {
    type: "button",
    "data-auto-enhance-cancel": true,
    onClick: cancelDraft,
    className: "min-h-[52px] rounded-xl bg-slate-800 border border-white/10 text-slate-200 font-black text-[13px] active:scale-95"
  }, "キャンセル"))), !dirty && appliedLines && appliedLines.length > 0 && React.createElement("div", {
    "data-auto-enhance-applied": true,
    className: "rounded-2xl border border-lime-400/60 bg-lime-950/30 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-lime-300"
  }, "こう上がりました"), React.createElement("div", {
    className: "mt-1 space-y-0.5"
  }, appliedLines.map((line, idx) => React.createElement("div", {
    key: idx,
    className: "text-[12px] font-black text-white"
  }, "・", line)))), React.createElement("div", {
    className: `rounded-2xl border p-3 shadow-xl ${settings.enabled ? 'border-lime-400/60 bg-lime-950/25' : 'border-white/10 bg-slate-900'}`
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": settings.enabled,
    onClick: toggleEnabled,
    className: `w-full min-h-[52px] rounded-xl font-black text-[13px] active:scale-95 flex items-center justify-center gap-2 ${settings.enabled ? 'bg-gradient-to-r from-lime-500 to-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`
  }, React.createElement(Sparkles, {
    size: 16
  }), settings.enabled ? 'オート強化 ON' : 'オート強化 OFF'), React.createElement("div", {
    className: "mt-2 text-[11px] font-bold leading-relaxed text-slate-300"
  }, settings.enabled ? '強化ポイントが入るたびに、下の順番で上限まで自動で振ります。バトル・スキップ・合体・限界突破・転生のあと、AUTO∞の周回中も同じように働きます。' : 'OFFのあいだ、このモンスターの強化ポイントは自動では振られません。'), settings.enabled && awaitsReset && React.createElement("div", {
    className: "mt-2 rounded-xl border border-cyan-400/60 bg-cyan-950/30 px-2.5 py-2 text-[11px] font-black text-cyan-200 leading-relaxed"
  }, "絆ポイントリセットの直後なので、いまは自動で振りません。振り直すための道具を使ったばかりなので、勝手に振ってしまわないようにしています。通常強化で振り直すか、下の「この内容でいますぐ振る」を押すと、そこから再開します。"), settings.enabled && !hasTarget && React.createElement("div", {
    className: "mt-2 rounded-xl border border-amber-500/60 bg-amber-950/30 px-2.5 py-2 text-[11px] font-black text-amber-200 leading-relaxed"
  }, "振ってよい先がまだ1つもないので、ONでも何も振られません。下で目標を決めるか、「いまの値を目標として取り込む」を押してください。"), React.createElement("div", {
    className: "mt-2 text-[10px] font-bold text-slate-400 leading-relaxed"
  }, "設定は転生しても残ります。目標まで届くと止まり、残った強化ポイントはそのまま手元に残るので、手で振ることもできます。")), React.createElement("div", {
    "data-auto-enhance-presets": true,
    className: "rounded-2xl border border-lime-500/40 bg-slate-900 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-lime-300"
  }, "簡単設定（押すと案が出て、確定でON）"), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-auto-enhance-preset": "all",
    onClick: () => applyPreset('all'),
    className: "min-h-[56px] rounded-xl bg-lime-600 text-slate-950 text-[11px] font-black active:scale-95 px-1 leading-tight"
  }, "おまかせ", React.createElement("br", null), React.createElement("span", {
    className: "text-[9px] font-bold"
  }, "全部上げる")), React.createElement("button", {
    type: "button",
    "data-auto-enhance-preset": "stat",
    onClick: () => applyPreset('stat'),
    className: "min-h-[56px] rounded-xl bg-slate-800 border border-lime-400/40 text-lime-200 text-[11px] font-black active:scale-95 px-1 leading-tight"
  }, "ステータスだけ", React.createElement("br", null), React.createElement("span", {
    className: "text-[9px] font-bold text-slate-400"
  }, "適性は振らない")), React.createElement("button", {
    type: "button",
    "data-auto-enhance-preset": "apt",
    onClick: () => applyPreset('apt'),
    className: "min-h-[56px] rounded-xl bg-slate-800 border border-lime-400/40 text-lime-200 text-[11px] font-black active:scale-95 px-1 leading-tight"
  }, "適性だけ", React.createElement("br", null), React.createElement("span", {
    className: "text-[9px] font-bold text-slate-400"
  }, "ステは振らない"))), React.createElement("div", {
    className: "mt-1.5 text-[10px] font-bold text-slate-400 leading-relaxed"
  }, "上限なしで、下の優先順位どおりに強化ポイントを使い切ります。あとから下で細かく直せます。")), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: captureCurrent,
    className: "min-h-[44px] rounded-xl bg-slate-800 border border-lime-400/40 text-lime-200 text-[11px] font-black active:scale-95 px-2 leading-tight"
  }, "いまの値を", React.createElement("br", null), "目標として取り込む"), React.createElement("button", {
    type: "button",
    onClick: clearAll,
    className: "min-h-[44px] rounded-xl bg-slate-800 border border-white/10 text-slate-300 text-[11px] font-black active:scale-95 px-2 leading-tight"
  }, "全て", React.createElement("br", null), "「振らない」に戻す")), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold leading-relaxed px-1"
  }, "「いまの値を目標として取り込む」は、このモンスターのいまの数値をそのまま目標に写します。転生する前に押しておくと、転生後の周回で同じ数値まで自動で戻ります。"), React.createElement("div", {
    className: "rounded-2xl border border-lime-500/40 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-lime-300 mb-1.5"
  }, "いまの ", points, "P の行き先"), points <= 0 ? React.createElement("div", {
    className: "text-[11px] text-slate-400 font-bold"
  }, "未使用の強化ポイントがありません。") : plannedLines.length > 0 ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "space-y-0.5"
  }, plannedLines.map((line, idx) => React.createElement("div", {
    key: idx,
    className: "text-[12px] font-black text-white"
  }, "・", line))), React.createElement("div", {
    className: "mt-1 text-[10px] font-bold text-slate-400"
  }, planned.used, "P を使い、", points - planned.used, "P が残ります。", awaitsReset && '（絆ポイントリセットの直後なので、自動では振りません）'), React.createElement("button", {
    type: "button",
    disabled: dirty,
    onClick: () => {
      applyAutoEnhanceNow(masu.id);
      setAppliedLines(plannedLines);
    },
    className: "disabled:opacity-40 mt-2 w-full min-h-[52px] rounded-xl bg-gradient-to-r from-lime-600 to-emerald-600 text-white font-black text-[13px] active:scale-95"
  }, "この内容でいますぐ振る")) : React.createElement("div", {
    className: "text-[11px] text-amber-300 font-bold"
  }, "目標まで届いているので、いまの設定では振る先がありません。")), React.createElement("div", {
    className: "bg-slate-900 border border-lime-500/40 rounded-2xl p-3 shadow-xl"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 mb-2"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-lime-300 flex items-center gap-1.5"
  }, React.createElement(Sparkles, {
    size: 14
  }), "優先順位と上限"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, settings.distribution === 'even' ? '上から1Pずつ配ります' : '上から順に埋めます')), React.createElement("div", {
    "data-auto-enhance-distribution": true,
    className: "mb-2"
  }, React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": settings.distribution !== 'even',
    onClick: () => updateDraft({
      distribution: 'order'
    }),
    className: `min-h-[44px] rounded-xl px-2 text-[11px] font-black leading-tight active:scale-95 ${settings.distribution !== 'even' ? 'bg-lime-600 text-slate-950' : 'bg-slate-800 border border-white/10 text-slate-300'}`
  }, "順番に上限まで"), React.createElement("button", {
    type: "button",
    "aria-pressed": settings.distribution === 'even',
    onClick: () => updateDraft({
      distribution: 'even'
    }),
    className: `min-h-[44px] rounded-xl px-2 text-[11px] font-black leading-tight active:scale-95 ${settings.distribution === 'even' ? 'bg-lime-600 text-slate-950' : 'bg-slate-800 border border-white/10 text-slate-300'}`
  }, "1Pずつ順番に配る")), React.createElement("div", {
    className: "mt-1.5 text-[10px] font-bold text-slate-300 leading-relaxed"
  }, settings.distribution === 'even' ? '上から順に1Pずつ配るのを繰り返します。上限に届いた項目は飛ばし、上限なしの項目が複数あれば均等に上がります。全部の上限に届くと止まり、残りは手元に残ります。' : '上の項目から順に、上限まで入れてから次へ進みます。上限なしの項目は残りを全部使うので、それより下の項目には回りません。全部の上限に届くと止まり、残りは手元に残ります。')), React.createElement("div", {
    className: "space-y-1.5"
  }, settings.order.map((target, rank) => {
    const aptIndex = autoEnhanceAptIndexOf(target);
    const isApt = aptIndex != null;
    const limit = isApt ? settings.aptLimits[aptIndex] : statTargets[target];
    const active = isApt ? limit !== null : limit === null || limit > 0;
    const gain = isApt ? 0 : STAT_POINT_GAIN[target] || 1;
    const baseValue = isApt ? 0 : baseStatOf(target);
    const spentValue = isApt ? 0 : spentStatOf(target);
    const currentValue = isApt ? 0 : currentStatOf(target);
    const neededPoints = isApt || limit === null || limit <= 0 ? 0 : Math.max(0, Math.floor((limit - currentValue) / gain));
    const choices = isApt ? aptChoices(aptIndex) : [];
    return React.createElement("div", {
      key: target,
      className: `rounded-xl p-2 border ${active ? 'border-lime-500/40 bg-black/30' : 'border-white/10 bg-black/20'}`
    }, React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, React.createElement("span", {
      className: `w-6 h-6 shrink-0 rounded-full text-[10px] font-black flex items-center justify-center ${active ? 'bg-lime-500 text-slate-950' : 'bg-slate-700 text-slate-300'}`
    }, rank + 1), React.createElement("span", {
      className: `flex-1 min-w-0 truncate text-[12px] font-black ${active ? 'text-white' : 'text-slate-400'}`
    }, rowLabel(target)), plannedGainOf(target) > 0 && React.createElement("span", {
      "data-auto-enhance-gain": true,
      className: "shrink-0 rounded-full bg-lime-500 px-2 py-0.5 text-[11px] font-black text-slate-950"
    }, isApt ? `+${plannedGainOf(target)}段階` : `+${plannedGainOf(target)}`), React.createElement("button", {
      type: "button",
      "aria-label": `${rowLabel(target)}の優先順位を上げる`,
      disabled: rank <= 0,
      onClick: () => moveOrder(target, -1),
      className: "w-11 h-11 shrink-0 rounded-xl bg-slate-700 text-sm font-black active:scale-95 disabled:bg-slate-800 disabled:opacity-30"
    }, "↑"), React.createElement("button", {
      type: "button",
      "aria-label": `${rowLabel(target)}の優先順位を下げる`,
      disabled: rank >= settings.order.length - 1,
      onClick: () => moveOrder(target, 1),
      className: "w-11 h-11 shrink-0 rounded-xl bg-slate-700 text-sm font-black active:scale-95 disabled:bg-slate-800 disabled:opacity-30"
    }, "↓")), isApt ? React.createElement("div", {
      className: "mt-1.5 flex flex-wrap items-center gap-1.5"
    }, React.createElement("span", {
      className: "text-[10px] font-bold text-slate-400 shrink-0"
    }, "いま"), React.createElement("span", {
      className: `text-[13px] font-mono font-black shrink-0 ${DIST_APTITUDE_COLOR[resolvedApt[aptIndex]]}`
    }, resolvedApt[aptIndex]), React.createElement("span", {
      className: "text-[10px] text-slate-400 shrink-0"
    }, "(元", baseApt[aptIndex], ")"), React.createElement("span", {
      className: "text-[10px] font-bold text-slate-400 shrink-0"
    }, "→ 目標"), React.createElement("select", {
      "aria-label": `${rowLabel(target)}の目標`,
      value: limit === null ? '' : limit,
      onChange: event => setAptLimit(aptIndex, event.target.value === '' ? null : event.target.value),
      className: "flex-1 basis-24 min-w-0 h-11 rounded-xl border border-lime-400/40 bg-slate-950 px-1 text-center text-[12px] font-black text-white"
    }, React.createElement("option", {
      value: ""
    }, "振らない"), limit !== null && !choices.includes(limit) && React.createElement("option", {
      value: limit
    }, limit, "（到達済み）"), choices.map(grade => React.createElement("option", {
      key: grade,
      value: grade
    }, grade, " まで")))) : React.createElement("div", {
      className: "mt-1.5 flex flex-wrap items-center gap-1.5"
    }, React.createElement("span", {
      className: "text-[10px] font-bold text-slate-400 shrink-0"
    }, "いま"), React.createElement("span", {
      className: "text-[13px] font-mono font-black text-white shrink-0"
    }, currentValue), React.createElement("span", {
      className: "text-[10px] font-bold text-slate-400 shrink-0"
    }, "→ ここまで"), React.createElement("label", {
      className: "flex flex-1 basis-16 min-w-0 items-center gap-0.5"
    }, React.createElement("input", {
      "data-auto-enhance-limit": target,
      "aria-label": `${rowLabel(target)}をいくつまで上げてよいか`,
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      enterKeyHint: "done",
      autoComplete: "off",
      placeholder: "上限なし",
      value: statTargetText(target),
      onFocus: event => event.currentTarget.select(),
      onChange: event => setLimitDraft({
        key: target,
        text: event.currentTarget.value
      }),
      onBlur: () => commitStatTarget(target),
      onKeyDown: event => {
        if (event.key === 'Enter') event.currentTarget.blur();
      },
      className: "w-full min-w-0 h-11 rounded-xl border border-lime-400/40 bg-slate-950 px-1 text-center text-[13px] font-mono font-black text-white outline-none focus:border-lime-300 placeholder:text-[10px] placeholder:text-slate-400 placeholder:font-bold"
    })), React.createElement("button", {
      type: "button",
      "aria-label": `${rowLabel(target)}を上限なしにする`,
      "aria-pressed": limit === null,
      onClick: () => setStatTarget(target, null),
      className: `w-11 h-11 shrink-0 rounded-xl text-[12px] font-black active:scale-95 ${limit === null ? 'bg-lime-500 text-slate-950' : 'bg-slate-700 text-slate-300'}`
    }, "∞"), React.createElement("button", {
      type: "button",
      "aria-label": `${rowLabel(target)}を振らないにする`,
      "aria-pressed": limit === 0,
      onClick: () => setStatTarget(target, 0),
      className: `w-11 h-11 shrink-0 rounded-xl text-[12px] font-black active:scale-95 ${limit === 0 ? 'bg-slate-500 text-slate-950' : 'bg-slate-700 text-slate-300'}`
    }, "✕")), !isApt && React.createElement("div", {
      className: "mt-1 text-[10px] font-bold text-slate-400"
    }, "素の値 ", baseValue, spentValue > 0 && React.createElement("span", {
      className: "text-emerald-400"
    }, " ＋ 強化 ", spentValue), " ／ 強化P1つで +", gain, limit === null && React.createElement("span", {
      className: "text-lime-400"
    }, " ／ 上限なし（振れるだけ振ります）"), limit !== null && limit > 0 && (neededPoints > 0 ? React.createElement("span", {
      className: "text-lime-400"
    }, " ／ 目標まで あと ", neededPoints, "P") : React.createElement("span", {
      className: "text-slate-300"
    }, " ／ 目標に届いています"))));
  })), React.createElement("div", {
    className: "mt-2 text-[10px] text-slate-400 font-bold leading-relaxed"
  }, "ステータスは「その能力を合計いくつまで上げてよいか」で決めます（画面に出ている数値そのままです）。空欄か∞で上限なし、✕で振りません。強化P1つで上がる量は決まっているので、割り切れないときは目標を超えない手前で止まります。間合い適性はいまより上の段階だけを目標に選べます。")), React.createElement("div", {
    className: "rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("div", {
    className: "text-[13px] font-black text-slate-300 mb-1.5"
  }, "直近の自動強化"), log.length <= 0 ? React.createElement(ScreenEmpty, {
    emoji: "🕒",
    lines: ['このアプリを開いてからは、まだ自動で振られていません。']
  }) : React.createElement("div", {
    className: "space-y-1"
  }, log.slice(0, 5).map((entry, idx) => React.createElement("div", {
    key: idx,
    className: "rounded-xl bg-black/40 px-2 py-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-lime-300"
  }, entry.used, "P を使いました"), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-300 leading-relaxed"
  }, entry.lines.join(' ／ ')))))), React.createElement("button", {
    type: "button",
    onClick: () => leave(onBack),
    className: "w-full min-h-[48px] rounded-xl border border-white/10 bg-slate-800 text-slate-300 font-black text-[12px] active:scale-95 mt-2"
  }, "完了")));
}
function RhythmHistoryBanner({
  event
}) {
  const src = rhythmEventBanner(event);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    setFailed(false);
    setZoom(false);
  }, [src]);
  if (!src || failed) return null;
  const name = event && event.name ? event.name : 'イベント';
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-rhythm-history-banner": true,
    onClick: () => setZoom(true),
    "aria-label": `${name}の画像を大きく見る`,
    className: "relative mb-2 block w-full overflow-hidden rounded-2xl border border-fuchsia-300/30 active:scale-[.98]"
  }, React.createElement("img", {
    src: src,
    alt: `${name}の告知`,
    onError: () => setFailed(true),
    loading: "lazy",
    decoding: "async",
    className: "block w-full landscape:max-h-[45vh] landscape:object-contain landscape:bg-black/40"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "absolute bottom-1 right-1 rounded-lg bg-black/60 px-1.5 py-0.5 text-[9px] font-black text-white"
  }, "🔍 大きく見る")), zoom && React.createElement("div", {
    "data-rhythm-history-banner-zoom": true,
    role: "dialog",
    "aria-label": `${name}の画像`,
    onClick: () => setZoom(false),
    className: "fixed inset-0 z-[300] flex flex-col items-center justify-center gap-2 bg-black/85 p-3"
  }, React.createElement("img", {
    src: src,
    alt: `${name}の告知`,
    className: "max-h-[80%] max-w-full rounded-xl object-contain"
  }), React.createElement("button", {
    type: "button",
    "data-rhythm-history-banner-close": true,
    onClick: () => setZoom(false),
    className: "min-h-[44px] rounded-xl bg-white/15 px-6 text-xs font-black text-white"
  }, "閉じる")));
}
function RhythmHistoryScreen({
  entries,
  selected,
  board,
  divisionId,
  rankingBreederIcon,
  onBack,
  onSelect,
  onClearSelection,
  onSelectDivision,
  onRefresh
}) {
  const list = Array.isArray(entries) ? entries : [];
  const [listTab, setListTab] = useState(() => Array.isArray(entries) && entries[0] && entries[0].kind === 'limited' ? 'limited' : 'weekly');
  const weeklyList = list.filter(entry => entry.kind !== 'limited');
  const eventList = list.filter(entry => entry.kind === 'limited');
  const shownList = listTab === 'limited' ? eventList : weeklyList;
  const view = board || {
    status: 'idle',
    event: null,
    boards: {},
    error: null
  };
  const eventDefinition = (selected ? rhythmHistoryBoardEvent(selected) : null) || view.event || null;
  const divisions = eventDefinition ? rhythmEventDivisions(eventDefinition, RHYTHM_SONGS) : [];
  const wanted = divisionId || RHYTHM_EVENT_TOTAL_DIVISION;
  const activeDivision = divisions.some(division => division.id === wanted) ? wanted : RHYTHM_EVENT_TOTAL_DIVISION;
  const divisionBoard = view.boards && view.boards[activeDivision] || {
    status: 'idle',
    entries: [],
    self: null
  };
  const songId = rhythmEventDivisionSongId(activeDivision);
  const weekly = !!selected && selected.kind === 'weekly';
  const rows = Array.isArray(divisionBoard.entries) ? divisionBoard.entries : [];
  const self = divisionBoard.self || null;
  const rankScore = entry => entry && entry.baseScore !== null && entry.baseScore !== undefined ? entry.baseScore : entry && entry.score || 0;
  const row = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-history-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-amber-300/60 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-amber-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, songId ? `${RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name || entry.difficultyId || '-'} ・ Lv.${entry.level}` : `${weekly ? `${entry.playCount}回 ・ ` : ''}${entry.songCount}曲 ・ Lv.${entry.level}`)), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-amber-100"
  }, (songId ? entry.score : entry.totalScore).toLocaleString()), songId && React.createElement("p", {
    className: `text-[10px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(rankScore(entry))]}`
  }, rhythmRankForScore(rankScore(entry))), entry.bonusScore > 0 && React.createElement("p", {
    className: "text-[9px] font-black text-amber-300"
  }, "+", entry.bonusScore.toLocaleString(), "（", entry.playCount, "回）")));
  return React.createElement("main", {
    "data-mh-screen": true,
    "data-rhythm-history": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    "data-rhythm-history-back": true,
    onClick: () => selected ? onClearSelection() : onBack(),
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "min-w-0 flex-1 truncate text-sm font-black tracking-widest text-amber-200"
  }, selected ? rhythmHistoryName(selected) : '🕘 これまでの記録'), selected && React.createElement("button", {
    "aria-label": "更新",
    "data-rhythm-history-refresh": true,
    onClick: onRefresh,
    className: "ml-auto min-h-[44px] px-2 text-[10px] font-black text-amber-200"
  }, "更新")), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto mh-scroll px-3 py-3"
  }, !selected && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mb-3"
  }, React.createElement(AssistantBubble, {
    scene: "rhythmHistory",
    compact: true
  })), list.length === 0 ? React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center text-[11px] font-black text-slate-400"
  }, "終わった週やイベントがまだありません。", React.createElement("br", null), "週間ランキングは毎週 月曜 4:00 に切り替わります。") : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-history-tabs": true,
    className: "sticky top-0 z-10 -mx-3 bg-slate-950 px-3 pt-1"
  }, React.createElement(ScreenTabs, {
    value: listTab,
    onChange: setListTab,
    items: [{
      id: 'weekly',
      label: `📊 週間ランキング（${weeklyList.length}）`,
      color: '#f59e0b'
    }, {
      id: 'limited',
      label: `🏆 イベント（${eventList.length}）`,
      color: '#c026d3'
    }]
  })), shownList.length === 0 ? React.createElement("p", {
    "data-rhythm-history-empty": listTab,
    className: "rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center text-[11px] font-black text-slate-400"
  }, listTab === 'limited' ? '終わったイベントはまだありません。' : '終わった週はまだありません。', React.createElement("br", null), listTab === 'limited' ? 'イベントが終わると、ここに順位が残ります。' : '週間ランキングは毎週 月曜 4:00 に切り替わります。') : React.createElement("div", {
    className: "flex flex-col gap-2"
  }, shownList.map(entry => React.createElement("button", {
    key: entry.id,
    type: "button",
    "data-rhythm-history-entry": entry.id,
    onClick: () => onSelect(entry),
    className: `flex min-h-[64px] w-full items-center gap-2 rounded-2xl border px-3 py-2.5 text-left active:scale-[.98] ${entry.kind === 'limited' ? 'border-fuchsia-400/40 bg-fuchsia-950/30' : 'border-amber-400/25 bg-slate-900/70'}`
  }, React.createElement("span", {
    className: "text-xl",
    "aria-hidden": "true"
  }, entry.kind === 'limited' ? '🏆' : '📊'), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: `block truncate text-[12px] font-black ${entry.kind === 'limited' ? 'text-fuchsia-100' : 'text-white'}`
  }, rhythmHistoryName(entry)), React.createElement("small", {
    className: "block text-[9px] text-slate-400"
  }, rhythmHistoryPeriodText(entry)), entry.kind === 'limited' && React.createElement("small", {
    className: "block text-[9px] font-black text-fuchsia-300/80"
  }, "対象曲 ", entry.event?.songIds?.length || 0, "曲")), React.createElement(ChevronRight, {
    size: 16,
    className: "shrink-0 text-slate-500"
  })))))), selected && React.createElement(React.Fragment, null, selected.kind === 'limited' && React.createElement(RhythmHistoryBanner, {
    event: selected.event
  }), React.createElement("div", {
    className: "mb-3 rounded-2xl border border-white/10 bg-slate-900/70 p-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "rounded-lg bg-slate-800 px-2 py-0.5 text-[9px] font-black tracking-widest text-slate-400"
  }, "終了"), React.createElement("span", {
    className: "text-[10px] font-black text-slate-300"
  }, rhythmHistoryPeriodText(selected))), React.createElement("p", {
    className: "mt-2 text-[9px] leading-relaxed text-slate-500"
  }, "当時の記録から数え直して出しています。ここから報酬を受け取ることはできません。"), weekly && React.createElement("p", {
    "data-rhythm-history-total-note": true,
    className: "mt-1 text-[9px] leading-relaxed text-slate-500"
  }, "その週に遊んだぶんをすべて足した合計です。")), divisions.length > 1 && React.createElement("div", {
    "data-rhythm-history-divisions": true,
    className: "mb-3 flex flex-wrap gap-1"
  }, divisions.map(division => React.createElement("button", {
    key: division.id,
    type: "button",
    "data-rhythm-history-division": division.id,
    onClick: () => onSelectDivision(division.id),
    className: `min-h-[44px] flex-1 basis-[45%] rounded-xl border px-2 py-1 text-[10px] font-black leading-tight ${division.id === activeDivision ? 'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, division.songId ? rhythmSongFullName(division.song) ? React.createElement(RhythmSongName, {
    song: division.song
  }) : division.songId : '総合'))), view.status === 'notReady' && React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center text-[11px] font-black text-slate-400"
  }, "この端末ではまだ順位を出せません。"), view.status === 'error' && React.createElement("p", {
    className: "rounded-2xl border border-rose-400/30 bg-rose-950/30 p-4 text-center text-[11px] font-black text-rose-200"
  }, "順位を読み込めませんでした。「更新」を押すともう1度試します。"), divisionBoard.status === 'loading' && rows.length === 0 && React.createElement("p", {
    className: "p-6 text-center text-[11px] font-black text-slate-500"
  }, "読み込み中…"), divisionBoard.status === 'ready' && rows.length === 0 && React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center text-[11px] font-black text-slate-400"
  }, "この回の記録はありません。"), rows.length > 0 && React.createElement("div", {
    className: "flex flex-col gap-1.5"
  }, rows.map((entry, index) => React.createElement(React.Fragment, {
    key: `${entry.identityKey || 'row'}-${index}`
  }, row(entry, index + 1, !!self && self.identityKey === entry.identityKey)))), self && self.rank === null && React.createElement("div", {
    className: "mt-3"
  }, React.createElement("p", {
    className: "mb-1 px-1 text-[9px] font-black tracking-widest text-amber-300"
  }, "あなたの記録"), row(self, null, true)))));
}
const monsterCheckDistanceLabels = () => RANGE_LABELS.map(label => `${label}距離`);
const monsterCheckAllMonsters = () => {
  if (typeof ALL_PLAYER_MONSTERS === 'undefined') return [];
  const ordered = dexMonsterList();
  const seen = new Set(ordered.map(mon => mon.id));
  const rest = Object.values(ALL_PLAYER_MONSTERS).filter(mon => mon && mon.id && !seen.has(mon.id));
  const drafts = typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' && UPCOMING_MONSTER_DRAFTS ? Object.values(UPCOMING_MONSTER_DRAFTS).filter(mon => mon && mon.id && !ALL_PLAYER_MONSTERS[mon.id]) : [];
  return [...ordered, ...rest, ...drafts];
};
const monsterCheckMarketItems = mon => {
  const items = typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS || [];
  const bare = url => String(url || '').split('?')[0];
  const disc = items.find(item => item?.type === 'disc' && item.id === mon?.id) || null;
  const faceIcon = mon?.faceIconUrl ? items.find(item => item?.type === 'icon' && bare(item.icon) === bare(mon.faceIconUrl)) || null : null;
  const discIcon = disc ? items.find(item => item?.type === 'icon' && bare(item.icon) === bare(disc.icon)) || null : null;
  return {
    disc,
    faceIcon,
    discIcon
  };
};
const monsterCheckImplRows = mon => {
  if (!mon) return [];
  const id = mon.id;
  const bare = url => String(url || '').split('?')[0];
  const atkNames = typeof HERO_ATK_NAMES !== 'undefined' && HERO_ATK_NAMES[id] || [];
  const uniqueNames = mon.unique?.names || mon.draftUniqueNames || [];
  const lineage = monsterLineageOf(id);
  const dexText = typeof MONSTER_DEX_DESCRIPTIONS !== 'undefined' && MONSTER_DEX_DESCRIPTIONS?.[id] || '';
  const {
    disc,
    faceIcon
  } = monsterCheckMarketItems(mon);
  const starter = typeof STARTER_MONSTER_IDS !== 'undefined' && STARTER_MONSTER_IDS.includes(id);
  const plus = mon.plusStats || {};
  const apt = Array.isArray(mon.distAptitude) ? mon.distAptitude : [];
  const containFixed = typeof MONSTER_ART_CONTAIN_IDS !== 'undefined' && MONSTER_ART_CONTAIN_IDS.includes(id);
  const sameArt = bare(mon.faceIconUrl) === bare(mon.imgUrl);
  const draftLineage = mon.draft && mon.draftLineage && typeof MONSTER_LINEAGES !== 'undefined' ? {
    main: MONSTER_LINEAGES[mon.draftLineage.main],
    sub: MONSTER_LINEAGES[mon.draftLineage.sub]
  } : null;
  return [...(mon.draft ? [{
    label: '段階',
    code: 'UPCOMING_MONSTER_DRAFTS',
    state: 'ng',
    value: '案の段階（本体に未登録）',
    note: '図鑑・ロースター・マーケットの解放には出ない。正式実装で ALL_PLAYER_MONSTERS へ移す'
  }] : []), {
    label: '立ち絵',
    code: 'imgUrl',
    state: mon.imgUrl ? 'ok' : 'ng',
    value: bare(mon.imgUrl) || '未設定'
  }, {
    label: '一覧アイコン',
    code: 'iconUrl',
    state: mon.iconUrl ? 'ok' : 'ng',
    value: bare(mon.iconUrl) || '未設定'
  }, {
    label: '顔アイコン',
    code: 'faceIconUrl',
    state: mon.faceIconUrl ? sameArt ? 'warn' : 'ok' : 'ng',
    value: bare(mon.faceIconUrl) || '未設定',
    note: sameArt ? '立ち絵と同じ絵。丸く抜くと全身が入るので、拡大・位置の調整(MARKET_PROFILE_ICON_STYLES)が要る' : ''
  }, {
    label: '攻撃モーション',
    code: 'atkMotion',
    state: mon.atkMotion ? 'ok' : 'ng',
    value: mon.atkMotion || '未設定',
    note: mon.atkMotion === 'default' ? '共通の汎用モーション' : ''
  }, {
    label: '絵文字',
    code: 'emoji',
    state: mon.emoji ? 'ok' : 'warn',
    value: mon.emoji || '未設定',
    note: mon.emoji ? '' : '絵が読めなかったときの代わりに出る'
  }, {
    label: '通常攻撃名',
    code: 'HERO_ATK_NAMES',
    state: atkNames.length === 9 ? 'ok' : 'ng',
    value: `${atkNames.length} / 9 段階`,
    note: atkNames.length === 9 ? '' : '書き忘れるとモッチーの技名が静かに表示される（エラーにならない）'
  }, {
    label: '固有技の9段階名',
    code: 'unique.names',
    state: uniqueNames.length === 9 ? 'ok' : 'ng',
    value: `${uniqueNames.length} / 9 段階`
  }, {
    label: '固有技の中身',
    code: 'unique',
    state: mon.unique?.name && mon.unique?.effectDesc ? 'ok' : 'ng',
    value: mon.unique?.name ? `${mon.unique.name}／倍率${mon.unique.baseMult}／消費${mon.unique.baseGuts}` : '未設定'
  }, {
    label: '勇者特性',
    code: 'trait',
    state: mon.trait && mon.traitDesc ? 'ok' : 'ng',
    value: mon.trait || '未設定'
  }, {
    label: '基礎能力',
    code: 'baseHp/Atk/Def/Guts',
    state: [mon.baseHp, mon.baseAtk, mon.baseDef, mon.baseGuts].every(v => Number.isFinite(v)) ? 'ok' : 'ng',
    value: `${mon.baseHp}／${mon.baseAtk}／${mon.baseDef}／${mon.baseGuts}`
  }, {
    label: '供モン加算',
    code: 'plusStats',
    state: ['hp', 'atk', 'def', 'guts'].every(k => Number.isFinite(plus[k])) ? 'ok' : 'ng',
    value: `ライフ${plus.hp}／ちから${plus.atk}／丈夫さ${plus.def}／ガッツ${plus.guts}`
  }, {
    label: '距離適性',
    code: 'distAptitude',
    state: apt.length === 4 ? 'ok' : 'ng',
    value: apt.length ? monsterCheckDistanceLabels().map((label, i) => `${label} ${apt[i]}`).join('／') : '未設定'
  }, {
    label: '血統',
    code: 'MONSTER_LINEAGE_MAP',
    state: lineage.known ? 'ok' : draftLineage?.main && draftLineage?.sub ? 'warn' : 'ng',
    value: lineage.known ? `${lineage.main.name} × ${lineage.sub.name}（${monsterCategoryName(monsterCategoryOf(id))}）` : draftLineage?.main && draftLineage?.sub ? `${draftLineage.main.name} × ${draftLineage.sub.name}（案）` : '未登録',
    note: lineage.known ? '' : draftLineage ? '正式実装のときに data/lineages.js の MONSTER_LINEAGE_MAP へ足す' : 'data/lineages.js へ1行足す。tools/monster/lineage-dex-check.js が見張る'
  }, {
    label: '図鑑の説明文',
    code: 'MONSTER_DEX_DESCRIPTIONS',
    state: dexText ? 'ok' : 'ng',
    value: dexText ? `${dexText.length}文字` : '未記入',
    note: dexText ? '' : '無いと図鑑に「調査中」と出る'
  }, {
    label: '図鑑に並ぶか',
    code: 'debugOnly',
    state: mon.debugOnly ? 'warn' : 'ok',
    value: mon.debugOnly ? '出ない（debugOnly）' : '出る',
    note: mon.debugOnly ? '正式実装前。図鑑・RPG一覧・マスモン登録から外れている' : ''
  }, {
    label: '入手方法',
    code: 'disc / STARTER',
    state: starter || disc ? 'ok' : 'ng',
    value: starter ? '初期解放' : disc ? `円盤石 ${disc.cost} ダイヤ${disc.available === false ? '（近日追加・まだ買えない）' : ''}` : '入手できない',
    note: starter || disc ? '' : 'BREEDER_MARKET_ITEMS へ type:\'disc\' の円盤石を足す'
  }, {
    label: 'アイコン商品',
    code: "type:'icon'",
    state: faceIcon || starter ? 'ok' : 'warn',
    value: faceIcon ? `${faceIcon.name}（${faceIcon.cost}）` : starter ? '無し（初期解放は対象外）' : '無し',
    note: faceIcon || starter ? '' : '新モンスターは顔アイコンと円盤石を同時に足す決まり'
  }, {
    label: '染色の部位数',
    code: 'MASU_COLOR_REGION_HUES',
    state: 'ok',
    value: `${dyeRegionCount(id)} 部位`
  }, {
    label: '丸枠での収め方',
    code: 'MONSTER_ART_CONTAIN_IDS',
    state: 'ok',
    value: containFixed ? 'contain で収める' : '既定のまま',
    note: containFixed ? '' : '丸いアイコンで頭や足が切れるなら、ここへ足すと収まる'
  }];
};
const monsterCheckNgCount = mon => monsterCheckImplRows(mon).filter(row => row.state === 'ng').length;
const monsterCheckStatRows = mon => {
  const all = monsterCheckAllMonsters();
  const defs = [['ライフ', 'baseHp', m => m.baseHp], ['ちから', 'baseAtk', m => m.baseAtk], ['丈夫さ', 'baseDef', m => m.baseDef], ['ガッツ', 'baseGuts', m => m.baseGuts], ['合流ライフ', 'plus.hp', m => m.plusStats?.hp], ['合流ちから', 'plus.atk', m => m.plusStats?.atk], ['合流丈夫さ', 'plus.def', m => m.plusStats?.def], ['合流ガッツ', 'plus.guts', m => m.plusStats?.guts]];
  return defs.map(([label, key, pick]) => {
    const values = all.map(pick).filter(Number.isFinite);
    const value = Number(pick(mon)) || 0;
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    const rank = values.filter(v => v > value).length + 1;
    const ratio = max > min ? (value - min) / (max - min) : 1;
    return {
      label,
      key,
      value,
      min,
      max,
      rank,
      total: values.length,
      ratio
    };
  });
};
const monsterCheckPct = v => `${Math.round(Number(v || 0) * 1000) / 10}%`;
const MonsterCheckLabButton = ({
  onClick,
  children,
  tone = 'slate',
  active = false
}) => React.createElement("button", {
  type: "button",
  onClick: onClick,
  className: `min-h-[44px] rounded-xl px-2 text-[11px] font-black active:scale-95 ${active ? 'bg-fuchsia-600 text-white' : tone === 'amber' ? 'bg-amber-700/70 text-white' : 'bg-slate-800 text-slate-100'}`
}, children);
const MonsterCheckLabLines = ({
  lines
}) => React.createElement("div", {
  className: "rounded-lg bg-black/40 p-2 text-[10px] font-bold leading-relaxed text-cyan-100"
}, lines.filter(Boolean).map((t, i) => React.createElement("div", {
  key: i
}, t)));
const monsterCheckReikonLine = v => {
  const r = reikonOf(v);
  return r.wait > 0 ? `霊魂: 次のターンから${REIKON_TURNS}ターン` : reikonActive(r) ? `霊魂: あと${r.turns}ターン 消費ガッツ×${reikonGutsMult(r)}・味方の回避率+${reikonEvasionUp(r)}%` : '霊魂: なし';
};
function KyubiTraitLab() {
  const [phaseId, setPhaseId] = useState('sakuretsu');
  const [guts, setGuts] = useState(56);
  const [rengoku, setRengoku] = useState(0);
  const [kagero, setKagero] = useState(kageroOf(null));
  const [fox, setFox] = useState(kitsunebiOf(null));
  const [reikon, setReikon] = useState(reikonOf(null));
  const [turn, setTurn] = useState(1);
  const [log, setLog] = useState('');
  const reset = () => {
    setRengoku(0);
    setKagero(kageroOf(null));
    setFox(kitsunebiOf(null));
    setReikon(reikonOf(null));
    setTurn(1);
    setLog('');
  };
  const eff = kyubiPhaseEffectOf(phaseId, {
    rengoku,
    skillGuts: guts
  });
  const card = kind => {
    if (phaseId === 'rengoku') setRengoku(n => kyubiRengokuOf(n + 1));
    if (kind === 'attack' && phaseId === 'kagero') setKagero(k => kageroAfterAttack(k));
    const f = kitsunebiEffectOf(fox, kind);
    setLog(kind === 'attack' ? `攻撃: 与ダメ×${(eff.dmgMult * (1 + f.buffDmg)).toFixed(3)}${eff.combo ? `・${eff.combo.label}の連撃${monsterCheckPct(eff.combo.rate)}` : ''}${f.extraHit ? `・狐火の追加${monsterCheckPct(f.extraHit)}` : ''}` : kind === 'guard' ? `ガード: 狐火で被ダメ−${monsterCheckPct(f.guardCut)}` : `助け: 狐火でガッツ+${monsterCheckPct(f.assistGuts)}`);
  };
  const hit = () => {
    if (phaseId === 'kagero' && kagero.ready) {
      setKagero(k => kageroUseEvade(k));
      setLog('攻撃を受けた: 陽炎ノ相で完全回避(狐火は減らない)');
      return;
    }
    const r = kitsunebiOnHit(fox),
      f = kitsunebiEffectOf(fox);
    setFox(r.next);
    setLog(`攻撃を受けた: 被ダメ×${(r.takenMult * (1 - f.buffTaken)).toFixed(3)}${r.takenMult < 1 ? '(狐火が1つ盾になって消えた)' : ''}`);
  };
  const next = () => {
    setTurn(t => t + 1);
    setKagero(k => tickKagero(k));
    setFox(k => tickKitsunebi(k));
    setReikon(r => tickReikon(r));
    setLog('ターンを進めた');
  };
  const unique = () => {
    card('attack');
    setReikon(startReikon());
    setLog(`固有技 霊魂: 次のターンから${REIKON_TURNS}ターン 消費ガッツ×${REIKON_GUTS_MULT}・幻惑(味方の回避率+${REIKON_EVASION_UP}%)`);
  };
  const ex = () => {
    setFox(k => useKitsunebi(k));
    setLog(fox.active ? '九尾幻灯(2回目): 狐火満タン・強化かけ直し' : '九尾幻灯: 狐火5個・幻灯強化3ターン');
  };
  const f = kitsunebiEffectOf(fox);
  return React.createElement("div", {
    "data-monster-check-trait-lab": "Kyubi",
    className: "space-y-2 rounded-xl border border-fuchsia-500/30 bg-fuchsia-950/20 p-2"
  }, React.createElement("div", {
    className: "text-center text-[10px] font-black text-fuchsia-200"
  }, "勇者特性・EXを動かして見る(バトルには出ない)"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1"
  }, KYUBI_PHASES.map(p => React.createElement(MonsterCheckLabButton, {
    key: p.id,
    active: p.id === phaseId,
    onClick: () => {
      setPhaseId(p.id);
      reset();
    }
  }, RANGE_LABELS[p.slot], React.createElement("br", null), p.name))), phaseId === 'rengoku' && React.createElement("div", {
    className: "grid grid-cols-3 gap-1"
  }, [20, 40, 56].map(g => React.createElement(MonsterCheckLabButton, {
    key: g,
    active: g === guts,
    onClick: () => setGuts(g)
  }, "消費ガッツ", g))), React.createElement("div", {
    className: "grid grid-cols-3 gap-1"
  }, React.createElement(MonsterCheckLabButton, {
    onClick: () => card('attack')
  }, "攻撃のカード"), React.createElement(MonsterCheckLabButton, {
    onClick: () => card('guard')
  }, "ガードのカード"), React.createElement(MonsterCheckLabButton, {
    onClick: () => card('assist')
  }, "助けのカード"), React.createElement(MonsterCheckLabButton, {
    onClick: hit
  }, "攻撃を受ける"), React.createElement(MonsterCheckLabButton, {
    onClick: next
  }, "ターンを進める"), React.createElement(MonsterCheckLabButton, {
    tone: "amber",
    onClick: ex
  }, "EX 九尾幻灯"), React.createElement(MonsterCheckLabButton, {
    tone: "amber",
    onClick: unique
  }, "固有技 霊魂")), React.createElement(MonsterCheckLabLines, {
    lines: [`${turn}ターン目 / ${KYUBI_PHASES.find(p => p.id === phaseId)?.name}`, `相: 与ダメ×${eff.dmgMult.toFixed(3)}${eff.critAdd ? `・会心率+${monsterCheckPct(eff.critAdd)}` : ''}${eff.combo ? `・連撃${monsterCheckPct(eff.combo.rate)}×${eff.combo.count}` : ''}`, phaseId === 'rengoku' && `煉獄 ${rengoku}/${KYUBI_RENGOKU_MAX}・消費ガッツ${guts}→${Math.floor(guts * reikonGutsMult(reikon))}(ダメージは元の${guts}で数える)`, phaseId === 'kagero' && `完全回避 ${kagero.ready ? 'あり' : 'なし'}${kagero.wait ? `(あと${kagero.wait}ターン待ち)` : ''}`, monsterCheckReikonLine(reikon), fox.active ? `狐火 ${fox.fires}/${KITSUNEBI_MAX}(戻るまで ${KITSUNEBI_REGEN_TURNS - fox.regen}ターン)・幻灯強化 ${fox.buffTurns ? `あと${fox.buffTurns}ターン 与ダメ+${monsterCheckPct(f.buffDmg)}・被ダメ−${monsterCheckPct(f.buffTaken)}` : 'なし'}` : '九尾幻灯: まだ使っていない', log && `→ ${log}`]
  }), React.createElement(MonsterCheckLabButton, {
    onClick: reset
  }, "はじめに戻す"));
}
function OrihimeTraitLab() {
  const [diff, setDiff] = useState(3);
  const [partnerUp, setPartnerUp] = useState(true);
  const [ouse, setOuse] = useState(0);
  const [hoshiai, setHoshiai] = useState(null);
  const [kogare, setKogare] = useState({
    turns: 0,
    rollsLeft: 0
  });
  const [reikon, setReikon] = useState(reikonOf(null));
  const [turn, setTurn] = useState(1);
  const [log, setLog] = useState('');
  const reset = () => {
    setOuse(0);
    setHoshiai(null);
    setKogare({
      turns: 0,
      rollsLeft: 0
    });
    setReikon(reikonOf(null));
    setTurn(1);
    setLog('');
  };
  const bond = orihimeBondEffectOf(diff, ouse, partnerUp);
  const max = ORIHIME_BOND_TIERS[diff]?.max || 0;
  const move = same => {
    setOuse(n => addOuse(n, diff, same, partnerUp));
    setLog(same ? partnerUp ? '同じ種類の動き: 逢瀬+1' : '相方が倒れているので逢瀬は増えない' : '違う種類の動き: 逢瀬はそのまま');
  };
  const next = () => {
    setTurn(t => t + 1);
    setHoshiai(h => h && h.turns > 1 ? {
      ...h,
      turns: h.turns - 1
    } : null);
    setKogare(k => k.turns > 1 ? {
      turns: k.turns - 1,
      rollsLeft: KOGARE_ROLLS_PER_TURN
    } : {
      turns: 0,
      rollsLeft: 0
    });
    setReikon(r => tickReikon(r));
    setLog('ターンを進めた');
  };
  const unique = () => {
    setReikon(startReikon());
    setLog(`固有技 霊魂: 次のターンから${REIKON_TURNS}ターン 消費ガッツ×${REIKON_GUTS_MULT}・幻惑(味方の回避率+${REIKON_EVASION_UP}%)`);
  };
  const star = () => {
    const h = startHoshiai(ouse, diff);
    setHoshiai(h);
    setOuse(0);
    setLog(`星合の刻: ${h.turns}ターン・続く攻撃 与ダメ${monsterCheckPct(h.rate)}・1ターン${h.perTurn}回まで(逢瀬は0へ)`);
  };
  const longing = () => {
    setKogare({
      turns: KOGARE_TURNS,
      rollsLeft: KOGARE_ROLLS_PER_TURN
    });
    setLog(`焦がれ待つ天ノ河: ${KOGARE_TURNS}ターン`);
  };
  const attack = () => {
    if (kogare.turns <= 0) {
      setLog('攻撃が当たった(焦がれ待つ天ノ河は効いていない)');
      return;
    }
    const r = rollKogare(kogare.rollsLeft);
    setKogare(k => ({
      ...k,
      rollsLeft: r.rollsLeft
    }));
    setLog(kogare.rollsLeft <= 0 ? 'このターンはもう振れない' : r.confused ? '攻撃が当たった: 敵が「意味不明」になった' : '攻撃が当たった: 意味不明にはならなかった');
  };
  const share = () => {
    const [a, b] = bond.share ? shareOrihimeDamage(100) : [100, 0];
    setLog(bond.share ? `100のダメージを分け合う: 受けたモンスター${a}・相方${b}(被ダメ−${monsterCheckPct(bond.takenCut)}の前)` : '分け合いは間合いの差3のときだけ');
  };
  return React.createElement("div", {
    "data-monster-check-trait-lab": "Orihime",
    className: "space-y-2 rounded-xl border border-fuchsia-500/30 bg-fuchsia-950/20 p-2"
  }, React.createElement("div", {
    className: "text-center text-[10px] font-black text-fuchsia-200"
  }, "勇者特性・EXを動かして見る(バトルには出ない)"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1"
  }, [1, 2, 3].map(d => React.createElement(MonsterCheckLabButton, {
    key: d,
    active: d === diff,
    onClick: () => {
      setDiff(d);
      reset();
    }
  }, "間合いの差", d)), React.createElement(MonsterCheckLabButton, {
    active: !partnerUp,
    onClick: () => setPartnerUp(v => !v)
  }, partnerUp ? '相方 立っている' : '相方 倒れた')), React.createElement("div", {
    className: "grid grid-cols-3 gap-1"
  }, React.createElement(MonsterCheckLabButton, {
    onClick: () => move(true)
  }, "2体が同じ動き"), React.createElement(MonsterCheckLabButton, {
    onClick: () => move(false)
  }, "違う動き"), React.createElement(MonsterCheckLabButton, {
    onClick: next
  }, "ターンを進める"), React.createElement(MonsterCheckLabButton, {
    onClick: attack
  }, "攻撃が当たる"), React.createElement(MonsterCheckLabButton, {
    onClick: share
  }, "100のダメージを受ける"), React.createElement(MonsterCheckLabButton, {
    tone: "amber",
    onClick: star
  }, "勇者EX 星合の刻"), React.createElement(MonsterCheckLabButton, {
    tone: "amber",
    onClick: longing
  }, "共モンEX 焦がれ待つ天ノ河"), React.createElement(MonsterCheckLabButton, {
    tone: "amber",
    onClick: unique
  }, "固有技 霊魂")), React.createElement(MonsterCheckLabLines, {
    lines: [`${turn}ターン目 / 間合いの差${diff} / 逢瀬 ${ouse}/${max}`, `つながり: ${bond.dmgAdd ? `与ダメ+${monsterCheckPct(bond.dmgAdd)} ` : ''}${bond.takenCut ? `被ダメ−${monsterCheckPct(bond.takenCut)} ` : ''}${bond.share ? 'ダメージを分け合う' : ''}${!bond.dmgAdd && !bond.takenCut && !bond.share ? 'なし' : ''}`, hoshiai ? `星合: あと${hoshiai.turns}ターン・続く攻撃 与ダメ${monsterCheckPct(hoshiai.rate)}・1ターン${hoshiai.perTurn}回まで` : '星合: なし', monsterCheckReikonLine(reikon), kogare.turns ? `焦がれ待つ天ノ河: あと${kogare.turns}ターン・このターン振れる残り${kogare.rollsLeft}回(${monsterCheckPct(KOGARE_CHANCE)})` : '焦がれ待つ天ノ河: なし', log && `→ ${log}`]
  }), React.createElement(MonsterCheckLabButton, {
    onClick: reset
  }, "はじめに戻す"));
}
function MonsterCheckDebugScreen({
  masuMons = [],
  unlockedMonsterIds = [],
  selectedId,
  colors = [],
  attackPreview,
  artMode = 'new',
  temporaryDyeMasks = null,
  maskEditorOpened = false,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  onSelect,
  onColorsChange,
  onCustomColor,
  onArtMode,
  onPlayPreview,
  onStopPreview,
  onBack,
  onOpenMaskEditor
}) {
  const monsters = monsterCheckAllMonsters();
  const [view, setView] = useState('list');
  const [tab, setTab] = useState('check');
  const [query, setQuery] = useState('');
  const [bg, setBg] = useState('checker');
  const [brokenImages, setBrokenImages] = useState({});
  const [showRaw, setShowRaw] = useState(false);
  const swipeRef = useRef(null);
  const index = Math.max(0, monsters.findIndex(m => m.id === selectedId));
  const mon = monsters[index] || null;
  if (!mon) {
    return React.createElement("main", {
      "data-monster-check-debug": true,
      "data-mh-screen": true,
      className: "flex-1 flex flex-col h-full min-h-0 p-4"
    }, React.createElement(DebugScreenHead, {
      title: "新モンスター確認",
      note: "全種を所持・解放に関係なく表示",
      onBack: onBack
    }), React.createElement("div", {
      className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
    }, React.createElement("p", {
      className: "p-6 text-center text-[11px] font-bold text-slate-400"
    }, "ALL_PLAYER_MONSTERS が読み込めていません。")));
  }
  const ngCount = monsterCheckNgCount(mon);
  const atkMotion = mon.atkMotion || 'default';
  const playing = attackPreview?.monsterId === mon.id ? attackPreview : null;
  const regionCount = dyeRegionCount(mon.id);
  const dyeColors = Array.from({
    length: regionCount
  }, (_, i) => colors[i] || null);
  const {
    main,
    sub
  } = monsterLineageOf(mon.id);
  const category = monsterCategoryOf(mon.id);
  const categoryClass = category === 'rare' ? 'bg-amber-600 text-white' : category === 'pure' ? 'bg-emerald-700 text-white' : 'bg-indigo-700 text-white';
  const market = monsterCheckMarketItems(mon);
  const owned = masuMons.filter(m => m && String(m.baseId) === String(mon.id)).length;
  const starter = typeof STARTER_MONSTER_IDS !== 'undefined' && STARTER_MONSTER_IDS.includes(mon.id);
  const profileIconStyle = marketProfileIconStyle((breederIconOptions({
    includeUnowned: true
  }).find(o => String(o.src || '').split('?')[0] === String(mon.faceIconUrl || '').split('?')[0]) || {}).id);
  const bgStyle = bg === 'white' ? {
    background: '#fff'
  } : bg === 'black' ? {
    background: '#000'
  } : {
    backgroundColor: '#cbd5e1',
    backgroundImage: 'linear-gradient(45deg,#64748b 25%,transparent 25%),linear-gradient(-45deg,#64748b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#64748b 75%),linear-gradient(-45deg,transparent 75%,#64748b 75%)',
    backgroundSize: '16px 16px',
    backgroundPosition: '0 0,0 8px,8px -8px,-8px 0'
  };
  const noteImageBroken = url => setBrokenImages(prev => prev[url] ? prev : {
    ...prev,
    [url]: true
  });
  const productionSources = {
    imgUrl: mon.imgUrl,
    iconUrl: mon.iconUrl,
    faceIconUrl: mon.faceIconUrl
  };
  const rollbackSources = typeof TIGER_ROLLBACK_IMG !== 'undefined' && mon.id === 'Tiger' ? {
    imgUrl: TIGER_ROLLBACK_IMG,
    iconUrl: TIGER_ROLLBACK_ICON,
    faceIconUrl: TIGER_ROLLBACK_ICON
  } : null;
  const artSources = rollbackSources && artMode === 'old' ? rollbackSources : productionSources;
  const temporaryMask = !!(temporaryDyeMasks && temporaryDyeMasks[mon.id]);
  const pickMonster = id => {
    onStopPreview();
    onSelect(id);
    onColorsChange([]);
    setShowRaw(false);
    setTab('check');
    setView('detail');
  };
  const go = delta => {
    onStopPreview();
    const next = monsters[(index + delta + monsters.length) % monsters.length];
    if (!next) return;
    onSelect(next.id);
    onColorsChange([]);
    Audio_.se.tap();
  };
  const dyedArt = (className = 'w-full h-full object-contain') => React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.imgUrl,
    alt: mon.name,
    masuColors: dyeColors,
    draggable: false,
    className: className
  });
  if (view === 'list') {
    const normalizedQuery = query.trim().toLocaleLowerCase('ja');
    const shown = monsters.filter(entry => !normalizedQuery || `${entry.name} ${entry.id} ${monsterLineageOf(entry.id).main.name}`.toLocaleLowerCase('ja').includes(normalizedQuery));
    const needsFix = monsters.filter(entry => monsterCheckNgCount(entry) > 0).length;
    return React.createElement("div", {
      "data-monster-check-debug": true,
      "data-mh-screen": true,
      className: "flex-1 flex flex-col h-full min-h-0 p-4",
      style: {
        paddingTop: 'calc(1rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
      }
    }, React.createElement(DebugScreenHead, {
      title: "新モンスター確認",
      note: "全種を所持・解放に関係なく表示",
      onBack: onBack
    }), React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2 rounded-xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/70 to-slate-950 px-3 py-2 flex items-center justify-between gap-2"
    }, React.createElement("span", {
      className: "text-[9px] font-black text-emerald-300 uppercase tracking-widest shrink-0"
    }, "確認できる種"), React.createElement("span", {
      className: "text-[15px] font-mono font-black text-emerald-100 tabular-nums"
    }, monsters.length, React.createElement("span", {
      className: "text-slate-400 text-[10px]"
    }, " 種（所持・解放に関係なく全部）"))), React.createElement("div", {
      className: `shrink-0 w-full max-w-md mx-auto mb-2 rounded-xl border px-3 py-2 text-[11px] font-black ${needsFix ? 'border-rose-500/50 bg-rose-950/30 text-rose-200' : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'}`
    }, needsFix ? `⚠ ${needsFix}種に足りない項目があります` : '✓ 足りない項目のあるモンスターはいません'), React.createElement("input", {
      type: "search",
      value: query,
      onChange: e => setQuery(e.target.value),
      placeholder: "名前・内部ID・種族で検索",
      className: "shrink-0 w-full max-w-md mx-auto mb-2 min-h-[46px] rounded-xl border border-white/10 bg-slate-900 px-3 text-[12px] font-black"
    }), React.createElement("div", {
      className: "flex-1 min-h-0 overflow-y-auto mh-scroll w-full max-w-md mx-auto"
    }, React.createElement("div", {
      className: "grid grid-cols-3 gap-2.5 pb-4"
    }, shown.map(entry => {
      const entryNg = monsterCheckNgCount(entry);
      const entryOwned = masuMons.some(m => m && String(m.baseId) === String(entry.id));
      return React.createElement("button", {
        key: entry.id,
        type: "button",
        "data-monster-check-option": entry.id,
        "aria-label": `${entry.name}を確認する`,
        onClick: () => {
          Audio_.se.tap();
          pickMonster(entry.id);
        },
        className: `w-full min-h-[128px] rounded-2xl border-2 p-2 flex flex-col items-center gap-1 active:scale-95 select-none ${entry.id === mon.id ? 'border-emerald-300 bg-emerald-900/50' : 'border-emerald-600/30 bg-gradient-to-b from-emerald-950/40 to-slate-900'}`
      }, React.createElement(DexMonsterIcon, {
        src: entry.iconUrl || entry.imgUrl || ''
      }), React.createElement("div", {
        className: "text-[11px] font-black truncate w-full text-center leading-tight text-emerald-50"
      }, entry.name), React.createElement("div", {
        className: "text-[8px] font-black text-emerald-400/80 leading-tight truncate w-full text-center"
      }, monsterLineageOf(entry.id).main.name, "種"), React.createElement("div", {
        className: "text-[9px] font-black leading-tight"
      }, entry.debugOnly ? React.createElement("span", {
        className: "text-fuchsia-300"
      }, "未実装") : entryNg ? React.createElement("span", {
        className: "text-rose-300"
      }, "要確認 ", entryNg) : entryOwned ? React.createElement("span", {
        className: "text-cyan-300"
      }, "所持中") : React.createElement("span", {
        className: "text-slate-500"
      }, "—")));
    })), shown.length === 0 && React.createElement("div", {
      className: "py-6 text-center text-[11px] font-bold text-slate-400"
    }, "一致するモンスターはいません。")));
  }
  if (view === 'motion') {
    const skillMotionLists = skillMotionListsOf(mon, {
      draft: true
    });
    const kindButton = (kind, label) => React.createElement("button", {
      key: kind,
      type: "button",
      "data-monster-check-motion": kind,
      onClick: () => {
        Audio_.se.tap();
        if (!playing) onPlayPreview(mon, kind, atkMotion);
      },
      disabled: !!playing,
      className: `flex-1 min-w-0 min-h-[48px] rounded-2xl border-2 px-2 text-[12px] font-black active:scale-95 disabled:opacity-45 ${playing?.kind === kind ? 'border-cyan-200 bg-cyan-700 text-white' : 'border-cyan-400/50 bg-slate-900 text-cyan-100'}`
    }, playing?.kind === kind ? '再生中…' : label);
    return React.createElement("main", {
      "data-monster-check-debug": true,
      "data-mh-screen": true,
      className: "flex-1 flex flex-col h-full min-h-0",
      style: {
        paddingTop: 'calc(0.5rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))'
      }
    }, React.createElement("div", {
      className: "shrink-0 flex items-center gap-2 px-3"
    }, React.createElement("button", {
      onClick: () => {
        onStopPreview();
        setView('detail');
      },
      className: "p-3 text-slate-400 active:scale-90",
      "aria-label": "詳細へ戻る"
    }, React.createElement(ArrowLeft, {
      size: 20
    })), React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("small", {
      className: "block text-[8px] font-black text-cyan-300 uppercase tracking-[0.2em]"
    }, "Attack Action"), React.createElement("h2", {
      className: "truncate text-base font-black text-emerald-100"
    }, mon.name, "の攻撃アクション")), React.createElement("span", {
      className: "ml-auto shrink-0 pr-1 text-[9px] font-mono font-black text-cyan-300/80"
    }, atkMotion)), React.createElement("div", {
      "data-monster-check-stage": true,
      className: "relative flex-1 min-h-0 overflow-hidden mx-3 mt-2 rounded-3xl border-2 border-cyan-500/30 bg-gradient-to-b from-slate-900 to-slate-950",
      style: bg === 'checker' ? undefined : bgStyle
    }, React.createElement("div", {
      "data-monster-check-art": true,
      className: "absolute left-1/2",
      style: {
        bottom: '11%',
        width: 'clamp(132px, 44vw, 184px)',
        height: 'clamp(132px, 44vw, 184px)',
        transform: 'translateX(-50%) scale(1.15)',
        transformOrigin: 'bottom center'
      }
    }, React.createElement(BattleAttackMotionPreview, {
      image: dyedArt('h-full w-full object-contain'),
      anim: playing ? playing.anim : null,
      baseId: mon?.id
    })), React.createElement("span", {
      className: "absolute bottom-2 left-0 right-0 text-center text-[8px] font-bold text-slate-500"
    }, "バトルと同じ演出です（ダメージや性能は変わりません）")), React.createElement("div", {
      className: "shrink-0 px-3 pt-2"
    }, React.createElement("div", {
      className: "mx-auto flex w-full max-w-md gap-2"
    }, kindButton('normal', '通常攻撃'), kindButton('unique', '固有技')), skillMotionLists && React.createElement("div", {
      "data-monster-check-skill-motions": true
    }, React.createElement(SkillMotionPicker, {
      lists: skillMotionLists,
      playingName: playing?.skillName || null,
      disabled: !!playing,
      onPlay: (kind, name) => onPlayPreview(mon, kind, atkMotion, name)
    }))));
  }
  const tabs = [['check', 'チェック'], ['art', '画像'], ['stats', '能力'], ['skills', '技'], ['data', 'データ']];
  const row = (label, value, {
    block = false
  } = {}) => block ? React.createElement("div", {
    key: label,
    className: "border-b border-emerald-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "block text-[10px] font-black text-emerald-300/90"
  }, label), React.createElement("span", {
    className: "mt-1 block break-words text-[11px] font-bold leading-relaxed text-white"
  }, value)) : React.createElement("div", {
    key: label,
    className: "flex items-start justify-between gap-3 border-b border-emerald-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "shrink-0 text-[10px] font-black text-emerald-300/90"
  }, label), React.createElement("span", {
    className: "min-w-0 break-words text-[11px] font-bold text-white"
  }, value));
  const draftNamePills = (names, accent) => React.createElement("div", {
    "data-monster-check-draft-skills": true,
    className: "grid grid-cols-2 gap-1.5"
  }, names.map((name, lvl) => React.createElement("div", {
    key: lvl,
    className: `min-w-0 rounded-xl border px-2 py-1.5 ${accent}`
  }, React.createElement("div", {
    className: "flex min-w-0 items-center justify-between gap-1.5"
  }, React.createElement("span", {
    className: "min-w-0 truncate text-[10px] font-black text-white"
  }, name), React.createElement("span", {
    className: "shrink-0 text-[8px] font-mono font-black text-amber-300"
  }, "Lv.", lvl)), React.createElement("div", {
    className: "mt-0.5 text-[8px] font-black text-slate-500"
  }, "威力・消費は未設定"))));
  const skillPills = (list, accent) => React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, list.map(skill => React.createElement("div", {
    key: skill.lvl,
    className: `min-w-0 rounded-xl border px-2 py-1.5 ${accent}`
  }, React.createElement("div", {
    className: "flex min-w-0 items-center justify-between gap-1.5"
  }, React.createElement("span", {
    className: "min-w-0 truncate text-[10px] font-black text-white"
  }, skill.name), React.createElement("span", {
    className: "shrink-0 text-[8px] font-mono font-black text-amber-300"
  }, "Lv.", skill.lvl)), React.createElement("div", {
    className: "mt-0.5 flex items-center gap-2 text-[8px] font-mono font-black text-slate-400"
  }, React.createElement("span", {
    className: "text-red-300"
  }, "威力", skill.power), React.createElement("span", {
    className: "text-amber-300"
  }, "消費G", skill.guts), React.createElement("span", {
    className: "text-yellow-300"
  }, "会心", skill.crit, "%")))));
  const artBox = (label, src, palette, frameClass, fit, imgStyle, note, idle = false) => {
    const broken = !!brokenImages[src];
    const art = src && React.createElement(DyedMonsterImage, {
      baseId: mon.id,
      src: src,
      alt: label,
      masuColors: palette,
      className: `w-full h-full ${fit}`,
      style: {
        ...monsterArtFitStyle(mon.id, undefined),
        ...(imgStyle || {})
      }
    });
    return React.createElement("section", {
      key: label,
      className: "rounded-xl bg-black/30 p-2 text-center"
    }, React.createElement("b", {
      className: "block text-[10px] font-black text-cyan-200"
    }, label), note && React.createElement("small", {
      className: "mb-1 block text-[8px] font-bold text-slate-400"
    }, note), React.createElement("div", {
      className: `${frameClass} overflow-hidden border ${broken ? 'border-rose-500' : 'border-white/20'}`,
      style: bgStyle
    }, src ? idle ? withMonsterIdleArt(mon.id, art, {
      fill: true,
      own: true
    }) : art : React.createElement("span", {
      className: "flex h-full w-full items-center justify-center text-[9px] font-black text-rose-300"
    }, "未設定")), src && React.createElement("img", {
      src: src,
      alt: "",
      "aria-hidden": "true",
      className: "hidden",
      onError: () => noteImageBroken(src)
    }), broken && React.createElement("small", {
      className: "mt-1 block text-[9px] font-black text-rose-300"
    }, "読み込めません"));
  };
  const artFrame = (label, sourceKey, frameClass, fit, imgStyle, note) => artBox(label, artSources[sourceKey], dyeColors, frameClass, fit, imgStyle, note);
  const stateMark = state => state === 'ng' ? '✕' : state === 'warn' ? '△' : '✓';
  const stateClass = state => state === 'ng' ? 'text-rose-300' : state === 'warn' ? 'text-amber-300' : 'text-emerald-300';
  return React.createElement("div", {
    "data-monster-check-debug": true,
    "data-mh-screen": true,
    className: "flex-1 flex flex-col h-full min-h-0",
    style: {
      paddingTop: 'calc(0.5rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2 px-3"
  }, React.createElement("button", {
    onClick: () => {
      onStopPreview();
      setView('list');
    },
    className: "p-3 text-slate-400 active:scale-90",
    "aria-label": "一覧へ戻る"
  }, React.createElement(ArrowLeft, {
    size: 20
  })), React.createElement("h2", {
    className: "text-base font-black italic text-emerald-300 uppercase tracking-widest"
  }, "新モンスター確認"), temporaryMask && React.createElement("span", {
    className: "ml-auto shrink-0 rounded-full bg-fuchsia-800 px-2 py-1 text-[9px] font-black text-white"
  }, "一時マスク反映中"), React.createElement("span", {
    className: `shrink-0 pr-1 text-[10px] font-mono font-black tabular-nums text-emerald-200/80 ${temporaryMask ? '' : 'ml-auto'}`
  }, index + 1, " / ", monsters.length)), React.createElement("div", {
    "data-monster-check-hero": true,
    className: "relative flex shrink-0 items-center justify-center px-14",
    style: {
      height: 'clamp(150px, 20dvh, 180px)'
    },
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
  }, dyedArt(), React.createElement("button", {
    type: "button",
    "aria-label": "前のモンスター",
    onClick: () => go(-1),
    className: "absolute left-1 top-1/2 flex w-11 min-h-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-emerald-400/40 bg-black/50 text-emerald-200 active:scale-90"
  }, React.createElement(ChevronLeft, {
    size: 22
  })), React.createElement("button", {
    type: "button",
    "aria-label": "次のモンスター",
    onClick: () => go(1),
    className: "absolute right-1 top-1/2 flex w-11 min-h-[48px] -translate-y-1/2 items-center justify-center rounded-full border border-emerald-400/40 bg-black/50 text-emerald-200 active:scale-90"
  }, React.createElement(ChevronRight, {
    size: 22
  }))), React.createElement("div", {
    className: "flex shrink-0 justify-center px-3 pt-1"
  }, React.createElement("button", {
    type: "button",
    "data-monster-check-open-motion": true,
    onClick: () => {
      Audio_.se.tap();
      onStopPreview();
      setView('motion');
    },
    className: "min-h-[40px] rounded-full border border-cyan-300/60 bg-slate-950/85 px-5 text-[11px] font-black text-cyan-100 shadow-lg active:scale-95"
  }, "▶ 攻撃アクションを大きく見る")), React.createElement("div", {
    className: "min-h-0 flex-1 px-3 pt-2"
  }, React.createElement("div", {
    className: "mx-auto flex h-full w-full max-w-md min-h-0 flex-col rounded-3xl border-2 border-emerald-500/40 bg-gradient-to-b from-emerald-950/50 to-slate-950 p-3"
  }, React.createElement("div", {
    className: "shrink-0 truncate text-center text-[17px] font-black text-emerald-100"
  }, mon.name), React.createElement("div", {
    className: "shrink-0 mt-2 grid items-center gap-1.5",
    style: {
      gridTemplateColumns: 'auto minmax(0,1fr) auto minmax(0,1fr) auto'
    }
  }, React.createElement("span", {
    className: "shrink-0 text-[9px] font-black uppercase tracking-widest text-emerald-300"
  }, "血統"), React.createElement(DexLineageChip, {
    lineage: main,
    iconUrl: lineageIconUrl(main)
  }), React.createElement("span", {
    className: "shrink-0 text-center text-[12px] font-black text-emerald-300"
  }, "×"), React.createElement(DexLineageChip, {
    lineage: sub,
    iconUrl: lineageIconUrl(sub)
  }), React.createElement("span", {
    className: `shrink-0 min-w-[42px] rounded-full px-1.5 py-1 text-center text-[9px] font-black ${categoryClass}`
  }, monsterCategoryName(category))), React.createElement("div", {
    className: `shrink-0 mt-2 rounded-xl border px-3 py-1.5 text-[11px] font-black ${ngCount ? 'border-rose-500/50 bg-rose-950/30 text-rose-200' : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'}`
  }, ngCount ? `⚠ 足りない項目が ${ngCount} 件あります` : '✓ 足りない項目はありません'), React.createElement("div", {
    role: "tablist",
    "aria-label": "確認する内容",
    className: "shrink-0 mt-2 grid grid-cols-5 gap-1"
  }, tabs.map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "tab",
    "aria-selected": tab === id,
    "data-monster-check-tab": id,
    onClick: () => {
      Audio_.se.tap();
      setTab(id);
    },
    className: `min-h-[40px] rounded-xl border px-0.5 text-[10px] font-black active:scale-95 ${tab === id ? 'border-emerald-300 bg-emerald-600 text-white' : 'border-emerald-500/30 bg-slate-900 text-emerald-200/80'}`
  }, label))), React.createElement("div", {
    className: "mt-2 min-h-0 flex-1 overflow-y-auto mh-scroll pr-0.5"
  }, tab === 'check' && React.createElement("div", {
    "data-monster-check-tab-check": true,
    className: "space-y-1"
  }, React.createElement("p", {
    className: "mb-1 text-[9px] font-black leading-relaxed text-emerald-300/90"
  }, "実データを見て、足りないものだけを機械的に出しています。"), monsterCheckImplRows(mon).map(row2 => React.createElement("div", {
    key: row2.label,
    className: "rounded-xl bg-black/30 px-2.5 py-2"
  }, React.createElement("div", {
    className: "flex items-start justify-between gap-2"
  }, React.createElement("span", {
    className: "flex shrink-0 items-center gap-1.5"
  }, React.createElement("b", {
    className: `text-[12px] font-black ${stateClass(row2.state)}`
  }, stateMark(row2.state)), React.createElement("span", {
    className: "text-[11px] font-black text-white"
  }, row2.label)), React.createElement("span", {
    className: "min-w-0 break-all text-right text-[10px] font-bold text-slate-300"
  }, row2.value)), React.createElement("div", {
    className: "mt-0.5 pl-5 text-[8px] font-mono font-bold text-emerald-400/60"
  }, row2.code), row2.note && React.createElement("p", {
    className: "mt-1 pl-5 text-[9px] font-bold leading-relaxed text-amber-200/90"
  }, row2.note)))), tab === 'art' && React.createElement("div", {
    "data-monster-check-tab-art": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, [['checker', '市松模様'], ['white', '白'], ['black', '黒']].map(([id, label]) => React.createElement("button", {
    key: id,
    onClick: () => setBg(id),
    className: `min-h-[40px] rounded-xl border text-[11px] font-black active:scale-95 ${bg === id ? 'ring-2 ring-cyan-400' : 'border-white/10'}`,
    style: id === 'white' ? {
      background: '#fff',
      color: '#000'
    } : id === 'black' ? {
      background: '#000'
    } : {
      background: '#64748b'
    }
  }, label))), rollbackSources && React.createElement("div", {
    className: "grid grid-cols-3 gap-1"
  }, [['new', 'いまの本番'], ['old', '旧画像（ロールバック用）'], ['compare', '並べて比較']].map(([id, label]) => React.createElement("button", {
    key: id,
    "data-monster-check-art-mode": id,
    onClick: () => onArtMode(id),
    className: `min-h-[46px] rounded-xl border px-1 text-[9px] font-black active:scale-95 ${artMode === id ? 'border-amber-300 bg-amber-700 text-white' : 'border-white/10 bg-slate-900 text-slate-300'}`
  }, label))), rollbackSources && artMode === 'compare' && React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, artBox('旧画像', rollbackSources.imgUrl, dyeColors, 'aspect-square', 'object-contain', null, '差し替える前'), artBox('高画質版', productionSources.imgUrl, dyeColors, 'aspect-square', 'object-contain', null, 'いまの本番')), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, artFrame('バトル／立ち絵', 'imgUrl', 'aspect-square', 'object-contain', null, '本番 64px・角丸なし'), artFrame('一覧／全身アイコン', 'iconUrl', 'aspect-square rounded-full', 'object-cover', null, '本番 48px・丸'), artFrame('図鑑／大きな全身', 'imgUrl', 'h-36', 'object-contain', null, '本番 図鑑詳細の枠'), artFrame('顔アイコン', 'faceIconUrl', 'aspect-square rounded-full', 'object-contain', profileIconStyle, '本番 プロフィール80px・丸'), artFrame('プロフィール／選択', 'faceIconUrl', 'aspect-square rounded-2xl', 'object-contain', profileIconStyle, '本番 選択マス約59px・角丸'), artFrame('小型／編成枠', 'imgUrl', 'aspect-square rounded-full', 'object-contain', null, '本番 40px・丸'), artBox('待機アニメ', artSources.imgUrl, dyeColors, 'aspect-square', 'object-contain', null, monsterIdleRigOf(mon.id) ? '図鑑・バトルと同じ動き' : 'リグ未設定（止まったまま）', true)), React.createElement("section", {
    className: "rounded-2xl border border-fuchsia-500/40 bg-fuchsia-950/20 p-2.5"
  }, React.createElement("h3", {
    className: "mb-2 text-[11px] font-black text-fuchsia-300"
  }, "染色（", regionCount, "部位・本番と共通）"), React.createElement(DyeRegionColorControls, {
    baseId: mon.id,
    colors: dyeColors,
    onChange: (idx, colorId) => {
      const next = Array.from({
        length: regionCount
      }, (_, i) => dyeColors[i] || null);
      next[idx] = colorId;
      onColorsChange(next);
    },
    onCustom: idx => onCustomColor(idx, dyeColors[idx])
  }), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    onClick: () => onColorsChange([]),
    className: "min-h-[42px] rounded-xl bg-fuchsia-800 text-[10px] font-black"
  }, "元の色へ戻す"), React.createElement("button", {
    "data-monster-check-open-mask": true,
    onClick: () => {
      onStopPreview();
      onOpenMaskEditor();
    },
    className: "min-h-[42px] rounded-xl border border-cyan-400/60 bg-cyan-950 text-[10px] font-black text-cyan-100"
  }, "染色マスクを編集する"))), React.createElement("section", {
    "data-monster-check-region": true,
    className: "rounded-2xl border border-fuchsia-500/30 bg-fuchsia-950/10 p-2.5"
  }, React.createElement("h3", {
    className: "mb-2 text-[11px] font-black text-fuchsia-300"
  }, "部位ごとの切り分け（", regionCount, "部位）"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, artBox('元画像', artSources.imgUrl, [], 'aspect-square', 'object-contain', null, '染色なし'), artBox('合成後', artSources.imgUrl, dyeColors, 'aspect-square', 'object-contain', null, '全部位を重ねたもの'), Array.from({
    length: regionCount
  }, (_, i) => artBox(`染色${i + 1}のみ`, artSources.imgUrl, dyeColors.map((c, j) => i === j ? c : null), 'aspect-square', 'object-contain', null, `${i + 1}番目の部位だけ`))))), tab === 'stats' && React.createElement("div", {
    "data-monster-check-tab-stats": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: "text-[9px] font-black text-emerald-300/90"
  }, "その種の基礎能力と、全", monsters.length, "種の中での位置"), monsterCheckStatRows(mon).map(stat => React.createElement("div", {
    key: stat.key,
    className: "rounded-xl bg-black/30 px-2.5 py-2"
  }, React.createElement("div", {
    className: "flex items-baseline justify-between text-[11px] font-black"
  }, React.createElement("span", {
    className: "text-slate-200"
  }, stat.label), React.createElement("span", {
    className: "text-white"
  }, stat.value.toLocaleString(), React.createElement("small", {
    className: "ml-1.5 text-[9px] font-black text-amber-300"
  }, stat.rank, "位 / ", stat.total, "種"))), React.createElement("div", {
    className: "mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    className: "h-full rounded-full bg-amber-500",
    style: {
      width: `${Math.round(Math.max(0, Math.min(1, stat.ratio)) * 100)}%`
    }
  })), React.createElement("div", {
    className: "mt-0.5 flex justify-between text-[8px] font-bold text-slate-500"
  }, React.createElement("span", null, "最小 ", stat.min.toLocaleString()), React.createElement("span", null, "最大 ", stat.max.toLocaleString())))), React.createElement("div", {
    className: "mb-1 mt-2 text-[9px] font-black text-emerald-300/90"
  }, "間合い適性"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, RANGE_LABELS.map((label, i) => {
    const grade = mon.distAptitude && mon.distAptitude[i] || 'C';
    return React.createElement("div", {
      key: label,
      className: "flex flex-col items-center gap-1 rounded-xl border border-emerald-500/25 bg-black/30 py-1.5 text-center"
    }, React.createElement("span", {
      className: `rounded-full px-1.5 py-0.5 text-[8px] font-black leading-none ${RANGE_STYLES[i].labelBg}`
    }, label), React.createElement("span", {
      className: `w-[86%] rounded-lg border py-0.5 text-[13px] font-mono font-black leading-none ${DIST_APTITUDE_COLOR[grade] || DIST_APTITUDE_COLOR.C}`
    }, grade));
  }))), tab === 'skills' && React.createElement("div", {
    "data-monster-check-tab-skills": true,
    className: "space-y-2"
  }, row('勇者特性', mon.trait || 'なし'), row('特性の効果', mon.traitDesc || '特性なし', {
    block: true
  }), mon.id === KYUBI_MONSTER_ID && React.createElement(KyubiTraitLab, null), mon.id === ORIHIME_MONSTER_ID && React.createElement(OrihimeTraitLab, null), React.createElement("div", null, React.createElement("div", {
    className: "mb-1 text-center text-[9px] font-black tracking-widest text-emerald-300/90"
  }, "通常技"), typeof HERO_ATK_NAMES !== 'undefined' && HERO_ATK_NAMES[mon.id] ? mon.draft ? draftNamePills(HERO_ATK_NAMES[mon.id], 'border-red-500/30 bg-red-950/25') : skillPills(getAtkSkillLevels(mon), 'border-red-500/30 bg-red-950/25') : React.createElement("div", {
    className: "text-center text-[11px] font-bold text-rose-300"
  }, "未設定")), React.createElement("div", null, React.createElement("div", {
    className: "mb-1 text-center text-[9px] font-black tracking-widest text-emerald-300/90"
  }, "固有技（進化段階）"), mon.unique ? skillPills(getUniqueSkillLevels(mon), 'border-amber-500/40 bg-amber-950/30') : mon.draftUniqueNames ? draftNamePills(mon.draftUniqueNames, 'border-amber-500/40 bg-amber-950/30') : React.createElement("div", {
    className: "text-center text-[11px] font-bold text-rose-300"
  }, "未設定"), React.createElement("div", {
    className: "mt-1.5 break-words text-[10px] font-bold italic leading-relaxed text-slate-300"
  }, "\"", mon.unique?.effectDesc || '', "\""))), tab === 'data' && React.createElement("div", {
    "data-monster-check-tab-data": true,
    className: "space-y-2"
  }, row('内部ID', mon.id), row('主血統 × 副血統', `${main.name} × ${sub.name}`), row('区分', monsterCategoryName(category)), row('攻撃モーション', atkMotion), row('解放状態', starter ? '初期解放' : unlockedMonsterIds.includes(mon.id) ? '解放済み' : '未解放'), row('所持している個体', `${owned} 体`), row('図鑑の説明', monsterDexDescription(mon.id), {
    block: true
  }), row('円盤石（解放用）', market.disc ? `${market.disc.name}／${market.disc.cost} ダイヤ` : '無し'), row('顔アイコン商品', market.faceIcon ? `${market.faceIcon.name}／${market.faceIcon.cost}` : '無し'), row('円盤石アイコン商品', market.discIcon ? `${market.discIcon.name}／${market.discIcon.cost}` : '無し'), React.createElement("div", {
    "data-monster-check-urls": true,
    className: "rounded-lg bg-black/40 p-2 text-[9px] leading-relaxed text-cyan-200 break-all"
  }, React.createElement("div", null, "imgUrl = ", mon.imgUrl || '未設定'), React.createElement("div", null, "iconUrl = ", mon.iconUrl || '未設定'), React.createElement("div", null, "faceIconUrl = ", mon.faceIconUrl || '未設定')), React.createElement("button", {
    onClick: () => setShowRaw(v => !v),
    className: "min-h-[42px] w-full rounded-xl bg-slate-800 text-[11px] font-black active:scale-95"
  }, showRaw ? '生データを隠す' : '生データ（ALL_PLAYER_MONSTERS の中身）を見る'), showRaw && React.createElement("pre", {
    className: "max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-black/50 p-3 text-[9px] leading-relaxed text-cyan-200"
  }, JSON.stringify(mon, null, 2)))))));
}
const FriendPresenceTag = ({
  info,
  className = ''
}) => info ? React.createElement("small", {
  "data-friend-presence": info.online ? 'on' : 'off',
  className: `flex min-w-0 items-center gap-1 text-[10px] font-bold ${info.online ? 'text-emerald-200' : 'text-slate-400'} ${className}`
}, React.createElement("i", {
  "aria-hidden": "true",
  className: `inline-block h-1.5 w-1.5 shrink-0 rounded-full ${info.online ? 'bg-emerald-400' : 'bg-slate-500'}`
}), React.createElement("span", {
  className: "truncate"
}, info.text)) : null;
function FriendPresenceShowSetting() {
  const [on, setOn] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const v = await storeGet(FRIEND_PRESENCE_SHOW_KEY, true);
        if (alive) setOn(v !== false);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  return React.createElement("div", {
    className: SCREEN_PANEL_CLASS,
    "data-friend-presence-setting": true
  }, React.createElement("label", {
    className: "flex items-center justify-between gap-2 text-[12px] font-black text-white"
  }, React.createElement("span", null, "いまの状態をフレンドに見せる"), React.createElement("input", {
    type: "checkbox",
    checked: on,
    onChange: e => {
      const v = e.target.checked;
      setOn(v);
      try {
        storeSet(FRIEND_PRESENCE_SHOW_KEY, v, false);
      } catch {}
    }
  })), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "「⚡ オート周回中」「🎵 モンヒロビートで演奏中」などが、フレンドの一覧に出ます。切にすると「ログイン中」とだけ出ます。"));
}
const FRIENDS_RESULT_TEXT = Object.freeze({
  sent: ['フレンド申請を送りました。承認されるとフレンドになります', 'ok'],
  accepted: ['フレンドになりました!', 'ok'],
  already: ['この人とはもうフレンドです', 'info'],
  pending: ['すでに申請しています。返事を待ちましょう', 'info'],
  self: ['自分自身にはフレンド申請できません', 'warn'],
  notfound: ['そのフレンドコードの人が見つかりません。コードを確かめてください', 'warn'],
  'blocked-by-me': ['この人はブロック中です。申請するには、先にブロックを解除してください', 'warn'],
  unavailable: ['この人には申請できませんでした', 'warn'],
  full: [`フレンドがいっぱいです(${FRIENDS_MAX}人まで)。だれかを解除すると申請できます`, 'warn'],
  'their-full': ['相手のフレンドがいっぱいで、いまは成立できませんでした', 'warn'],
  limit: [`申請中の人が多すぎます(${FRIENDS_PENDING_MAX}人まで)。返事を待つか、取り消してください`, 'warn'],
  gone: ['この申請はもう変わっていました。一覧を更新しました', 'info'],
  declined: ['申請を断りました', 'info'],
  blocked: ['ブロックしました', 'info'],
  unblocked: ['ブロックを解除しました', 'info'],
  cancelled: ['申請を取り消しました', 'info'],
  removed: ['フレンドを解除しました', 'info'],
  notready: ['フレンド機能はただいま準備中です', 'warn'],
  error: ['通信がうまくいきませんでした。少し待ってからもう1度試してください', 'warn']
});
const FRIENDS_TONE_CLASS = Object.freeze({
  ok: 'border-emerald-400/60 bg-emerald-950/50 text-emerald-100',
  info: 'border-sky-400/50 bg-sky-950/40 text-sky-100',
  warn: 'border-amber-400/60 bg-amber-950/40 text-amber-100'
});
const friendsDayText = day => {
  const m = typeof day === 'string' ? day.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  return m ? `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日` : '';
};
function FriendsScreen({
  resolveIconUrl,
  target = null,
  requestCount = 0,
  onBack,
  onTargetHandled,
  onIncomingCount,
  onOpenMonsterDetail,
  onCardShareGo = null
}) {
  const [tab, setTab] = React.useState(Number(requestCount) > 0 ? 'requests' : 'friends');
  const listScrollRef = React.useRef(null);
  const listScrollMemoRef = React.useRef({
    top: 0,
    rowId: null
  });
  const [phase, setPhase] = React.useState('loading');
  const [selfId, setSelfId] = React.useState('');
  const [myCode, setMyCode] = React.useState('');
  const [groups, setGroups] = React.useState({
    friends: [],
    incoming: [],
    outgoing: [],
    blocked: []
  });
  const [profiles, setProfiles] = React.useState({});
  const [summaries, setSummaries] = React.useState({});
  const [codeInput, setCodeInput] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState(null);
  const [selected, setSelected] = React.useState(null);
  const [summary, setSummary] = React.useState({
    status: 'idle',
    entry: null
  });
  const [confirm, setConfirm] = React.useState(null);
  const [targetAsk, setTargetAsk] = React.useState(target && target.breederId ? target : null);
  const [notes, setNotes] = React.useState({});
  const [noteEdit, setNoteEdit] = React.useState(null);
  const [recent, setRecent] = React.useState([]);
  const [myBest, setMyBest] = React.useState(null);
  const [favorites, setFavorites] = React.useState([]);
  const [query, setQuery] = React.useState('');
  const [profileTab, setProfileTab] = React.useState('overview');
  const aliveRef = React.useRef(true);
  React.useEffect(() => () => {
    aliveRef.current = false;
  }, []);
  React.useEffect(() => {
    let cancelled = false;
    Promise.resolve(storeGet(FRIEND_FAVORITES_KEY, [], false)).then(saved => {
      if (!cancelled && aliveRef.current) setFavorites(friendsNormalizeFavorites(saved));
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const savedNotes = friendsNormalizeNotes(await storeGet(FRIEND_NOTES_KEY, {}, false));
        const savedRecent = friendsNormalizeRecent(await storeGet(FRIEND_RECENT_KEY, [], false));
        const best = await loadRhythmBestRecordsNow();
        if (cancelled || !aliveRef.current) return;
        setNotes(savedNotes);
        setRecent(savedRecent);
        setMyBest(best);
        const found = await sbFetchFriendProfiles(savedRecent.map(e => e.id));
        if (!cancelled && aliveRef.current) setProfiles(prev => ({
          ...found,
          ...prev
        }));
      } catch (error) {}
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const saveNote = (id, text) => {
    const clean = friendsCleanNote(text);
    const next = {
      ...notes
    };
    if (clean) next[id] = clean;else delete next[id];
    setNotes(next);
    setNoteEdit(null);
    Promise.resolve(storeSet(FRIEND_NOTES_KEY, friendsNormalizeNotes(next), false)).catch(() => {});
  };
  React.useEffect(() => {
    if (!target || !target.code || target.breederId || phase !== 'ready' || !selfId) return undefined;
    let cancelled = false;
    (async () => {
      let id = null;
      try {
        id = await sbFindBreederIdByCode(target.code);
      } catch (error) {
        if (!cancelled) say(error && error.notReady ? 'notready' : 'error');
      }
      if (cancelled || !aliveRef.current) return;
      if (typeof onTargetHandled === 'function') onTargetHandled();
      if (!id) {
        say('notfound');
        setTab('add');
        return;
      }
      if (id === selfId) {
        say('self');
        setTab('add');
        return;
      }
      const look = await sbFetchFriendProfiles([id]);
      if (!cancelled && aliveRef.current) setTargetAsk({
        breederId: id,
        userName: (look[id] || {}).userName || '名無しのブリーダー'
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, selfId]);
  const toggleFavorite = id => {
    const next = favorites.includes(id) ? favorites.filter(x => x !== id) : friendsNormalizeFavorites([id, ...favorites]);
    setFavorites(next);
    Promise.resolve(storeSet(FRIEND_FAVORITES_KEY, next, false)).catch(() => {});
  };
  const say = key => {
    const pair = FRIENDS_RESULT_TEXT[key] || FRIENDS_RESULT_TEXT.error;
    setNotice({
      text: pair[0],
      tone: pair[1]
    });
  };
  const reload = React.useCallback(async idOverride => {
    const id = idOverride || selfId;
    if (!id) return;
    try {
      const rows = await sbFetchFriendLinks(id);
      const next = friendsGroup(id, rows);
      const ids = [...next.friends, ...next.incoming, ...next.outgoing, ...next.blocked].map(view => view.otherId);
      const [found, foundSummaries] = await Promise.all([sbFetchFriendProfiles(ids), sbFetchFriendSummaries(next.friends.map(view => view.otherId))]);
      if (!aliveRef.current) return;
      setGroups(next);
      setProfiles(prev => ({
        ...prev,
        ...found
      }));
      setSummaries(prev => ({
        ...prev,
        ...foundSummaries
      }));
      if (typeof onIncomingCount === 'function') onIncomingCount(next.incoming.length);
      setPhase('ready');
    } catch (error) {
      if (!aliveRef.current) return;
      if (error && error.notReady) setPhase('notready');else {
        console.error('[friends]', error && error.message ? error.message : error);
        setPhase('error');
      }
    }
  }, [selfId]);
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const id = await ensureBreederId();
      if (cancelled || !aliveRef.current) return;
      if (!id) {
        setPhase('noid');
        return;
      }
      setSelfId(id);
      try {
        const code = await sbEnsureFriendCode(id);
        if (!cancelled && aliveRef.current && code) setMyCode(code);
      } catch (error) {
        if (error && error.notReady) {
          if (!cancelled && aliveRef.current) setPhase('notready');
          return;
        }
        console.error('[friends]', error && error.message ? error.message : error);
      }
      if (!cancelled) await reload(id);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const lookOf = id => profiles[id] || {
    userName: '名無しのブリーダー',
    icon: null,
    profileFrame: PROFILE_FRAME_NONE_ID,
    lastSeenAt: 0
  };
  const avatar = (id, sizeClass, emojiClass = 'text-base') => {
    const look = lookOf(id);
    const url = resolveIconUrl ? resolveIconUrl(look.icon) : null;
    return url ? React.createElement(ProfileAvatar, {
      src: url,
      id: look.icon,
      frameId: look.profileFrame,
      fit: true,
      small: true,
      className: `${sizeClass} shrink-0`
    }) : React.createElement(ProfileAvatar, {
      frameId: look.profileFrame,
      fit: true,
      small: true,
      className: `${sizeClass} shrink-0`,
      fallback: React.createElement("span", {
        className: `flex h-full w-full items-center justify-center rounded-full bg-slate-800 ${emojiClass}`
      }, "👤")
    });
  };
  const run = async (task, {
    thenReload = true
  } = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await task();
      if (!aliveRef.current) return;
      say(result);
      if (thenReload) await reload();
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  };
  const sendByCode = () => run(async () => {
    const code = friendsNormalizeCode(codeInput);
    if (!code) return 'notfound';
    if (code === myCode) return 'self';
    let found = null;
    try {
      found = await sbFindBreederIdByCode(code);
    } catch (error) {
      return error && error.notReady ? 'notready' : 'error';
    }
    if (!found) return 'notfound';
    const result = await sbSendFriendRequest(selfId, found);
    if (result === 'sent' || result === 'accepted') setCodeInput('');
    return result;
  });
  const sendToTarget = () => run(async () => {
    const id = targetAsk && targetAsk.breederId;
    setTargetAsk(null);
    if (typeof onTargetHandled === 'function') onTargetHandled();
    return sbSendFriendRequest(selfId, id);
  });
  const respond = (otherId, action) => run(() => sbRespondFriendRequest(selfId, otherId, action));
  const cancelRequest = otherId => run(() => sbCancelFriendRequest(selfId, otherId));
  const unblock = otherId => run(() => sbUnblockFriendUser(selfId, otherId));
  const doConfirmed = () => {
    const ask = confirm;
    setConfirm(null);
    if (!ask) return;
    setSelected(null);
    run(() => ask.kind === 'remove' ? sbRemoveFriend(selfId, ask.otherId) : sbBlockFriendUser(selfId, ask.otherId));
  };
  React.useLayoutEffect(() => {
    if (selected) return;
    const box = listScrollRef.current,
      memo = listScrollMemoRef.current;
    if (!box || !memo.rowId) return;
    box.scrollTop = memo.top;
    const row = [...box.querySelectorAll('[data-friend-row]')].find(el => el.getAttribute('data-friend-row') === memo.rowId);
    if (row) {
      const b = box.getBoundingClientRect(),
        r = row.getBoundingClientRect();
      if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
    }
  }, [selected]);
  const openProfile = async view => {
    listScrollMemoRef.current = {
      top: listScrollRef.current ? listScrollRef.current.scrollTop : 0,
      rowId: view && view.otherId ? view.otherId : null
    };
    setSelected(view);
    setProfileTab('overview');
    setSummary({
      status: 'loading',
      entry: null
    });
    const entry = await sbFetchFriendRhythmSummary(view.otherId);
    if (aliveRef.current) setSummary({
      status: 'done',
      entry
    });
  };
  const inviteLink = () => friendsInviteLink(typeof window !== 'undefined' ? window.location.href : '', myCode);
  const shareLink = async () => {
    const url = inviteLink();
    if (!url) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: 'モンスターヒーロー',
          text: 'フレンドになろう！ このリンクを開くと申請できるよ',
          url
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice({
        text: '招待リンクをコピーしました。LINEなどに貼って送ってください',
        tone: 'ok'
      });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      setNotice({
        text: 'リンクを共有できませんでした。コードを伝えてください',
        tone: 'warn'
      });
    }
  };
  const requestRecent = id => run(() => sbSendFriendRequest(selfId, id));
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setNotice({
        text: 'フレンドコードをコピーしました',
        tone: 'ok'
      });
    } catch (error) {
      setNotice({
        text: 'コピーできませんでした。コードを見ながら伝えてください',
        tone: 'warn'
      });
    }
  };
  const now = Date.now();
  const tabs = [{
    id: 'friends',
    label: `フレンド ${groups.friends.length}/${FRIENDS_MAX}`
  }, {
    id: 'requests',
    label: '申請',
    badge: groups.incoming.length
  }, {
    id: 'add',
    label: '追加'
  }];
  const btn = 'min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 disabled:opacity-40';
  const noticeBox = notice && React.createElement("div", {
    role: "status",
    className: `mb-2 shrink-0 rounded-xl border px-3 py-2 text-[11px] font-bold leading-relaxed ${FRIENDS_TONE_CLASS[notice.tone] || FRIENDS_TONE_CLASS.info}`
  }, notice.text);
  if (phase !== 'ready') {
    const lines = phase === 'loading' ? ['フレンドを読み込んでいます…'] : phase === 'notready' ? ['フレンド機能はただいま準備中です', 'しばらくしてからもう1度開いてください'] : phase === 'noid' ? ['この端末ではフレンドを使えません', 'セーブデータを保存できる状態で開いてください'] : ['フレンドを読み込めませんでした', '通信を確かめて、もう1度開いてください'];
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-friends-phase": phase,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "フレンド",
      accent: "text-pink-300",
      onBack: onBack,
      backLabel: "プロフィールへ戻る"
    }), React.createElement(ScreenEmpty, {
      emoji: phase === 'loading' ? '⏳' : '🤝',
      lines: lines,
      action: phase === 'error' ? React.createElement("button", {
        type: "button",
        onClick: () => {
          setPhase('loading');
          reload();
        },
        className: `${btn} w-full border-white/20 bg-slate-800 text-slate-200`
      }, "もう1度読み込む") : null
    }));
  }
  if (selected) {
    const look = lookOf(selected.otherId);
    const entry = summary.entry;
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-friends-profile": true,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "フレンドのプロフィール",
      accent: "text-pink-300",
      onBack: () => setSelected(null),
      backLabel: "フレンド一覧へ戻る"
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} pb-4`
    }, noticeBox, (() => {
      const sum = summaries[selected.otherId] || null;
      const seen = friendsPresenceText(sum ? sum.place : null, Math.max(sum ? sum.updatedAt : 0, look.lastSeenAt || 0), now, sum ? sum.records : null);
      const monName = id => id && ALL_PLAYER_MONSTERS[id] ? ALL_PLAYER_MONSTERS[id].name : '';
      const fav = sum && sum.favorite ? sum.favorite : null;
      const favBase = fav ? ALL_PLAYER_MONSTERS[fav.monsterId] : null;
      const favFace = favBase ? friendsFaceIconOf(fav.monsterId) : null;
      const fold = (id, label) => React.createElement("button", {
        type: "button",
        "data-friend-fold": id,
        "aria-expanded": profileTab === id,
        onClick: () => setProfileTab(profileTab === id ? '' : id),
        className: `mt-2 flex w-full min-h-[48px] items-center gap-2 rounded-xl border px-3 text-left active:scale-[.98] ${profileTab === id ? 'border-amber-400/70 bg-amber-950/30' : 'border-white/10 bg-slate-900/60'}`
      }, React.createElement("b", {
        className: "min-w-0 flex-1 text-[13px] font-black text-white"
      }, label), React.createElement("span", {
        className: "shrink-0 text-[12px] font-black text-amber-300",
        "aria-hidden": "true"
      }, profileTab === id ? '▲' : '▼'));
      const recordsMissing = React.createElement("div", {
        className: `${SCREEN_PANEL_FLAT_CLASS} mt-2`,
        "data-friend-records-missing": true
      }, React.createElement("p", {
        className: "text-[11px] font-bold leading-relaxed text-slate-400"
      }, "この人の記録のまとめは、まだ見られません。相手がゲームを開き直すと出ます。"));
      const stat = (label, value, sub, color) => React.createElement("div", {
        className: "min-w-0"
      }, React.createElement("dt", {
        className: "text-[9px] font-bold text-slate-400"
      }, label), React.createElement("dd", {
        className: `truncate text-sm font-black ${color}`
      }, value), sub ? React.createElement("dd", {
        className: "truncate text-[9px] font-bold text-slate-500"
      }, sub) : null);
      return React.createElement(React.Fragment, null, React.createElement("div", {
        className: `${SCREEN_PANEL_CLASS} flex flex-col items-center gap-2 py-5 text-center`
      }, avatar(selected.otherId, 'h-20 w-20', 'text-4xl'), React.createElement("b", {
        className: "max-w-full truncate text-lg font-black text-white"
      }, look.userName), React.createElement("span", {
        "data-friend-presence": seen.online ? 'online' : 'offline',
        "data-friend-presence-auto": seen.auto ? '1' : undefined,
        className: `text-[11px] font-black ${seen.auto ? 'text-amber-300' : seen.online ? 'text-emerald-300' : 'text-slate-400'}`
      }, seen.online ? '● ' : '', seen.long || seen.text), seen.sub ? React.createElement("span", {
        "data-friend-presence-sub": true,
        className: "text-[10px] font-bold text-slate-400"
      }, seen.sub) : null, sum && sum.message ? React.createElement("p", {
        "data-friend-message": true,
        className: "max-w-full break-words rounded-xl bg-black/30 px-3 py-1.5 text-[12px] font-bold leading-snug text-pink-100"
      }, "「", sum.message, "」") : null, noteEdit && noteEdit.id === selected.otherId ? React.createElement("div", {
        "data-friend-note-form": true,
        className: "flex w-full max-w-[280px] gap-1"
      }, React.createElement("input", {
        type: "text",
        "data-friend-note-input": true,
        value: noteEdit.text,
        maxLength: FRIEND_NOTE_MAX,
        autoComplete: "off",
        spellCheck: false,
        "aria-label": "フレンドのメモ",
        onChange: event => setNoteEdit({
          id: noteEdit.id,
          text: event.target.value
        }),
        placeholder: "あだ名・メモ",
        className: "min-h-[44px] min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-center text-[13px] font-bold text-white placeholder:text-slate-600"
      }), React.createElement("button", {
        type: "button",
        "data-friend-note-save": true,
        onClick: () => saveNote(noteEdit.id, noteEdit.text),
        className: `${btn} shrink-0 px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`
      }, "保存"), React.createElement("button", {
        type: "button",
        "aria-label": "メモをやめる",
        onClick: () => setNoteEdit(null),
        className: `${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`
      }, "×")) : React.createElement("button", {
        type: "button",
        "data-friend-note-edit": true,
        onClick: () => setNoteEdit({
          id: selected.otherId,
          text: notes[selected.otherId] || ''
        }),
        className: "max-w-full truncate rounded-full border border-amber-400/40 bg-amber-950/30 px-3 py-1 text-[11px] font-black text-amber-200 active:scale-95"
      }, "📝 ", notes[selected.otherId] || 'メモを書く（自分だけに見えます）')), React.createElement("div", {
        className: "mt-3 mb-1"
      }, React.createElement(ScreenSectionLabel, null, "見せる欄")), React.createElement("div", {
        className: "grid grid-cols-2 gap-2 items-start"
      }, React.createElement("div", {
        "data-friend-favorite": true,
        className: "flex min-h-[132px] flex-col items-start gap-1 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2"
      }, React.createElement("small", {
        className: "text-[10px] font-black text-amber-300"
      }, "好きなモンスター"), !favBase && React.createElement("p", {
        className: "text-[11px] font-bold text-slate-400"
      }, "まだ選んでいません"), favBase && React.createElement(React.Fragment, null, favFace ? React.createElement(ProfileAvatar, {
        src: favFace.src,
        id: favFace.id,
        className: "h-14 w-14 shrink-0"
      }) : React.createElement("span", {
        className: "flex h-14 w-14 shrink-0 items-center justify-center text-3xl"
      }, "❓"), React.createElement("b", {
        className: "block w-full break-words text-[13px] font-black leading-tight text-white"
      }, fav.name || favBase.name), React.createElement("small", {
        className: "block text-[10px] font-bold text-pink-300"
      }, "絆Lv.", Number(fav.bondLevel) || '—', fav.power ? `　総合力 ${Number(fav.power).toLocaleString()}` : ''), fav.detail && typeof onOpenMonsterDetail === 'function' && React.createElement("button", {
        type: "button",
        "data-friend-favorite-detail": true,
        onClick: () => onOpenMonsterDetail({
          baseId: fav.monsterId,
          monsterId: fav.monsterId,
          name: fav.name || favBase.name,
          bondLevel: Number(fav.bondLevel) || 0,
          detail: fav.detail,
          colors: Array.isArray(fav.colors) ? fav.colors : []
        }),
        className: `${btn} mt-auto w-full px-3 border-indigo-400/60 bg-indigo-500/20 text-indigo-100`
      }, "詳細 ›"))), typeof CardShareDeckTile === 'function' && React.createElement(CardShareDeckTile, {
        mode: "friend",
        breederId: selected.otherId
      })), typeof CardShareDeckActions === 'function' && React.createElement("div", {
        className: "mt-2"
      }, React.createElement(CardShareDeckActions, {
        breederId: selected.otherId,
        onGo: onCardShareGo
      })), typeof AssistantLifeFriendProfileVisit === 'function' && React.createElement(AssistantLifeFriendProfileVisit, {
        friendId: selected.otherId,
        friendName: look.userName
      }), fold('overview', '遊んだ記録'), profileTab === 'overview' && React.createElement(React.Fragment, null, React.createElement("div", {
        className: `${SCREEN_PANEL_FLAT_CLASS} mt-1`
      }, !sum && React.createElement("p", {
        className: "text-[11px] font-bold text-slate-400"
      }, "この人はまだ記録を公開していません（ゲームを開き直すと出ます）"), sum && React.createElement("dl", {
        className: "grid grid-cols-2 gap-x-3 gap-y-2.5"
      }, stat('プレイ時間', sum.playSeconds != null ? friendsPlaytimeText(sum.playSeconds) : '—', null, 'text-sky-200'), stat('遊びはじめ', friendsDayText(sum.startedOn) || '—', sum.startedOn ? 'プレイ時間の記録が始まった日' : null, 'text-sky-200'), stat('最高絆Lv', sum.bestBond != null ? `Lv.${sum.bestBond}` : '—', monName(sum.bestBondMon), 'text-pink-200'), stat('最高総合力', sum.bestPower != null ? Number(sum.bestPower).toLocaleString() : '—', monName(sum.bestPowerMon), 'text-amber-200'))), React.createElement("div", {
        className: "mt-3"
      }, React.createElement(ScreenSectionLabel, null, "モンヒロビートの記録")), React.createElement("div", {
        className: `${SCREEN_PANEL_FLAT_CLASS} mt-1`
      }, summary.status === 'loading' && React.createElement("p", {
        className: "text-[11px] font-bold text-slate-400"
      }, "読み込んでいます…"), summary.status === 'done' && !entry && React.createElement("p", {
        className: "text-[11px] font-bold text-slate-400"
      }, "まだ記録がありません"), entry && React.createElement("dl", {
        className: "grid grid-cols-3 gap-2 text-center"
      }, React.createElement("div", null, React.createElement("dt", {
        className: "text-[9px] font-bold text-slate-400"
      }, "ブリーダーLv."), React.createElement("dd", {
        className: "text-sm font-black text-indigo-200"
      }, entry.level > 0 ? entry.level : '—')), React.createElement("div", null, React.createElement("dt", {
        className: "text-[9px] font-bold text-slate-400"
      }, "合計スコア"), React.createElement("dd", {
        className: "text-sm font-black text-amber-200"
      }, Number(entry.totalScore).toLocaleString())), React.createElement("div", null, React.createElement("dt", {
        className: "text-[9px] font-bold text-slate-400"
      }, "遊んだ曲数"), React.createElement("dd", {
        className: "text-sm font-black text-pink-200"
      }, entry.songCount, "曲"))))), fold('battle', 'バトル'), profileTab === 'battle' && !(sum && sum.records) && recordsMissing, profileTab === 'battle' && sum && sum.records && (() => {
        const labels = friendsBattleModeLabels();
        const rows = sum.records.battle.filter(e => labels[e.id]);
        return React.createElement("div", {
          "data-friend-battle": true,
          className: "mt-2 flex flex-col gap-2"
        }, React.createElement(CardBattleStatsFriend, {
          breederId: selected.otherId
        }), rows.length === 0 && React.createElement("p", {
          className: "px-1 py-4 text-center text-[11px] font-bold text-slate-500"
        }, "まだバトルの記録がありません"), rows.map(e => React.createElement("div", {
          key: e.id,
          className: `${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`
        }, React.createElement("span", {
          className: "text-xl",
          "aria-hidden": "true"
        }, labels[e.id].emoji), React.createElement("b", {
          className: "min-w-0 flex-1 truncate text-[12px] font-black text-white"
        }, labels[e.id].label), React.createElement("strong", {
          className: "shrink-0 text-[13px] font-black text-amber-200"
        }, e.k === 'w' ? `WAVE ${e.v.toLocaleString()}` : `${e.v.toLocaleString()} pt`))), React.createElement("p", {
          className: "px-1 text-[10px] font-bold text-slate-500"
        }, "モード別の、1番良い記録です。"));
      })(), fold('songs', '曲のベスト'), profileTab === 'songs' && !(sum && sum.records) && recordsMissing, profileTab === 'songs' && sum && sum.records && (() => {
        const flagText = ['', 'フルコンボ', 'オールエクセレント', 'オールマーベラス'];
        const cmp = friendsCompareScores(sum.records.rhythm.songs, myBest);
        const songs = cmp.map(e => ({
          e,
          song: RHYTHM_SONGS.find(x => x.songId === e.s)
        })).filter(x => x.song);
        const wins = songs.filter(x => x.e.result === 'win').length;
        const loses = songs.filter(x => x.e.result === 'lose').length;
        const draws = songs.filter(x => x.e.result === 'draw').length;
        const resultStyle = {
          win: 'bg-emerald-500/25 text-emerald-200',
          lose: 'bg-rose-500/25 text-rose-200',
          draw: 'bg-sky-500/25 text-sky-200',
          none: 'bg-slate-700/60 text-slate-300'
        };
        return React.createElement("div", {
          "data-friend-songs": true,
          className: "mt-2 flex flex-col gap-2"
        }, React.createElement("p", {
          className: "px-1 text-[10px] font-black text-slate-400"
        }, "遊んだ曲 ", sum.records.rhythm.played, "曲（スコアの高い順に", FRIEND_RECORD_SONG_MAX, "曲まで）"), React.createElement(RhythmAchievementPanel, {
          rows: sum.records.rhythm.ach,
          who: "friend"
        }), songs.length > 0 && React.createElement("div", {
          "data-friend-versus": true,
          className: `${SCREEN_PANEL_FLAT_CLASS} text-center`
        }, React.createElement("small", {
          className: "block text-[9px] font-bold text-slate-400"
        }, "スコア勝負（同じ曲・同じ難易度で、自分と比べます）"), React.createElement("b", {
          className: "text-[14px] font-black text-white"
        }, React.createElement("span", {
          className: "text-emerald-300"
        }, wins, "勝"), "\u3000", React.createElement("span", {
          className: "text-rose-300"
        }, loses, "敗"), draws > 0 ? React.createElement("span", {
          className: "text-sky-300"
        }, "\u3000", draws, "分") : null)), songs.length === 0 && React.createElement("p", {
          className: "px-1 py-4 text-center text-[11px] font-bold text-slate-500"
        }, "まだ曲の記録がありません"), songs.map(({
          e,
          song
        }) => React.createElement("div", {
          key: e.s,
          className: `${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`
        }, React.createElement("div", {
          className: "min-w-0 flex-1"
        }, React.createElement("b", {
          className: "block truncate text-[12px] font-black text-white"
        }, rhythmSongFullName(song)), React.createElement("small", {
          className: "block text-[9px] font-bold text-slate-400"
        }, e.d, e.f > 0 ? `　★${flagText[e.f]}` : '')), React.createElement("div", {
          className: "shrink-0 text-right"
        }, React.createElement("strong", {
          className: "block text-[13px] font-black tabular-nums text-pink-200"
        }, e.sc.toLocaleString()), React.createElement("small", {
          "data-friend-versus-row": e.result,
          className: `mt-0.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-black ${resultStyle[e.result]}`
        }, e.result === 'none' ? 'まだ遊んでいません' : e.result === 'win' ? `自分 ${e.mine.toLocaleString()}　勝ち +${e.diff.toLocaleString()}` : e.result === 'lose' ? `自分 ${e.mine.toLocaleString()}　あと${(-e.diff).toLocaleString()}点` : `自分 ${e.mine.toLocaleString()}　同点`)))), React.createElement("p", {
          className: "px-1 text-[10px] font-bold text-slate-500"
        }, "曲ごとに、相手が遊んだいちばん上の難易度の記録です。自分の同じ難易度の記録と比べています。"));
      })(), fold('collection', '集めたもの'), profileTab === 'collection' && !(sum && sum.records) && recordsMissing, profileTab === 'collection' && sum && sum.records && (() => {
        const c = sum.records.collection;
        const cell = (label, value, color) => React.createElement("div", {
          className: `${SCREEN_PANEL_FLAT_CLASS} text-center`
        }, React.createElement("dt", {
          className: "text-[9px] font-bold text-slate-400"
        }, label), React.createElement("dd", {
          className: `text-base font-black ${color}`
        }, value));
        return React.createElement("dl", {
          "data-friend-collection": true,
          className: "mt-2 grid grid-cols-2 gap-2"
        }, cell('マスモン', `${c.masu}体`, 'text-pink-200'), cell('図鑑', c.dexTotal > 0 ? `${c.dex} / ${c.dexTotal}` : `${c.dex}`, 'text-sky-200'), cell('超越したモンスター', `${c.transcended}体`, 'text-amber-200'), cell('転生したモンスター', `${c.reincarnated}体`, 'text-emerald-200'), cell('アイコン', `${c.icons}個`, 'text-indigo-200'), cell('フレーム', `${c.frames}個`, 'text-indigo-200'));
      })());
    })(), React.createElement("div", {
      className: "mt-4 grid grid-cols-2 gap-2"
    }, React.createElement("button", {
      type: "button",
      disabled: busy,
      onClick: () => setConfirm({
        kind: 'remove',
        otherId: selected.otherId
      }),
      className: `${btn} border-white/20 bg-slate-800 text-slate-200`
    }, "フレンドを解除"), React.createElement("button", {
      type: "button",
      disabled: busy,
      onClick: () => setConfirm({
        kind: 'block',
        otherId: selected.otherId
      }),
      className: `${btn} border-rose-400/50 bg-rose-950/40 text-rose-200`
    }, "ブロックする"))), confirm && React.createElement(ConfirmSheet, {
      title: confirm.kind === 'remove' ? `${look.userName}さんとのフレンドを解除しますか?` : `${look.userName}さんをブロックしますか?`,
      message: confirm.kind === 'remove' ? '解除しても、あとからもう1度申請できます。' : 'ブロックすると、フレンドが解除され、相手からの申請も届かなくなります。申請の画面からいつでも解除できます。',
      confirmLabel: confirm.kind === 'remove' ? '解除する' : 'ブロックする',
      danger: true,
      onConfirm: doConfirmed,
      onCancel: () => setConfirm(null)
    }));
  }
  const arranged = friendsArrangeList({
    views: groups.friends,
    looks: profiles,
    summaries,
    favorites,
    query,
    nowMs: now,
    notes
  });
  const onlineCount = arranged.filter(row => row.online).length;
  const person = (view, right, extra = null) => {
    const look = lookOf(view.otherId);
    return React.createElement("div", _extends({
      key: view.otherId
    }, extra || {}, {
      className: `${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2 ${extra ? 'cursor-pointer active:scale-[.99]' : ''}`
    }), avatar(view.otherId, 'h-[52px] w-[52px] -my-1'), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[12px] font-black text-white"
    }, look.userName), notes[view.otherId] ? React.createElement("small", {
      "data-friend-note-label": true,
      className: "block truncate text-[9px] font-bold text-amber-200"
    }, "📝 ", notes[view.otherId]) : null, (() => {
      const sum = summaries[view.otherId];
      const seen = friendsPresenceText(sum ? sum.place : null, Math.max(sum ? sum.updatedAt : 0, look.lastSeenAt || 0), now, sum ? sum.records : null);
      return React.createElement(React.Fragment, null, React.createElement("span", {
        "data-friend-presence": seen.online ? 'online' : 'offline',
        "data-friend-presence-auto": seen.auto ? '1' : undefined,
        className: `block truncate text-[9px] font-bold ${seen.auto ? 'text-amber-300' : seen.online ? 'text-emerald-300' : 'text-slate-400'}`
      }, seen.online ? '● ' : '', seen.text), seen.sub ? React.createElement("span", {
        "data-friend-presence-sub": true,
        className: "block truncate text-[8.5px] font-bold text-slate-400"
      }, seen.sub) : null);
    })()), right);
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-friends-phase": "ready",
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "フレンド",
    accent: "text-pink-300",
    onBack: onBack,
    backLabel: "プロフィールへ戻る"
  }), React.createElement("div", {
    className: "mb-2 shrink-0"
  }, React.createElement(AssistantBubble, {
    scene: "friends",
    compact: true
  })), React.createElement(ScreenTabs, {
    items: tabs,
    value: tab,
    onChange: id => {
      setTab(id);
      setNotice(null);
    }
  }), React.createElement("div", {
    ref: listScrollRef,
    className: `${SCREEN_LIST_CLASS} pb-4`
  }, noticeBox, tab === 'friends' && (groups.friends.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🤝",
    lines: ['まだフレンドがいません', '「追加」から、フレンドコードで申請してみましょう'],
    action: React.createElement("button", {
      type: "button",
      onClick: () => setTab('add'),
      className: `${btn} w-full border-pink-400/60 bg-pink-500/20 text-pink-100`
    }, "フレンドを追加する")
  }) : React.createElement("div", {
    className: "flex flex-col gap-2"
  }, groups.friends.length >= 6 && React.createElement("input", {
    type: "search",
    value: query,
    onChange: event => setQuery(event.target.value.slice(0, 20)),
    "data-friend-search": true,
    placeholder: "名前で探す",
    "aria-label": "フレンドを名前で探す",
    autoComplete: "off",
    spellCheck: false,
    className: "min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-[13px] font-bold text-white placeholder:text-slate-500"
  }), React.createElement("p", {
    "data-friend-online-count": true,
    className: "px-1 text-[10px] font-black text-slate-400"
  }, onlineCount > 0 ? React.createElement("span", {
    className: "text-emerald-300"
  }, "● ログイン中 ", onlineCount, "人") : 'ログイン中の人はいません', React.createElement("span", {
    className: "ml-2 text-slate-500"
  }, "／ ★でお気に入り(上に並びます)")), arranged.length === 0 && React.createElement("p", {
    className: "px-1 py-6 text-center text-[11px] font-bold text-slate-500"
  }, "「", query, "」に当てはまるフレンドはいません"), arranged.map(row => person(row.view, React.createElement("div", {
    className: "flex shrink-0 items-center gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-friend-star": row.favorite ? 'on' : 'off',
    "aria-pressed": row.favorite,
    "aria-label": row.favorite ? 'お気に入りをやめる' : 'お気に入りにする',
    onClick: event => {
      event.stopPropagation();
      toggleFavorite(row.view.otherId);
    },
    className: `flex h-11 w-11 items-center justify-center rounded-xl border text-lg active:scale-90 ${row.favorite ? 'border-amber-400/70 bg-amber-500/20 text-amber-300' : 'border-white/15 bg-black/30 text-slate-500'}`
  }, row.favorite ? '★' : '☆'), React.createElement("span", {
    "aria-hidden": "true",
    className: "text-slate-500"
  }, "›")), {
    role: 'button',
    tabIndex: 0,
    'data-friend-row': row.view.otherId,
    onClick: () => openProfile(row.view),
    onKeyDown: event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openProfile(row.view);
      }
    }
  })))), tab === 'requests' && React.createElement("div", {
    className: "flex flex-col gap-3"
  }, React.createElement("div", null, React.createElement(ScreenSectionLabel, null, "届いている申請"), groups.incoming.length === 0 ? React.createElement("p", {
    className: "px-1 py-2 text-[11px] font-bold text-slate-500"
  }, "届いている申請はありません") : React.createElement("div", {
    className: "mt-1 flex flex-col gap-2"
  }, groups.incoming.map(view => person(view, React.createElement("div", {
    className: "flex shrink-0 gap-1"
  }, React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => respond(view.otherId, 'accept'),
    className: `${btn} px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`
  }, "承認"), React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => respond(view.otherId, 'decline'),
    className: `${btn} px-3 border-white/20 bg-slate-800 text-slate-200`
  }, "断る"), React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => respond(view.otherId, 'block'),
    className: `${btn} px-2 border-rose-400/50 bg-rose-950/40 text-rose-200`
  }, "ブロック")))))), React.createElement("div", null, React.createElement(ScreenSectionLabel, null, "送った申請"), groups.outgoing.length === 0 ? React.createElement("p", {
    className: "px-1 py-2 text-[11px] font-bold text-slate-500"
  }, "返事を待っている申請はありません") : React.createElement("div", {
    className: "mt-1 flex flex-col gap-2"
  }, groups.outgoing.map(view => person(view, React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => cancelRequest(view.otherId),
    className: `${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`
  }, "取り消す"))))), groups.blocked.length > 0 && React.createElement("div", null, React.createElement(ScreenSectionLabel, null, "ブロック中"), React.createElement("div", {
    className: "mt-1 flex flex-col gap-2"
  }, groups.blocked.map(view => person(view, React.createElement("button", {
    type: "button",
    disabled: busy,
    onClick: () => unblock(view.otherId),
    className: `${btn} shrink-0 px-3 border-white/20 bg-slate-800 text-slate-200`
  }, "解除する")))))), tab === 'add' && React.createElement("div", {
    className: "flex flex-col gap-3"
  }, React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement(ScreenSectionLabel, null, "あなたのフレンドコード"), React.createElement("p", {
    "data-friend-code": true,
    className: "my-2 text-center text-3xl font-black tracking-widest text-pink-200"
  }, myCode ? friendsFormatCode(myCode) : '— — — —'), React.createElement("button", {
    type: "button",
    disabled: !myCode,
    onClick: copyCode,
    className: `${btn} w-full border-pink-400/60 bg-pink-500/20 text-pink-100`
  }, "コードをコピー"), React.createElement("button", {
    type: "button",
    "data-friend-share-link": true,
    disabled: !myCode,
    onClick: shareLink,
    className: `${btn} mt-2 w-full border-sky-400/60 bg-sky-500/20 text-sky-100`
  }, "招待リンクを送る（LINEなど）"), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "このコードを伝えると、相手からフレンド申請してもらえます。コードは変わりません。")), typeof FriendPresenceShowSetting === 'function' && React.createElement(FriendPresenceShowSetting, null), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement(ScreenSectionLabel, null, "コードで申請する"), React.createElement("input", {
    type: "text",
    value: codeInput,
    onChange: event => setCodeInput(event.target.value.slice(0, 16)),
    inputMode: "text",
    autoCapitalize: "characters",
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    placeholder: "相手のフレンドコード",
    "aria-label": "相手のフレンドコード",
    className: "mt-2 w-full min-h-[44px] rounded-xl border border-white/15 bg-black/40 px-3 text-center text-base font-black tracking-widest text-white placeholder:text-slate-600"
  }), React.createElement("button", {
    type: "button",
    disabled: busy || !friendsNormalizeCode(codeInput),
    onClick: sendByCode,
    className: `${btn} mt-2 w-full border-emerald-400/60 bg-emerald-500/20 text-emerald-100`
  }, "フレンド申請を送る"), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "ランキングの名前をタップしても、その人に申請できます。")), (() => {
    const related = new Set([...groups.friends, ...groups.incoming, ...groups.outgoing, ...groups.blocked].map(view => view.otherId));
    const candidates = recent.filter(e => e.id !== selfId && !related.has(e.id)).slice(0, 10);
    if (candidates.length === 0) return null;
    return React.createElement("div", {
      "data-friend-recent": true,
      className: SCREEN_PANEL_CLASS
    }, React.createElement(ScreenSectionLabel, null, "最近いっしょに遊んだ人"), React.createElement("p", {
      className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400"
    }, "みんなで対戦で同じ部屋にいた人です。気が合ったら、申請してみましょう。"), React.createElement("div", {
      className: "mt-2 flex flex-col gap-2"
    }, candidates.map(e => {
      const look = profiles[e.id];
      return React.createElement("div", {
        key: e.id,
        "data-friend-recent-row": e.id,
        className: `${SCREEN_PANEL_FLAT_CLASS} flex items-center gap-2`
      }, avatar(e.id, 'h-9 w-9'), React.createElement("b", {
        className: "min-w-0 flex-1 truncate text-[12px] font-black text-white"
      }, look && look.userName || e.name), React.createElement("button", {
        type: "button",
        disabled: busy,
        onClick: () => requestRecent(e.id),
        className: `${btn} shrink-0 px-3 border-emerald-400/60 bg-emerald-500/20 text-emerald-100`
      }, "申請"));
    })));
  })())), targetAsk && React.createElement(ConfirmSheet, {
    title: `${targetAsk.userName || '名無しのブリーダー'}さんにフレンド申請しますか?`,
    message: "相手が承認すると、フレンドになります。",
    confirmLabel: "申請する",
    onConfirm: sendToTarget,
    onCancel: () => {
      setTargetAsk(null);
      if (typeof onTargetHandled === 'function') onTargetHandled();
    }
  }));
}
const DEBUG_MASU_STAGES = Object.freeze([{
  id: 'fresh',
  label: '登録したて',
  desc: '絆Lv.1。強化・合体の入口を見る'
}, {
  id: 'grown',
  label: '上限まで育てた',
  desc: '絆Lvが上限。限界突破が押せる'
}, {
  id: 'rebirth',
  label: '限界突破MAX',
  desc: '虹★。転生・超越の条件を満たす'
}]);
function CloudAuthDebugPanel() {
  const [session, setSession] = useState(() => cloudReadSession());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [rows, setRows] = useState(null);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    let alive = true;
    mhCloudAuthBoot.then(r => {
      if (!alive) return;
      if (r && r.ok) setNote(`${CLOUD_AUTH_PROVIDER_LABEL[r.provider] || ''} でつなぎました`);else if (r && !r.ok) setNote(cloudAuthReasonText(r.reason));
      setSession(cloudReadSession());
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    const onAuth = () => {
      setSession(cloudReadSession());
      setNote('Google と連携しました');
    };
    window.addEventListener('mh-cloud-auth', onAuth);
    return () => window.removeEventListener('mh-cloud-auth', onAuth);
  }, []);
  const signIn = async provider => {
    setBusy(true);
    setNote('');
    const r = await mhCloudSignIn(provider);
    if (!r.ok) {
      setNote(cloudAuthReasonText(r.reason));
      setBusy(false);
    }
  };
  const signOut = async () => {
    setBusy(true);
    await mhCloudSignOut();
    setSession(null);
    setRows(null);
    setNote('連携を解除しました');
    setBusy(false);
  };
  const readRows = async () => {
    setBusy(true);
    setNote('');
    const s = await mhCloudGetSession();
    setSession(s);
    if (!s) {
      setNote('連携していません');
      setBusy(false);
      return;
    }
    const res = await cloudAuthFetch('/rest/v1/cloud_saves?select=slot,rev,saved_at', {
      method: 'GET',
      token: s.access_token
    });
    setRows(res.ok && Array.isArray(res.json) ? res.json : null);
    if (!res.ok) setNote(`表を読めませんでした(${res.status})`);
    setBusy(false);
  };
  const btn = 'min-h-[48px] rounded-xl border border-cyan-400/50 bg-cyan-950/40 px-2 text-[11px] font-black active:scale-95 disabled:opacity-40';
  const expires = session ? new Date(session.expires_at * 1000).toLocaleTimeString() : '';
  return React.createElement("section", {
    "data-cloud-auth-debug": true,
    className: "rounded-2xl border border-cyan-500/40 bg-cyan-950/15 p-3"
  }, React.createElement("h3", {
    className: "text-[12px] font-black text-cyan-200"
  }, "⑤ アカウント連携(ログインの試し)"), React.createElement("p", {
    className: "mt-0.5 mb-2 text-[10px] font-bold leading-relaxed text-slate-400"
  }, "まだ公開していません。つなぐ・外すだけで、セーブには触れません。"), React.createElement("p", {
    "data-cloud-auth-state": true,
    className: "mb-2 rounded-xl bg-black/30 px-2.5 py-2 text-[11px] font-black text-white"
  }, session ? `Google と連携中(${session.providers.map(p => CLOUD_AUTH_PROVIDER_LABEL[p] || p).join('・') || '—'}・${session.user_id.slice(0, 8)}…・鍵は ${expires} まで)` : '連携していません'), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-cloud-signin": "google",
    disabled: busy,
    onClick: () => signIn('google'),
    className: `${btn} col-span-2`
  }, "Google で連携する"), React.createElement("button", {
    type: "button",
    "data-cloud-read": true,
    disabled: busy || !session,
    onClick: readRows,
    className: btn
  }, "預けた枠を読む"), React.createElement("button", {
    type: "button",
    "data-cloud-signout": true,
    disabled: busy || !session,
    onClick: signOut,
    className: btn
  }, "連携を解除")), React.createElement("button", {
    type: "button",
    "data-cloud-open-sheet": true,
    onClick: () => setSheet(true),
    className: `${btn} mt-2 w-full`
  }, "連携の窓を開く"), sheet && React.createElement(CloudBackupSheet, {
    onClose: () => {
      setSheet(false);
      setSession(cloudReadSession());
    }
  }), rows && React.createElement("p", {
    className: "mt-2 text-[10px] font-bold text-slate-300"
  }, rows.length ? rows.map(r => `${r.slot} rev${r.rev}`).join(' / ') : '保存した枠はまだありません'), note && React.createElement("p", {
    "data-cloud-auth-note": true,
    className: "mt-2 text-[10px] font-bold text-amber-200"
  }, note));
}
function DebugDataScreen({
  gold = 0,
  breederPoints = 0,
  ownedItems = {},
  masuMons = [],
  itemDefs = [],
  monsters = [],
  stageId = 'fresh',
  monsterId = '',
  onStage,
  onMonster,
  onGrantGold,
  onGrantPoints,
  onGrantItem,
  onCreateMasu,
  onResetLoginBonus,
  onResetMissions,
  onResetChangelogSeen,
  onBack
}) {
  const stage = DEBUG_MASU_STAGES.find(s => s.id === stageId) || DEBUG_MASU_STAGES[0];
  const mon = monsters.find(m => m.id === monsterId) || monsters[0] || null;
  const num = n => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString();
  const section = (title, note, children, tone = 'safe') => React.createElement("section", {
    className: `rounded-2xl border p-3 ${tone === 'danger' ? 'border-rose-500/50 bg-rose-950/20' : 'border-cyan-500/40 bg-cyan-950/15'}`
  }, React.createElement("h3", {
    className: `text-[12px] font-black ${tone === 'danger' ? 'text-rose-200' : 'text-cyan-200'}`
  }, title), note && React.createElement("p", {
    className: "mt-0.5 mb-2 text-[9px] font-bold leading-relaxed text-slate-400"
  }, note), children);
  const btn = (label, onClick, tone = 'safe', extra = {}) => React.createElement("button", _extends({
    key: label,
    type: "button",
    onClick: onClick
  }, extra, {
    className: `min-h-[48px] rounded-xl border px-2 text-center text-[11px] font-black leading-tight active:scale-95 ${tone === 'danger' ? 'border-rose-400/60 bg-rose-950/50' : 'border-cyan-400/50 bg-cyan-950/40'}`
  }), label);
  return React.createElement("main", {
    "data-debug-data-screen": true,
    "data-mh-screen": true,
    className: "flex-1 flex flex-col h-full min-h-0 p-4",
    style: {
      paddingTop: 'calc(1rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    }
  }, React.createElement(DebugScreenHead, {
    title: "データを用意する",
    note: "条件が揃わないと始まらないものを、すぐ試せる状態にする",
    saves: true,
    onBack: onBack
  }), React.createElement("div", {
    className: "mh-debug-banner shrink-0 mb-2"
  }, "DEBUG・この画面はセーブデータを書き換えます"), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll space-y-3"
  }, section('① ダイヤとブリーダーP', `いま ダイヤ ${num(gold)} ／ ブリーダーP ${num(breederPoints)}。足すだけで、減らしたり書き換えたりはしません。`, React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, btn('ダイヤ +1万', () => onGrantGold(10000), 'safe', {
    'data-debug-grant-gold': '10000'
  }), btn('ダイヤ +100万', () => onGrantGold(1000000)), btn('ブリーダーP +100', () => onGrantPoints(100), 'safe', {
    'data-debug-grant-points': '100'
  }))), section('② アイテムを配る', 'マーケットの消耗アイテムをそのまま並べています。10個ずつ足します。', React.createElement("div", {
    className: "space-y-1.5"
  }, !itemDefs.length && React.createElement("p", {
    className: "text-[10px] text-slate-400"
  }, "アイテムが読み込めていません。"), itemDefs.map(item => React.createElement("div", {
    key: item.id,
    className: "flex items-center gap-2 rounded-xl bg-black/30 px-2.5 py-2"
  }, React.createElement("span", {
    className: "shrink-0 text-[15px]"
  }, item.emoji || '📦'), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[11px] font-black text-white"
  }, item.name), React.createElement("span", {
    className: "shrink-0 font-mono text-[11px] font-black text-cyan-300"
  }, num(ownedItems[item.id])), React.createElement("button", {
    type: "button",
    "data-debug-grant-item": item.id,
    onClick: () => onGrantItem(item.id, 10),
    className: "shrink-0 min-h-[40px] rounded-lg border border-cyan-400/50 bg-cyan-950/40 px-3 text-[11px] font-black active:scale-95"
  }, "+10"))))), section('③ テストのマスモンを作る', `いま ${masuMons.length} 体。神殿の強化・合体・再生・寄付・魂格は、個体が無いと何も試せません。`, React.createElement("div", {
    className: "space-y-2"
  }, React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, DEBUG_MASU_STAGES.map(s => React.createElement("button", {
    key: s.id,
    type: "button",
    "data-debug-masu-stage": s.id,
    onClick: () => onStage(s.id),
    className: `min-h-[52px] rounded-xl border px-1 text-[10px] font-black leading-tight active:scale-95 ${stage.id === s.id ? 'border-cyan-300 bg-cyan-700 text-white' : 'border-white/10 bg-slate-900 text-slate-300'}`
  }, s.label))), React.createElement("p", {
    className: "text-[9px] font-bold text-cyan-300/80"
  }, stage.desc), React.createElement("select", {
    "aria-label": "作るモンスター",
    value: mon ? mon.id : '',
    onChange: e => onMonster(e.target.value),
    className: "block min-h-[46px] w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-[12px] font-black text-white"
  }, monsters.map(m => React.createElement("option", {
    key: m.id,
    value: m.id
  }, m.name))), React.createElement("button", {
    type: "button",
    "data-debug-create-masu": true,
    disabled: !mon,
    onClick: () => mon && onCreateMasu(mon.id, stage.id),
    className: "min-h-[50px] w-full rounded-xl border border-cyan-400/60 bg-cyan-800 text-[12px] font-black text-white active:scale-95 disabled:opacity-40"
  }, mon ? `${mon.name}を「${stage.label}」で1体つくる` : 'モンスターがいません'))), section('④ もう1度出す（進行が消えます）', '待たずに出すための操作です。いまの進み具合は失われます。押すと確認が出ます。', React.createElement("div", {
    className: "grid grid-cols-1 gap-2"
  }, btn('ログインボーナスを未受け取りへ戻す', onResetLoginBonus, 'danger', {
    'data-debug-reset-login': '1'
  }), btn('ミッションを未達成へ戻す', onResetMissions, 'danger', {
    'data-debug-reset-missions': '1'
  }), btn('更新履歴を未読へ戻す', onResetChangelogSeen, 'danger', {
    'data-debug-reset-changelog': '1'
  })), 'danger'), React.createElement(CloudAuthDebugPanel, null), React.createElement("section", {
    className: "rounded-2xl border border-white/10 bg-slate-900/50 p-3"
  }, React.createElement("h3", {
    className: "text-[11px] font-black text-slate-300"
  }, "まだここから用意できないもの"), React.createElement("p", {
    className: "mt-1 text-[9px] font-bold leading-relaxed text-slate-400"
  }, "ギフトボックスの配布・補償／キャンペーン／ランキングの送信。どれも配布や送信の条件そのものを書き換えることになるため、 うっかり本物の記録を触らないよう入口を作っていません。"))));
}
