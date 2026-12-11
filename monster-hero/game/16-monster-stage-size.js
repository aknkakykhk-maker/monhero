const MONSTER_STAGE_SIZE = Object.freeze({
  Mocchi: 0.72,
  Suezo: 0.72,
  Ghost: 0.75,
  Plant: 0.8,
  Ham: 0.82,
  KenshiMocchi: 0.82,
  Spooky: 0.82,
  Ark: 0.85,
  Tiger: 0.9,
  Mitarashi: 0.9,
  Pixie: 0.92,
  Mia: 0.95,
  Pandora: 0.95,
  Snegurochka: 0.98,
  Dreamy: 0.98,
  Oboro: 1,
  Undine: 1,
  Yaobikuni: 1,
  Illumine: 1,
  Kyubi: 1,
  Orihime: 1,
  Iblis: 1.05,
  MelWhip: 1.05,
  Yggdrasil: 1.1,
  Eiki: 1.15,
  Zan: 1.25,
  Melody: 1.3,
  Kuromy: 1.3,
  Monol: 1.4,
  Golem: 1.45
});
const MONSTER_STAGE_REF = 1;
const MONSTER_STAGE_MAX_W = 1.5;
const monsterStageSizeOf = id => {
  const v = id && Object.prototype.hasOwnProperty.call(MONSTER_STAGE_SIZE, id) ? Number(MONSTER_STAGE_SIZE[id]) : 1;
  return Number.isFinite(v) && v > 0 ? v : 1;
};
const monsterStageFit = (id, boxW, boxH) => {
  const W = Number(boxW),
    H = Number(boxH);
  if (!(W > 0) || !(H > 0)) return null;
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[id] : null;
  const boxes = typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES ? ART_CONTENT_BOXES : null;
  const key = mon && typeof mon.imgUrl === 'string' ? mon.imgUrl.split('?')[0].replace(/^images\//, '') : '';
  const b = boxes && key ? boxes[key] : null;
  if (!Array.isArray(b) || b.length < 5) return null;
  const [x0, y0, x1, y1, a] = b.map(Number);
  const ch = y1 - y0,
    cw = x1 - x0;
  if (!(ch > 0) || !(cw > 0) || !(a > 0)) return null;
  let h = H * MONSTER_STAGE_REF * monsterStageSizeOf(id) / ch;
  let w = h * a;
  const wMax = W * MONSTER_STAGE_MAX_W;
  if (cw * w > wMax) {
    const k = wMax / (cw * w);
    h *= k;
    w *= k;
  }
  return {
    w: Math.round(w),
    h: Math.round(h),
    mb: -Math.round((1 - y1) * h),
    dx: -Math.round(((x0 + x1) / 2 - 0.5) * w)
  };
};
const rankingPartyColors = (baseId, colors) => {
  const raw = Array.isArray(colors) ? colors : [];
  return Array.from({
    length: dyeRegionCount(baseId)
  }, (_, i) => raw[i] || null);
};
const normalizeFusionHistory = masu => {
  const raw = Array.isArray(masu?.fusionHistory) ? masu.fusionHistory : [];
  const inheritedList = Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : [];
  const posNum = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : null;
  return raw.map((entry, index) => {
    const e = entry && typeof entry === 'object' ? entry : {};
    const subBaseId = typeof e.subBaseId === 'string' && ALL_PLAYER_MONSTERS[e.subBaseId] ? e.subBaseId : null;
    const subName = typeof e.subName === 'string' && e.subName.trim() ? e.subName.trim() : null;
    const inherited = e.inherited === true;
    let inheritedUnique = null;
    if (inherited && subBaseId) {
      const owned = inheritedList.find(u => u && u.monId === subBaseId && (!subName || !u.sourceMasuName || u.sourceMasuName === subName)) || inheritedList.find(u => u && u.monId === subBaseId);
      inheritedUnique = owned || ALL_PLAYER_MONSTERS[subBaseId]?.unique || null;
    }
    const subBondLevel = posNum(e.subBondLevel);
    const xpGained = posNum(e.xpGained);
    const timestamp = posNum(e.timestamp);
    return {
      order: index + 1,
      subName,
      subBaseId,
      subBaseName: subBaseId ? ALL_PLAYER_MONSTERS[subBaseId].name : null,
      subBondLevel,
      xpGained,
      inherited,
      inheritedUnique,
      timestamp,
      hasDetail: !!(subBaseId || subName || subBondLevel != null || xpGained != null || timestamp != null)
    };
  });
};
const fusionHistoryHasDetail = list => Array.isArray(list) && list.some(h => h && h.hasDetail);
const RANKING_FUSION_MAX = 12;
const RANKING_DETAIL_VERSION = 6;
const rankingMasuDetail = masu => {
  if (!masu) return null;
  const sp = masu.statPoints || {};
  const num = v => Math.max(0, Math.floor(Number(v) || 0));
  const inherited = (Array.isArray(masu.inheritedUniques) ? masu.inheritedUniques : []).map((unique, index) => {
    const monId = unique && unique.monId;
    if (!monId) return null;
    return {
      monId,
      level: resolveInheritedUniqueLevel(masu, unique, index)
    };
  }).filter(Boolean);
  return {
    v: RANKING_DETAIL_VERSION,
    name: typeof masu.name === 'string' ? masu.name.slice(0, 24) : null,
    bondXp: num(masu.bondXp),
    rebirthCount: num(masu.rebirthCount),
    reincarnateCount: num(masu.reincarnateCount),
    reincarnateBonusPoints: ownReincarnateBonusPoints(masu),
    inheritedReincarnateBonusPoints: inheritedReincarnateBonusPointsOf(masu),
    inheritedReincarnateCount: inheritedReincarnateCountOf(masu),
    levelCap: num(masu.levelCap) || null,
    ...(isTranscended(masu) ? {
      transcended: true
    } : {}),
    ...(num(masu.transcendPoints) > 0 ? {
      transcendPoints: num(masu.transcendPoints)
    } : {}),
    ...(Object.values(normalizeTranscendStatPoints(masu.transcendStatPoints)).some(v => v > 0) ? {
      transcendStatPoints: normalizeTranscendStatPoints(masu.transcendStatPoints)
    } : {}),
    ...(normalizeTranscendAptBoosts(masu.transcendAptBoosts).some(v => v > 0) ? {
      transcendAptBoosts: normalizeTranscendAptBoosts(masu.transcendAptBoosts)
    } : {}),
    ...(normalizeSoulRankStage(masu.soulRankStage) > 0 ? {
      soulRankStage: normalizeSoulRankStage(masu.soulRankStage)
    } : {}),
    ...(Object.keys(normalizeSoulTraitLevels(masu.soulTraitLevels)).length > 0 ? {
      soulTraitLevels: normalizeSoulTraitLevels(masu.soulTraitLevels)
    } : {}),
    ...(soulTraitSpentPoints(masu) > 0 ? {
      soulSpentPoints: soulTraitSpentPoints(masu)
    } : {}),
    ...(uniqueSkillBoostSpentPoints(masu) > 0 ? {
      uniqueBoostSpent: uniqueSkillBoostSpentPoints(masu)
    } : {}),
    statPoints: {
      hp: num(sp.hp),
      atk: num(sp.atk),
      def: num(sp.def),
      guts: num(sp.guts)
    },
    distApt: Array.isArray(masu.distApt) ? masu.distApt.slice(0, 4).map(g => DIST_APTITUDE_GRADES.includes(g) ? g : 'C') : null,
    distAptPoints: num(masu.distAptPoints),
    uniqueLevel: num(masu.uniqueSkillLevels?.own),
    inherited,
    fusionCount: Array.isArray(masu.fusionHistory) ? masu.fusionHistory.length : 0,
    power: (() => {
      const p = monsterPowerOf(mergeMasuIntoMon(masu));
      return Number.isFinite(p) && p > 0 ? p : null;
    })(),
    fusion: normalizeFusionHistory(masu).filter(h => h.hasDetail).slice(-RANKING_FUSION_MAX).map(h => {
      const out = {};
      if (h.subBaseId) out.b = h.subBaseId;
      if (h.subName) out.n = h.subName.slice(0, 12);
      if (h.subBondLevel != null) out.l = h.subBondLevel;
      if (h.xpGained != null) out.x = h.xpGained;
      if (h.inherited) out.i = 1;
      if (h.timestamp != null) out.t = Math.floor(h.timestamp / 1000);
      return out;
    })
  };
};
const rankingDetailToMasu = (baseId, detail, colors) => {
  if (!detail || typeof detail !== 'object' || !baseId) return null;
  const num = v => Math.max(0, Math.floor(Number(v) || 0));
  const sp = detail.statPoints || {};
  const uniqueSkillLevels = {
    own: num(detail.uniqueLevel)
  };
  const inheritedUniques = [];
  (Array.isArray(detail.inherited) ? detail.inherited : []).forEach(entry => {
    const source = ALL_PLAYER_MONSTERS[entry && entry.monId]?.unique;
    if (!source) return;
    uniqueSkillLevels[`inh:${inheritedUniques.length}`] = num(entry.level);
    inheritedUniques.push({
      ...source,
      monId: entry.monId,
      evoLevel: num(entry.level)
    });
  });
  return {
    id: null,
    baseId,
    name: typeof detail.name === 'string' && detail.name.trim() ? detail.name : ALL_PLAYER_MONSTERS[baseId]?.name || 'マスモン',
    bondXp: num(detail.bondXp),
    rebirthCount: num(detail.rebirthCount),
    reincarnateCount: num(detail.reincarnateCount),
    reincarnateBonusPoints: Number.isFinite(Number(detail.reincarnateBonusPoints)) ? num(detail.reincarnateBonusPoints) : totalReincarnatePoints(detail.reincarnateCount),
    inheritedReincarnateBonusPoints: num(detail.inheritedReincarnateBonusPoints),
    inheritedReincarnateCount: num(detail.inheritedReincarnateCount),
    levelCap: num(detail.levelCap) || INITIAL_MASU_LEVEL_CAP,
    transcended: detail.transcended === true,
    transcendPoints: num(detail.transcendPoints),
    transcendStatPoints: normalizeTranscendStatPoints(detail.transcendStatPoints),
    transcendAptBoosts: normalizeTranscendAptBoosts(detail.transcendAptBoosts),
    soulRankStage: normalizeSoulRankStage(detail.soulRankStage),
    soulTraitLevels: normalizeSoulTraitLevels(detail.soulTraitLevels),
    soulSpentPointsSnapshot: Number.isFinite(Number(detail.soulSpentPoints)) ? num(detail.soulSpentPoints) : 0,
    uniqueBoostSpentSnapshot: num(detail.uniqueBoostSpent),
    statPoints: {
      hp: num(sp.hp),
      atk: num(sp.atk),
      def: num(sp.def),
      guts: num(sp.guts)
    },
    distApt: Array.isArray(detail.distApt) && detail.distApt.length === 4 && detail.distApt.every(g => DIST_APTITUDE_GRADES.includes(g)) ? [...detail.distApt] : null,
    distAptPoints: num(detail.distAptPoints),
    uniqueSkillLevels,
    inheritedUniques,
    fusionHistory: (() => {
      const raw = Array.isArray(detail.fusion) ? detail.fusion : [];
      const restored = raw.map(e => {
        if (!e || typeof e !== 'object') return {};
        const t = num(e.t);
        return {
          subName: typeof e.n === 'string' ? e.n : undefined,
          subBaseId: typeof e.b === 'string' ? e.b : undefined,
          subBondLevel: num(e.l) || undefined,
          xpGained: num(e.x) || undefined,
          inherited: e.i === 1 || e.i === true,
          timestamp: t ? t * 1000 : undefined
        };
      });
      if (restored.length > 0) return restored;
      return Array.from({
        length: num(detail.fusionCount)
      }, () => ({}));
    })(),
    fusionRecordedCount: num(detail.fusionCount),
    powerSnapshot: Number.isFinite(Number(detail.power)) && Number(detail.power) > 0 ? Math.round(Number(detail.power)) : null,
    colors: Array.isArray(colors) ? colors : []
  };
};
const renderBreakthroughStar = (star, key, props = {}) => star.image ? React.createElement("img", _extends({
  key: key,
  src: star.image,
  alt: "",
  className: "mh-rainbow-breakthrough-star"
}, props)) : React.createElement("span", _extends({
  key: key,
  style: breakthroughStarStyle(star)
}, props), "★");
const RebirthStars = ({
  count = 0,
  className = ''
}) => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  const stars = breakthroughStars(value);
  if (!stars.length) return null;
  const final = isFinalBreakthroughCount(value);
  return React.createElement("span", {
    className: `mh-rebirth-stars ${className}`,
    "aria-label": final ? `最終限界突破(${value}回)` : `限界突破${value}回`
  }, stars.map((s, i) => renderBreakthroughStar(s, i)));
};
const breakthroughDebugInfo = count => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  const levelCap = breakthroughLevelCap(value);
  if (!value) return {
    levelCap,
    label: '★なし'
  };
  if (value > BREAKTHROUGH_MAX_COUNT) return {
    levelCap,
    label: `虹${value - BREAKTHROUGH_MAX_COUNT}+金${FINAL_BREAKTHROUGH_COUNT - value}`,
    multiplier: levelUpPointMultiplier(value)
  };
  return {
    levelCap,
    label: BREAKTHROUGH_STAR_TIERS[Math.floor((value - 1) / BREAKTHROUGH_STARS_PER_TIER)].label
  };
};
const BreakthroughStarDebugCard = ({
  count,
  compact = false
}) => {
  const info = breakthroughDebugInfo(count);
  return React.createElement("article", {
    className: `min-w-0 rounded-xl border bg-slate-900/90 text-center ${compact ? 'border-amber-400/50 p-2' : 'border-white/10 p-3'}`,
    "data-breakthrough-star-debug-count": count
  }, React.createElement("b", {
    className: "block text-[11px] text-white"
  }, count, "凸"), React.createElement("span", {
    className: "block text-[8px] text-slate-400"
  }, "上限Lv", info.levelCap), info.multiplier > 1 && React.createElement("span", {
    className: "block text-[8px] font-black text-amber-300"
  }, "LvUPボーナス×", info.multiplier), React.createElement("span", {
    className: "block text-[9px] font-black text-amber-200"
  }, info.label), React.createElement("div", {
    className: "mt-2 min-h-[12px] flex items-center justify-center"
  }, React.createElement(RebirthStars, {
    count: count
  }), count === 0 && React.createElement("span", {
    className: "text-[8px] text-slate-600"
  }, "★なし")));
};
const prefersReducedMotion = () => {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
const SOUL_RANK_BADGE_LABELS = Object.freeze(['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ']);
const TranscendenceBadge = ({
  transcended = false,
  soulRankStage = 0,
  className = '',
  small = false
}) => {
  const stage = normalizeSoulRankStage(soulRankStage);
  if (stage > 0) {
    const label = SOUL_RANK_BADGE_LABELS[stage];
    return React.createElement("span", {
      className: `mh-soul-rank-badge is-stage-${stage}${small ? ' is-small' : ''} ${className}`,
      "aria-label": `魂格${label}`
    }, React.createElement("b", {
      "aria-hidden": "true"
    }, label));
  }
  if (!transcended) return null;
  return React.createElement("span", {
    className: `mh-transcend-badge${small ? ' is-small' : ''} ${className}`,
    "aria-label": "超越済み"
  }, React.createElement("b", {
    "aria-hidden": "true"
  }, "超"));
};
const ReincarnateBadge = ({
  count = 0,
  className = ''
}) => {
  const value = Math.max(0, Math.floor(Number(count) || 0));
  if (!value) return null;
  return React.createElement("div", {
    className: `mh-reincarnate-badge ${className}`,
    "aria-label": `転生${value}回`
  }, "転生 ×", value);
};
const SOUL_RANK_AURA_IMAGES = {
  1: 'images/effects/soul_rank_I_blue.png',
  2: 'images/effects/soul_rank_II_yellow.png',
  3: 'images/effects/soul_rank_III_green.png',
  4: 'images/effects/soul_rank_IV_red.png',
  5: 'images/effects/soul_rank_V_rainbow.png'
};
const SOUL_RANK_AURA_TONES = {
  1: 'blue',
  2: 'yellow',
  3: 'green',
  4: 'red',
  5: 'rainbow'
};
const SoulRankAura = ({
  soulRankStage = 0,
  className = ''
}) => {
  const stage = normalizeSoulRankStage(soulRankStage);
  if (!stage) return null;
  const tone = SOUL_RANK_AURA_TONES[stage];
  const src = SOUL_RANK_AURA_IMAGES[stage];
  return React.createElement("span", {
    className: `mh-reincarnate-aura is-${tone} ${className}`,
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "mh-reincarnate-flame is-back"
  }, React.createElement("img", {
    src: src,
    alt: ""
  })), React.createElement("span", {
    className: "mh-reincarnate-flame is-main"
  }, React.createElement("img", {
    src: src,
    alt: ""
  })), React.createElement("span", {
    className: "mh-reincarnate-flame is-foot"
  }, React.createElement("img", {
    src: src,
    alt: ""
  })), React.createElement("span", {
    className: "mh-reincarnate-sparks"
  }));
};
const homeWalkingMasumonTarget = (el, laneCenter, laneWidth) => {
  const pick = () => ({
    x: Math.max(6, Math.min(94, laneCenter + (Math.random() - 0.5) * laneWidth)),
    y: 10 + Math.random() * 80
  });
  let avoid = null;
  try {
    const layer = el && el.parentElement;
    const boss = typeof document !== 'undefined' ? document.querySelector('[data-home-raid-jack]') : null;
    if (layer && boss && boss.getClientRects().length) {
      const L = layer.getBoundingClientRect();
      const rs = [boss, ...boss.querySelectorAll('img')].map(e => e.getBoundingClientRect()).filter(r => r.width > 1 && r.height > 1);
      if (L.width > 0 && L.height > 0 && rs.length) {
        const B = {
          left: Math.min(...rs.map(r => r.left)),
          right: Math.max(...rs.map(r => r.right)),
          top: Math.min(...rs.map(r => r.top)),
          bottom: Math.max(...rs.map(r => r.bottom))
        };
        const mw = el.offsetWidth || 56;
        avoid = {
          x1: (B.left - mw / 2 - L.left) / L.width * 100,
          x2: (B.right + mw / 2 - L.left) / L.width * 100,
          y1: (B.top - mw * 0.28 - L.top) / L.height * 100,
          y2: (B.bottom + mw * 0.72 - L.top) / L.height * 100
        };
      }
    }
  } catch (_) {
    avoid = null;
  }
  if (!avoid) return pick();
  const inside = p => p.x > avoid.x1 && p.x < avoid.x2 && p.y > avoid.y1 && p.y < avoid.y2;
  for (let i = 0; i < 16; i++) {
    const p = pick();
    if (!inside(p)) return p;
  }
  const p = pick();
  if (avoid.y2 <= 96) return {
    x: p.x,
    y: avoid.y2 + Math.random() * Math.max(0, 96 - avoid.y2)
  };
  const left = p.x < 50 ? avoid.x1 - 2 - Math.random() * 12 : null,
    right = p.x >= 50 ? avoid.x2 + 2 + Math.random() * 12 : null;
  return {
    x: Math.max(-30, Math.min(130, left !== null ? left : right)),
    y: p.y
  };
};
const HomeWalkingMasumon = ({
  masu,
  base,
  masuColors,
  index = 0,
  count = 1
}) => {
  const laneCenter = count <= 1 ? 50 : 12 + 76 * index / Math.max(1, count - 1);
  const speedFactor = 0.9 + index * 17 % 5 * 0.045;
  const [motion, setMotion] = useState({
    x: laneCenter,
    y: 24 + index % 3 * 22,
    facing: index % 2 ? -1 : 1,
    walking: false,
    duration: 0
  });
  const timerRef = useRef(null);
  const mountedRef = useRef(true);
  const motionRef = useRef(motion);
  const selfRef = useRef(null);
  useEffect(() => {
    mountedRef.current = true;
    const clearMotionTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    const scheduleWalk = (delay = 550 + Math.random() * 1050 + index * 90) => {
      clearMotionTimer();
      timerRef.current = setTimeout(() => {
        if (!mountedRef.current || document.visibilityState === 'hidden') return;
        const current = motionRef.current;
        const laneWidth = count <= 1 ? 84 : 30;
        const {
          x,
          y
        } = homeWalkingMasumonTarget(selfRef.current, laneCenter, laneWidth);
        const distance = Math.hypot(x - current.x, y - current.y);
        const duration = Math.max(2100, Math.min(4800, (1850 + distance * 32) * speedFactor));
        const next = {
          x,
          y,
          facing: x < current.x ? -1 : 1,
          walking: true,
          duration
        };
        motionRef.current = next;
        setMotion(next);
        timerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          const stopped = {
            ...motionRef.current,
            walking: false
          };
          motionRef.current = stopped;
          setMotion(stopped);
          scheduleWalk(750 + Math.random() * 1750 + index * 110);
        }, duration);
      }, delay);
    };
    const onVisibilityChange = () => {
      clearMotionTimer();
      if (document.visibilityState === 'hidden') {
        const stopped = {
          ...motionRef.current,
          walking: false
        };
        motionRef.current = stopped;
        setMotion(stopped);
      } else scheduleWalk(350);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (document.visibilityState !== 'hidden') scheduleWalk();
    return () => {
      mountedRef.current = false;
      clearMotionTimer();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [masu.id, index, count]);
  return React.createElement("div", {
    ref: selfRef,
    className: `mh-home-masumon ${motion.walking ? 'is-walking' : ''}`,
    style: {
      left: `${motion.x}%`,
      top: `${motion.y}%`,
      zIndex: Math.round(motion.y),
      transitionDuration: `${motion.duration}ms`
    }
  }, React.createElement("div", {
    className: "mh-home-masumon-bob",
    style: {
      transform: `scaleX(${motion.facing})`,
      isolation: 'isolate'
    }
  }, React.createElement(DyedMonsterImage, {
    baseId: masu.baseId,
    src: base.imgUrl || base.iconUrl,
    alt: "",
    masuColors: masuColors,
    draggable: false
  }), React.createElement(SoulRankAura, {
    soulRankStage: masu.soulRankStage,
    className: "is-home"
  }), React.createElement(RebirthStars, {
    count: masu.rebirthCount,
    className: "mh-home-masumon-stars"
  })));
};
const RepeatStepButton = ({
  onStep,
  disabled = false,
  className = '',
  children,
  ...rest
}) => {
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  const timers = useRef({
    wait: null,
    loop: null,
    pressed: false
  });
  const stop = () => {
    clearTimeout(timers.current.wait);
    clearInterval(timers.current.loop);
    timers.current.wait = null;
    timers.current.loop = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);
  return React.createElement("button", _extends({
    type: "button",
    disabled: disabled,
    className: className
  }, rest, {
    onPointerDown: e => {
      if (disabled) return;
      e.preventDefault();
      timers.current.pressed = true;
      stepRef.current();
      stop();
      timers.current.wait = setTimeout(() => {
        timers.current.loop = setInterval(() => stepRef.current(), 70);
      }, 400);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: () => {
      if (timers.current.pressed) {
        timers.current.pressed = false;
        return;
      }
      if (!disabled) stepRef.current();
    },
    onContextMenu: e => e.preventDefault()
  }), children);
};
const CustomColorPicker = ({
  h,
  s,
  v,
  onChange
}) => {
  const squareRef = useRef(null);
  const hueRef = useRef(null);
  const [dragTarget, setDragTarget] = useState(null);
  const updateFromSquare = (clientX, clientY) => {
    const el = squareRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ns = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nv = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    onChange(h, ns, nv);
  };
  const updateFromHue = clientX => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const nh = Math.max(0, Math.min(360, (clientX - rect.left) / rect.width * 360));
    onChange(nh, s, v);
  };
  useEffect(() => {
    if (!dragTarget) return;
    const onMove = e => {
      if (dragTarget === 'square') updateFromSquare(e.clientX, e.clientY);else updateFromHue(e.clientX);
    };
    const onUp = () => setDragTarget(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragTarget, h, s, v]);
  const [pr, pg, pb] = _hsvToRgb(h, s, v);
  const previewColor = `rgb(${pr},${pg},${pb})`;
  const [hr, hg, hb] = _hsvToRgb(h, 1, 1);
  const pureHueColor = `rgb(${hr},${hg},${hb})`;
  return React.createElement("div", {
    className: "flex flex-col gap-3"
  }, React.createElement("div", {
    ref: squareRef,
    onPointerDown: e => {
      setDragTarget('square');
      updateFromSquare(e.clientX, e.clientY);
    },
    className: "relative mx-auto aspect-square rounded-2xl cursor-pointer touch-none overflow-hidden border border-white/10",
    style: {
      width: 'min(100%, calc(var(--mh-vh) * 0.34))',
      backgroundColor: pureHueColor,
      backgroundImage: 'linear-gradient(to right, #fff, rgba(255,255,255,0)), linear-gradient(to top, #000, rgba(0,0,0,0))'
    }
  }, React.createElement("div", {
    className: "absolute rounded-full border-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.8)]",
    style: {
      left: `${s * 100}%`,
      top: `${(1 - v) * 100}%`,
      width: '20px',
      height: '20px',
      transform: 'translate(-50%,-50%)',
      backgroundColor: previewColor
    }
  })), React.createElement("div", {
    ref: hueRef,
    onPointerDown: e => {
      setDragTarget('hue');
      updateFromHue(e.clientX);
    },
    className: "relative w-full h-6 rounded-full cursor-pointer touch-none",
    style: {
      background: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)'
    }
  }, React.createElement("div", {
    className: "absolute top-1/2 rounded-full bg-white border-2 border-slate-900 shadow-[0_0_6px_rgba(0,0,0,0.8)]",
    style: {
      left: `${h / 360 * 100}%`,
      width: '18px',
      height: '18px',
      transform: 'translate(-50%,-50%)'
    }
  })), React.createElement("div", {
    "data-custom-color-numbers": true,
    className: "flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5"
  }, React.createElement("span", {
    className: "h-6 w-6 shrink-0 rounded-full border border-white/30",
    style: {
      backgroundColor: previewColor
    },
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[12px] font-black leading-tight text-white [word-break:keep-all]"
  }, "カスタム(色相", Math.round(h), "・", React.createElement("wbr", null), "彩度", Math.round(s * 100), "・", React.createElement("wbr", null), "明るさ", Math.round(v * 100), ")"), React.createElement("small", {
    className: "block text-[9px] font-bold leading-tight text-slate-400 [word-break:keep-all]"
  }, "色相 0〜360・", React.createElement("wbr", null), "彩度 0〜100・", React.createElement("wbr", null), "明るさ 0〜100"))), React.createElement("div", {
    "data-custom-color-steppers": true,
    className: "space-y-1"
  }, [['h', '色相', Math.round(h), 360], ['s', '彩度', Math.round(s * 100), 100], ['v', '明るさ', Math.round(v * 100), 100]].map(([key, label, value, max]) => {
    const step = d => {
      const next = Math.max(0, Math.min(max, value + d));
      onChange(key === 'h' ? next : Math.round(h), (key === 's' ? next : Math.round(s * 100)) / 100, (key === 'v' ? next : Math.round(v * 100)) / 100);
    };
    return React.createElement("div", {
      key: key,
      className: "flex items-center gap-1.5"
    }, React.createElement("span", {
      className: "w-12 shrink-0 text-[10px] font-black text-slate-300"
    }, label), React.createElement(RepeatStepButton, {
      "data-custom-color-step": `${key}-down`,
      "aria-label": `${label}を1下げる`,
      disabled: value <= 0,
      onStep: () => step(-1),
      className: "min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30"
    }, "−"), React.createElement("span", {
      className: "min-w-0 flex-1 text-center font-mono text-[13px] font-black tabular-nums text-white"
    }, value), React.createElement(RepeatStepButton, {
      "data-custom-color-step": `${key}-up`,
      "aria-label": `${label}を1上げる`,
      disabled: value >= max,
      onStep: () => step(1),
      className: "min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30"
    }, "+"));
  })));
};
const VolumeSlider = ({
  label,
  icon,
  value,
  onChange,
  onInteractStart,
  gradient,
  thumbRing
}) => {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const valueFromClientX = clientX => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return value;
    const pct = (clientX - rect.left) / rect.width * 100;
    return Math.max(0, Math.min(100, Math.round(pct)));
  };
  useEffect(() => {
    if (!dragging) return;
    const onMove = e => onChange(valueFromClientX(e.clientX));
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging]);
  const startDrag = e => {
    onInteractStart && onInteractStart();
    setDragging(true);
    onChange(valueFromClientX(e.clientX));
  };
  const step = delta => {
    onInteractStart && onInteractStart();
    onChange(Math.max(0, Math.min(100, value + delta)));
  };
  return React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement("div", {
    className: "w-9 shrink-0 flex flex-col items-center gap-0.5"
  }, React.createElement("span", {
    className: "text-sm leading-none"
  }, icon), React.createElement("span", {
    className: "text-[10px] font-black text-slate-300 uppercase tracking-wider leading-none"
  }, label)), React.createElement("button", {
    type: "button",
    "aria-label": `${label}の音量を下げる`,
    onClick: () => step(-1),
    className: "shrink-0 w-10 h-10 rounded-xl bg-slate-800 border border-white/10 text-slate-300 font-black text-sm active:scale-90 active:bg-slate-700 flex items-center justify-center select-none"
  }, "−"), React.createElement("div", {
    ref: trackRef,
    onPointerDown: startDrag,
    role: "slider",
    "aria-label": `${label}の音量`,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": value,
    className: "relative flex-1 h-10 flex items-center cursor-pointer touch-none"
  }, React.createElement("div", {
    className: "relative w-full h-2 rounded-full bg-slate-800 border border-white/10"
  }, React.createElement("div", {
    className: `absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${gradient}`,
    style: {
      width: `${value}%`
    }
  }), React.createElement("div", {
    className: `absolute top-1/2 rounded-full bg-white border-2 ${thumbRing} shadow-[0_0_6px_rgba(255,255,255,0.7)] transition-transform ${dragging ? 'scale-125' : ''}`,
    style: {
      left: `${value}%`,
      width: '18px',
      height: '18px',
      transform: 'translate(-50%,-50%)'
    }
  }))), React.createElement("button", {
    type: "button",
    "aria-label": `${label}の音量を上げる`,
    onClick: () => step(1),
    className: "shrink-0 w-10 h-10 rounded-xl bg-slate-800 border border-white/10 text-slate-300 font-black text-sm active:scale-90 active:bg-slate-700 flex items-center justify-center select-none"
  }, "＋"), React.createElement("span", {
    "data-volume-value": true,
    className: "w-7 shrink-0 text-right text-[11px] font-mono font-black text-slate-200"
  }, value));
};
const AudioTroubleshootPanel = ({
  info,
  peak,
  muted,
  onTest,
  onRepair,
  repairing
}) => {
  const state = !info ? 'unknown' : info.ctxState === 'none' ? 'none' : info.ctxState !== 'running' ? 'suspended' : info.stalled ? 'stalled' : 'running';
  const stateView = {
    running: {
      label: '音を出せています',
      tone: 'text-emerald-300'
    },
    stalled: {
      label: '止まっています',
      tone: 'text-red-300'
    },
    suspended: {
      label: 'お休み中（画面をさわると戻ります）',
      tone: 'text-amber-300'
    },
    none: {
      label: 'まだ開いていません',
      tone: 'text-slate-400'
    },
    unknown: {
      label: '調べられませんでした',
      tone: 'text-slate-400'
    }
  }[state];
  const meterPct = Math.max(0, Math.min(100, Math.round(Math.sqrt(Math.max(0, Number(peak) || 0)) * 100)));
  const sounding = meterPct >= 3;
  const seView = !info ? {
    label: '不明',
    tone: 'text-slate-400'
  } : info.toneFailed ? {
    label: '読み込めていません（効果音だけ出ません）',
    tone: 'text-red-300'
  } : !info.toneReady ? {
    label: '読み込み中',
    tone: 'text-amber-300'
  } : info.toneState !== 'running' ? {
    label: 'お休み中（「音を鳴らし直す」で戻ります）',
    tone: 'text-amber-300'
  } : {
    label: '準備できています',
    tone: 'text-emerald-300'
  };
  const playing = info && info.playing && info.playing[0] || null;
  const lowVolume = !!info && !muted && (info.bgmVolumePct <= 10 || info.seVolumePct <= 10);
  const row = (label, value, tone) => React.createElement("div", {
    className: "flex items-start justify-between gap-2 py-1"
  }, React.createElement("span", {
    className: "shrink-0 text-[10px] font-black text-slate-400"
  }, label), React.createElement("span", {
    className: `text-right text-[10px] font-black ${tone || 'text-slate-200'}`
  }, value));
  return React.createElement("div", {
    "data-audio-troubleshoot": true,
    className: "mt-2 rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-left"
  }, muted && React.createElement("p", {
    className: "mb-2 rounded-xl border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-[10px] font-black text-amber-200"
  }, "いまゲームの音はオフです。上の「🔇 音がオフです」を押してオンにしてください。"), lowVolume && React.createElement("p", {
    "data-audio-low-volume": true,
    className: "mb-2 rounded-xl border border-amber-400/40 bg-amber-950/40 px-2 py-1.5 text-[10px] font-black leading-relaxed text-amber-200"
  }, "音量がとても小さいままです（BGM ", info.bgmVolumePct, " ／ SE ", info.seVolumePct, "）。初めて遊ぶときは音量1から始まるので、上のスライダーを右へ動かしてください。"), row('音の出口', stateView.label, stateView.tone), row('効果音エンジン', seView.label, seView.tone), row('いま鳴っている曲', playing ? playing.name || playing.src : 'なし', playing ? 'text-slate-200' : 'text-slate-400'), React.createElement("div", {
    className: "mt-2"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-slate-400"
  }, "実際に出ている音"), React.createElement("span", {
    className: `text-[10px] font-black ${sounding ? 'text-emerald-300' : 'text-slate-400'}`
  }, sounding ? '出ています' : '出ていません')), React.createElement("div", {
    className: "mt-1 h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-800"
  }, React.createElement("div", {
    "data-audio-meter": true,
    className: "h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-[width] duration-100",
    style: {
      width: `${meterPct}%`
    }
  }))), React.createElement("div", {
    className: "mt-3 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: onTest,
    className: "min-h-[44px] rounded-xl border border-indigo-300/40 bg-indigo-700 px-2 text-[11px] font-black text-white active:scale-95"
  }, "🔔 テスト音"), React.createElement("button", {
    type: "button",
    onClick: onRepair,
    disabled: repairing,
    className: "min-h-[44px] rounded-xl border border-fuchsia-300/40 bg-fuchsia-700 px-2 text-[11px] font-black text-white active:scale-95 disabled:opacity-60"
  }, repairing ? '直しています…' : '🔧 音を鳴らし直す')), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400"
  }, "テスト音を押してもメーターが動かないときは、ゲーム側で音が止まっています。「音を鳴らし直す」を押してください。"), React.createElement("p", {
    className: "mt-1 text-[10px] leading-relaxed text-slate-400"
  }, "メーターは動くのに聞こえないときは、端末側です。次を確かめてください。"), React.createElement("ul", {
    className: "mt-1 space-y-0.5 text-[10px] leading-relaxed text-slate-400"
  }, React.createElement("li", null, "・音量ボタンを押して、出てくる「メディア」の音量を上げる（着信音の音量とは別です）"), React.createElement("li", null, "・マナーモード／サイレントモード／おやすみ時間モードを切る"), React.createElement("li", null, "・Bluetoothイヤホンやスピーカーにつながっていないか確かめる"), React.createElement("li", null, "・音楽や動画を再生している別のアプリを閉じる")));
};
const DIST_APTITUDE_MULT = {
  G: 0.8,
  F: 0.85,
  E: 0.9,
  D: 0.95,
  C: 1.0,
  B: 1.05,
  A: 1.1,
  S: 1.15,
  'S+': 1.175,
  SS: 1.2,
  'SS+': 1.225,
  M: 1.25
};
const DIST_APTITUDE_COLOR = {
  S: "text-yellow-300 bg-yellow-950/60 border-yellow-400/50",
  'S+': "text-yellow-300 bg-yellow-950/60 border-yellow-400/50",
  SS: "text-yellow-300 bg-yellow-950/60 border-yellow-400/50",
  'SS+': "text-yellow-300 bg-yellow-950/60 border-yellow-400/50",
  M: "text-fuchsia-300 bg-gradient-to-br from-purple-950/70 to-pink-950/70 border-fuchsia-400/60",
  A: "text-red-400 bg-red-950/60 border-red-400/50",
  B: "text-pink-300 bg-pink-950/60 border-pink-400/50",
  C: "text-green-300 bg-green-950/60 border-green-400/50",
  D: "text-teal-300 bg-teal-950/60 border-teal-400/50",
  E: "text-cyan-300 bg-cyan-950/60 border-cyan-400/50",
  F: "text-purple-300 bg-purple-950/60 border-purple-400/50",
  G: "text-slate-400 bg-slate-800/60 border-slate-500/50"
};
const tabCountBadge = count => count > 0 ? React.createElement("span", {
  className: "absolute -top-1.5 -right-1.5 flex items-center justify-center rounded-full text-[10px] font-black leading-none",
  style: {
    minWidth: '20px',
    height: '20px',
    padding: '0 5px',
    backgroundColor: '#dc2626',
    color: '#ffffff',
    border: '2px solid #0f172a'
  },
  "aria-label": `未受取 ${count}件`
}, count > 99 ? '99+' : count) : null;
