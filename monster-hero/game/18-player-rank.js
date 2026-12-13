const playerRankNeed = rank => 20 + 3 * rank;
const playerRankSafeXp = xp => {
  const n = Number(xp);
  return Number.isFinite(n) ? Math.min(Math.max(0, Math.floor(n)), Number.MAX_SAFE_INTEGER) : 0;
};
const playerRankInfo = xp => {
  let left = playerRankSafeXp(xp),
    rank = 1;
  for (;;) {
    const need = playerRankNeed(rank);
    if (left < need) return {
      rank,
      into: left,
      need
    };
    left -= need;
    rank += 1;
  }
};
const BEAT_RANK_KEY = 'mh_rhythm_rank_v1';
const BEAT_RANK_XP = Object.freeze({
  EASY: 6,
  NORMAL: 8,
  HARD: 10,
  EXPERT: 14,
  MASTER: 18,
  HELL: 60
});
const BEAT_RANK_BONUS = Object.freeze({
  failRate: 0.1,
  fullCombo: 4,
  allMarvelous: 8,
  multiScale: 1.5,
  dayFirst: 30
});
const playerRankBeatPointsFor = rank => {
  const r = Math.max(0, Math.floor(Number(rank) || 0));
  return r < 2 ? 0 : r * 100 + (r % 5 === 0 ? r * 200 : 0);
};
const beatRankTicketsFor = rank => {
  const r = Math.max(0, Math.floor(Number(rank) || 0));
  return r < 2 ? 0 : 1 + (r % 5 === 0 ? r : 0);
};
const beatRankRewardItems = rank => {
  const r = Math.max(0, Math.floor(Number(rank) || 0));
  if (r < 2) return [];
  const bonus = r % 5 === 0;
  return [{
    icon: '🎟️',
    text: `ビートP ${(r * 100).toLocaleString()}`
  }, {
    icon: '🎶',
    text: 'セッション券 1枚'
  }, ...(bonus ? [{
    icon: '🎟️',
    text: `ビートP ${(r * 200).toLocaleString()}`,
    bonus: true
  }, {
    icon: '🎶',
    text: `セッション券 ${r.toLocaleString()}枚`,
    bonus: true
  }, {
    icon: '🌱',
    text: '性格の種 1個',
    bonus: true
  }] : [])];
};
const beatRankRewardText = rank => `ビートP ${playerRankBeatPointsFor(rank).toLocaleString()}・セッション券 ${beatRankTicketsFor(rank).toLocaleString()}枚`;
const normalizeBeatRank = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const gotRaw = Array.isArray(r.got) ? Math.max(1, ...r.got.filter(n => Number.isInteger(n))) : Number(r.got);
  const got = Number.isFinite(gotRaw) ? Math.max(1, Math.floor(gotRaw)) : 1;
  const k = typeof r.k === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(r.k) ? r.k : '';
  return {
    v: 1,
    xp: playerRankSafeXp(r.xp),
    day: typeof r.day === 'string' ? r.day.slice(0, 10) : '',
    dayFirst: r.dayFirst === true,
    got,
    k
  };
};
const BEAT_RANK_BASE_MS = 120000;
const beatRankLengthRate = durationMs => {
  const ms = Number(durationMs);
  return Number.isFinite(ms) && ms > 0 ? ms / BEAT_RANK_BASE_MS : 1;
};
const beatRankLengthText = durationMs => {
  const sec = Math.round(Number(durationMs) / 1000);
  return Number.isFinite(sec) && sec > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
};
const beatRankPlayXp = ({
  difficultyId,
  cleared = true,
  fullCombo = false,
  allMarvelous = false,
  multi = false,
  durationMs = 0
}) => {
  const base0 = BEAT_RANK_XP[difficultyId];
  if (!base0) return {
    xp: 0,
    parts: []
  };
  const rate = beatRankLengthRate(durationMs);
  const base = base0 * rate;
  const parts = [];
  let xp = cleared ? Math.max(1, Math.round(base)) : Math.max(1, Math.round(base * BEAT_RANK_BONUS.failRate));
  const len = beatRankLengthText(durationMs);
  parts.push({
    label: `${difficultyId}${len ? `・${len}` : ''}${cleared ? '' : '(ライフが尽きた)'}`,
    xp
  });
  if (cleared && allMarvelous) {
    xp += BEAT_RANK_BONUS.allMarvelous;
    parts.push({
      label: '全部 MARVELOUS',
      xp: BEAT_RANK_BONUS.allMarvelous
    });
  } else if (cleared && fullCombo) {
    xp += BEAT_RANK_BONUS.fullCombo;
    parts.push({
      label: 'フルコンボ',
      xp: BEAT_RANK_BONUS.fullCombo
    });
  }
  if (multi) {
    const scaled = Math.round(xp * BEAT_RANK_BONUS.multiScale);
    parts.push({
      label: 'みんなで対戦 ×1.5',
      xp: scaled - xp
    });
    xp = scaled;
  }
  return {
    xp,
    parts
  };
};
const beatRankAfter = (prev, {
  difficultyId,
  cleared = true,
  fullCombo,
  allMarvelous,
  multi,
  today,
  durationMs = 0
}) => {
  const cur = normalizeBeatRank(prev);
  const from = playerRankInfo(cur.xp).rank;
  const play = beatRankPlayXp({
    difficultyId,
    cleared,
    fullCombo,
    allMarvelous,
    multi,
    durationMs
  });
  if (!play.xp) return {
    next: cur,
    add: 0,
    parts: [],
    from,
    to: from,
    tickets: 0,
    beatPoints: 0,
    seeds: 0
  };
  const day = typeof today === 'string' ? today.slice(0, 10) : '';
  const first = cleared !== false && !!day && !(cur.day === day && cur.dayFirst);
  const parts = first ? [...play.parts, {
    label: 'その日初めての1曲',
    xp: BEAT_RANK_BONUS.dayFirst
  }] : play.parts;
  const add = play.xp + (first ? BEAT_RANK_BONUS.dayFirst : 0);
  const xp = playerRankSafeXp(cur.xp + add);
  const to = playerRankInfo(xp).rank;
  let tickets = 0,
    beatPoints = 0,
    bonusTickets = 0,
    bonusPoints = 0,
    seeds = 0;
  for (let r = Math.max(cur.got + 1, 2); r <= to; r++) {
    tickets += beatRankTicketsFor(r);
    beatPoints += playerRankBeatPointsFor(r);
    if (r % 5 === 0) {
      bonusTickets += r;
      bonusPoints += r * 200;
      seeds += 1;
    }
  }
  return {
    next: {
      ...cur,
      xp,
      day: day || cur.day,
      dayFirst: first || cur.day === day && cur.dayFirst,
      got: Math.max(cur.got, to)
    },
    add,
    parts,
    from,
    to,
    tickets,
    beatPoints,
    bonusTickets,
    bonusPoints,
    seeds
  };
};
const ASSISTANT_PARTNER_KEY = 'mh_assistant_partner_v1';
const ASSISTANT_CARD_USES_KEY = 'mh_assistant_card_uses_v1';
const ASSISTANT_PARTNER_NEED = 40;
const assistantPartnerIdOk = id => typeof id === 'string' && id.length > 0 && id.length <= 40;
const assistantPartnerIdList = value => {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const id of value) if (assistantPartnerIdOk(id) && !out.includes(id)) out.push(id);
  return out;
};
const normalizeAssistantPartner = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const mode = src.mode === 'all' || src.mode === 'earn' ? src.mode : null;
  const first = assistantPartnerIdOk(src.first) ? src.first : null;
  const unlocked = assistantPartnerIdList(src.unlocked);
  if (mode === 'earn' && first && !unlocked.includes(first)) unlocked.unshift(first);
  return {
    v: 1,
    mode,
    first,
    unlocked,
    noticed: assistantPartnerIdList(src.noticed)
  };
};
const normalizeAssistantCardUses = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [id, n] of Object.entries(src)) {
    const v = Number(n);
    if (assistantPartnerIdOk(id) && Number.isFinite(v) && v > 0) out[id] = Math.min(Math.floor(v), 1e9);
  }
  return out;
};
const assistantPartnerJudgeExisting = (state, {
  wasOnboarded = false,
  hasAssistant = false
} = {}) => {
  const s = normalizeAssistantPartner(state);
  if (s.mode) return {
    state: s,
    changed: false
  };
  if (!wasOnboarded && !hasAssistant) return {
    state: s,
    changed: false
  };
  return {
    state: {
      ...s,
      mode: 'all'
    },
    changed: true
  };
};
const assistantPartnerStartEarn = (state, firstId) => {
  const s = normalizeAssistantPartner(state);
  if (s.mode || !assistantPartnerIdOk(firstId)) return {
    state: s,
    changed: false
  };
  return {
    state: {
      ...s,
      mode: 'earn',
      first: firstId,
      unlocked: [firstId]
    },
    changed: true
  };
};
const assistantPartnerAllowed = (state, id) => {
  const s = normalizeAssistantPartner(state);
  return s.mode !== 'earn' || s.unlocked.includes(id);
};
const assistantPartnerCountUse = (uses, state, id) => {
  const u = normalizeAssistantCardUses(uses);
  const s = normalizeAssistantPartner(state);
  if (!assistantPartnerIdOk(id)) return {
    uses: u,
    state: s,
    unlockedId: null,
    stateChanged: false
  };
  const nextUses = {
    ...u,
    [id]: (u[id] || 0) + 1
  };
  if (s.mode === 'earn' && !s.unlocked.includes(id) && nextUses[id] >= ASSISTANT_PARTNER_NEED) {
    return {
      uses: nextUses,
      state: {
        ...s,
        unlocked: [...s.unlocked, id]
      },
      unlockedId: id,
      stateChanged: true
    };
  }
  return {
    uses: nextUses,
    state: s,
    unlockedId: null,
    stateChanged: false
  };
};
const assistantPartnerPendingNotice = (state, isOk = () => true) => {
  const s = normalizeAssistantPartner(state);
  if (s.mode !== 'earn') return null;
  return s.unlocked.find(id => id !== s.first && !s.noticed.includes(id) && isOk(id)) || null;
};
const assistantPartnerMarkNoticed = (state, id) => {
  const s = normalizeAssistantPartner(state);
  if (!assistantPartnerIdOk(id) || s.noticed.includes(id)) return {
    state: s,
    changed: false
  };
  return {
    state: {
      ...s,
      noticed: [...s.noticed, id]
    },
    changed: true
  };
};
const assistantPartnerAtsuJoinReady = (state, uses) => {
  const s = normalizeAssistantPartner(state);
  return s.mode === 'earn' && (normalizeAssistantCardUses(uses).atsu || 0) >= ASSISTANT_PARTNER_NEED;
};
let assistantPartnerNowState = normalizeAssistantPartner(null);
let assistantPartnerNowUses = {};
let assistantPartnerNowSeen = [];
let assistantPartnerNowOwned = [];
const assistantPartnerSetNow = ({
  state,
  uses,
  seenStoryIds,
  ownedCards
} = {}) => {
  if (state !== undefined) assistantPartnerNowState = normalizeAssistantPartner(state);
  if (uses !== undefined) assistantPartnerNowUses = normalizeAssistantCardUses(uses);
  if (seenStoryIds !== undefined) assistantPartnerNowSeen = Array.isArray(seenStoryIds) ? seenStoryIds : [];
  if (ownedCards !== undefined) assistantPartnerNowOwned = Array.isArray(ownedCards) ? ownedCards : [];
};
const assistantPartnerOkWith = (state, seenStoryIds, id) => {
  if (typeof assistantUnlockedBy === 'function' && !assistantUnlockedBy(id, seenStoryIds)) return false;
  return assistantPartnerAllowed(state, id);
};
const assistantPartnerOkNow = id => assistantPartnerOkWith(assistantPartnerNowState, assistantPartnerNowSeen, id);
const assistantPartnerLockedNow = id => assistantPartnerNowState.mode === 'earn' && !assistantPartnerAllowed(assistantPartnerNowState, id);
const assistantPartnerEarnNow = () => assistantPartnerNowState.mode === 'earn';
const assistantPartnerCardName = id => {
  const list = typeof TEACHING_CARDS !== 'undefined' && Array.isArray(TEACHING_CARDS) ? TEACHING_CARDS : [];
  const card = list.find(c => c && c.id === id);
  return card ? card.baseName : '';
};
const assistantPartnerProgressNow = id => ({
  count: Math.min(assistantPartnerNowUses[id] || 0, ASSISTANT_PARTNER_NEED),
  need: ASSISTANT_PARTNER_NEED,
  cardName: assistantPartnerCardName(id),
  cardOwned: assistantPartnerNowOwned.includes(id),
  unlocked: assistantPartnerAllowed(assistantPartnerNowState, id)
});
const assistantPartnerIdsNow = () => {
  const list = typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS : [];
  return list.map(a => a && a.id).filter(id => assistantPartnerIdOk(id) && assistantPartnerOkNow(id));
};
const ASSISTANT_PARTNER_UNLOCK_LINES = Object.freeze({
  mua: 'えっ、みゅあのカードいっぱい使ってくれてたの！？ まぢうれしい(｡ ˘_˘)ｳﾝｳﾝ これからは隣でいっしょにいこ！',
  kiki: 'ききのカード、たくさん使ってくれてたんでつね (´ー`*)ウンウン 今日からは助手として、いっしょに火力で押していきましょ',
  momosuke: 'ずっとももすけのカード使ってくれてたの、知ってたよ♡ これからは、もっと近くで応援させて！',
  dra: 'おでのカード、何回も使ってくれたな。今度は、おでが隣で手伝う番だ',
  atsu: 'あつの挑発、めっちゃ使ってくれてたじゃん笑 そこまでされたら、助手やるしかないでしょ！',
  kyuko: 'きゅうこのカード、こんなに使ってくれてたんだねぇ😭 うれしい…今日から、ちゃんと隣にいるからね',
  sorashido: 'ソラシドの自動化、かなり回してもらってましたね笑 なるほど了解です、ここからは助手として手伝います！',
  erubin: '俺のカード、ずっと使ってくれてたんだね。ありがとう。これからは、隣でゆっくり見守るよ'
});
const assistantPartnerUnlockLine = id => ASSISTANT_PARTNER_UNLOCK_LINES[id] || 'これからは、助手としてよろしくね';
const ASSISTANT_PARTNER_UNLOCK_EFFECTS = Object.freeze(['助手として選べる', '助手ライフで話す・贈る・部屋に入れる', '仲良し度が貯まる(ごほうびも届く)', '助手のマスモンを迎えられる']);
const STAT_POINT_GAIN = {
  hp: 10,
  atk: 3,
  def: 3,
  guts: 3
};
const STAT_POINT_KEYS = {
  hp: 'ライフ',
  atk: 'ちから',
  def: '丈夫さ',
  guts: 'ガッツ'
};
const aptGradeToPct = grade => (DIST_APTITUDE_MULT[grade] ?? 1.0) - 1.0;
const getMonsterAptPct = (mon, nightmare = false, waveNumber = 1) => {
  const apt = mon && mon.distAptitude || ['C', 'C', 'C', 'C'];
  return [0, 1, 2, 3].map(i => applyNightmareSignedModifier(aptGradeToPct(apt[i] || 'C'), nightmare, waveNumber));
};
const formatAptPct = v => `${v > 0 ? '+' : v < 0 ? '-' : ''}${Math.round(Math.abs(v) * 1000) / 10}%`;
const formatAptBonus = mon => getMonsterAptPct(mon).map((d, i) => d !== 0 ? `${RANGE_LABELS[i]}${formatAptPct(d)}` : null).filter(Boolean).join(' ');
const ENHANCE_POINT_BAND_REPAIR_VERSION = 1;
const normalEnhanceSpentPoints = (masu, base) => {
  const aptSpent = Array.isArray(masu?.distAptBoosts) ? masu.distAptBoosts.reduce((sum, value) => sum + Math.max(0, Math.floor(Number(value) || 0)), 0) : Array.isArray(masu?.distApt) && base?.distAptitude ? masu.distApt.reduce((sum, grade, index) => {
    const from = DIST_APTITUDE_GRADES.indexOf(base.distAptitude[index]);
    const to = DIST_APTITUDE_GRADES.indexOf(grade);
    return sum + (from >= 0 && to >= 0 ? Math.max(0, to - from) : 0);
  }, 0) : 0;
  const statSpent = Object.keys(STAT_POINT_GAIN).reduce((sum, key) => {
    const gain = Math.max(1, Number(STAT_POINT_GAIN[key]) || 1);
    const value = Math.max(0, Number(masu?.statPoints?.[key]) || 0);
    return sum + Math.ceil(value / gain);
  }, 0);
  return {
    aptSpent,
    statSpent,
    total: aptSpent + statSpent
  };
};
const earnedEnhancePointTotal = masu => {
  const normalized = normalizeMasuProgression(masu);
  return levelBasedEnhancePoints(masuBondLevelInfo(normalized).level) + totalBreakthroughPoints(normalized.rebirthCount) + ownReincarnateBonusPoints(normalized) + inheritedReincarnateBonusPointsOf(normalized);
};
const repairEnhancePointBandOvergrant = masu => {
  if (!masu || Math.floor(Number(masu.enhancePointBandRepairVersion) || 0) >= ENHANCE_POINT_BAND_REPAIR_VERSION) return masu;
  if (masu.baseId === 'Golem' && !Object.prototype.hasOwnProperty.call(masu, 'distAptBoosts')) return masu;
  const normalized = normalizeMasuProgression(masu);
  if (normalized.rebirthCount < 34) return masu;
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[normalized.baseId] : null;
  if (!base) return masu;
  const level = masuBondLevelInfo(normalized).level;
  const correctLevelPoints = levelBasedEnhancePoints(level);
  const badLevelPoints = legacyRetroactiveLevelBasedEnhancePoints(level, normalized.rebirthCount);
  const knownOvergrant = Math.max(0, badLevelPoints - correctLevelPoints);
  if (knownOvergrant <= 0) return masu;
  const bonusPoints = totalBreakthroughPoints(normalized.rebirthCount) + ownReincarnateBonusPoints(normalized) + inheritedReincarnateBonusPointsOf(normalized);
  const badTotal = badLevelPoints + bonusPoints;
  const spent = normalEnhanceSpentPoints(normalized, base);
  const unused = Math.max(0, Math.floor(Number(normalized.distAptPoints) || 0));
  const currentTotal = spent.total + unused;
  if (currentTotal < badTotal) return masu;
  const targetTotal = Math.max(0, currentTotal - knownOvergrant);
  if (unused >= knownOvergrant) {
    return {
      ...masu,
      distAptPoints: unused - knownOvergrant,
      enhancePointBandRepairVersion: ENHANCE_POINT_BAND_REPAIR_VERSION
    };
  }
  return {
    ...masu,
    distAptPoints: targetTotal,
    statPoints: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    },
    distAptBoosts: [0, 0, 0, 0],
    distApt: [...base.distAptitude],
    enhancePointBandRepairVersion: ENHANCE_POINT_BAND_REPAIR_VERSION
  };
};
const reconcileMasuPoints = masu => {
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  if (!base) return masu;
  if (masu.baseId === 'Golem' && !Object.prototype.hasOwnProperty.call(masu, 'distAptBoosts')) return masu;
  const baseApt = base.distAptitude || ['C', 'C', 'C', 'C'];
  const aptSpent = Array.isArray(masu.distAptBoosts) ? masu.distAptBoosts.reduce((sum, value) => sum + Math.max(0, Math.floor(Number(value) || 0)), 0) : (masu.distApt || baseApt).reduce((sum, g, i) => sum + Math.max(0, DIST_APTITUDE_GRADES.indexOf(g) - DIST_APTITUDE_GRADES.indexOf(baseApt[i])), 0);
  const statSpent = Object.entries(masu.statPoints || {}).reduce((sum, [key, val]) => sum + Math.ceil((val || 0) / (STAT_POINT_GAIN[key] || 1)), 0);
  const earned = levelBasedEnhancePoints(masuBondLevelInfo(masu).level) + totalBreakthroughPoints(masu.rebirthCount) + ownReincarnateBonusPoints(masu) + inheritedReincarnateBonusPointsOf(masu);
  const missing = earned - (aptSpent + statSpent + (masu.distAptPoints || 0));
  return missing > 0 ? {
    ...masu,
    distAptPoints: (masu.distAptPoints || 0) + missing
  } : masu;
};
const RANGE_STYLES = {
  0: {
    bg: "bg-red-950/90",
    border: "border-red-500",
    text: "text-red-400",
    shadow: "shadow-red-500/50",
    glow: "drop-shadow-[0_0_15px_rgba(239,68,68,0.9)]",
    slotBg: "bg-red-900/50",
    labelBg: "bg-red-600 mh-range-label",
    slotGlow: "shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_0_14px_rgba(239,68,68,0.38),0_4px_12px_rgba(0,0,0,.55)]"
  },
  1: {
    bg: "bg-yellow-950/90",
    border: "border-yellow-500",
    text: "text-yellow-400",
    shadow: "shadow-yellow-500/50",
    glow: "drop-shadow-[0_0_15px_rgba(234,179,8,0.9)]",
    slotBg: "bg-yellow-900/50",
    labelBg: "bg-yellow-600 mh-range-label",
    slotGlow: "shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_0_14px_rgba(234,179,8,0.38),0_4px_12px_rgba(0,0,0,.55)]"
  },
  2: {
    bg: "bg-emerald-950/90",
    border: "border-emerald-500",
    text: "text-emerald-400",
    shadow: "shadow-emerald-500/50",
    glow: "drop-shadow-[0_0_15px_rgba(16,185,129,0.9)]",
    slotBg: "bg-emerald-900/50",
    labelBg: "bg-emerald-600 mh-range-label",
    slotGlow: "shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_0_14px_rgba(16,185,129,0.38),0_4px_12px_rgba(0,0,0,.55)]"
  },
  3: {
    bg: "bg-blue-950/90",
    border: "border-blue-500",
    text: "text-blue-400",
    shadow: "shadow-blue-500/50",
    glow: "drop-shadow-[0_0_15px_rgba(59,130,246,0.9)]",
    slotBg: "bg-blue-900/50",
    labelBg: "bg-blue-600 mh-range-label",
    slotGlow: "shadow-[inset_0_1px_0_rgba(255,255,255,.22),0_0_14px_rgba(59,130,246,0.38),0_4px_12px_rgba(0,0,0,.55)]"
  }
};
const AUTO_SETTINGS_KEY = 'mh_auto_settings_v1';
const AUTO_STRATEGIES = ['random', 'offense', 'defense', 'guts'];
const DEFAULT_AUTO_SETTINGS = Object.freeze({
  strategy: 'random',
  allies: [{
    rosterEntry: null,
    slot: null
  }, {
    rosterEntry: null,
    slot: null
  }, {
    rosterEntry: null,
    slot: null
  }],
  breakthroughReserve: {
    gold: 0,
    psyche: 0
  },
  quickRun: {
    heroRosterEntry: null,
    distance: null,
    difficulty: null,
    autoStart: false
  }
});
const normalizeAutoReserveAmount = value => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(amount));
};
const normalizeAutoSettings = (value, validRosterEntries = null, validDifficultyIds = null) => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const valid = validRosterEntries == null ? null : new Set(Array.isArray(validRosterEntries) ? validRosterEntries : []);
  const seen = new Set();
  const allies = Array.from({
    length: 3
  }, (_, index) => {
    const raw = Array.isArray(source.allies) && source.allies[index] && typeof source.allies[index] === 'object' ? source.allies[index] : {};
    const entry = typeof raw.rosterEntry === 'string' && raw.rosterEntry.length > 0 ? raw.rosterEntry : null;
    const rosterEntry = entry && (!valid || valid.has(entry)) && !seen.has(entry) ? entry : null;
    if (rosterEntry) seen.add(rosterEntry);
    const slot = raw.slot === null || raw.slot === undefined ? null : Number(raw.slot);
    return {
      rosterEntry,
      slot: Number.isInteger(slot) && slot >= 0 && slot <= 3 ? slot : null
    };
  });
  const rawReserve = source.breakthroughReserve && typeof source.breakthroughReserve === 'object' && !Array.isArray(source.breakthroughReserve) ? source.breakthroughReserve : {};
  const breakthroughReserve = {
    gold: normalizeAutoReserveAmount(rawReserve.gold),
    psyche: normalizeAutoReserveAmount(rawReserve.psyche)
  };
  const rawQuick = source.quickRun && typeof source.quickRun === 'object' && !Array.isArray(source.quickRun) ? source.quickRun : {};
  const quickHero = typeof rawQuick.heroRosterEntry === 'string' && rawQuick.heroRosterEntry.length > 0 ? rawQuick.heroRosterEntry : null;
  const quickDistanceRaw = rawQuick.distance === null || rawQuick.distance === undefined ? null : Number(rawQuick.distance);
  const quickDifficulty = typeof rawQuick.difficulty === 'string' && rawQuick.difficulty.length > 0 ? rawQuick.difficulty : null;
  const quickDifficultyIds = validDifficultyIds == null ? null : new Set(Array.isArray(validDifficultyIds) ? validDifficultyIds : []);
  const quickRun = {
    heroRosterEntry: quickHero && (!valid || valid.has(quickHero)) ? quickHero : null,
    distance: Number.isInteger(quickDistanceRaw) && quickDistanceRaw >= 0 && quickDistanceRaw <= 3 ? quickDistanceRaw : null,
    difficulty: quickDifficulty && (!quickDifficultyIds || quickDifficultyIds.has(quickDifficulty)) ? quickDifficulty : null,
    autoStart: rawQuick.autoStart === true
  };
  return {
    strategy: AUTO_STRATEGIES.includes(source.strategy) ? source.strategy : 'random',
    allies,
    breakthroughReserve,
    quickRun
  };
};
const autoQuickRunConfigured = settings => {
  const quick = settings && typeof settings === 'object' ? settings.quickRun : null;
  return !!(quick && typeof quick === 'object' && typeof quick.heroRosterEntry === 'string' && quick.heroRosterEntry.length > 0 && Number.isInteger(quick.distance) && quick.distance >= 0 && quick.distance <= 3 && typeof quick.difficulty === 'string' && quick.difficulty.length > 0);
};
const autoQuickRunAutoStartEnabled = settings => {
  if (!autoQuickRunConfigured(settings)) return false;
  return settings.quickRun.autoStart === true;
};
const chooseAutoTurn = ({
  hand = [],
  slots = [],
  guts = 0,
  cardLimit = 0,
  strategy = 'random',
  getCardGuts,
  cardNeedsMonster,
  slotMaxUses,
  gutsForSlot = null,
  countsTowardSlotLimit = null,
  isAttackCardFn = null
}, rng = Math.random) => {
  if (!Array.isArray(hand) || !Array.isArray(slots) || typeof getCardGuts !== 'function' || typeof cardNeedsMonster !== 'function' || typeof slotMaxUses !== 'function') return [];
  const limit = Math.max(0, Math.floor(Number(cardLimit) || 0));
  const availableGuts = Math.max(0, Number(guts) || 0);
  const picked = [];
  const usedHandIndexes = new Set();
  const slotUseCounts = Array(slots.length).fill(0);
  const slotGutsUsed = Array(slots.length).fill(0);
  const slotBudget = typeof gutsForSlot === 'function' ? slotIdx => Math.max(0, Number(gutsForSlot(slotIdx)) || 0) : null;
  const countsSlotUse = typeof countsTowardSlotLimit === 'function' ? card => !!countsTowardSlotLimit(card) : () => true;
  let usedGuts = 0;
  const legalActions = () => {
    const actions = [];
    hand.forEach((card, handIndex) => {
      if (!card || usedHandIndexes.has(handIndex)) return;
      if (!cardNeedsMonster(card)) {
        const cost = Math.max(0, Number(getCardGuts(card, null)) || 0);
        if (usedGuts + cost <= availableGuts) actions.push({
          handIndex,
          card,
          slotIdx: null,
          cost
        });
        return;
      }
      slots.forEach((monster, slotIdx) => {
        if (!monster) return;
        if (card.type === 'unique' && card.ownerSlotIdx !== slotIdx) return;
        const maxUses = Math.max(0, Math.floor(Number(slotMaxUses(monster, slotIdx)) || 0));
        if (countsSlotUse(card) && slotUseCounts[slotIdx] >= maxUses) return;
        const cost = Math.max(0, Number(getCardGuts(card, slotIdx)) || 0);
        if (usedGuts + cost > availableGuts) return;
        if (slotBudget && slotGutsUsed[slotIdx] + cost > slotBudget(slotIdx)) return;
        actions.push({
          handIndex,
          card,
          slotIdx,
          cost
        });
      });
    });
    return actions;
  };
  const attackCard = card => !!card && (typeof isAttackCardFn === 'function' ? !!isAttackCardFn(card) : cardNeedsMonster(card));
  const priorityOf = card => {
    if (strategy === 'offense') {
      if (card.type === 'unique') return 0;
      if (attackCard(card)) return 1;
      if (card.type === 'guard' || card.type === 'heal') return 3;
      return 2;
    }
    if (strategy === 'defense') {
      if (card.type === 'heal') return 0;
      if (card.type === 'guard') return 1;
      return attackCard(card) ? 3 : 2;
    }
    return 0;
  };
  const randomIndex = length => Math.min(length - 1, Math.max(0, Math.floor((Number(rng()) || 0) * length)));
  while (picked.length < limit) {
    let actions = legalActions();
    const needsAttack = picked.length === limit - 1 && !picked.some(entry => attackCard(entry.card));
    if (needsAttack) {
      const attacks = actions.filter(action => attackCard(action.card));
      if (attacks.length > 0) actions = attacks;
    }
    if (strategy === 'guts') {
      const attacks = actions.filter(action => attackCard(action.card));
      actions = attacks.length ? attacks : actions;
      if (!actions.length) break;
      const lowestCost = Math.min(...actions.map(action => action.cost));
      actions = actions.filter(action => action.cost === lowestCost);
    } else if (strategy !== 'random') {
      if (!actions.length) break;
      const bestPriority = Math.min(...actions.map(action => priorityOf(action.card)));
      actions = actions.filter(action => priorityOf(action.card) === bestPriority);
    }
    if (!actions.length) break;
    const action = actions[randomIndex(actions.length)];
    picked.push({
      handIndex: action.handIndex,
      card: action.card,
      slotIdx: action.slotIdx
    });
    usedHandIndexes.add(action.handIndex);
    usedGuts += action.cost;
    if (action.slotIdx != null) {
      if (countsSlotUse(action.card)) slotUseCounts[action.slotIdx]++;
      slotGutsUsed[action.slotIdx] += action.cost;
    }
    if (strategy === 'guts') break;
  }
  return picked;
};
const hasAutoTurnWithEnoughGuts = options => chooseAutoTurn({
  ...options,
  guts: Number.MAX_SAFE_INTEGER,
  gutsForSlot: null
}, () => 0).length > 0;
const SKIP_TICKETS = typeof SKIP_TICKET_BY_DIFFICULTY !== 'undefined' && SKIP_TICKET_BY_DIFFICULTY || {};
const releasedHelpTopic = topic => Array.isArray(topic.blocks) && topic.blocks.some(block => !releasedForPlayers(block)) ? {
  ...topic,
  blocks: topic.blocks.filter(releasedForPlayers)
} : topic;
const HELP_GUIDE = (typeof HELP_CATEGORIES !== 'undefined' && Array.isArray(HELP_CATEGORIES) ? HELP_CATEGORIES : []).filter(releasedForPlayers).map(category => Array.isArray(category.topics) ? {
  ...category,
  topics: category.topics.filter(releasedForPlayers).map(releasedHelpTopic)
} : category).filter(category => !Array.isArray(category.topics) || category.topics.length > 0);
const HELP_GUIDE_INTRO = typeof HELP_INTRO !== 'undefined' && HELP_INTRO || '';
const helpCategoryById = id => HELP_GUIDE.find(c => c.id === id) || null;
const helpTopicById = (categoryId, topicId) => ((helpCategoryById(categoryId) || {}).topics || []).find(t => t.id === topicId) || null;
const helpLocateTopic = topicId => {
  if (typeof topicId !== 'string' || !topicId) return null;
  const cat = HELP_GUIDE.find(c => (c.topics || []).some(t => t.id === topicId));
  return cat ? {
    catId: cat.id,
    topicId
  } : null;
};
const HELP_NEW_DAYS = 14;
const helpTopicAddedMs = topic => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof topic?.added === 'string' ? topic.added : '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], -9, 0) : null;
};
const helpTopicIsNew = (topic, seen, now = Date.now()) => {
  const at = helpTopicAddedMs(topic);
  return at != null && now >= at && now < at + HELP_NEW_DAYS * 86400000 && !(Array.isArray(seen) && seen.includes(topic.id));
};
const HELP_CATEGORY_ART = Object.freeze({
  battle: 'images/home/facility-battle.webp',
  rhythm: 'images/home/facility-beat.webp',
  card: 'images/home/facility-card.webp',
  success: 'images/home/facility-success.webp'
});
const helpSplitTitle = title => {
  const m = /^(.+?)[（(](.+)[）)]$/.exec(String(title || ''));
  return m ? [m[1], m[2]] : [String(title || ''), ''];
};
const DIFFICULTY_SETTINGS = {
  Beginner: {
    label: "Beginner",
    power: 0.25,
    score: 0.25,
    gold: 0.25,
    bg: '#0891b2',
    text: '#67e8f9',
    color: "bg-cyan-600",
    shadow: "shadow-cyan-600/50"
  },
  Easy: {
    label: "Easy",
    power: 0.5,
    score: 0.5,
    gold: 0.5,
    bg: '#059669',
    text: '#6ee7b7',
    color: "bg-emerald-600",
    shadow: "shadow-emerald-600/50"
  },
  Normal: {
    label: "Normal",
    power: 1.0,
    score: 1.0,
    gold: 1.0,
    bg: '#4f46e5',
    text: '#a5b4fc',
    color: "bg-indigo-600",
    shadow: "shadow-indigo-600/50"
  },
  Hard: {
    label: "Hard",
    power: 1.5,
    score: 2.0,
    gold: 1.2,
    bg: '#dc2626',
    text: '#fca5a5',
    color: "bg-red-600",
    shadow: "shadow-red-600/50"
  },
  Expert: {
    label: "Expert",
    power: 3.0,
    score: 3.0,
    gold: 1.5,
    bg: '#9333ea',
    text: '#d8b4fe',
    color: "bg-purple-600",
    shadow: "shadow-purple-600/50"
  },
  Master: {
    label: "Master",
    power: 5.0,
    score: 5.0,
    gold: 2.0,
    bg: '#e2e8f0',
    text: '#cbd5e1',
    color: "bg-slate-200 text-black",
    shadow: "shadow-white/50",
    darkText: true
  },
  GrandMaster: {
    label: "Grand Master",
    power: 6.5,
    score: 8.0,
    gold: 2.5,
    bg: '#d97706',
    text: '#fcd34d',
    color: "bg-amber-600",
    shadow: "shadow-amber-500/50"
  },
  Hell: {
    label: "Hell",
    power: 8.0,
    score: 12.0,
    gold: 3.0,
    bg: '#7f1d1d',
    text: '#f87171',
    color: "bg-red-900",
    shadow: "shadow-red-900/60"
  },
  Legend: {
    label: "Legend",
    power: 10.0,
    score: 18.0,
    gold: 4.0,
    bg: '#be185d',
    text: '#f9a8d4',
    color: "bg-pink-700",
    shadow: "shadow-pink-600/60"
  }
};
const EXTREME_DIFFICULTIES = Object.freeze([{
  id: 'EXTREME',
  label: 'EXTREME',
  japanese: 'エクストリーム',
  available: true,
  power: 13,
  score: 20,
  xp: 25,
  gold: 7.5,
  psyche: 30,
  description: '通常チャレンジを超える敵に、育てたモンスターで限界まで挑む最高難易度。',
  specialRules: Object.freeze({
    assistCardEffect: 0.5
  })
}, {
  id: 'NIGHTMARE',
  label: 'NIGHTMARE',
  japanese: 'ナイトメア',
  available: true,
  power: 15,
  score: 20,
  xp: 30,
  gold: 10,
  psyche: 40,
  description: '有利な補正は弱まり、不利な補正は重くなる。間合い適性とWAVEごとの立ち回りが重要な高難易度。',
  specialRules: Object.freeze({
    waveEnhancement: 0.5,
    positiveModifier: 0.5,
    negativeModifier: 2.0
  })
}, {
  id: 'CHAOS',
  label: 'CHAOS',
  japanese: 'カオス',
  available: true,
  power: 20,
  score: 20,
  xp: 35,
  gold: 15,
  psyche: 50,
  unlockRequirement: 'NIGHTMARE',
  description: '力と報酬がさらに跳ね上がり、与えるダメージと供モン加入ボーナスが半減し、消費ガッツが増加する極限難易度。',
  specialRules: Object.freeze({
    damageDealt: 0.5,
    allyJoinBonus: 0.5,
    gutsCost: 1.5
  })
}, {
  id: 'ULTIMATE',
  label: 'ULTIMATE',
  available: true,
  power: 35,
  score: 20,
  xp: 40,
  gold: 20,
  psyche: 60,
  unlockRequirement: 'CHAOS',
  description: '累計ターンで敵が強化され、供モン加入ボーナス・トレーニング・与ダメージが低下し、35ターンごとに3距離のBREAKレベルが上がる最高難易度。',
  cardDescription: '累計ターンで敵が強化され、味方側の各効果が低下。35ターンごとに距離の弱体（DISTANCE BREAK）が進む最高難易度。',
  specialRules: Object.freeze({
    enemyTurnRate: 0.0075,
    allyJoinPenaltyRate: 0.0075,
    damageTurnRate: 0.0075,
    minimumDamageDealt: 0.25,
    awakeningPenaltyRate: 0.0075,
    awakeningZeroTurns: 20,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 35,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 1,
      persistsForRun: true
    })
  })
}, {
  id: 'INFINITY',
  label: 'INFINITY',
  japanese: 'インフィニティ',
  available: true,
  power: 50,
  score: 20,
  xp: 45,
  gold: 30,
  psyche: 80,
  unlockRequirement: 'ULTIMATE',
  description: 'これまでの極限ルールを統合し、ターン経過による圧力がさらに強化された10WAVE最終難易度。',
  cardDescription: '極限ルールを統合。与ダメ低下とDISTANCE BREAKがさらに苛烈になる最上位10WAVE。',
  specialRules: Object.freeze({
    assistCardEffect: 0.5,
    positiveModifier: 0.5,
    negativeModifier: 2.0,
    distanceEnhancement: 0.5,
    gutsCost: 1.5,
    enemyTurnRate: 0.0075,
    allyJoinPenaltyRate: 0.0075,
    minimumAllyJoinBonus: 0.10,
    damageTurnRate: 0.01,
    minimumDamageDealt: 0.30,
    awakeningPenaltyRate: 0.0075,
    awakeningZeroTurns: 20,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 25,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 1,
      persistsForRun: true
    })
  })
}]);
const SPECIES_CHALLENGE_DIFFICULTY_IDS = Object.freeze([...Object.keys(DIFFICULTY_SETTINGS), ...EXTREME_DIFFICULTIES.map(setting => setting.id), 'GOD', 'RAGNAROK', 'HELHEIM', 'ETERNAL', 'INFERNO', 'EREBUS', 'ACHERON', 'COCYTUS']);
const TACTICS_DIFFICULTY_IDS = Object.freeze([...Object.keys(DIFFICULTY_SETTINGS), ...EXTREME_DIFFICULTIES.map(setting => setting.id)]);
const TACTICS_EXTREME_UNLOCK_DIFFICULTIES = Object.freeze(['Master', 'GrandMaster', 'Hell', 'Legend']);
const TACTICS_EXTREME_UNLOCK_TEXT = 'タクティクス Master以上クリアで解放';
const TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT = 4;
const isTacticsDifficultyUnlocked = (difficultyId, tacticsClearCounts = {}) => {
  const index = TACTICS_DIFFICULTY_IDS.indexOf(difficultyId);
  if (index < 0) return false;
  const counts = tacticsClearCounts && typeof tacticsClearCounts === 'object' ? tacticsClearCounts : {};
  const cleared = id => (Number(counts[id]) || 0) > 0;
  const previous = TACTICS_DIFFICULTY_IDS[index - 1];
  if (!isExtremeDifficultyId(difficultyId)) {
    if (index < TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT) return true;
    return cleared(previous);
  }
  return isExtremeDifficultyId(previous) ? cleared(previous) : TACTICS_EXTREME_UNLOCK_DIFFICULTIES.some(cleared);
};
const SPECIES_CHALLENGE_PROGRESS_KEY = 'mh_species_challenge_progress_v1';
const TACTICS_SPECIES_CHALLENGE_PROGRESS_KEY = 'mh_tactics_species_challenge_progress_v1';
const speciesChallengeProgressKeyOf = mode => mode === BATTLE_MODE_TACTICS_SPECIES ? TACTICS_SPECIES_CHALLENGE_PROGRESS_KEY : SPECIES_CHALLENGE_PROGRESS_KEY;
const emptySpeciesChallengeProgress = () => ({
  version: 1,
  species: {},
  pendingRewards: {}
});
const validSpeciesChallengeId = speciesId => typeof speciesId === 'string' && speciesId.length > 0;
const normalizeSpeciesChallengeDifficultyFlags = value => Object.fromEntries(SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(difficultyId => value && typeof value === 'object' && value[difficultyId] === true).map(difficultyId => [difficultyId, true]));
const emptySpeciesChallengeRecord = () => ({
  bestScore: 0,
  bestTurns: null,
  clears: 0
});
const normalizeSpeciesChallengeRecord = value => {
  const record = emptySpeciesChallengeRecord();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return record;
  const bestScore = Math.floor(Number(value.bestScore));
  if (Number.isFinite(bestScore) && bestScore > 0) record.bestScore = bestScore;
  const bestTurns = Math.floor(Number(value.bestTurns));
  if (Number.isFinite(bestTurns) && bestTurns > 0) record.bestTurns = bestTurns;
  const clears = Math.floor(Number(value.clears));
  if (Number.isFinite(clears) && clears > 0) record.clears = clears;
  return record;
};
const normalizeSpeciesChallengeRecords = value => Object.fromEntries(SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(difficultyId => value && typeof value === 'object' && !Array.isArray(value) && value[difficultyId]).map(difficultyId => [difficultyId, normalizeSpeciesChallengeRecord(value[difficultyId])]).filter(([, record]) => record.bestScore > 0 || record.bestTurns !== null || record.clears > 0));
const normalizeSpeciesChallengeProgress = value => {
  const normalized = emptySpeciesChallengeProgress();
  const savedSpecies = value && typeof value === 'object' && !Array.isArray(value) && value.species && typeof value.species === 'object' && !Array.isArray(value.species) ? value.species : {};
  for (const [speciesId, saved] of Object.entries(savedSpecies)) {
    if (!validSpeciesChallengeId(speciesId)) continue;
    const entry = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    normalized.species[speciesId] = {
      cleared: normalizeSpeciesChallengeDifficultyFlags(entry.cleared),
      firstRewardClaimed: normalizeSpeciesChallengeDifficultyFlags(entry.firstRewardClaimed),
      records: normalizeSpeciesChallengeRecords(entry.records)
    };
  }
  const savedPending = value && typeof value === 'object' && !Array.isArray(value) && value.pendingRewards && typeof value.pendingRewards === 'object' && !Array.isArray(value.pendingRewards) ? value.pendingRewards : {};
  for (const [key, pending] of Object.entries(savedPending)) {
    if (!pending || typeof pending !== 'object' || Array.isArray(pending)) continue;
    const speciesId = typeof pending.speciesId === 'string' ? pending.speciesId : '';
    const difficultyId = pending.difficultyId;
    const itemId = speciesTranscendFruitItemId(speciesId);
    const rewardAmount = Math.floor(Number(pending.rewardAmount));
    const targetCount = Math.floor(Number(pending.targetCount));
    if (key !== `${speciesId}:${difficultyId}` || !itemId || pending.itemId !== itemId || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId) || !Number.isFinite(rewardAmount) || rewardAmount <= 0 || !Number.isFinite(targetCount) || targetCount < rewardAmount) continue;
    normalized.pendingRewards[key] = {
      speciesId,
      difficultyId,
      itemId,
      rewardAmount,
      targetCount
    };
  }
  return normalized;
};
const isSpeciesChallengeCleared = (progress, speciesId, difficultyId) => validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId) && normalizeSpeciesChallengeProgress(progress).species[speciesId]?.cleared[difficultyId] === true;
const isSpeciesChallengeFirstRewardClaimed = (progress, speciesId, difficultyId) => validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId) && normalizeSpeciesChallengeProgress(progress).species[speciesId]?.firstRewardClaimed[difficultyId] === true;
const speciesChallengeClearedDifficultyIds = (progress, speciesId) => validSpeciesChallengeId(speciesId) ? SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(difficultyId => isSpeciesChallengeCleared(progress, speciesId, difficultyId)) : [];
const emptySpeciesChallengeSpeciesEntry = () => ({
  cleared: {},
  firstRewardClaimed: {},
  records: {}
});
const updateSpeciesChallengeProgressFlag = (progress, speciesId, difficultyId, field) => {
  const normalized = normalizeSpeciesChallengeProgress(progress);
  if (!validSpeciesChallengeId(speciesId) || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)) return normalized;
  const current = normalized.species[speciesId] || emptySpeciesChallengeSpeciesEntry();
  normalized.species[speciesId] = {
    ...current,
    [field]: {
      ...current[field],
      [difficultyId]: true
    }
  };
  return normalized;
};
const speciesChallengeSpeciesName = speciesId => validSpeciesChallengeId(speciesId) ? `${lineageById(speciesId).name}種` : '種族';
const speciesChallengeRecord = (progress, speciesId, difficultyId) => normalizeSpeciesChallengeRecord(validSpeciesChallengeId(speciesId) && SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId) ? normalizeSpeciesChallengeProgress(progress).species[speciesId]?.records?.[difficultyId] : null);
const updateSpeciesChallengeRecord = (progress, speciesId, difficultyId, {
  score = 0,
  turns = null
} = {}) => {
  const normalized = normalizeSpeciesChallengeProgress(progress);
  if (!validSpeciesChallengeId(speciesId) || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)) return normalized;
  const current = normalized.species[speciesId] || emptySpeciesChallengeSpeciesEntry();
  const before = normalizeSpeciesChallengeRecord(current.records?.[difficultyId]);
  const nextScore = Math.floor(Number(score));
  const nextTurns = Math.floor(Number(turns));
  const record = {
    bestScore: Number.isFinite(nextScore) && nextScore > before.bestScore ? nextScore : before.bestScore,
    bestTurns: Number.isFinite(nextTurns) && nextTurns > 0 && (before.bestTurns === null || nextTurns < before.bestTurns) ? nextTurns : before.bestTurns,
    clears: before.clears + 1
  };
  normalized.species[speciesId] = {
    ...current,
    records: {
      ...current.records,
      [difficultyId]: record
    }
  };
  return normalized;
};
const speciesChallengeTotalClearedCount = progress => Object.values(normalizeSpeciesChallengeProgress(progress).species).reduce((total, entry) => total + SPECIES_CHALLENGE_DIFFICULTY_IDS.filter(id => entry.cleared[id] === true).length, 0);
const speciesChallengeProfileSummary = progress => {
  const normalized = normalizeSpeciesChallengeProgress(progress);
  const lineages = speciesChallengeLineages();
  let bestScore = 0,
    bestSpeciesId = null,
    bestDifficultyId = null,
    clearedCount = 0;
  for (const lineage of lineages) {
    const entry = normalized.species[lineage.id];
    for (const difficultyId of SPECIES_CHALLENGE_DIFFICULTY_IDS) {
      if (entry?.cleared?.[difficultyId] === true) clearedCount += 1;
      const score = normalizeSpeciesChallengeRecord(entry?.records?.[difficultyId]).bestScore;
      if (score > bestScore) {
        bestScore = score;
        bestSpeciesId = lineage.id;
        bestDifficultyId = difficultyId;
      }
    }
  }
  return {
    bestScore,
    bestSpeciesId,
    bestDifficultyId,
    clearedCount,
    totalCount: lineages.length * SPECIES_CHALLENGE_DIFFICULTY_IDS.length
  };
};
const markSpeciesChallengeCleared = (progress, speciesId, difficultyId) => updateSpeciesChallengeProgressFlag(progress, speciesId, difficultyId, 'cleared');
const markSpeciesChallengeFirstRewardClaimed = (progress, speciesId, difficultyId) => updateSpeciesChallengeProgressFlag(progress, speciesId, difficultyId, 'firstRewardClaimed');
const speciesChallengeEntryBaseId = (entryId, masuMons = []) => {
  if (typeof entryId !== 'string' || !entryId) return null;
  if (!entryId.startsWith('masu:')) return entryId;
  const masuId = entryId.slice(5);
  if (!masuId) return null;
  const masu = (Array.isArray(masuMons) ? masuMons : []).find(mon => mon && String(mon.id) === masuId);
  return typeof masu?.baseId === 'string' && masu.baseId ? masu.baseId : null;
};
const speciesChallengeEntryLineageId = (entryId, masuMons = []) => {
  const baseId = speciesChallengeEntryBaseId(entryId, masuMons);
  return baseId ? monsterLineageOf(baseId).main.id : null;
};
const speciesChallengeAvailableAllyIds = (speciesId, unlockedBaseIds = [], masuMons = []) => [...(Array.isArray(unlockedBaseIds) ? unlockedBaseIds : []).filter(id => monsterLineageOf(id).main.id === speciesId), ...(Array.isArray(masuMons) ? masuMons : []).filter(mon => mon && mon.id !== null && mon.id !== undefined && monsterLineageOf(mon.baseId).main.id === speciesId).map(mon => `masu:${String(mon.id)}`)];
const validateSpeciesChallengeAllySelection = ({
  speciesId,
  heroId,
  allyIds,
  unlockedBaseIds = [],
  masuMons = []
} = {}) => {
  if (!Array.isArray(allyIds)) return {
    valid: false,
    reason: 'invalid-selection'
  };
  if (allyIds.length > 3) return {
    valid: false,
    reason: 'too-many-allies'
  };
  const heroLineageId = speciesChallengeEntryLineageId(heroId, masuMons);
  if (!speciesId || heroLineageId !== speciesId) return {
    valid: false,
    reason: 'invalid-hero'
  };
  const available = new Set(speciesChallengeAvailableAllyIds(speciesId, unlockedBaseIds, masuMons));
  const usedEntryIds = new Set([heroId]);
  const usedBaseIds = new Set([speciesChallengeEntryBaseId(heroId, masuMons)].filter(Boolean));
  for (const entryId of allyIds) {
    if (!available.has(entryId)) return {
      valid: false,
      reason: 'unavailable-ally',
      entryId
    };
    if (usedEntryIds.has(entryId)) return {
      valid: false,
      reason: entryId === heroId ? 'same-entry-as-hero' : 'duplicate-ally',
      entryId
    };
    if (speciesChallengeEntryLineageId(entryId, masuMons) !== speciesId) return {
      valid: false,
      reason: 'different-species',
      entryId
    };
    const baseId = speciesChallengeEntryBaseId(entryId, masuMons);
    if (baseId && usedBaseIds.has(baseId)) return {
      valid: false,
      reason: 'same-monster',
      entryId
    };
    usedEntryIds.add(entryId);
    if (baseId) usedBaseIds.add(baseId);
  }
  return {
    valid: true,
    reason: null
  };
};
const createSpeciesChallengeRunState = ({
  speciesId,
  difficultyId,
  heroId,
  allyIds,
  unlockedBaseIds = [],
  masuMons = [],
  mode = BATTLE_MODE_SPECIES_CHALLENGE
} = {}) => {
  const validation = validateSpeciesChallengeAllySelection({
    speciesId,
    heroId,
    allyIds,
    unlockedBaseIds,
    masuMons
  });
  if (!validation.valid) return null;
  const run = {
    speciesId,
    difficultyId,
    heroId,
    allyIds: [...allyIds],
    joinedAllyIds: [],
    mode: speciesChallengeRunMode({
      mode
    })
  };
  return run;
};
const speciesChallengeRunMode = run => run?.mode === BATTLE_MODE_TACTICS_SPECIES ? BATTLE_MODE_TACTICS_SPECIES : BATTLE_MODE_SPECIES_CHALLENGE;
const speciesChallengeSelectedAllies = runState => Array.isArray(runState?.allyIds) ? [...runState.allyIds] : [];
const speciesChallengeUnjoinedAllies = runState => {
  const joined = new Set(Array.isArray(runState?.joinedAllyIds) ? runState.joinedAllyIds : []);
  return speciesChallengeSelectedAllies(runState).filter(entryId => !joined.has(entryId));
};
const joinSpeciesChallengeAlly = (runState, entryId) => {
  const remaining = speciesChallengeUnjoinedAllies(runState);
  if (!remaining.includes(entryId)) return {
    state: runState,
    joinedAllyId: null
  };
  return {
    state: {
      ...runState,
      allyIds: speciesChallengeSelectedAllies(runState),
      joinedAllyIds: [...(runState.joinedAllyIds || []), entryId]
    },
    joinedAllyId: entryId
  };
};
const simulateSpeciesChallengeJoinWave = (runState, entryId = null) => {
  const remaining = speciesChallengeUnjoinedAllies(runState);
  const result = entryId === null ? {
    state: runState,
    joinedAllyId: null
  } : joinSpeciesChallengeAlly(runState, entryId);
  return {
    ...result,
    hadJoinCandidates: remaining.length > 0,
    gutsRecoveryRequired: true
  };
};
const SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT = 5;
const TACTICS_SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT = TACTICS_DIFFICULTY_INITIAL_UNLOCK_COUNT;
const speciesChallengeInitialUnlockCountOf = mode => typeof isTacticsMode === 'function' && isTacticsMode(mode) ? TACTICS_SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT : SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT;
const isSpeciesChallengeDifficultyUnlocked = (difficultyId, clearedDifficultyIds = [], initialUnlockCount = SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT, keptOpenIds = []) => {
  const index = SPECIES_CHALLENGE_DIFFICULTY_IDS.indexOf(difficultyId);
  if (index < 0) return false;
  if (Array.isArray(keptOpenIds) && keptOpenIds.includes(difficultyId)) return true;
  const initial = Number.isFinite(initialUnlockCount) ? initialUnlockCount : SPECIES_CHALLENGE_INITIAL_UNLOCK_COUNT;
  if (index < initial) return true;
  const cleared = new Set(Array.isArray(clearedDifficultyIds) ? clearedDifficultyIds : []);
  return cleared.has(SPECIES_CHALLENGE_DIFFICULTY_IDS[index - 1]);
};
const SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS = Object.freeze({
  Beginner: 1,
  Easy: 2,
  Normal: 3,
  Hard: 4,
  Expert: 5,
  Master: 6,
  GrandMaster: 8,
  Hell: 10,
  Legend: 12,
  EXTREME: 15,
  NIGHTMARE: 20,
  CHAOS: 25,
  ULTIMATE: 30,
  INFINITY: 40,
  GOD: 60,
  RAGNAROK: 80,
  HELHEIM: 100,
  ETERNAL: 120,
  INFERNO: 140,
  EREBUS: 150,
  ACHERON: 155,
  COCYTUS: 160
});
const speciesChallengeFirstClearReward = difficultyId => Object.prototype.hasOwnProperty.call(SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS, difficultyId) ? SPECIES_CHALLENGE_FIRST_CLEAR_REWARDS[difficultyId] : 0;
const speciesChallengeRewardPendingKey = (speciesId, difficultyId) => `${speciesId}:${difficultyId}`;
const finalizeSpeciesChallengeClearReward = ({
  progress,
  ownedItems,
  speciesId,
  difficultyId
} = {}) => {
  const currentProgress = normalizeSpeciesChallengeProgress(progress);
  const currentItems = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const rewardAmount = speciesChallengeFirstClearReward(difficultyId);
  const itemId = speciesTranscendFruitItemId(speciesId);
  if (!itemId || rewardAmount <= 0) {
    return {
      nextProgress: markSpeciesChallengeCleared(currentProgress, speciesId, difficultyId),
      nextOwnedItems: currentItems,
      rewardGranted: false,
      rewardAmount: 0
    };
  }
  const clearedProgress = markSpeciesChallengeCleared(currentProgress, speciesId, difficultyId);
  const pendingKey = speciesChallengeRewardPendingKey(speciesId, difficultyId);
  if (isSpeciesChallengeFirstRewardClaimed(clearedProgress, speciesId, difficultyId)) {
    delete clearedProgress.pendingRewards[pendingKey];
    return {
      nextProgress: clearedProgress,
      nextOwnedItems: currentItems,
      rewardGranted: false,
      rewardAmount: 0
    };
  }
  const savedPending = clearedProgress.pendingRewards[pendingKey];
  const pending = savedPending && savedPending.itemId === itemId && savedPending.rewardAmount === rewardAmount ? savedPending : {
    speciesId,
    difficultyId,
    itemId,
    rewardAmount,
    targetCount: ownedItemCount(currentItems, itemId) + rewardAmount
  };
  const nextOwnedItems = {
    ...currentItems,
    [itemId]: Math.max(ownedItemCount(currentItems, itemId), pending.targetCount)
  };
  const nextProgress = markSpeciesChallengeFirstRewardClaimed(clearedProgress, speciesId, difficultyId);
  delete nextProgress.pendingRewards[pendingKey];
  return {
    nextProgress,
    nextOwnedItems,
    rewardGranted: true,
    rewardAmount
  };
};
const persistSpeciesChallengeClearRewardTransaction = async ({
  progress,
  ownedItems,
  speciesId,
  difficultyId,
  storeSet,
  storeGet,
  record = null,
  progressKey = SPECIES_CHALLENGE_PROGRESS_KEY
} = {}) => {
  const savedProgress = await storeGet(progressKey, progress, false);
  const savedItems = await storeGet('mh_owned_items', ownedItems, false);
  let currentProgress = normalizeSpeciesChallengeProgress(savedProgress);
  const currentItems = savedItems && typeof savedItems === 'object' && !Array.isArray(savedItems) ? savedItems : {};
  if (record) {
    currentProgress = updateSpeciesChallengeRecord(currentProgress, speciesId, difficultyId, record);
    await storeSet(progressKey, currentProgress, false);
  }
  const rewardAmount = speciesChallengeFirstClearReward(difficultyId);
  const itemId = speciesTranscendFruitItemId(speciesId);
  if (!itemId || rewardAmount <= 0) {
    const result = finalizeSpeciesChallengeClearReward({
      progress: currentProgress,
      ownedItems: currentItems,
      speciesId,
      difficultyId
    });
    await storeSet(progressKey, result.nextProgress, false);
    return result;
  }
  const pendingKey = speciesChallengeRewardPendingKey(speciesId, difficultyId);
  if (isSpeciesChallengeFirstRewardClaimed(currentProgress, speciesId, difficultyId)) {
    const result = finalizeSpeciesChallengeClearReward({
      progress: currentProgress,
      ownedItems: currentItems,
      speciesId,
      difficultyId
    });
    if (currentProgress.pendingRewards[pendingKey]) await storeSet(progressKey, result.nextProgress, false);
    return result;
  }
  const savedPending = currentProgress.pendingRewards[pendingKey];
  const pending = savedPending && savedPending.itemId === itemId && savedPending.rewardAmount === rewardAmount ? savedPending : {
    speciesId,
    difficultyId,
    itemId,
    rewardAmount,
    targetCount: ownedItemCount(currentItems, itemId) + rewardAmount
  };
  const pendingProgress = markSpeciesChallengeCleared(currentProgress, speciesId, difficultyId);
  pendingProgress.pendingRewards[pendingKey] = pending;
  await storeSet(progressKey, pendingProgress, false);
  const latestItems = await storeGet('mh_owned_items', currentItems, false);
  const safeLatestItems = latestItems && typeof latestItems === 'object' && !Array.isArray(latestItems) ? latestItems : currentItems;
  const nextOwnedItems = {
    ...safeLatestItems,
    [itemId]: Math.max(ownedItemCount(safeLatestItems, itemId), pending.targetCount)
  };
  await storeSet('mh_owned_items', nextOwnedItems, false);
  const claimedProgress = markSpeciesChallengeFirstRewardClaimed(pendingProgress, speciesId, difficultyId);
  await storeSet(progressKey, claimedProgress, false);
  const nextProgress = normalizeSpeciesChallengeProgress(claimedProgress);
  delete nextProgress.pendingRewards[pendingKey];
  await storeSet(progressKey, nextProgress, false);
  return {
    nextProgress,
    nextOwnedItems,
    rewardGranted: true,
    rewardAmount
  };
};
let speciesChallengeRewardPersistenceQueue = Promise.resolve();
const persistSpeciesChallengeClearReward = (args = {}) => {
  const task = speciesChallengeRewardPersistenceQueue.then(() => persistSpeciesChallengeClearRewardTransaction(args));
  speciesChallengeRewardPersistenceQueue = task.catch(() => {});
  return task;
};
const EXTREME_SETTING = EXTREME_DIFFICULTIES[0];
const NIGHTMARE_SETTING = EXTREME_DIFFICULTIES[1];
const CHAOS_SETTING = EXTREME_DIFFICULTIES[2];
const ULTIMATE_SETTING = EXTREME_DIFFICULTIES[3];
const INFINITY_SETTING = EXTREME_DIFFICULTIES[4];
const GOD_SETTING = Object.freeze({
  id: 'GOD',
  label: 'GOD',
  japanese: 'ゴッド',
  available: true,
  debugAvailable: true,
  power: 100,
  score: 20,
  xp: 60,
  gold: 40,
  psyche: 100,
  waveCount: 10,
  unlockRequirement: 'INFINITY',
  rankingId: 'ExtremeGOD',
  recordId: 'GOD',
  description: '神威が2WAVEごとに上昇し、既存の極限統合ルールが段階的に苛烈になる最上位難易度。',
  cardDescription: '2WAVEごとに神威が上昇。累計ターン圧と20ターンごとの距離の弱体（DISTANCE BREAK）を受ける。',
  specialRules: Object.freeze({
    assistCardEffect: 0.5,
    positiveModifier: 0.5,
    negativeModifier: 2.0,
    distanceEnhancement: 0.5,
    gutsCost: 1.5,
    enemyTurnRate: 0.0075,
    allyJoinPenaltyRate: 0.0075,
    minimumAllyJoinBonus: 0.10,
    damageTurnRate: 0.0125,
    minimumDamageDealt: 0.25,
    awakeningPenaltyRate: 0.0075,
    awakeningZeroTurns: 20,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 20,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 1,
      persistsForRun: true
    })
  })
});
const RAGNAROK_SETTING = Object.freeze({
  id: 'RAGNAROK',
  label: 'RAGNAROK',
  japanese: 'ラグナロク',
  available: true,
  debugAvailable: true,
  power: 200,
  score: 20,
  xp: 80,
  gold: 60,
  psyche: 130,
  waveCount: 10,
  unlockRequirement: 'GOD',
  rankingId: 'ExtremeRAGNAROK',
  recordId: 'RAGNAROK',
  description: '黄昏が2WAVEごとに深まり、WAVE5とWAVE10のボスは倒しても起き上がる、極限チャレンジの最終難易度。',
  cardDescription: '2WAVEごとに黄昏が深まる。ボスは死者の再起で蘇り、15ターンごとの距離の弱体（DISTANCE BREAK）に安全距離はない。',
  specialRules: Object.freeze({
    assistCardEffect: 0.35,
    positiveModifier: 0.35,
    negativeModifier: 2.5,
    distanceEnhancement: 0.35,
    gutsCost: 1.75,
    enemyTurnRate: 0.01,
    allyJoinPenaltyRate: 0.01,
    minimumAllyJoinBonus: 0.05,
    damageTurnRate: 0.015,
    minimumDamageDealt: 0.20,
    awakeningPenaltyRate: 0.0075,
    awakeningZeroTurns: 15,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 15,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        5: 1,
        10: 2
      }),
      hpRate: 0.5,
      atkBoostPerRevival: 0.5
    })
  })
});
const HELHEIM_SETTING = Object.freeze({
  id: 'HELHEIM',
  label: 'HELHEIM',
  japanese: 'ヘルヘイム',
  available: true,
  debugAvailable: true,
  power: 230,
  score: 20,
  xp: 100,
  gold: 80,
  psyche: 160,
  waveCount: 10,
  unlockRequirement: 'RAGNAROK',
  rankingId: 'ExtremeHELHEIM',
  recordId: 'HELHEIM',
  description: '冥府が2WAVEごとに深まり、味方の最大ライフが削れていく。ボスは何度でも起き上がり、距離強化もWAVEごとに薄れていく、極限チャレンジの最奥の難易度。',
  cardDescription: '2WAVEごとに冥府が深まる。敵のライフは10倍で、距離強化はWAVEごとに薄れ、ボスは何度も蘇る。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        3: 1,
        5: 2,
        7: 2,
        9: 1,
        10: 4
      }),
      hpRate: 0.5,
      atkBoostPerRevival: 0.6
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 10,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const ETERNAL_SETTING = Object.freeze({
  id: 'ETERNAL',
  label: 'ETERNAL',
  japanese: 'エターナル',
  available: true,
  debugAvailable: true,
  power: 300,
  score: 20,
  xp: 120,
  gold: 100,
  psyche: 190,
  waveCount: 10,
  unlockRequirement: 'HELHEIM',
  rankingId: 'ExtremeETERNAL',
  recordId: 'ETERNAL',
  description: '冥府の上に、敵がシールドをまとい、攻撃の一部が丈夫さを貫いてくる。戦いは長く続き、ターンとともに重くなる、極限チャレンジの最奥の難易度。',
  cardDescription: 'WAVEの始めに敵が最大ライフ50%のシールドをまとい、攻撃の30〜50%が丈夫さを貫く。冥府・ボス復活・敵ライフ10倍はヘルヘイムのまま。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        3: 1,
        5: 2,
        7: 2,
        9: 1,
        10: 4
      }),
      hpRate: 0.5,
      atkBoostPerRevival: 0.6
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 10,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const INFERNO_SETTING = Object.freeze({
  id: 'INFERNO',
  label: 'INFERNO',
  japanese: 'インフェルノ',
  tab: 'underworld',
  available: true,
  debugAvailable: true,
  power: 400,
  score: 20,
  xp: 140,
  gold: 120,
  psyche: 220,
  waveCount: 10,
  unlockRequirement: 'ETERNAL',
  rankingId: 'ExtremeINFERNO',
  recordId: 'INFERNO',
  description: 'ボスは起き上がらないかわりに、何枚ものシールドをまとって現れる。1枚割るごとにボスは強くなり、最後は必殺技が連撃になる、極限チャレンジの最奥の難易度。',
  cardDescription: 'ボスは3〜5枚のシールドをまとい、割るたびに攻撃が上がる。デュラハンとムーは必殺技が連撃に。冥府・シールド・貫き・敵ライフ10倍はエターナルのまま。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 10,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const EREBUS_SETTING = Object.freeze({
  id: 'EREBUS',
  label: 'EREBUS',
  japanese: 'エレボス',
  tab: 'underworld',
  available: true,
  debugAvailable: true,
  power: 450,
  score: 20,
  xp: 150,
  gold: 130,
  psyche: 235,
  waveCount: 10,
  unlockRequirement: 'INFERNO',
  rankingId: 'ExtremeEREBUS',
  recordId: 'EREBUS',
  description: 'どの敵も何枚ものシールドをまとって現れる。1枚割るごとに敵は強くなり、ムーは倒しても大きくなって1回蘇る、インフェルノとコキュートスのあいだの難易度。',
  cardDescription: 'どの敵も4〜5枚のシールドをまとい、割るたびに攻撃が上がる。ムーは1回、全回復して大きくなって蘇る。冥府・貫きはインフェルノのまま。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        10: 1
      }),
      hpRate: 1,
      maxHpRatePerRevival: 1.5,
      atkStepsWithLayers: true,
      reveal: Object.freeze({
        10: Object.freeze([Object.freeze({
          stage: 'moo1',
          name: '常闇の再起',
          desc: 'ライフ全回復・最大ライフ1.5倍で復活'
        })])
      })
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 15,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const ACHERON_SETTING = Object.freeze({
  id: 'ACHERON',
  label: 'ACHERON',
  japanese: 'アケロン',
  tab: 'underworld',
  available: true,
  debugAvailable: true,
  power: 500,
  score: 20,
  xp: 155,
  gold: 135,
  psyche: 242,
  waveCount: 10,
  unlockRequirement: 'EREBUS',
  rankingId: 'ExtremeACHERON',
  recordId: 'ACHERON',
  description: 'どの敵も厚いシールドをまとって現れる。WAVE1・2はシールドが2枚と少なく、そこから先はコキュートスと同じ。デュラハンとムーは倒しても大きくなって蘇る、エレボスとコキュートスのあいだの難易度。',
  cardDescription: 'WAVE1・2の敵はシールド2枚、そこから先は4〜5枚の厚いシールド。割るたびに攻撃が上がり、デュラハンは1回・ムーは2回蘇る。そのほかはコキュートスと同じ。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        9: 1,
        10: 2
      }),
      hpRate: 1,
      maxHpRatePerRevival: 1.5,
      atkStepsWithLayers: true,
      reveal: Object.freeze({
        9: Object.freeze([Object.freeze({
          stage: 'durahan',
          name: '悲嘆の再起',
          desc: 'ライフ全回復・最大ライフ1.5倍で復活'
        })]),
        10: Object.freeze([Object.freeze({
          stage: 'moo1',
          name: '悲嘆の再起',
          desc: 'ライフ全回復・最大ライフ1.5倍で復活'
        }), Object.freeze({
          stage: 'moo2',
          name: '悲嘆の再起',
          desc: 'ライフ全回復・最大ライフ2.25倍で復活'
        })])
      })
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 50,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const COCYTUS_SETTING = Object.freeze({
  id: 'COCYTUS',
  label: 'COCYTUS',
  japanese: 'コキュートス',
  tab: 'underworld',
  available: true,
  debugAvailable: true,
  power: 500,
  score: 20,
  xp: 160,
  gold: 140,
  psyche: 250,
  waveCount: 10,
  unlockRequirement: 'ACHERON',
  rankingId: 'ExtremeCOCYTUS',
  recordId: 'COCYTUS',
  description: 'どの敵も何枚もの厚いシールドをまとって現れる。1枚割るごとに敵は強くなり、デュラハンとムーは倒しても大きくなって蘇る、極限チャレンジの最奥の難易度。',
  cardDescription: 'どの敵も4〜5枚の厚いシールドをまとい、割るたびに攻撃が上がる。デュラハンは1回・ムーは2回、全回復して大きくなって蘇る。冥府・貫き・敵ライフ10倍はインフェルノのまま。',
  specialRules: Object.freeze({
    assistCardEffect: 0.30,
    positiveModifier: 0.30,
    negativeModifier: 3.0,
    distanceEnhancement: 0.10,
    gutsCost: 2.0,
    enemyTurnRate: 0.0125,
    allyJoinPenaltyRate: 0.0125,
    minimumAllyJoinBonus: 0.03,
    damageTurnRate: 0.0175,
    minimumDamageDealt: 0.15,
    awakeningPenaltyRate: 0.01,
    awakeningZeroTurns: 12,
    awakeningPenaltyExcludes: Object.freeze(['distance']),
    distanceBreak: Object.freeze({
      interval: 12,
      damageDealtPerLevel: 0.5,
      safeDistanceCount: 0,
      persistsForRun: true
    }),
    revival: Object.freeze({
      waves: Object.freeze({
        9: 1,
        10: 2
      }),
      hpRate: 1,
      maxHpRatePerRevival: 1.5,
      atkStepsWithLayers: true,
      reveal: Object.freeze({
        9: Object.freeze([Object.freeze({
          stage: 'durahan',
          name: '凍土の再起',
          desc: 'ライフ全回復・最大ライフ1.5倍で復活'
        })]),
        10: Object.freeze([Object.freeze({
          stage: 'moo1',
          name: '凍土の再起',
          desc: 'ライフ全回復・最大ライフ1.5倍で復活'
        }), Object.freeze({
          stage: 'moo2',
          name: '凍土の再起',
          desc: 'ライフ全回復・最大ライフ2.25倍で復活'
        })])
      })
    }),
    enemyAdjust: Object.freeze({
      lifeRate: 50,
      byEnemy: Object.freeze({
        Durahan: Object.freeze({
          lifeRate: 1.3,
          atkRate: 1.3
        })
      })
    })
  })
});
const ALL_EXTREME_DIFFICULTIES = Object.freeze([...EXTREME_DIFFICULTIES, GOD_SETTING, RAGNAROK_SETTING, HELHEIM_SETTING, ETERNAL_SETTING, INFERNO_SETTING, EREBUS_SETTING, ACHERON_SETTING, COCYTUS_SETTING]);
const EXTREME_DIFFICULTY_THEMES = Object.freeze({
  EXTREME: Object.freeze({
    accent: '#f0abfc',
    rgb: '232,121,249',
    background: 'linear-gradient(180deg,#34133f,#160d2b)',
    action: 'linear-gradient(135deg,#a21caf,#d946ef)',
    actionText: '#ffffff',
    glow: 0.26,
    titleGlow: 0.40,
    actionGlow: 0.24,
    shadowBlur: 28
  }),
  NIGHTMARE: Object.freeze({
    accent: '#c4b5fd',
    rgb: '139,92,246',
    background: 'linear-gradient(180deg,#25143f,#110b26)',
    action: 'linear-gradient(135deg,#6d28d9,#8b5cf6)',
    actionText: '#ffffff',
    glow: 0.30,
    titleGlow: 0.44,
    actionGlow: 0.28,
    shadowBlur: 30
  }),
  CHAOS: Object.freeze({
    accent: '#fda4af',
    rgb: '244,63,94',
    background: 'linear-gradient(180deg,#3d111f,#1d0a13)',
    action: 'linear-gradient(135deg,#be123c,#f43f5e)',
    actionText: '#ffffff',
    glow: 0.34,
    titleGlow: 0.48,
    actionGlow: 0.32,
    shadowBlur: 32
  }),
  ULTIMATE: Object.freeze({
    accent: '#fdba74',
    rgb: '249,115,22',
    background: 'linear-gradient(180deg,#3b1a0a,#1e0d08)',
    action: 'linear-gradient(135deg,#c2410c,#f97316)',
    actionText: '#ffffff',
    glow: 0.38,
    titleGlow: 0.52,
    actionGlow: 0.36,
    shadowBlur: 34
  }),
  INFINITY: Object.freeze({
    accent: '#93c5fd',
    rgb: '59,130,246',
    background: 'linear-gradient(180deg,#11224d,#09112c)',
    action: 'linear-gradient(135deg,#1d4ed8,#3b82f6)',
    actionText: '#ffffff',
    glow: 0.42,
    titleGlow: 0.56,
    actionGlow: 0.40,
    shadowBlur: 36
  }),
  GOD: Object.freeze({
    accent: '#fde68a',
    rgb: '245,158,11',
    background: 'linear-gradient(180deg,#3b2b08,#181106)',
    action: 'linear-gradient(135deg,#a16207,#f59e0b)',
    actionText: '#1c1917',
    glow: 0.48,
    titleGlow: 0.66,
    actionGlow: 0.48,
    shadowBlur: 40
  }),
  RAGNAROK: Object.freeze({
    accent: '#a5f3fc',
    rgb: '34,211,238',
    background: 'linear-gradient(180deg,#0d3b4f,#02101a)',
    action: 'linear-gradient(135deg,#22d3ee,#a5f3fc)',
    actionText: '#083344',
    glow: 0.60,
    titleGlow: 0.84,
    actionGlow: 0.60,
    shadowBlur: 48
  }),
  HELHEIM: Object.freeze({
    accent: '#bef264',
    rgb: '132,204,22',
    background: 'linear-gradient(180deg,#1c3a0a,#07140a)',
    action: 'linear-gradient(135deg,#65a30d,#bef264)',
    actionText: '#1a2e05',
    glow: 0.66,
    titleGlow: 0.90,
    actionGlow: 0.66,
    shadowBlur: 52
  }),
  ETERNAL: Object.freeze({
    accent: '#f9a8d4',
    rgb: '236,72,153',
    background: 'linear-gradient(180deg,#3b0a2a,#12030d)',
    action: 'linear-gradient(135deg,#db2777,#f9a8d4)',
    actionText: '#3b0a2a',
    glow: 0.70,
    titleGlow: 0.94,
    actionGlow: 0.70,
    shadowBlur: 56
  }),
  INFERNO: Object.freeze({
    accent: '#fb923c',
    rgb: '249,115,22',
    background: 'linear-gradient(180deg,#431407,#120502)',
    action: 'linear-gradient(135deg,#ea580c,#fdba74)',
    actionText: '#431407',
    glow: 0.74,
    titleGlow: 0.96,
    actionGlow: 0.74,
    shadowBlur: 60
  }),
  EREBUS: Object.freeze({
    accent: '#f9a8d4',
    rgb: '236,72,153',
    background: 'linear-gradient(180deg,#4a044e,#0b0418)',
    action: 'linear-gradient(135deg,#be185d,#fbcfe8)',
    actionText: '#4a044e',
    glow: 0.76,
    titleGlow: 0.97,
    actionGlow: 0.76,
    shadowBlur: 62
  }),
  ACHERON: Object.freeze({
    accent: '#a5b4fc',
    rgb: '99,102,241',
    background: 'linear-gradient(180deg,#1e1b4b,#030712)',
    action: 'linear-gradient(135deg,#4338ca,#e0e7ff)',
    actionText: '#1e1b4b',
    glow: 0.77,
    titleGlow: 0.975,
    actionGlow: 0.77,
    shadowBlur: 63
  }),
  COCYTUS: Object.freeze({
    accent: '#a5f3fc',
    rgb: '103,232,249',
    background: 'linear-gradient(180deg,#082f49,#020617)',
    action: 'linear-gradient(135deg,#0891b2,#e0f2fe)',
    actionText: '#082f49',
    glow: 0.78,
    titleGlow: 0.98,
    actionGlow: 0.78,
    shadowBlur: 64
  })
});
const extremeDifficultyTheme = difficultyId => EXTREME_DIFFICULTY_THEMES[difficultyId] || EXTREME_DIFFICULTY_THEMES.EXTREME;
const PUBLIC_EXTREME_DIFFICULTIES = Object.freeze(ALL_EXTREME_DIFFICULTIES.filter(setting => setting.available));
const PRO_CLEAR_QUICK_LOOPS = Object.freeze({
  Hard: 10,
  Expert: 50,
  Master: 100,
  GrandMaster: 150,
  Hell: 200,
  Legend: 300
});
const PRO_CLEAR_QUICK_LOOPS_EXTREME = 500;
const PRO_CLEAR_QUICK_LOOPS_EXTREME_STEP = 200;
const PRO_QUICK_LOOP_WAVES = 10;
const PRO_QUICK_LOOP_PARTIAL_DIVISOR = 135;
const proQuickLoopWeight = waves => waves * (waves + 1) / 2;
const proQuickLoopsFor = (wavesCleared, difficulty, extremeId = null) => {
  const waves = Math.max(0, Math.min(PRO_QUICK_LOOP_WAVES, Math.trunc(Number(wavesCleared) || 0)));
  if (waves <= 0) return 0;
  const exId = extremeId || (ALL_EXTREME_DIFFICULTIES.some(setting => setting.id === difficulty) ? difficulty : null);
  const exIndex = exId ? ALL_EXTREME_DIFFICULTIES.findIndex(setting => setting.id === exId) : -1;
  const full = exIndex >= 0 ? PRO_CLEAR_QUICK_LOOPS_EXTREME + PRO_CLEAR_QUICK_LOOPS_EXTREME_STEP * exIndex : Number(PRO_CLEAR_QUICK_LOOPS[difficulty]) || 0;
  const goal = full > 0 ? full : proRunQuickLoops(PRO_QUICK_LOOP_WAVES, DIFFICULTY_SETTINGS[difficulty]?.power);
  if (!(goal > 0)) return 0;
  if (waves >= PRO_QUICK_LOOP_WAVES) return goal;
  return Math.max(1, Math.floor(goal * proQuickLoopWeight(waves) / PRO_QUICK_LOOP_PARTIAL_DIVISOR));
};
const UNDERWORLD_TAB_ID = 'underworld';
const isUnderworldDifficultyId = difficultyId => extremeRuleSetting(difficultyId)?.tab === UNDERWORLD_TAB_ID;
const PUBLIC_EXTREME_TAB_DIFFICULTIES = Object.freeze(PUBLIC_EXTREME_DIFFICULTIES.filter(setting => setting.tab !== UNDERWORLD_TAB_ID));
const PUBLIC_UNDERWORLD_DIFFICULTIES = Object.freeze(PUBLIC_EXTREME_DIFFICULTIES.filter(setting => setting.tab === UNDERWORLD_TAB_ID));
const extremeWaveStageLevel = waveNumber => Math.max(1, Math.min(5, Math.floor((Math.max(1, Number(waveNumber) || 1) - 1) / 2) + 1));
const godDivinityLevel = waveNumber => extremeWaveStageLevel(waveNumber);
const godDivinityRules = waveNumber => {
  const level = godDivinityLevel(waveNumber);
  return Object.freeze({
    level,
    enemyMultiplier: 1 + level * 0.15,
    gutsCost: level >= 2 ? 1.75 : 1.5,
    distanceEnhancement: level >= 3 ? 0.35 : 0.5,
    positiveModifier: level >= 4 ? 0.35 : 0.5,
    negativeModifier: level >= 4 ? 2.5 : 2.0,
    damageTurnRate: level >= 5 ? 0.015 : 0.0125,
    minimumDamageDealt: level >= 5 ? 0.20 : 0.25,
    safeDistanceCount: level >= 5 ? 0 : 1
  });
};
const ragnarokTwilightLevel = waveNumber => extremeWaveStageLevel(waveNumber);
const ragnarokTwilightRules = waveNumber => {
  const level = ragnarokTwilightLevel(waveNumber);
  return Object.freeze({
    level,
    enemyMultiplier: 1 + level * 0.20,
    gutsCost: level >= 3 ? 2.0 : 1.75,
    distanceEnhancement: level >= 2 ? 0.25 : 0.35,
    positiveModifier: level >= 4 ? 0.25 : 0.35,
    negativeModifier: level >= 4 ? 3.0 : 2.5,
    damageTurnRate: level >= 5 ? 0.0175 : 0.015,
    minimumDamageDealt: level >= 5 ? 0.15 : 0.20,
    safeDistanceCount: 0
  });
};
const helheimUnderworldLevel = waveNumber => extremeWaveStageLevel(waveNumber);
const helheimUnderworldRules = waveNumber => {
  const level = helheimUnderworldLevel(waveNumber);
  const wave = Math.max(1, Math.min(10, Math.floor(Number(waveNumber) || 1)));
  return Object.freeze({
    level,
    enemyMultiplier: 1 + level * 0.30,
    gutsCost: level >= 3 ? 2.25 : 2.0,
    distanceEnhancement: Number((0.10 - (wave - 1) * 0.01).toFixed(2)),
    positiveModifier: level >= 4 ? 0.20 : 0.30,
    negativeModifier: level >= 4 ? 3.5 : 3.0,
    damageTurnRate: level >= 5 ? 0.02 : 0.0175,
    minimumDamageDealt: level >= 5 ? 0.10 : 0.15,
    safeDistanceCount: 0,
    allyMaxHpRate: 1 - level * 0.05
  });
};
const eternalStageRules = waveNumber => {
  const base = helheimUnderworldRules(waveNumber);
  return Object.freeze({
    ...base,
    shellRate: 0.5,
    pierceRate: Number((0.30 + (base.level - 1) * 0.05).toFixed(2))
  });
};
const INFERNO_SHIELD_LAYERS = Object.freeze({
  3: 3,
  5: 3,
  7: 3,
  9: 4,
  10: 5
});
const INFERNO_RUSH_AT_BROKEN = Object.freeze({
  9: Object.freeze({
    4: 2
  }),
  10: Object.freeze({
    4: 2,
    5: 3
  })
});
const INFERNO_BOSS_WAVES = Object.freeze([3, 5, 7, 9, 10]);
const infernoStageRules = waveNumber => {
  const base = eternalStageRules(waveNumber);
  const w = Math.floor(Number(waveNumber) || 0);
  return Object.freeze({
    ...base,
    shieldLayers: INFERNO_SHIELD_LAYERS[w] || 0,
    bossWave: INFERNO_BOSS_WAVES.includes(w),
    layerGrowth: 0.3,
    layerAtkGain: 0.6,
    layerBasePower: ETERNAL_SETTING.power,
    rushAtBroken: INFERNO_RUSH_AT_BROKEN[w] || null
  });
};
const COCYTUS_SHIELD_LAYERS = Object.freeze({
  1: 4,
  2: 4,
  3: 5,
  4: 5,
  5: 5,
  6: 5,
  7: 5,
  8: 5,
  9: 5,
  10: 5
});
const COCYTUS_FIRST_LAYER_RATE = Object.freeze({
  9: 3.8,
  10: 4.4
});
const COCYTUS_RUSH_AT_BROKEN = INFERNO_RUSH_AT_BROKEN;
const cocytusBaseStageRules = waveNumber => {
  const base = eternalStageRules(waveNumber);
  const w = Math.floor(Number(waveNumber) || 0);
  return Object.freeze({
    ...base,
    shieldLayers: COCYTUS_SHIELD_LAYERS[w] || 0,
    bossWave: INFERNO_BOSS_WAVES.includes(w),
    layerGrowth: 0.3,
    layerAtkGain: 0.2,
    layerFirstRate: COCYTUS_FIRST_LAYER_RATE[w] || 3.0,
    layerBodyBossOnly: true,
    rushAtBroken: COCYTUS_RUSH_AT_BROKEN[w] || null
  });
};
const COCYTUS_BOOST_FROM_WAVE = 3;
const COCYTUS_BOOST_FIRST_LAYER_RATE = Object.freeze({
  9: 4.9,
  10: 5.7
});
const cocytusStageRules = waveNumber => {
  const base = cocytusBaseStageRules(waveNumber);
  const w = Math.floor(Number(waveNumber) || 0);
  if (w < COCYTUS_BOOST_FROM_WAVE) return base;
  return Object.freeze({
    ...base,
    layerAtkGain: 0.25,
    layerFirstRate: COCYTUS_BOOST_FIRST_LAYER_RATE[w] || 3.9
  });
};
const EREBUS_SHIELD_LAYERS = COCYTUS_SHIELD_LAYERS;
const EREBUS_FIRST_LAYER_RATE = Object.freeze({
  9: 2.6,
  10: 3.0
});
const erebusStageRules = waveNumber => {
  const base = eternalStageRules(waveNumber);
  const w = Math.floor(Number(waveNumber) || 0);
  const boss = INFERNO_BOSS_WAVES.includes(w);
  return Object.freeze({
    ...base,
    shieldLayers: EREBUS_SHIELD_LAYERS[w] || 0,
    bossWave: boss,
    layerGrowth: 0.3,
    layerAtkGain: boss ? 0.3 : 0.2,
    layerFirstRate: EREBUS_FIRST_LAYER_RATE[w] || 1.8,
    layerBodyBossOnly: true,
    rushAtBroken: COCYTUS_RUSH_AT_BROKEN[w] || null
  });
};
const ACHERON_SHIELD_LAYERS = Object.freeze({
  ...COCYTUS_SHIELD_LAYERS,
  1: 2,
  2: 2
});
const acheronStageRules = waveNumber => {
  const w = Math.floor(Number(waveNumber) || 0);
  return Object.freeze({
    ...cocytusBaseStageRules(waveNumber),
    shieldLayers: ACHERON_SHIELD_LAYERS[w] || 0
  });
};
const EXTREME_WAVE_STAGES = Object.freeze({
  GOD: Object.freeze({
    label: '神威',
    rules: godDivinityRules
  }),
  RAGNAROK: Object.freeze({
    label: '黄昏',
    rules: ragnarokTwilightRules
  }),
  HELHEIM: Object.freeze({
    label: '冥府',
    rules: helheimUnderworldRules
  }),
  ETERNAL: Object.freeze({
    label: '冥府',
    rules: eternalStageRules
  }),
  INFERNO: Object.freeze({
    label: '冥府',
    rules: infernoStageRules
  }),
  EREBUS: Object.freeze({
    label: '冥府',
    rules: erebusStageRules
  }),
  ACHERON: Object.freeze({
    label: '冥府',
    rules: acheronStageRules
  }),
  COCYTUS: Object.freeze({
    label: '冥府',
    rules: cocytusStageRules
  })
});
const extremeWaveStage = difficultyId => EXTREME_WAVE_STAGES[difficultyId] || null;
const extremeWaveStageRules = (difficultyId, waveNumber = 1) => extremeWaveStage(difficultyId)?.rules(waveNumber) || null;
const extremeWaveStageLabel = difficultyId => extremeWaveStage(difficultyId)?.label || '';
const extremeWaveEnemyMultiplier = (difficultyId, waveNumber = 1) => extremeWaveStageRules(difficultyId, waveNumber)?.enemyMultiplier ?? 1;
const extremeRuleSetting = difficultyId => ALL_EXTREME_DIFFICULTIES.find(setting => setting.id === difficultyId) || null;
const isExtremeDifficultyId = difficultyId => !!difficultyId && !DIFFICULTY_SETTINGS[difficultyId];
const splitDifficultyEntries = entries => {
  const list = Array.isArray(entries) ? entries : [];
  return {
    normal: list.filter(([id]) => !isExtremeDifficultyId(id)),
    extreme: list.filter(([id]) => isExtremeDifficultyId(id))
  };
};
const DIFFICULTY_TAB_NORMAL = 'normal';
const DIFFICULTY_TAB_EXTREME = 'extreme';
const difficultyTabOf = difficultyId => isExtremeDifficultyId(difficultyId) ? DIFFICULTY_TAB_EXTREME : DIFFICULTY_TAB_NORMAL;
const QUICK_ULTIMATE_SETTING = Object.freeze({
  label: 'ULTIMATE',
  power: ULTIMATE_SETTING.power,
  xp: 35,
  gold: 12,
  psyche: 60,
  bg: '#3f0d5e',
  text: '#f5d0fe'
});
const QUICK_EXTREME_SETTINGS = Object.freeze({
  EXTREME: {
    label: 'EXTREME',
    power: EXTREME_SETTING.power,
    xp: 20,
    gold: 4.5,
    psyche: 30,
    bg: '#a21caf',
    text: '#f0abfc'
  },
  NIGHTMARE: {
    label: 'NIGHTMARE',
    power: NIGHTMARE_SETTING.power,
    xp: 25,
    gold: 6,
    psyche: 40,
    bg: '#6b21a8',
    text: '#e9d5ff'
  },
  CHAOS: {
    label: 'CHAOS',
    power: CHAOS_SETTING.power,
    xp: 30,
    gold: 9,
    psyche: 50,
    bg: '#581c87',
    text: '#f5d0fe'
  },
  ULTIMATE: QUICK_ULTIMATE_SETTING,
  INFINITY: {
    label: 'INFINITY',
    power: INFINITY_SETTING.power,
    xp: 40,
    gold: 18,
    psyche: 80,
    bg: '#1d4ed8',
    text: '#93c5fd'
  },
  GOD: {
    label: 'GOD',
    power: GOD_SETTING.power,
    xp: 45,
    gold: 24,
    psyche: 100,
    bg: '#a16207',
    text: '#fde68a'
  }
});
const QUICK_DIFFICULTY_SETTINGS = Object.freeze({
  ...DIFFICULTY_SETTINGS,
  ...QUICK_EXTREME_SETTINGS
});
const quickDifficultySetting = difficultyId => difficultyId === ULTIMATE_SETTING.id ? QUICK_ULTIMATE_SETTING : QUICK_DIFFICULTY_SETTINGS[difficultyId];
const extremeDifficultySetting = difficultyId => extremeRuleSetting(difficultyId);
const extremeSpecialRule = (difficultyId, rule) => extremeDifficultySetting(difficultyId)?.specialRules?.[rule] ?? 1;
const effectiveExtremeSpecialRule = (difficultyId, rule, waveNumber = 1) => {
  const staged = extremeWaveStageRules(difficultyId, waveNumber);
  if (staged && Object.prototype.hasOwnProperty.call(staged, rule)) return staged[rule];
  return extremeSpecialRule(difficultyId, rule);
};
const hasExtremeSpecialRules = difficultyId => {
  const rules = extremeDifficultySetting(difficultyId)?.specialRules;
  return !!rules && Object.keys(rules).length > 0;
};
const extremeRuleNumber = (difficultyId, rule) => {
  const value = extremeDifficultySetting(difficultyId)?.specialRules?.[rule];
  return Number.isFinite(value) ? value : null;
};
const extremeDistanceBreakRule = difficultyId => {
  const rule = extremeDifficultySetting(difficultyId)?.specialRules?.distanceBreak;
  return rule && Number.isFinite(rule.interval) && rule.interval > 0 ? rule : null;
};
const effectiveExtremeDistanceBreakRule = (difficultyId, waveNumber = 1) => {
  const rule = extremeDistanceBreakRule(difficultyId);
  const staged = extremeWaveStageRules(difficultyId, waveNumber);
  return rule && staged && Number.isFinite(staged.safeDistanceCount) ? {
    ...rule,
    safeDistanceCount: staged.safeDistanceCount
  } : rule;
};
const extremeAllyMaxHpRate = (difficultyId, waveNumber = 1) => {
  const rate = Number(extremeWaveStageRules(difficultyId, waveNumber)?.allyMaxHpRate);
  return Number.isFinite(rate) && rate > 0 ? Math.min(1, rate) : 1;
};
const extremeEnemyShellRate = (difficultyId, waveNumber = 1) => {
  const rate = Number(extremeWaveStageRules(difficultyId, waveNumber)?.shellRate);
  return Number.isFinite(rate) && rate > 0 ? Math.min(1, rate) : 0;
};
const extremeEnemyShellAmount = (maxHp, difficultyId, waveNumber = 1) => {
  const hp = Number(maxHp);
  return Number.isFinite(hp) && hp > 0 ? Math.floor(hp * extremeEnemyShellRate(difficultyId, waveNumber)) : 0;
};
const splitShellDamage = (shell, damage) => {
  const s = Math.max(0, Number(shell) || 0),
    d = Math.max(0, Number(damage) || 0);
  const absorbed = Math.min(s, d);
  return {
    absorbed,
    through: d - absorbed,
    shellLeft: s - absorbed
  };
};
const enemyAfterHit = (enemy, damage) => {
  if (!enemy) return enemy;
  const shell = Number(enemy.shell) || 0;
  const layered = (Number(enemy.shellLayerTotal) || 0) > 0;
  if (!layered) {
    if (!(shell > 0)) return {
      ...enemy,
      hp: Math.max(0, enemy.hp - damage)
    };
    const sp = splitShellDamage(shell, damage);
    return {
      ...enemy,
      shell: sp.shellLeft,
      hp: Math.max(0, enemy.hp - sp.through)
    };
  }
  const queue = Array.isArray(enemy.shellLayers) ? [...enemy.shellLayers] : [];
  let now = shell,
    max = Number(enemy.maxShell) || shell,
    left = Math.max(0, Number(damage) || 0);
  const startBroken = Math.max(0, Math.floor(Number(enemy.shellBroken) || 0));
  let broken = startBroken;
  while (left > 0 && now > 0) {
    const a = Math.min(now, left);
    now -= a;
    left -= a;
    if (now <= 0) {
      broken++;
      if (queue.length) {
        now = Math.max(0, Number(queue.shift()) || 0);
        max = now;
      } else {
        now = 0;
        max = 0;
      }
    }
  }
  const next = {
    ...enemy,
    shell: now,
    maxShell: max,
    shellLayers: queue,
    shellBroken: broken,
    hp: Math.max(0, enemy.hp - left)
  };
  if (broken !== startBroken) {
    next.shellBreakSeq = Math.max(0, Math.floor(Number(enemy.shellBreakSeq) || 0)) + (broken - startBroken);
    const atkBase = Number(enemy.layerAtkBase);
    if (Number.isFinite(atkBase)) {
      const atk = Math.floor(atkBase * (1 + (Number(enemy.layerAtkGain) || 0) * broken));
      next.atk = atk;
      next.atkBeforeRoar = atk;
    }
  }
  return next;
};
const enemyShellPool = enemy => {
  if (!enemy) return 0;
  const rest = Array.isArray(enemy.shellLayers) ? enemy.shellLayers.reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0) : 0;
  return Math.max(0, Number(enemy.shell) || 0) + rest;
};
const extremeShieldLayerPlan = (difficultyId, waveNumber, maxHp, power) => {
  const rules = extremeWaveStageRules(difficultyId, waveNumber);
  const count = Math.floor(Number(rules?.shieldLayers) || 0);
  const hp = Number(maxHp),
    p = Number(power);
  if (!(count > 0) || !(hp > 0) || !(p > 0)) return null;
  const growth = Math.max(0, Number(rules.layerGrowth) || 0);
  const firstRate = Number(rules.layerFirstRate);
  const first = Number.isFinite(firstRate) && firstRate > 0 ? hp * firstRate : hp * Math.max(0, Number(rules.layerBasePower) || p) / p;
  const layers = Array.from({
    length: count
  }, (_, k) => Math.max(1, Math.floor(first * (1 + growth * k))));
  const boss = rules.bossWave === true;
  const bodyRate = rules.layerBodyBossOnly && !boss ? 1 : 1 + growth * count;
  return {
    layers,
    bodyRate,
    atkGain: Math.max(0, Number(rules.layerAtkGain) || 0),
    boss
  };
};
const extremeLayerRushHits = (difficultyId, waveNumber, broken) => {
  const table = extremeWaveStageRules(difficultyId, waveNumber)?.rushAtBroken;
  if (!table) return 1;
  const b = Math.max(0, Math.floor(Number(broken) || 0));
  let hits = 1;
  for (const [at, n] of Object.entries(table)) if (b >= Number(at)) hits = Math.max(hits, Math.floor(Number(n) || 1));
  return hits;
};
const enemyShellView = enemy => {
  const total = Math.max(0, Math.floor(Number(enemy?.shellLayerTotal) || 0));
  if (!enemy || !(total > 0)) return {
    total: 0,
    broken: 0,
    left: 0,
    current: Math.max(0, Number(enemy?.shell) || 0),
    currentMax: Math.max(0, Number(enemy?.maxShell) || 0),
    layers: [],
    breakSeq: 0,
    boss: false
  };
  const broken = Math.min(total, Math.max(0, Math.floor(Number(enemy.shellBroken) || 0)));
  const maxes = Array.isArray(enemy.shellLayerMaxes) ? enemy.shellLayerMaxes : [];
  const current = Math.max(0, Number(enemy.shell) || 0);
  const layers = Array.from({
    length: total
  }, (_, k) => ({
    max: Math.max(0, Number(maxes[k]) || 0),
    now: k < broken ? 0 : k === broken ? current : Math.max(0, Number(maxes[k]) || 0)
  }));
  return {
    total,
    broken,
    left: total - broken,
    current,
    currentMax: Math.max(0, Number(enemy.maxShell) || 0),
    layers,
    breakSeq: Math.max(0, Math.floor(Number(enemy.shellBreakSeq) || 0)),
    boss: enemy.shellBoss === true
  };
};
const markShellAbsorbedHits = (hits, startShell) => {
  let left = Math.max(0, Number(startShell) || 0),
    total = 0;
  for (const h of Array.isArray(hits) ? hits : []) {
    const sp = splitShellDamage(left, h?.dmg);
    if (h) h.shellAbsorbed = sp.absorbed;
    left = sp.shellLeft;
    total += sp.absorbed;
  }
  return total;
};
const extremeEnemyPierceRate = (difficultyId, waveNumber = 1) => {
  const rate = Number(extremeWaveStageRules(difficultyId, waveNumber)?.pierceRate);
  return Number.isFinite(rate) && rate > 0 ? Math.min(1, rate) : 0;
};
const applyEnemyPierce = (defended, raw, pierceRate) => pierceRate > 0 ? defended * (1 - pierceRate) + Math.max(defended, raw) * pierceRate : defended;
const applyAllyMaxHpRate = (maxHp, rate) => rate < 1 ? Math.max(1, Math.floor(maxHp * rate)) : maxHp;
const extremeEnemyStatAdjust = (difficultyId, enemyKey = null) => {
  const rule = extremeDifficultySetting(difficultyId)?.specialRules?.enemyAdjust;
  const num = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 1;
  if (!rule) return {
    lifeRate: 1,
    atkRate: 1
  };
  const own = enemyKey && rule.byEnemy ? rule.byEnemy[enemyKey] : null;
  return {
    lifeRate: num(rule.lifeRate) * num(own?.lifeRate),
    atkRate: num(rule.atkRate) * num(own?.atkRate)
  };
};
const extremeRevivalRule = difficultyId => {
  const rule = extremeDifficultySetting(difficultyId)?.specialRules?.revival;
  return rule && rule.waves && typeof rule.waves === 'object' ? rule : null;
};
const extremeRevivalCount = (difficultyId, waveNumber) => {
  const count = Math.floor(Number(extremeRevivalRule(difficultyId)?.waves?.[Math.floor(Number(waveNumber) || 0)]));
  return Number.isFinite(count) && count > 0 ? count : 0;
};
const extremeRevivedEnemyStats = (enemy, difficultyId, waveNumber, usedCount = 0) => {
  const rule = extremeRevivalRule(difficultyId);
  const used = Math.max(0, Math.floor(Number(usedCount) || 0));
  if (!enemy || !rule || used >= extremeRevivalCount(difficultyId, waveNumber)) return null;
  const maxHp = Math.max(1, Math.floor(Number(enemy.maxHp) || 0));
  const rawHpRate = Number(rule.hpRate);
  const hpRate = Number.isFinite(rawHpRate) ? Math.max(0, Math.min(1, rawHpRate)) : 0.5;
  const rawBoost = Number(rule.atkBoostPerRevival);
  const boost = Number.isFinite(rawBoost) ? Math.max(0, rawBoost) : 0;
  const rawMaxRate = Number(rule.maxHpRatePerRevival);
  const newMaxHp = Number.isFinite(rawMaxRate) && rawMaxRate > 0 ? Math.max(1, Math.floor(maxHp * rawMaxRate)) : maxHp;
  const layerAtkBase = Number(enemy.layerAtkBase),
    layerAtkGain = Number(enemy.layerAtkGain);
  const atk = rule.atkStepsWithLayers && Number.isFinite(layerAtkBase) && Number.isFinite(layerAtkGain) ? Math.floor(layerAtkBase * (1 + layerAtkGain * (Math.max(0, Math.floor(Number(enemy.shellBroken) || 0)) + used + 1))) : Math.floor(Math.max(0, Number(enemy.atk) || 0) * (1 + boost));
  const reveal = rule.reveal?.[Math.floor(Number(waveNumber) || 0)]?.[used] || null;
  return {
    hp: Math.max(1, Math.floor(newMaxHp * hpRate)),
    atk,
    ...(newMaxHp !== maxHp ? {
      maxHp: newMaxHp
    } : {}),
    ...(reveal ? {
      reveal
    } : {}),
    revivalNumber: used + 1,
    remaining: extremeRevivalCount(difficultyId, waveNumber) - (used + 1)
  };
};
const specialRuleDifficultyForRun = (runMode, difficultyId, extremeRun = false, extremeDifficultyId = null) => {
  const candidate = extremeRun ? extremeDifficultyId : isQuickMode(runMode) ? difficultyId : null;
  return hasExtremeSpecialRules(candidate) ? candidate : null;
};
const quickGrowthRateForRun = (runMode, difficultyId, waveTurnCount) => {
  const specialDifficulty = specialRuleDifficultyForRun(runMode, difficultyId);
  const penaltyRate = extremeRuleNumber(specialDifficulty, 'awakeningPenaltyRate');
  if (penaltyRate == null) return QUICK_GROWTH_MULT - 1;
  return Math.max(0, QUICK_GROWTH_MULT - 1 - Math.max(0, Number(waveTurnCount) || 0) * penaltyRate);
};
const specialRulePercent = value => `${Math.round((Number(value) || 0) * 100)}%`;
const compactPercent = value => `${Number(((Number(value) || 0) * 100).toFixed(1))}%`;
const precisePercent = value => `${Number(((Number(value) || 0) * 100).toFixed(2))}%`;
const extremeSpecialRuleLines = difficultyId => {
  if (difficultyId === NIGHTMARE_SETTING.id) return [['強化', specialRulePercent(extremeSpecialRule(difficultyId, 'waveEnhancement'))], ['＋補正', specialRulePercent(extremeSpecialRule(difficultyId, 'positiveModifier'))], ['－補正', specialRulePercent(extremeSpecialRule(difficultyId, 'negativeModifier'))]];
  if (difficultyId === CHAOS_SETTING.id) return [['与ダメ', specialRulePercent(extremeSpecialRule(difficultyId, 'damageDealt'))], ['消費ガッツ', specialRulePercent(extremeSpecialRule(difficultyId, 'gutsCost'))], ['加入B', specialRulePercent(extremeSpecialRule(difficultyId, 'allyJoinBonus'))]];
  const rules = extremeDifficultySetting(difficultyId)?.specialRules || {};
  const lines = [];
  if (rules.assistCardEffect != null) lines.push(['アシストカード効果', specialRulePercent(rules.assistCardEffect)]);
  if (rules.waveEnhancement != null) lines.push(['WAVE後強化', specialRulePercent(rules.waveEnhancement)]);
  if (rules.positiveModifier != null || rules.negativeModifier != null) {
    const signed = `＋${specialRulePercent(rules.positiveModifier ?? 1)} / −${specialRulePercent(rules.negativeModifier ?? 1)}`;
    lines.push(['自動回復補正', signed], ['間合い適性補正', signed]);
  }
  if (rules.damageDealt != null) lines.push(['与ダメージ', specialRulePercent(rules.damageDealt)]);
  if (rules.allyJoinBonus != null) lines.push(['供モン加入ボーナス', specialRulePercent(rules.allyJoinBonus)]);
  if (rules.gutsCost != null) lines.push(['消費ガッツ', specialRulePercent(rules.gutsCost)]);
  const known = new Set(['assistCardEffect', 'waveEnhancement', 'positiveModifier', 'negativeModifier', 'damageDealt', 'allyJoinBonus', 'gutsCost']);
  Object.entries(rules).filter(([rule, value]) => !known.has(rule) && Number.isFinite(value)).forEach(([rule, value]) => lines.push([rule, specialRulePercent(value)]));
  return lines;
};
const turnPointText = rate => {
  const point = Number(((Number(rate) || 0) * 100).toFixed(2));
  return `${Number.isInteger(point) ? point.toFixed(1) : point}pt`;
};
const extremeRuleDetailGroups = (difficultyId, quick = false) => {
  const rules = extremeDifficultySetting(difficultyId)?.specialRules || {};
  const groups = [];
  const push = (title, lines) => {
    const kept = lines.filter(Boolean);
    if (kept.length) groups.push({
      title,
      lines: kept
    });
  };
  if (difficultyId === GOD_SETTING.id) push('神威', [['進行', '2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'], ['敵ライフ/攻撃力', '神威Lvごと +15% / +30% / +45% / +60% / +75%'], ['Lv5', '与ダメ低下 -1.5pt/T・最低20%、次のBREAKから安全距離なし']]);
  if (difficultyId === RAGNAROK_SETTING.id) push('黄昏', [['進行', '2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'], ['敵ライフ/攻撃力', '黄昏Lvごと +20% / +40% / +60% / +80% / +100%'], ['Lv2', '距離強化 35%→25%'], ['Lv3', '消費ガッツ 175%→200%'], ['Lv4', '＋補正 35%→25%・−補正 250%→300%'], ['Lv5', '与ダメ低下 -1.75pt/T・最低15%']]);
  if (difficultyId === HELHEIM_SETTING.id || difficultyId === ETERNAL_SETTING.id || difficultyId === INFERNO_SETTING.id || difficultyId === EREBUS_SETTING.id || difficultyId === ACHERON_SETTING.id || difficultyId === COCYTUS_SETTING.id) {
    const adjust = rules.enemyAdjust || {};
    const durahan = adjust.byEnemy?.Durahan;
    push('冥府', [['進行', '2WAVEごとにLv上昇（WAVE1-2でLv1 ～ WAVE9-10でLv5）'], ['敵ライフ/攻撃力', '冥府Lvごと +30% / +60% / +90% / +120% / +150%'], ['味方の最大ライフ', '冥府Lvごと -5%（Lv5で-25%）'], ['Lv3', '消費ガッツ 200%→225%'], ['Lv4', '＋補正 30%→20%・−補正 300%→350%'], ['Lv5', '与ダメ低下 -2.0pt/T・最低10%']]);
    push('敵の強さ', [adjust.lifeRate > 1 && ['敵ライフ', `全ての敵が${adjust.lifeRate}倍`], durahan && ['デュラハン', `ライフ・攻撃力が さらに${durahan.lifeRate}倍`]]);
    push('距離強化', [['WAVEごとに薄れる', 'WAVE1で10%、1WAVEごとに1%ずつ下がり、WAVE10で1%']]);
    if (difficultyId === INFERNO_SETTING.id) push('ボスの層のシールド', [['起き上がり', 'ボスは起き上がらない'], ['層の数', 'W3・W5・W7のボス 3枚 / W9 デュラハン 4枚 / W10 ムー 5枚'], ['シールドの量', '1枚目はエターナルのそのボスのライフと同じ。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率'], ['割れるたび', 'ボスの攻撃力 +60%(最後の1枚も)'], ['連撃', 'デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)']]);
    if (difficultyId === EREBUS_SETTING.id) push('層のシールド', [['蘇り', 'ムーだけ1回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る。シールドは張り直さない'], ['層の数', 'W1・W2の敵 4枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'], ['WAVEの初めのシールド', 'エターナルの50%のシールドは、層のシールドに置き換わる'], ['シールドの量', '1枚目はその敵の最大ライフの1.8倍(デュラハン2.6倍・ムー3倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフは元のまま)'], ['割れるたび', 'ふつうの敵の攻撃力 +20%・ボスの攻撃力 +30%(最後の1枚も。ムーは蘇るときにも+30%)'], ['連撃', 'デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)']]);
    if (difficultyId === ACHERON_SETTING.id) push('層のシールド', [['蘇り', 'デュラハンは1回・ムーは2回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る(ムーの2回目は2.25倍)。シールドは張り直さない'], ['層の数', 'W1・W2の敵 2枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'], ['WAVEの初めのシールド', 'エターナルの50%のシールドは、層のシールドに置き換わる'], ['シールドの量', '1枚目はその敵の最大ライフの3倍(デュラハン3.8倍・ムー4.4倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフはそのまま)'], ['割れるたび', '敵の攻撃力 +20%(最後の1枚も。蘇るたびにも+20%)'], ['連撃', 'デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)']]);
    if (difficultyId === COCYTUS_SETTING.id) push('層のシールド', [['蘇り', 'デュラハンは1回・ムーは2回、本体を倒すとライフ全回復・最大ライフ1.5倍で蘇る(ムーの2回目は2.25倍)。シールドは張り直さない'], ['層の数', 'W1・W2の敵 4枚 / W3〜W8の敵(ボスも) 5枚 / W9 デュラハン 5枚 / W10 ムー 5枚'], ['WAVEの初めのシールド', 'エターナルの50%のシールドは、層のシールドに置き換わる'], ['シールドの量', '1枚目はその敵の最大ライフの3倍。WAVE3からは3.9倍(デュラハン4.9倍・ムー5.7倍)。割れるたびに次の1枚が30%ずつ大きくなる。割りきったあとのボスのライフにも同じ倍率(ふつうの敵のライフはそのまま)'], ['割れるたび', '敵の攻撃力 +20%。WAVE3からは +25%(最後の1枚も。蘇るたびにも同じだけ)'], ['連撃', 'デュラハンは4枚目が割れたら必殺技が2連撃、ムーは4枚目で2連撃・5枚目で3連撃(合計の威力は同じ。ガードは1枚で1発ずつ止まり、2枚以上で全部止まる)']]);
    if (difficultyId === ETERNAL_SETTING.id || difficultyId === INFERNO_SETTING.id || difficultyId === EREBUS_SETTING.id || difficultyId === ACHERON_SETTING.id || difficultyId === COCYTUS_SETTING.id) push('シールドと貫き', [['シールド', 'WAVEの始めに、敵が最大ライフ50%ぶんのシールドをまとう。シールドを割るまで敵のライフは減らない'], ['シールドと距離強化', 'シールドに当てたダメージは、距離強化(間合いのボーナス)に数えない'], ['貫き', '敵の攻撃の一部が丈夫さを無視する（冥府Lvごと 30% / 35% / 40% / 45% / 50%）']]);
  }
  push('カード', [rules.assistCardEffect != null && ['アシストカード効果', specialRulePercent(rules.assistCardEffect)]]);
  push('補正', [rules.waveEnhancement != null && ['WAVE後強化', specialRulePercent(rules.waveEnhancement)], rules.positiveModifier != null && ['＋補正', specialRulePercent(rules.positiveModifier)], rules.negativeModifier != null && ['－補正', specialRulePercent(rules.negativeModifier)], rules.distanceEnhancement != null && ['距離強化', specialRulePercent(rules.distanceEnhancement)]]);
  push('ダメージ・ガッツ', [rules.damageDealt != null && ['与ダメージ', specialRulePercent(rules.damageDealt)], rules.allyJoinBonus != null && ['供モン加入ボーナス', specialRulePercent(rules.allyJoinBonus)], rules.gutsCost != null && ['消費ガッツ', specialRulePercent(rules.gutsCost)]]);
  push('累計ターン', [rules.enemyTurnRate != null && ['敵ライフ/攻撃力', `累計1ターンごと+${precisePercent(rules.enemyTurnRate)}`], rules.allyJoinPenaltyRate != null && ['加入B倍率', `累計1ターンごと-${turnPointText(rules.allyJoinPenaltyRate)}${rules.minimumAllyJoinBonus != null ? `（最低${specialRulePercent(rules.minimumAllyJoinBonus)}）` : ''}`], rules.damageTurnRate != null && ['与ダメ倍率', `経過1ターンごと-${turnPointText(rules.damageTurnRate)}（${specialRulePercent(rules.minimumDamageDealt ?? 0)}で停止）`]]);
  push('WAVEターン', [quick ? rules.awakeningPenaltyRate != null && ['自動成長', `WAVE内1ターンごと-${turnPointText(rules.awakeningPenaltyRate)}`] : rules.awakeningZeroTurns > 0 && ['トレーニング', `強化量が WAVE内1ターンごと-${precisePercent(1 / rules.awakeningZeroTurns)}（${rules.awakeningZeroTurns}ターンで0%）`], (quick ? rules.awakeningPenaltyRate != null : rules.awakeningZeroTurns > 0) && Array.isArray(rules.awakeningPenaltyExcludes) && rules.awakeningPenaltyExcludes.includes('distance') && ['対象外', '距離強化は下がらない']]);
  const breakRule = extremeDistanceBreakRule(difficultyId);
  if (breakRule) push('DISTANCE BREAK', [['進行', `累計${breakRule.interval}ターンごとに1距離の弱体Lv上昇`], ['弱体倍率', `Lv1 ${specialRulePercent(breakRule.damageDealtPerLevel)} / Lv2 ${specialRulePercent(breakRule.damageDealtPerLevel ** 2)} / Lv3 ${compactPercent(breakRule.damageDealtPerLevel ** 3)}（以降も半減）`], ['安全距離', breakRule.safeDistanceCount > 0 ? `${breakRule.safeDistanceCount}距離は最後まで弱体化しない` : 'なし（4距離全て弱体化する）']]);
  const revivalRule = extremeRevivalRule(difficultyId);
  if (revivalRule && !(Number(revivalRule.maxHpRatePerRevival) > 0)) push('不死（死者の再起）', [['対象', Object.entries(revivalRule.waves).map(([waveNumber, count]) => `WAVE${waveNumber}（${count}回）`).join(' / ')], ['復活時', `ライフ${specialRulePercent(revivalRule.hpRate)}で起き上がる（最大ライフは変わらない）`], ['起き上がるたび', `敵の攻撃力 +${specialRulePercent(revivalRule.atkBoostPerRevival)}`]]);
  if (isUnderworldDifficultyId(difficultyId)) {
    const first = groups.findIndex(g => g.title === 'ボスの層のシールド' || g.title === '層のシールド');
    if (first > 0) groups.unshift(...groups.splice(first, 1));
  }
  return groups;
};
const extremeRuleSummaryText = difficultyId => extremeRuleDetailGroups(difficultyId).length >= 4 ? '複合特殊ルールあり' : '特殊ルールあり';
const applyNightmareSignedModifier = (value, specialDifficulty = null, waveNumber = 1) => value * (specialDifficulty ? effectiveExtremeSpecialRule(specialDifficulty, value >= 0 ? 'positiveModifier' : 'negativeModifier', waveNumber) : 1);
const applyNightmareWaveEnhancement = (value, specialDifficulty = null) => value * (specialDifficulty ? extremeSpecialRule(specialDifficulty, 'waveEnhancement') : 1);
const applyNightmareStatGain = (before, normalAfter, specialDifficulty = null) => before + Math.floor(applyNightmareWaveEnhancement(normalAfter - before, specialDifficulty));
const DIST_BONUS_PER_DAMAGE = 0.001 / 100;
const applyDistanceEnhancement = (value, specialDifficulty = null, waveNumber = 1) => {
  const distanceRate = extremeWaveStage(specialDifficulty) ? effectiveExtremeSpecialRule(specialDifficulty, 'distanceEnhancement', waveNumber) : extremeRuleNumber(specialDifficulty, 'distanceEnhancement');
  return distanceRate != null ? value * distanceRate : applyNightmareWaveEnhancement(value, specialDifficulty);
};
const ultimateEnemyTurnMultiplier = (turns, specialDifficulty = ULTIMATE_SETTING.id) => {
  const rate = extremeRuleNumber(specialDifficulty, 'enemyTurnRate');
  return rate == null ? 1 : 1 + Math.max(0, Number(turns) || 0) * rate;
};
const pendingUltimateDistanceBreak = (totalTurns, breakLevels, waveNumber, specialDifficulty = null) => {
  const breakRule = extremeDistanceBreakRule(specialDifficulty);
  if (!breakRule || Number(waveNumber) >= 10) return null;
  const appliedCount = Array.isArray(breakLevels) ? breakLevels.reduce((sum, level) => sum + (Number(level) || 0), 0) : 0;
  const threshold = (appliedCount + 1) * breakRule.interval;
  return (Number(totalTurns) || 0) >= threshold ? threshold : null;
};
const drawUltimateDistanceBreak = (breakLevels, random = Math.random, safeDistanceCount = 1) => {
  const levels = RANGE_LABELS.map((_, index) => Math.max(0, Number(breakLevels?.[index]) || 0));
  const activeCount = levels.filter(level => level > 0).length;
  const minimumActiveLevel = activeCount ? Math.min(...levels.filter(level => level > 0)) : 0;
  const maxActive = Math.max(0, RANGE_LABELS.length - Math.max(0, Number(safeDistanceCount) || 0));
  const candidates = RANGE_LABELS.map((_, index) => index).filter(index => activeCount < maxActive ? levels[index] === 0 : levels[index] === minimumActiveLevel);
  if (!candidates.length) return null;
  const roll = Math.max(0, Math.min(0.999999999999, Number(random()) || 0));
  return candidates[Math.floor(roll * candidates.length)];
};
const applyUltimateDistanceBreak = (damage, slotIndex, breakLevels, specialDifficulty = null, cardType = null) => {
  const breakRule = extremeDistanceBreakRule(specialDifficulty);
  const isMonsterAttack = ['atk', 'range_atk', 'unique'].includes(cardType);
  const level = Math.max(0, Number(breakLevels?.[slotIndex]) || 0);
  return breakRule && isMonsterAttack && level > 0 ? Math.floor((Number(damage) || 0) * breakRule.damageDealtPerLevel ** level) : damage;
};
const ultimateDamageTurnMultiplier = (turns, specialDifficulty = null) => {
  const rate = extremeRuleNumber(specialDifficulty, 'damageTurnRate');
  if (rate == null) return 1;
  return Math.max(extremeRuleNumber(specialDifficulty, 'minimumDamageDealt') ?? 0, 1 - Math.max(0, Number(turns) || 0) * rate);
};
const extremeStagedDamageTurnMultiplier = (turns, difficultyId, waveNumber) => {
  const staged = extremeWaveStageRules(difficultyId, waveNumber);
  if (!staged) return 1;
  return Math.max(staged.minimumDamageDealt, 1 - Math.max(0, Number(turns) || 0) * staged.damageTurnRate);
};
const godDamageTurnMultiplier = (turns, waveNumber) => extremeStagedDamageTurnMultiplier(turns, GOD_SETTING.id, waveNumber);
const extremeDamageTurnMultiplier = (turns, specialDifficulty = null, waveNumber = 1) => extremeWaveStage(specialDifficulty) ? extremeStagedDamageTurnMultiplier(turns, specialDifficulty, waveNumber) : ultimateDamageTurnMultiplier(turns, specialDifficulty);
const extremeSpecialDamageMultiplier = (turns, slotIndex, breakLevels, specialDifficulty = null, waveNumber = 1, cardType = null) => {
  const turnMultiplier = extremeDamageTurnMultiplier(turns, specialDifficulty, waveNumber);
  const breakRule = effectiveExtremeDistanceBreakRule(specialDifficulty, waveNumber);
  const level = Math.max(0, Number(breakLevels?.[slotIndex]) || 0);
  const isMonsterAttack = ['atk', 'range_atk', 'unique'].includes(cardType);
  const breakMultiplier = breakRule && isMonsterAttack && level > 0 ? breakRule.damageDealtPerLevel ** level : 1;
  return turnMultiplier * breakMultiplier;
};
const applyExtremeStagedDamage = (damage, turns, slotIndex, breakLevels, difficultyId, waveNumber, cardType = null) => Math.floor((Number(damage) || 0) * extremeSpecialDamageMultiplier(turns, slotIndex, breakLevels, difficultyId, waveNumber, cardType));
const applyGodSpecialDamage = (damage, turns, slotIndex, breakLevels, waveNumber, cardType = null) => applyExtremeStagedDamage(damage, turns, slotIndex, breakLevels, GOD_SETTING.id, waveNumber, cardType);
const ultimateAllyJoinMultiplier = (turns, specialDifficulty = ULTIMATE_SETTING.id) => {
  const rate = extremeRuleNumber(specialDifficulty, 'allyJoinPenaltyRate');
  if (rate == null) return 1;
  return Math.max(extremeRuleNumber(specialDifficulty, 'minimumAllyJoinBonus') ?? 0, 1 - Math.max(0, Number(turns) || 0) * rate);
};
const trainingGainRate = (turns, specialDifficulty = null) => {
  const zeroTurns = extremeRuleNumber(specialDifficulty, 'awakeningZeroTurns');
  if (zeroTurns == null || zeroTurns <= 0) return 1;
  return Math.max(0, 1 - Math.max(0, Number(turns) || 0) / zeroTurns);
};
const TRAINING_PICK_COUNT = 2;
const TRAINING_OPTIONS = Object.freeze([Object.freeze({
  id: 'hp',
  name: '走り込み',
  stat: 'hp',
  flat: 0,
  rate: 0.20,
  statLabel: 'ライフ',
  effect: 'ライフ +20%'
}), Object.freeze({
  id: 'atk',
  name: 'ドミノ倒し',
  stat: 'atk',
  flat: 0,
  rate: 0.05,
  statLabel: 'ちから',
  effect: 'ちから +5%'
}), Object.freeze({
  id: 'def',
  name: '丸太うけ',
  stat: 'def',
  flat: 0,
  rate: 0.20,
  statLabel: '丈夫さ',
  effect: '丈夫さ +20%'
}), Object.freeze({
  id: 'guts',
  name: '猛勉強',
  stat: 'guts',
  flat: 5,
  rate: 0.05,
  statLabel: 'ガッツ',
  effect: 'ガッツ +5 ＆ +5%'
})]);
const TACTICS_PRO_TRAINING_OPTIONS = Object.freeze(TRAINING_OPTIONS.map(option => option.id === 'atk' ? Object.freeze({
  ...option,
  flat: 5,
  effect: 'ちから +5 ＆ +5%'
}) : option));
const trainingOptionsFor = (mode = null) => mode === BATTLE_MODE_TACTICS_PRO ? TACTICS_PRO_TRAINING_OPTIONS : TRAINING_OPTIONS;
const POST_WAVE_JOIN_WAVES = Object.freeze([2, 4, 6]);
const POST_WAVE_TEACHING_WAVES = Object.freeze([1, 3, 5, 7, 9]);
const postWavePhasePlan = ({
  wave,
  quick = false,
  joinPossible = false,
  speciesChallenge = false
} = {}) => {
  const w = Number(wave) || 0;
  const joinWave = POST_WAVE_JOIN_WAVES.includes(w);
  if (quick) return joinWave && joinPossible ? ['growth', 'ally', 'slot'] : ['growth'];
  if (joinWave && joinPossible) return ['training', 'ally', 'slot', 'skill', 'teaching'];
  if (joinWave && speciesChallenge) return ['training', 'skill', 'teaching'];
  if (POST_WAVE_TEACHING_WAVES.includes(w)) return ['training', 'teaching'];
  return ['training'];
};
const chooseAutoTrainingPicks = (strategy, rng = Math.random) => {
  const fixed = {
    offense: ['atk', 'guts'],
    defense: ['hp', 'def'],
    guts: ['guts', 'guts']
  }[strategy];
  if (fixed) return [...fixed];
  return Array.from({
    length: TRAINING_PICK_COUNT
  }, () => {
    const roll = Math.max(0, Math.min(0.999999999999, Number(rng()) || 0));
    return TRAINING_OPTIONS[Math.floor(roll * TRAINING_OPTIONS.length)].id;
  });
};
const chooseAutoTeachingCard = (candidates, owned, isInitial, rng = Math.random) => {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const preferred = isInitial ? [] : candidates.filter(card => owned.some(item => item.id === card.id && item.evoLevel < 2));
  const choices = preferred.length > 0 ? preferred : candidates;
  return choices[Math.floor(rng() * choices.length)] || choices[0] || null;
};
const resolveRepeatInitialTeaching = (candidates, teachingId) => {
  if (!Array.isArray(candidates) || !teachingId) return null;
  return candidates.find(card => card && card.id === teachingId) || null;
};
const trainingOptionOf = (id, mode = null) => trainingOptionsFor(mode).find(option => option.id === id) || null;
const resolveTrainingStep = (stats, optionId, turns, specialDifficulty = null, mode = null) => {
  const before = {
    atk: Number(stats?.atk) || 0,
    def: Number(stats?.def) || 0,
    hp: Number(stats?.hp) || 0,
    guts: Number(stats?.guts) || 0
  };
  const option = trainingOptionOf(optionId, mode);
  if (!option) return before;
  const base = before[option.stat];
  const normalAfter = Math.floor((base + option.flat) * (1 + option.rate));
  const after = base + Math.floor((normalAfter - base) * trainingGainRate(turns, specialDifficulty));
  return {
    ...before,
    [option.stat]: applyNightmareStatGain(base, after, specialDifficulty)
  };
};
const resolveTrainingStats = (stats, picks, turns, specialDifficulty = null, mode = null) => (Array.isArray(picks) ? picks : []).reduce((acc, id) => resolveTrainingStep(acc, id, turns, specialDifficulty, mode), {
  atk: Number(stats?.atk) || 0,
  def: Number(stats?.def) || 0,
  hp: Number(stats?.hp) || 0,
  guts: Number(stats?.guts) || 0
});
const applyExtremeIntegerRule = (value, specialDifficulty = null, rule) => Math.floor((Number(value) || 0) * (specialDifficulty ? extremeSpecialRule(specialDifficulty, rule) : 1));
const applyAllyJoinBonus = (value, specialDifficulty = null, totalTurns = 0) => {
  if (extremeRuleNumber(specialDifficulty, 'allyJoinPenaltyRate') != null) {
    return Math.floor((Number(value) || 0) * ultimateAllyJoinMultiplier(totalTurns, specialDifficulty));
  }
  return applyExtremeIntegerRule(value, specialDifficulty, 'allyJoinBonus');
};
const EXTREME_MODE = Object.freeze({
  id: 'extreme',
  label: '極限チャレンジ',
  short: '極限',
  emoji: '🔥',
  color: '#e879f9',
  tagline: '育てたモンスターで限界へ挑む、上級者向け高難度モード',
  highlights: [['⚔️', '通常チャレンジを超える高難易度'], ['🔥', 'EXTREMEから始まる、さらなる強敵への挑戦'], ['✨', '高難易度に見合った高い報酬']],
  points: [['⚔️', 'モード概要', '通常チャレンジのさらに上に位置する、上級者向けの高難易度モードです。育てたモンスターで限界に挑みます。'], ['🔥', '難易度', 'EXTREMEから始まり、さらに上位の難易度が並びます。難易度が上がるほど、より強力な敵との戦いになります。'], ['✨', '報酬', '強敵を乗り越えた先で、高難易度に見合った高い報酬を狙えます。'], ['🎯', 'こんな人におすすめ', '通常チャレンジを攻略し、育成したモンスターの実力をさらに試したい人におすすめです。']]
});
const EXTREME_UNLOCK_DIFFICULTIES = Object.freeze(['GrandMaster', 'Hell', 'Legend']);
const EXTREME_UNLOCK_TEXT = 'チャレンジ Grand Master以上クリアで解放';
const isExtremeUnlocked = clearCounts => EXTREME_UNLOCK_DIFFICULTIES.some(key => (Number(clearCounts?.[key]) || 0) > 0);
const extremeBestScoreKey = id => `mh_extreme_hs_${id}`;
const extremeClearCountKey = id => `mh_extreme_clears_${id}`;
const EXTREME_BEST_SCORE_KEY = extremeBestScoreKey('EXTREME');
const EXTREME_CLEAR_COUNT_KEY = extremeClearCountKey('EXTREME');
const NIGHTMARE_BEST_SCORE_KEY = extremeBestScoreKey('NIGHTMARE');
const NIGHTMARE_CLEAR_COUNT_KEY = extremeClearCountKey('NIGHTMARE');
const CHAOS_BEST_SCORE_KEY = extremeBestScoreKey('CHAOS');
const CHAOS_CLEAR_COUNT_KEY = extremeClearCountKey('CHAOS');
const ULTIMATE_BEST_SCORE_KEY = extremeBestScoreKey('ULTIMATE');
const ULTIMATE_CLEAR_COUNT_KEY = extremeClearCountKey('ULTIMATE');
const INFINITY_BEST_SCORE_KEY = extremeBestScoreKey('INFINITY');
const INFINITY_CLEAR_COUNT_KEY = extremeClearCountKey('INFINITY');
const normalizeExtremeRecordValue = value => Math.max(0, Math.floor(Number(value) || 0));
const isNightmareUnlocked = extremeClearCount => (Number(extremeClearCount) || 0) > 0;
const isChaosUnlocked = nightmareClearCount => (Number(nightmareClearCount) || 0) > 0;
const isUltimateUnlocked = chaosClearCount => (Number(chaosClearCount) || 0) > 0;
const isInfinityUnlocked = ultimateClearCount => (Number(ultimateClearCount) || 0) > 0;
const isGodUnlocked = infinityClearCount => (Number(infinityClearCount) || 0) > 0;
const isRagnarokUnlocked = godClearCount => (Number(godClearCount) || 0) > 0;
const isHelheimUnlocked = ragnarokClearCount => (Number(ragnarokClearCount) || 0) > 0;
const isEternalUnlocked = helheimClearCount => (Number(helheimClearCount) || 0) > 0;
const isInfernoUnlocked = eternalClearCount => (Number(eternalClearCount) || 0) > 0;
const isErebusUnlocked = infernoClearCount => (Number(infernoClearCount) || 0) > 0;
const isAcheronUnlocked = erebusClearCount => (Number(erebusClearCount) || 0) > 0;
const isCocytusUnlocked = (acheronClearCount, kept = null, cocytusRecord = 0) => (Number(acheronClearCount) || 0) > 0 || normalizeCocytusOpenKept(kept).extreme === true || (Number(cocytusRecord) || 0) > 0;
const COCYTUS_OPEN_KEPT_KEY = 'mh_cocytus_open_kept_v1';
const normalizeCocytusOpenKept = value => {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const species = Array.isArray(v.species) ? [...new Set(v.species.filter(id => typeof id === 'string' && id))] : [];
  return {
    version: 1,
    extreme: v.extreme === true,
    species
  };
};
const buildCocytusOpenKept = (extremeClearCounts, speciesProgress) => {
  const extreme = (Number(extremeClearCounts?.[INFERNO_SETTING.id]) || 0) > 0;
  const species = Object.entries(normalizeSpeciesChallengeProgress(speciesProgress).species).filter(([, entry]) => entry?.cleared?.[INFERNO_SETTING.id] === true).map(([id]) => id);
  return normalizeCocytusOpenKept({
    extreme,
    species
  });
};
const COCYTUS_OPEN_KEPT_2ND_KEY = 'mh_cocytus_open_kept_2nd_v1';
const buildCocytusOpenKept2nd = (extremeClearCounts, speciesProgress) => {
  const extreme = (Number(extremeClearCounts?.[EREBUS_SETTING.id]) || 0) > 0;
  const species = Object.entries(normalizeSpeciesChallengeProgress(speciesProgress).species).filter(([, entry]) => entry?.cleared?.[EREBUS_SETTING.id] === true).map(([id]) => id);
  return normalizeCocytusOpenKept({
    extreme,
    species
  });
};
const mergeCocytusOpenKept = (...list) => {
  const all = list.map(normalizeCocytusOpenKept);
  return normalizeCocytusOpenKept({
    extreme: all.some(k => k.extreme === true),
    species: all.flatMap(k => k.species)
  });
};
const cocytusKeptOpenIdsFor = (kept, speciesId) => normalizeCocytusOpenKept(kept).species.includes(speciesId) ? [COCYTUS_SETTING.id] : [];
const isUnderworldUnlocked = eternalClearCount => (Number(eternalClearCount) || 0) > 0;
const underworldShieldLayerRange = difficultyId => {
  const counts = Array.from({
    length: 10
  }, (_, i) => Math.floor(Number(extremeWaveStageRules(difficultyId, i + 1)?.shieldLayers) || 0)).filter(n => n > 0);
  if (!counts.length) return '';
  const min = Math.min(...counts),
    max = Math.max(...counts);
  return min === max ? String(min) : `${min}〜${max}`;
};
const normalizeBattleDifficulty = value => quickDifficultySetting(value) ? value : 'Normal';
const BATTLE_DEFAULT_DIFFICULTY = 'Normal';
const CLEAR_PSYCHE_REWARD = Object.freeze({
  Beginner: 1,
  Easy: 2,
  Normal: 3,
  Hard: 5,
  Expert: 7,
  Master: 10,
  GrandMaster: 15,
  Hell: 20,
  Legend: 25,
  EXTREME: 30,
  NIGHTMARE: 40,
  CHAOS: 50,
  ULTIMATE: QUICK_ULTIMATE_SETTING.psyche,
  INFINITY: QUICK_EXTREME_SETTINGS.INFINITY.psyche,
  GOD: QUICK_EXTREME_SETTINGS.GOD.psyche
});
const clearPsycheReward = difficulty => Math.max(0, Math.floor(Number(CLEAR_PSYCHE_REWARD[normalizeBattleDifficulty(difficulty)]) || 0));
const CHEAPEST_GOLD_ITEM_COST = (typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS || []).filter(i => i.type === 'disc' || i.type === 'assist' || i.type === 'item').reduce((min, i) => Math.min(min, Number(i.cost) || Infinity), Infinity);
const MARKET_GRID_CLASS = 'grid grid-cols-3 gap-2.5 pb-4 mh-market-grid';
const MARKET_ICON_SIZE = {
  disc: 'w-12 h-12',
  assist: 'w-10 h-10',
  icon: 'w-10 h-10',
  item: 'w-9 h-9',
  frame: 'w-10 h-10'
};
const MARKET_FRAME_BOX_PX = 56;
const MARKET_FRAME_AVATAR_PX = 40;
const MARKET_FRAME_RING_BOX = 1.2;
const MARKET_PROFILE_ICON_STYLES = {
  kiki_icon: KIKI_FACE_ICON_ADJUSTMENT,
  snegurochka_awakened_icon: {
    scale: 4.28,
    x: 9,
    y: 100
  },
  mua: {
    scale: 1.06,
    x: 2,
    y: 4
  },
  Zan: {
    scale: 0.981,
    x: -0.4,
    y: -0.4
  },
  Mitarashi: {
    scale: 1.022,
    x: 0,
    y: 0
  },
  Ark: {
    scale: 0.957,
    x: 0,
    y: 0
  },
  Iblis: {
    scale: 0.957,
    x: 0,
    y: 0
  },
  Snegurochka: {
    scale: 1.487,
    x: 0.1,
    y: 1.4
  },
  undine_disc_icon: {
    scale: 1.489,
    x: 0,
    y: 2.1
  },
  Undine: {
    scale: 1.489,
    x: 0,
    y: 2.1
  },
  yaobikuni_disc_icon: {
    scale: 1.518,
    x: 0,
    y: 2.3
  },
  Yaobikuni: {
    scale: 1.518,
    x: 0,
    y: 2.3
  },
  plant_disc_icon: {
    scale: 0.966,
    x: 0,
    y: 0.8
  },
  Plant: {
    scale: 0.966,
    x: 0,
    y: 0.8
  },
  mia_disc_icon: {
    scale: 0.993,
    x: 0.2,
    y: 1.6
  },
  Mia: {
    scale: 0.993,
    x: 0.2,
    y: 1.6
  },
  pandora_disc_icon: {
    scale: 0.955,
    x: 0.2,
    y: 0.8
  },
  Pandora: {
    scale: 0.955,
    x: 0.2,
    y: 0.8
  },
  eiki_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0.9
  },
  Eiki: {
    scale: 0.95,
    x: 0,
    y: 0.9
  },
  kenshi_mocchi_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  KenshiMocchi: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  yggdrasil_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Yggdrasil: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  mel_whip_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  MelWhip: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  ghost_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Ghost: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  spooky_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Spooky: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  melody_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Melody: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  kuromy_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Kuromy: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  illumine_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Illumine: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  dreamy_disc_icon: {
    scale: 0.95,
    x: 0,
    y: 0
  },
  Dreamy: {
    scale: 0.95,
    x: 0,
    y: 0
  }
};
const DEFAULT_PROFILE_ICON_STYLE = Object.freeze({
  scale: 1,
  x: 0,
  y: 0
});
const breederIconOptions = ({
  includeUnowned = false,
  ownedMarketIconIds = []
} = {}) => {
  const owned = new Set(ownedMarketIconIds);
  const candidates = [...STARTER_MONSTER_IDS.map(id => {
    const monster = ALL_PLAYER_MONSTERS[id];
    return monster && {
      id: monster.id,
      name: monster.name,
      src: monster.faceIconUrl || monster.iconUrl,
      source: 'starter'
    };
  }), ...BREEDER_MARKET_ITEMS.filter(item => item.type === 'icon' && (includeUnowned || owned.has(item.id))).map(item => ({
    id: item.id,
    name: item.name,
    src: item.icon,
    source: 'market'
  }))].filter(Boolean);
  const ids = new Set(),
    images = new Set();
  return candidates.filter(item => {
    const image = String(item.src || '').split('?')[0];
    if (ids.has(item.id) || images.has(image)) return false;
    ids.add(item.id);
    images.add(image);
    return true;
  });
};
const profileIconTransformStyle = iconAdjustmentTransformStyle;
const marketProfileIconStyle = id => profileIconTransformStyle(MARKET_PROFILE_ICON_STYLES[id]);
const BreederIcon = ({
  src,
  id,
  alt = '',
  className = '',
  roundedClass = 'rounded-full',
  adjustment
}) => React.createElement("span", {
  className: `relative block overflow-hidden ${roundedClass} ${className}`
}, React.createElement("img", {
  src: src,
  alt: alt,
  className: "absolute inset-0 w-full h-full object-contain",
  style: adjustment ? profileIconTransformStyle(adjustment) : marketProfileIconStyle(id)
}));
const ProfileFrameLayer = ({
  frameId,
  small = false
}) => {
  const frame = profileFrameById(normalizeProfileFrameId(frameId));
  if (!frame || frame.kind === 'none') return null;
  if (frame.kind === 'image') return React.createElement("img", {
    src: small && frame.srcSmall || frame.src,
    alt: "",
    "aria-hidden": "true",
    draggable: false,
    style: profileFrameImageStyle(frame),
    className: "mh-profile-frame mh-profile-frame-image"
  });
  return React.createElement("span", {
    "aria-hidden": "true",
    className: `mh-profile-frame mh-profile-frame-ring ${frame.className || ''}`
  });
};
const profileFrameBoxRatio = frameId => {
  const frame = profileFrameById(normalizeProfileFrameId(frameId));
  if (!frame || frame.kind === 'none') return 1;
  return frame.kind === 'image' ? Math.max(1, (parseFloat(profileFrameImageStyle(frame).width) || 100) / 100) : MARKET_FRAME_RING_BOX;
};
const ProfileAvatar = ({
  src,
  id,
  frameId = null,
  alt = '',
  className = '',
  roundedClass = 'rounded-full',
  adjustment,
  fallback = null,
  badge = null,
  small = false,
  fit = false,
  style = null
}) => {
  const ratio = fit ? profileFrameBoxRatio(frameId) : 1;
  if (fit && ratio > 1) return React.createElement("span", {
    "data-profile-avatar-box": true,
    className: `relative flex items-center justify-center ${className}`
  }, React.createElement(ProfileAvatar, {
    src: src,
    id: id,
    frameId: frameId,
    alt: alt,
    roundedClass: roundedClass,
    adjustment: adjustment,
    fallback: fallback,
    badge: badge,
    small: small,
    style: {
      width: `${100 / ratio}%`,
      height: `${100 / ratio}%`,
      flexShrink: 0
    }
  }));
  return React.createElement("span", {
    className: `mh-profile-avatar ${className}`,
    style: style || undefined
  }, React.createElement("span", {
    className: `relative flex h-full w-full items-center justify-center overflow-hidden ${roundedClass}`
  }, src ? React.createElement(BreederIcon, {
    src: src,
    id: id,
    adjustment: adjustment,
    alt: alt,
    roundedClass: roundedClass,
    className: "w-full h-full"
  }) : fallback, badge), React.createElement(ProfileFrameLayer, {
    frameId: frameId,
    small: small
  }));
};
const hasProfileFrame = frameId => normalizeProfileFrameId(frameId) !== PROFILE_FRAME_NONE_ID;
const HomeProfileIcon = ({
  src,
  id,
  adjustment,
  frameId = null
}) => {
  const framed = normalizeProfileFrameId(frameId) !== PROFILE_FRAME_NONE_ID;
  return React.createElement("div", {
    className: `mh-home-avatar${framed ? ' is-framed' : ''}`
  }, React.createElement(ProfileAvatar, {
    src: src,
    id: id,
    frameId: frameId,
    adjustment: adjustment,
    alt: "プロフィール画像",
    className: "w-full h-full",
    fallback: React.createElement(User, {
      size: 24
    })
  }));
};
const dexIconArtScale = (src, lineage) => {
  const def = !lineage && typeof monsterArtScaleBySrc === 'function' ? monsterArtScaleBySrc(src) : null;
  return def ? {
    transform: monsterArtScaleTransform(def)
  } : null;
};
const DexMonsterIcon = ({
  src,
  alt = '',
  hidden = false,
  lineage = false,
  faceMon = null
}) => React.createElement("span", {
  className: `${lineage ? 'w-7 h-7' : 'w-14 h-14'} rounded-full overflow-hidden border ${lineage ? 'border-amber-300/40' : 'border-amber-400/30'} shrink-0 bg-black/40 flex items-center justify-center`
}, faceMon && !hidden && typeof MonsterFaceImage === 'function' && typeof MONSTER_FACE_CROP !== 'undefined' && MONSTER_FACE_CROP[faceMon.id] ? React.createElement(MonsterFaceImage, {
  baseId: faceMon.id,
  src: faceMon.imgUrl,
  faceSrc: src,
  alt: alt,
  draggable: false,
  className: "w-full h-full object-cover"
}) : src ? React.createElement("img", {
  src: src,
  alt: alt,
  draggable: false,
  "data-dex-entry-icon": !lineage || undefined,
  "data-dex-lineage-icon": lineage || undefined,
  className: "w-full h-full object-contain",
  style: {
    padding: '10%',
    ...(dexIconArtScale(src, lineage) || {}),
    ...(hidden ? {
      filter: 'brightness(0)',
      opacity: 0.6
    } : {})
  }
}) : React.createElement("span", {
  className: "text-2xl"
}, "？"));
const DexLineageChip = ({
  lineage,
  iconUrl,
  faceMon = null
}) => React.createElement("span", {
  "data-dex-lineage": true,
  className: "flex w-full items-center justify-center gap-1 min-w-0 rounded-full border border-amber-400/40 bg-black/40 pl-1 pr-2 py-1"
}, iconUrl ? React.createElement(DexMonsterIcon, {
  src: iconUrl,
  lineage: true,
  faceMon: faceMon
}) : React.createElement("span", {
  className: "w-7 h-7 rounded-full bg-amber-900/60 border border-amber-300/30 flex items-center justify-center text-[9px] font-black text-amber-200 shrink-0"
}, "血"), React.createElement("span", {
  "data-dex-lineage-name": true,
  className: `${String(lineage.name || '').length >= 5 ? 'text-[10px]' : 'text-[11px]'} min-w-0 font-black text-amber-100 leading-[1.2] line-clamp-2 [overflow-wrap:anywhere]`
}, lineage.name));
const dexMonsterArtImage = (mon, alt, hidden = false, colors = null) => React.createElement(DyedMonsterImage, {
  baseId: mon.id,
  src: mon.imgUrl,
  alt: alt,
  masuColors: !hidden && Array.isArray(colors) ? colors : [],
  draggable: false,
  className: "w-full h-full object-contain",
  style: hidden ? {
    filter: 'brightness(0)',
    opacity: 0.65
  } : undefined
});
const DexMonsterArt = ({
  mon,
  alt,
  hidden = false,
  colors = null
}) => mon.imgUrl ? dexMonsterArtImage(mon, alt, hidden, colors) : React.createElement("div", {
  className: "text-6xl"
}, hidden ? '？' : mon.emoji);
const DexMonsterIdleArt = ({
  mon,
  alt,
  motion = true,
  colors = null
}) => motion && mon.imgUrl && monsterIdleRigOf(mon.id) ? React.createElement("span", {
  "data-dex-idle-art": true,
  className: "relative block h-full aspect-square max-w-full"
}, withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, alt, false, colors), {
  fill: true,
  own: true
})) : React.createElement(DexMonsterArt, {
  mon: mon,
  alt: alt,
  colors: colors
});
const MarketProductIcon = ({
  item,
  onZoom,
  disabled = false,
  previewIcon = null
}) => {
  if (item.type === 'frame') {
    const frame = typeof profileFrameById === 'function' ? profileFrameById(item.id) : null;
    const box = frame && frame.kind === 'image' ? (parseFloat(profileFrameImageStyle(frame).width) || 100) / 100 : MARKET_FRAME_RING_BOX;
    const avatarPx = Math.min(MARKET_FRAME_AVATAR_PX, Math.floor(MARKET_FRAME_BOX_PX / Math.max(1, box)));
    const frameCls = `flex shrink-0 items-center justify-center ${disabled ? '' : 'active:scale-90'}`;
    const frameStyle = {
      width: MARKET_FRAME_BOX_PX,
      height: MARKET_FRAME_BOX_PX
    };
    const inner = React.createElement("span", {
      "data-market-frame-avatar": true,
      className: "block shrink-0",
      style: {
        width: avatarPx,
        height: avatarPx
      }
    }, React.createElement(ProfileAvatar, {
      src: previewIcon && previewIcon.src,
      id: previewIcon && previewIcon.id,
      frameId: item.id,
      className: "w-full h-full",
      fallback: React.createElement("span", {
        className: "h-full w-full rounded-full bg-slate-800/80"
      })
    }));
    return onZoom ? React.createElement("button", {
      type: "button",
      onClick: onZoom,
      "aria-label": `${item.name}を大きく見る`,
      className: frameCls,
      style: frameStyle,
      "data-market-frame-icon": true
    }, inner) : React.createElement("div", {
      className: frameCls,
      style: frameStyle,
      "data-market-frame-icon": true
    }, inner);
  }
  const content = item.icon ? item.type === 'icon' ? React.createElement(BreederIcon, {
    src: item.icon,
    id: item.id,
    alt: item.name,
    className: "w-full h-full"
  }) : item.type === 'assist' && ASSIST_CARD_ICON_STYLES[item.id] ? React.createElement(AssistCardIcon, {
    icon: item.icon,
    cardId: item.id,
    className: "w-full h-full"
  }) : React.createElement("img", {
    src: item.icon,
    alt: item.name,
    className: "w-full h-full object-cover"
  }) : React.createElement("span", {
    className: "text-xl"
  }, item.emoji);
  const cls = `${MARKET_ICON_SIZE[item.type] || 'w-10 h-10'} rounded-full overflow-hidden border-2 border-white/10 shrink-0 flex items-center justify-center bg-black/30 ${disabled ? '' : 'active:scale-90'}`;
  return onZoom ? React.createElement("button", {
    type: "button",
    onClick: onZoom,
    "aria-label": `${item.name}を大きく見る`,
    className: cls
  }, content) : React.createElement("div", {
    className: cls
  }, content);
};
const MarketDetailChip = ({
  label,
  onClick
}) => React.createElement("button", {
  type: "button",
  onClick: onClick,
  "aria-label": label,
  className: "mh-hit-expand relative flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border border-indigo-500/40 bg-indigo-950/50 px-2 py-1 text-[10px] font-black leading-none text-indigo-300 active:scale-95"
}, React.createElement(BookOpen, {
  size: 10
}), "詳細");
const MARKET_NAME_WRAP_WORDS = Object.freeze(['チケット', 'カード', 'リセット', 'ショップ', 'ボーナス', 'プシュケー', '円盤石', 'アイコン', 'フレーム', 'ビート', 'フード', 'マスター']);
const marketNameForWrap = name => MARKET_NAME_WRAP_WORDS.reduce((text, word) => text.split(word).join(`​${word}`), String(name || '')).split('（').join('​（').split('）').join('）​').split('・').join('・​').replace(/([ァ-ヶー])([0-9０-９])/g, '$1​$2').replace(/([ァ-ヶー]{7,})の/g, '$1​の').replace(/([ァ-ヶー])の([一-龯]{2,})/g, '$1​の$2').replace(/([ァ-ヶー])の(?=[ぁ-ゖ][^​]{2,})/g, '$1​の').replace(/・​([^​]{1,2})$/, '・$1');
const marketNameNodes = name => React.createElement("span", {
  "data-market-name-text": true
}, marketNameForWrap(name).split('\u200b').map((seg, index, all) => {
  const tail = index === all.length - 1 ? seg.match(/^(.*)(・[^・]{1,2})$/) || seg.match(/^(.*?)([^\s]*\s+×[\d,]+)$/) : null;
  return React.createElement(React.Fragment, {
    key: index
  }, index > 0 && React.createElement("wbr", null), tail ? React.createElement(React.Fragment, null, tail[1], React.createElement("span", {
    style: {
      whiteSpace: 'nowrap'
    }
  }, tail[2])) : seg);
}));
const MARKET_LABEL_WRAP_AFTER = Object.freeze(['すると']);
const marketLabelSegments = label => Array.isArray(label) ? label.map(String).filter(Boolean) : MARKET_LABEL_WRAP_AFTER.reduce((text, word) => text.split(word).join(`${word}​`), String(label || '')).split('​');
const marketLabelFitSize = label => {
  const longest = Math.max(1, ...marketLabelSegments(label).map(seg => seg.length));
  return `clamp(7px, calc((100cqi - 10px) / ${longest}), 10px)`;
};
const marketLabelNodes = label => marketLabelSegments(label).map((seg, index) => React.createElement(React.Fragment, {
  key: index
}, index > 0 && React.createElement("wbr", null), seg));
const marketCostumeSoonLabel = (item, nowMs = Date.now()) => {
  const costume = typeof ASSISTANT_COSTUMES !== 'undefined' ? ASSISTANT_COSTUMES.find(c => c && c.id === item?.id) : null;
  if (costume && costume.unlock && typeof assistantCostumeUnlockedNow === 'function' && !assistantCostumeUnlockedNow(costume) && Array.isArray(costume.lockLabel)) return [...costume.lockLabel];
  const windows = costume && Array.isArray(costume.saleWindows) ? costume.saleWindows : [];
  const diamond = windows.find(w => w && w.shop === 'diamond' && w.from);
  const fromMs = diamond ? Date.parse(diamond.from) : NaN;
  if (!Number.isFinite(fromMs)) return undefined;
  const jst = new Date(fromMs + 9 * 3600 * 1000);
  const lines = [`${jst.getUTCMonth() + 1}/${jst.getUTCDate()}から`];
  if (typeof assistantCostumeSaleIn === 'function' && assistantCostumeSaleIn(costume, 'beatPoint')) lines.push('いまはビートP', '交換所で買えます');
  return lines;
};
const marketCostumeFullbodySrc = item => {
  if (!item || item.type !== 'costume') return null;
  const costume = typeof assistantCostumeById === 'function' ? assistantCostumeById(item.id) : null;
  if (!costume || !costume.imageDir || typeof ASSISTANT_FULLBODY_ART === 'undefined') return null;
  const assistantId = item.assistantId || costume.assistantId;
  if (!assistantId) return null;
  const name = ASSISTANT_FULLBODY_ART[`${assistantId}:${String(costume.imageDir).split('/').pop()}`];
  if (!name) return null;
  return typeof assistantFullBodyImageOf === 'function' ? assistantFullBodyImageOf(name, 'normal') : null;
};
const MarketCostumePreview = ({
  item
}) => {
  const src = marketCostumeFullbodySrc(item);
  if (!src) return null;
  return React.createElement("div", {
    "data-market-costume-preview": true,
    className: "mt-3 flex justify-center rounded-2xl border border-white/10 bg-black/30 px-2 py-3"
  }, React.createElement("img", {
    src: src,
    alt: `${item.name}の全身の絵`,
    className: "max-h-[320px] w-auto max-w-full object-contain"
  }));
};
const MarketProductCard = ({
  item,
  owned = false,
  comingSoon = false,
  comingSoonLabel = '近日追加',
  detail = null,
  middle = null,
  onDetail,
  onZoom,
  onBuy,
  canBuy = false,
  disabled = false,
  dataAttrs = null,
  previewIcon = null,
  ribbon = null,
  noteSlot = false,
  note = null,
  row = false,
  onCard = null,
  rowNote = null
}) => {
  const usesGold = item.type === 'disc' || item.type === 'assist' || item.type === 'item';
  const usesPsyche = item.currency === 'psyche';
  const usesHeroProof = item.currency === 'heroProof';
  const usesHeroProofShard = item.currency === 'heroProofShard';
  const usesBeatPoint = item.currency === 'beatPoint';
  const usesCardPoint = item.currency === 'cardPoint';
  const priceLabel = usesCardPoint ? `${item.cost}ビートP` : usesBeatPoint ? `${item.cost}ビートP` : usesHeroProofShard ? `勇者の証片${item.cost}個` : usesHeroProof ? `勇者の証${item.cost}個` : usesPsyche ? `${item.cost}プシュケー` : usesGold ? `${item.cost}ダイヤ` : `${item.cost}pt`;
  if (row) {
    const lacking = !comingSoon && !owned && !canBuy && !disabled;
    const stop = e => e.stopPropagation();
    return React.createElement("div", _extends({}, dataAttrs || {}, {
      "data-market-row-card": true,
      role: onCard ? 'button' : undefined,
      tabIndex: onCard ? 0 : undefined,
      "aria-label": onCard ? `${item.name}を詳しく見る` : undefined,
      onClick: onCard || undefined,
      onKeyDown: onCard ? e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCard();
        }
      } : undefined,
      className: `relative flex min-w-0 items-center gap-2.5 rounded-2xl border p-2 text-left ${onCard ? 'cursor-pointer active:scale-[.98]' : ''} ${owned ? 'bg-emerald-900/30 border-emerald-500/60' : comingSoon ? 'bg-slate-900/60 border-white/10' : 'mh-market-card-face'}`
    }), ribbon && React.createElement("span", {
      "data-market-ribbon": true,
      className: "pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-amber-400 px-1.5 py-[1px] text-[9px] font-black leading-tight text-slate-900 shadow"
    }, ribbon), React.createElement("span", {
      className: "shrink-0",
      onClick: stop
    }, React.createElement(MarketProductIcon, {
      item: item,
      onZoom: onZoom,
      disabled: disabled,
      previewIcon: previewIcon
    })), React.createElement("div", {
      className: "flex min-w-0 flex-1 flex-col items-start gap-1"
    }, React.createElement("div", {
      "data-market-name-text": true,
      className: "w-full text-[12px] font-black leading-tight text-white",
      style: {
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere'
      }
    }, marketNameNodes(item.name)), rowNote && React.createElement("div", {
      className: "text-[10px] font-black text-slate-400"
    }, rowNote), comingSoon ? React.createElement("div", {
      "data-market-coming-soon-label": true,
      className: "max-w-full rounded-lg bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-black leading-tight text-slate-400",
      style: {
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere'
      }
    }, marketLabelNodes(comingSoonLabel)) : owned ? React.createElement("div", {
      className: "whitespace-nowrap rounded-full bg-emerald-950/50 px-2 py-0.5 text-[10px] font-black text-emerald-400"
    }, "所持済み") : React.createElement("button", {
      onClick: e => {
        stop(e);
        onBuy && onBuy();
      },
      disabled: disabled || !canBuy,
      "aria-label": `${item.name}${disabled ? '（デバッグのため購入不可）' : `を${priceLabel}で${usesHeroProof || usesHeroProofShard || usesBeatPoint || usesCardPoint ? '交換' : '購入'}`}`,
      style: lacking ? {
        color: '#f87171',
        opacity: 1
      } : undefined,
      className: `mh-button flex min-h-[44px] max-w-full items-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-[12px] font-black max-[359px]:px-1.5 max-[359px]:text-[11px] ${lacking ? 'bg-slate-800' : disabled || !canBuy ? 'bg-slate-800 text-slate-500' : 'bg-amber-500 text-black mh-market-buybtn'}`
    }, usesCardPoint ? React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true"
    }, "🃏"), React.createElement("span", null, item.cost.toLocaleString())) : usesBeatPoint ? React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true"
    }, "🎟️"), React.createElement("span", null, item.cost.toLocaleString())) : usesHeroProofShard ? React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true"
    }, "🎖️"), React.createElement("span", {
      className: "text-[10px]"
    }, "証片 ×", item.cost.toLocaleString())) : usesHeroProof ? React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true"
    }, "🏅"), React.createElement("span", {
      className: "text-[10px]"
    }, "勇者の証 ×", item.cost.toLocaleString())) : usesPsyche ? React.createElement(React.Fragment, null, React.createElement("span", {
      "aria-hidden": "true"
    }, "🌈"), React.createElement("span", null, item.cost.toLocaleString())) : React.createElement(React.Fragment, null, usesGold ? React.createElement(Gem, {
      size: 11,
      className: "shrink-0"
    }) : React.createElement(Coins, {
      size: 11,
      className: "shrink-0"
    }), React.createElement("span", null, item.cost.toLocaleString())))));
  }
  return React.createElement("div", _extends({
    "data-market-card": true
  }, dataAttrs || {}, {
    className: `relative rounded-2xl border p-2 flex flex-col items-center gap-1 ${owned ? 'bg-emerald-900/30 border-emerald-500/60' : comingSoon ? 'bg-slate-900/60 border-white/10' : 'mh-market-card-face'}`
  }), ribbon && React.createElement("span", {
    "data-market-ribbon": true,
    className: "pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-amber-400 px-1.5 py-[1px] text-[9px] font-black leading-tight text-slate-900 shadow"
  }, ribbon), React.createElement(MarketProductIcon, {
    item: item,
    onZoom: onZoom,
    disabled: disabled,
    previewIcon: previewIcon
  }), React.createElement("div", {
    "data-market-card-name": true,
    className: `w-full flex items-start justify-center text-center ${/[ァ-ヶー]{7,}/.test(item.name || '') ? 'text-[10px] max-[359px]:text-[9px] max-[359px]:tracking-[-0.05em]' : /（/.test(item.name || '') ? 'text-[10px]' : 'text-[11px]'} font-black leading-tight ${comingSoon ? 'text-slate-400' : 'text-white'}`,
    style: {
      minHeight: '36px',
      textWrap: 'wrap',
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, marketNameNodes(item.name)), noteSlot && React.createElement("div", {
    "data-market-note": true,
    className: "w-full flex flex-col items-center justify-center text-center leading-tight",
    style: {
      height: '44px'
    }
  }, note), React.createElement("div", {
    "data-market-card-mid": true,
    className: "w-full flex items-center justify-center gap-1",
    style: {
      height: '22px'
    }
  }, middle || detail ? React.createElement(React.Fragment, null, middle, !middle && React.createElement(MarketDetailChip, {
    label: `${item.name}の詳細を見る`,
    onClick: onDetail
  })) : null), React.createElement("div", {
    "data-market-card-buy": true,
    className: "w-full flex items-center justify-center mt-auto pt-2"
  }, comingSoon ? React.createElement("div", {
    className: "flex w-full min-w-0 flex-col items-center gap-1 [container-type:inline-size]"
  }, React.createElement("span", {
    "data-market-coming-soon-price": true,
    className: "text-[10px] font-black text-slate-400 whitespace-nowrap"
  }, item.giftOnly ? 'プレゼント' : marketPriceText(item)), React.createElement("div", {
    "data-market-coming-soon-label": true,
    className: "max-w-full text-center font-black leading-tight text-slate-400 bg-slate-800/60 px-1 py-1 rounded-xl",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere',
      fontSize: marketLabelFitSize(comingSoonLabel)
    }
  }, marketLabelNodes(comingSoonLabel))) : owned ? React.createElement("div", {
    className: "text-[10px] font-black text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded-full whitespace-nowrap"
  }, "所持済み") : React.createElement("button", {
    onClick: onBuy,
    disabled: disabled || !canBuy,
    "aria-label": `${item.name}${disabled ? '（デバッグのため購入不可）' : `を${priceLabel}で${usesHeroProof || usesHeroProofShard || usesBeatPoint || usesCardPoint ? '交換' : '購入'}`}`,
    className: `mh-button mh-button-primary text-[11px] font-black px-2 min-h-[44px] w-full max-w-full rounded-xl flex items-center justify-center gap-1 whitespace-nowrap ${disabled || !canBuy ? 'bg-slate-800 text-slate-500' : usesCardPoint ? 'bg-orange-500 text-white active:scale-95' : usesBeatPoint ? 'bg-violet-500 text-white active:scale-95' : usesPsyche ? 'bg-fuchsia-600 text-white mh-market-buybtn psyche' : 'bg-amber-500 text-black mh-market-buybtn'}`
  }, usesCardPoint ? React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true"
  }, "🃏"), React.createElement("span", null, item.cost.toLocaleString())) : usesBeatPoint ? React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true"
  }, "🎟️"), React.createElement("span", null, item.cost.toLocaleString())) : usesHeroProofShard ? React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true"
  }, "🎖️"), React.createElement("span", {
    className: "text-[10px]"
  }, "証片 ×", item.cost.toLocaleString())) : usesHeroProof ? React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true"
  }, "🏅"), React.createElement("span", {
    className: "text-[10px]"
  }, "勇者の証 ×", item.cost.toLocaleString())) : usesPsyche ? React.createElement(React.Fragment, null, React.createElement("span", {
    "aria-hidden": "true"
  }, "🌈"), React.createElement("span", null, item.cost.toLocaleString())) : React.createElement(React.Fragment, null, usesGold ? React.createElement(Gem, {
    size: 11,
    className: "shrink-0"
  }) : React.createElement(Coins, {
    size: 11,
    className: "shrink-0"
  }), React.createElement("span", null, item.cost.toLocaleString())))));
};
const MARKET_CURRENCY_META = Object.freeze({
  diamond: Object.freeze({
    have: '所持ダイヤ',
    label: 'ダイヤ',
    emoji: '💎',
    verb: '購入',
    format: n => `${n}ダイヤ`,
    text: 'text-cyan-200',
    bar: 'text-cyan-100 border-cyan-500/30 bg-cyan-950/30',
    border: 'border-amber-400/70',
    button: 'bg-amber-500 text-black',
    max: 'bg-amber-700'
  }),
  breederPoint: Object.freeze({
    have: '所持ブリーダーP',
    label: 'ブリーダーP',
    emoji: '🪙',
    verb: '購入',
    format: n => `${n}ブリーダーP`,
    text: 'text-amber-200',
    bar: 'text-amber-100 border-amber-500/30 bg-amber-950/30',
    border: 'border-amber-400/70',
    button: 'bg-amber-500 text-black',
    max: 'bg-amber-700'
  }),
  psyche: Object.freeze({
    have: '虹のプシュケー',
    label: '虹のプシュケー',
    emoji: '🌈',
    verb: '購入',
    format: n => `${n}プシュケー`,
    text: 'text-fuchsia-200',
    bar: 'text-fuchsia-200 border-fuchsia-500/30 bg-fuchsia-950/30',
    border: 'border-fuchsia-400/70',
    button: 'bg-fuchsia-600 text-white',
    max: 'bg-fuchsia-800'
  }),
  heroProofShard: Object.freeze({
    have: '勇者の証片',
    label: '勇者の証片',
    emoji: '🎖️',
    verb: '交換',
    format: n => `勇者の証片${n}個`,
    text: 'text-amber-100',
    bar: 'text-amber-100 border-amber-400/30 bg-amber-950/30',
    border: 'border-amber-400/70',
    button: 'bg-amber-500 text-black',
    max: 'bg-amber-700'
  }),
  heroProof: Object.freeze({
    have: '勇者の証',
    label: '勇者の証',
    emoji: '🏅',
    verb: '交換',
    format: n => `勇者の証${n}個`,
    text: 'text-amber-200',
    bar: 'text-amber-200 border-amber-400/30 bg-amber-950/30',
    border: 'border-amber-400/70',
    button: 'bg-amber-500 text-black',
    max: 'bg-amber-700'
  }),
  beatPoint: Object.freeze({
    have: '所持ビートP',
    label: 'ビートP',
    emoji: '🎟️',
    verb: '交換',
    format: n => `${n}ビートP`,
    text: 'text-violet-200',
    bar: 'text-violet-100 border-violet-500/30 bg-violet-950/30',
    border: 'border-violet-400/70',
    button: 'bg-violet-500 text-white',
    max: 'bg-violet-800'
  }),
  cardPoint: Object.freeze({
    have: '所持ビートP',
    label: 'ビートP',
    emoji: '🎟️',
    verb: '交換',
    format: n => `${n}ビートP`,
    text: 'text-violet-200',
    bar: 'text-violet-100 border-violet-500/30 bg-violet-950/30',
    border: 'border-violet-400/70',
    button: 'bg-violet-500 text-white',
    max: 'bg-violet-800'
  })
});
const marketCurrencyOf = item => MARKET_CURRENCY_META[item?.currency] ? item.currency : item?.type === 'disc' || item?.type === 'assist' || item?.type === 'item' || item?.type === 'costume' ? 'diamond' : 'breederPoint';
const marketPriceText = item => MARKET_CURRENCY_META[marketCurrencyOf(item)].format(Math.max(0, Math.floor(Number(item?.cost) || 0)).toLocaleString());
const ASSISTANT_MARKET_PERK_KEY = 'mh_assistant_market_perk_v1';
const assistantMarketPerkCandidates = items => (Array.isArray(items) ? items : []).filter(it => it && it.type === 'item' && it.shop !== false && it.available !== false && !it.giftOnly && !it.currency && it.usage !== 'soulRankRespec' && Number(it.cost) >= 100 && Number(it.cost) <= 5000).sort((a, b) => String(a.id) < String(b.id) ? -1 : 1);
const assistantMarketPerkHash = text => {
  let h = 0;
  for (const ch of String(text)) h = h * 31 + ch.charCodeAt(0) >>> 0;
  return h;
};
const assistantMarketPerkPick = (items, dayKey) => {
  const list = assistantMarketPerkCandidates(items);
  return list.length ? list[assistantMarketPerkHash(dayKey) % list.length] : null;
};
const assistantMarketPerkCost = cost => Math.max(1, Math.floor((Number(cost) || 0) * 0.9));
const normalizeAssistantMarketPerk = v => ({
  day: v && typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : '',
  used: !!v && v.used === true
});
let assistantMarketPerkState = {
  loaded: false,
  day: '',
  used: false
};
const assistantMarketPerkLoad = async () => {
  let saved = null;
  try {
    saved = await storeGet(ASSISTANT_MARKET_PERK_KEY, null, false);
  } catch {
    saved = null;
  }
  assistantMarketPerkState = {
    loaded: true,
    ...normalizeAssistantMarketPerk(saved)
  };
  return assistantMarketPerkState;
};
const assistantMarketPerkUsedToday = () => assistantMarketPerkState.day === jstDayKey4() && assistantMarketPerkState.used;
const assistantMarketPerkMarkUsed = async () => {
  const day = jstDayKey4();
  assistantMarketPerkState = {
    loaded: true,
    day,
    used: true
  };
  try {
    await storeSet(ASSISTANT_MARKET_PERK_KEY, {
      day,
      used: true
    }, false);
  } catch {}
};
const assistantMarketPerkToday = () => {
  if (!(typeof assistantLifeMarketWho === 'function') || !assistantLifeMarketWho()) return null;
  const item = assistantMarketPerkPick(typeof BREEDER_MARKET_ITEMS !== 'undefined' ? BREEDER_MARKET_ITEMS : [], jstDayKey4());
  if (!item) return null;
  if (!assistantMarketPerkState.loaded) {
    void assistantMarketPerkLoad();
    return null;
  }
  return {
    itemId: item.id,
    itemName: item.name,
    discountedCost: assistantMarketPerkCost(item.cost),
    used: assistantMarketPerkUsedToday()
  };
};
const MarketBalanceBar = ({
  balances
}) => React.createElement(PlaceHero, {
  src: "images/home/market-scene.webp",
  pos: "50% 64%",
  className: "band w-full max-w-md mx-auto",
  "data-market-band": true
}, React.createElement("div", {
  "data-market-balances": true,
  className: "mhp-hero-plate wood"
}, balances.map(({
  currency,
  value
}) => {
  const meta = MARKET_CURRENCY_META[currency];
  return React.createElement("span", {
    key: currency,
    "data-market-balance": currency
  }, React.createElement("span", null, balances.length === 1 ? meta.have : meta.label.replace(/^虹の/, '')), React.createElement("span", {
    "aria-hidden": "true"
  }, meta.emoji), React.createElement("b", null, Math.max(0, Math.floor(Number(value) || 0)).toLocaleString()));
})));
const MarketNotice = ({
  tone = 'error',
  children,
  ...rest
}) => React.createElement("div", _extends({
  style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
}, rest, {
  className: `mb-2 shrink-0 rounded-xl border px-3 py-2 text-center text-[11px] font-black ${tone === 'error' ? 'border-red-500/40 bg-red-950/30 text-red-300' : 'border-amber-300/30 bg-amber-500/10 text-amber-100'}`
}), children);
const MarketModal = props => React.createElement(ModalFrame, props);
const MarketModalClose = props => React.createElement(ModalCloseButton, props);
const MarketModalHead = ({
  item,
  accent = 'text-white'
}) => React.createElement("div", {
  className: "flex flex-col items-center gap-2"
}, React.createElement(MarketProductIcon, {
  item: item
}), React.createElement("h3", {
  className: `text-center text-lg font-black leading-tight ${accent}`
}, item.name));
const MarketItemDetail = ({
  item,
  owned = 0,
  grantText = '',
  onClose
}) => {
  const meta = MARKET_CURRENCY_META[marketCurrencyOf(item)];
  return React.createElement(MarketModal, {
    label: `${item.name}の効果`,
    border: meta.border,
    onClose: onClose
  }, React.createElement(MarketModalHead, {
    item: item,
    accent: meta.text
  }), React.createElement(MarketCostumePreview, {
    item: item
  }), item.desc && React.createElement("p", {
    className: "mt-3 text-[12px] text-slate-200 leading-relaxed"
  }, helpWrap(item.desc)), item.groupMembers && React.createElement("div", {
    "data-market-icon-group": item.groupId,
    className: "mt-3 rounded-2xl border border-white/10 bg-black/30 p-3"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-slate-200 leading-snug"
  }, item.groupMembers.length, "種類まとめて手に入ります。どれか1つでも持っていれば、全部持っていることになります。"), React.createElement("p", {
    className: "mt-1 text-[10px] text-slate-400 leading-snug"
  }, "プロフィールで、1つずつ選んで設定できます。"), React.createElement("div", {
    className: "mt-2 grid grid-cols-4 gap-2"
  }, item.groupMembers.map(m => React.createElement("div", {
    key: m.id,
    "data-market-icon-group-member": m.id,
    className: "flex flex-col items-center gap-1"
  }, React.createElement(BreederIcon, {
    src: m.icon,
    id: m.id,
    alt: m.name,
    className: "w-full aspect-square"
  }), React.createElement("span", {
    className: "w-full text-center text-[8px] font-black leading-tight text-slate-300",
    style: {
      overflowWrap: 'anywhere'
    }
  }, String(m.name || '').replace(/のアイコン$/, '')))))), item.giftHow && React.createElement("div", {
    "data-market-frame-gift": true,
    className: "mt-3 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-3 text-[12px] font-black"
  }, React.createElement("div", {
    className: "text-amber-300 leading-snug",
    style: JA_WRAP_STYLE
  }, jaWrap(`手に入れ方：${item.giftHow}`)), React.createElement("div", {
    className: "mt-1 text-[11px] text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('マーケットでは買えません。プレゼントで届きます'))), item.frameCondition && React.createElement("div", {
    "data-market-frame-condition": true,
    className: "mt-3 rounded-2xl border border-amber-500/50 bg-amber-950/30 p-3 text-[12px] font-black"
  }, React.createElement("div", {
    className: "text-amber-300 leading-snug"
  }, "買える条件：", item.frameCondition.text), React.createElement("div", {
    className: "mt-1 text-[11px] text-slate-300"
  }, item.frameCondition.met ? '条件を達成しています！' : item.frameCondition.progress)), React.createElement("div", {
    className: "mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black"
  }, !item.groupMembers && React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "所持数"), React.createElement("span", {
    className: "font-mono text-cyan-300"
  }, Math.max(0, Math.floor(Number(owned) || 0)).toLocaleString())), grantText && React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "1回で受け取る数"), React.createElement("span", null, grantText)), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "値段"), React.createElement("span", {
    className: `font-mono ${meta.text}`
  }, item.giftOnly ? 'プレゼント' : marketPriceText(item)))), React.createElement("div", {
    className: "mt-3"
  }, React.createElement(MarketModalClose, {
    onClick: onClose
  })));
};
const DISC_REBIRTH_MS = 2600;
const DISC_REBIRTH_SPARKS = 12;
const DiscRebirthFx = ({
  mon,
  discIcon,
  onClose
}) => {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    const timer = setTimeout(() => setDone(true), DISC_REBIRTH_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!mon) return null;
  return React.createElement("div", {
    "data-disc-rebirth": mon.id,
    className: `mh-disc-rebirth${done ? ' is-done' : ''}`,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": `${mon.name}が円盤石から生まれました`,
    onClick: () => {
      if (!done) setDone(true);
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-disc-rebirth-rays"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-disc-rebirth-flash"
  }), discIcon && React.createElement("img", {
    "aria-hidden": "true",
    src: discIcon,
    alt: "",
    className: "mh-disc-rebirth-disc"
  }), React.createElement("span", {
    "aria-hidden": "true",
    className: "mh-disc-rebirth-sparks"
  }, Array.from({
    length: DISC_REBIRTH_SPARKS
  }).map((_, i) => React.createElement("i", {
    key: i,
    style: {
      '--a': `${360 / DISC_REBIRTH_SPARKS * i}deg`,
      '--d': `${i % 3 * 60}ms`
    }
  }))), React.createElement("div", {
    className: "mh-disc-rebirth-body"
  }, React.createElement("span", {
    className: "mh-disc-rebirth-plate"
  }, "円盤石から再生"), React.createElement("div", {
    className: "mh-disc-rebirth-art"
  }, mon.imgUrl ? React.createElement("img", {
    src: mon.imgUrl,
    alt: mon.name
  }) : React.createElement("span", {
    className: "text-7xl"
  }, mon.emoji)), React.createElement("h3", {
    className: "mh-disc-rebirth-name"
  }, mon.name, React.createElement("span", null, "が生まれた！")), React.createElement("p", {
    className: "mh-disc-rebirth-note"
  }, "新しいモンスターが仲間になりました。M/B管理の編成に入れると、バトルで使えます。"), React.createElement("div", {
    className: "mh-disc-rebirth-close",
    onClick: e => e.stopPropagation()
  }, React.createElement(ModalCloseButton, {
    onClick: onClose
  }))));
};
const MarketPurchaseSheet = ({
  item,
  balance,
  stackable = false,
  countUnit = '個',
  grantAmount = 0,
  grantUnit = '',
  quantity = 1,
  onQuantity,
  pending = false,
  error = '',
  onConfirm,
  onCancel
}) => {
  const meta = MARKET_CURRENCY_META[marketCurrencyOf(item)];
  const unitCost = Math.max(0, Math.floor(Number(item.cost) || 0));
  const safeBalance = Math.max(0, Math.floor(Number(balance) || 0));
  const affordable = unitCost > 0 ? Math.floor(safeBalance / unitCost) : 0;
  const maxQuantity = stackable ? affordable : Math.min(1, affordable);
  const count = stackable ? Math.min(Math.max(1, Math.floor(Number(quantity) || 1)), Math.max(1, maxQuantity)) : 1;
  const total = unitCost * count;
  const canConfirm = maxQuantity > 0 && !pending;
  return React.createElement(MarketModal, {
    label: `${item.name}の${meta.verb}`,
    border: meta.border,
    onClose: pending ? null : onCancel
  }, React.createElement(MarketModalHead, {
    item: item,
    accent: meta.text
  }), React.createElement(MarketCostumePreview, {
    item: item
  }), React.createElement("div", {
    className: "mt-3 rounded-2xl bg-slate-900 p-3 text-center"
  }, React.createElement("span", {
    className: "block text-[10px] font-bold text-slate-400"
  }, meta.have), React.createElement("strong", {
    className: `mt-1 block text-xl font-black font-mono ${meta.text}`
  }, meta.emoji, " ", safeBalance.toLocaleString())), stackable && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-3 text-center text-[11px] font-black text-slate-300"
  }, meta.verb, "する数"), React.createElement(QuantityStepper, {
    value: count,
    max: maxQuantity,
    unit: countUnit,
    maxClass: meta.max,
    onChange: next => onQuantity && onQuantity(next)
  })), React.createElement("div", {
    className: "mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black"
  }, stackable && React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "単価"), React.createElement("span", null, "1", countUnit, " = ", meta.format(unitCost.toLocaleString()))), grantAmount > 0 && React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, "受け取り"), React.createElement("span", null, (grantAmount * count).toLocaleString(), grantUnit)), React.createElement("div", {
    className: "flex justify-between text-base"
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "合計"), React.createElement("span", {
    className: meta.text
  }, meta.format(total.toLocaleString()))), React.createElement("div", {
    className: "flex justify-between"
  }, React.createElement("span", {
    className: "text-slate-400"
  }, meta.verb, "後"), React.createElement("span", {
    className: meta.text
  }, "残り", meta.format(Math.max(0, safeBalance - total).toLocaleString())))), maxQuantity <= 0 && React.createElement("p", {
    className: "mt-2 text-center text-[12px] font-black text-red-300"
  }, meta.label, "が足りません"), error && React.createElement("p", {
    className: "mt-2 text-center text-[11px] font-black text-red-300"
  }, error), React.createElement("div", {
    className: "mt-3 grid grid-cols-1 gap-2"
  }, React.createElement("button", {
    type: "button",
    disabled: !canConfirm,
    onClick: () => onConfirm && onConfirm(count),
    className: `mh-button mh-button-primary min-h-[52px] rounded-2xl font-black active:scale-[.98] disabled:bg-slate-800 disabled:text-slate-500 ${meta.button}`
  }, meta.verb, "する"), React.createElement(MarketModalClose, {
    onClick: onCancel,
    label: "キャンセル",
    disabled: pending
  })));
};
const imagePreloadQueue = (() => {
  const queued = new Set();
  const urgentPending = [];
  const pending = [];
  let active = 0;
  let scheduled = false;
  let yieldingSince = 0;
  let gaveUp = false;
  const MAX_CONCURRENT = 2;
  const LOW_CONCURRENT = 1;
  const YIELD_RETRY_MS = 300;
  const YIELD_MAX_MS = 8000;
  const scheduleIdle = callback => {
    if (typeof window.requestIdleCallback === 'function') return window.requestIdleCallback(callback, {
      timeout: 500
    });
    return window.setTimeout(() => callback({
      didTimeout: true,
      timeRemaining: () => 0
    }), 32);
  };
  const screenImagesLoading = () => {
    try {
      const h = window.innerHeight || 0,
        w = window.innerWidth || 0;
      for (const im of document.images) {
        if (im.complete) continue;
        const r = im.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < h && r.left < w) return true;
      }
    } catch (e) {}
    return false;
  };
  const start = (url, low = false) => {
    active += 1;
    const image = new Image();
    let settled = false;
    let watch = 0;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (watch) window.clearInterval(watch);
      image.onload = null;
      image.onerror = null;
      active -= 1;
      requestRun();
    };
    if (low) watch = window.setInterval(() => {
      if (settled || gaveUp || !screenImagesLoading()) return;
      try {
        image.src = '';
      } catch (e) {}
      pending.unshift(url);
      finish();
    }, 150);
    image.onload = () => {
      if (!low && typeof image.decode === 'function') image.decode().catch(() => {}).then(finish);else finish();
    };
    image.onerror = finish;
    image.src = url;
    if (image.complete) image.onload();
  };
  const run = () => {
    scheduled = false;
    while (active < MAX_CONCURRENT && urgentPending.length) start(urgentPending.shift());
    if (urgentPending.length || !pending.length || active >= LOW_CONCURRENT) return;
    const loading = screenImagesLoading();
    if (!loading) gaveUp = false;
    if (loading && !gaveUp) {
      const now = Date.now();
      if (!yieldingSince) yieldingSince = now;
      if (now - yieldingSince < YIELD_MAX_MS) {
        scheduled = true;
        window.setTimeout(() => {
          scheduled = false;
          requestRun();
        }, YIELD_RETRY_MS);
        return;
      }
      gaveUp = true;
    }
    yieldingSince = 0;
    start(pending.shift(), true);
  };
  const requestRun = () => {
    if (scheduled) return;
    if (!urgentPending.length && (!pending.length || active >= LOW_CONCURRENT)) return;
    if (urgentPending.length && active >= MAX_CONCURRENT) return;
    scheduled = true;
    scheduleIdle(run);
  };
  return {
    add(urls, {
      urgent = false
    } = {}) {
      const additions = [];
      (Array.isArray(urls) ? urls : [urls]).forEach(url => {
        if (typeof url !== 'string' || !url || queued.has(url)) return;
        queued.add(url);
        additions.push(url);
      });
      if (urgent) urgentPending.push(...additions);else pending.push(...additions);
      requestRun();
    }
  };
})();
const IMAGE_KEEP_MAX = 300;
const IMAGE_KEEP_BUDGET_MB = 88,
  IMAGE_KEEP_BUDGET_PC_MB = 176,
  IMAGE_KEEP_CARRY_MB = 20;
const imageKeepAlive = (() => {
  const held = new Map();
  const MB = 1048576;
  const lowMem = (() => {
    try {
      if (typeof navigator === 'undefined') return false;
      const ua = String(navigator.userAgent || '');
      if (/Android|iPhone|iPad|iPod/i.test(ua) || /Macintosh/i.test(ua) && Number(navigator.maxTouchPoints) > 1) return true;
      const gb = Number(navigator.deviceMemory);
      return Number.isFinite(gb) && gb > 0 && gb <= 4;
    } catch (e) {
      return false;
    }
  })();
  const budget = () => (lowMem ? IMAGE_KEEP_BUDGET_MB : IMAGE_KEEP_BUDGET_PC_MB) * MB;
  const bytesOf = im => (im.naturalWidth || 0) * (im.naturalHeight || 0) * 4;
  const heldBytes = () => {
    let n = 0;
    for (const im of held.values()) n += bytesOf(im);
    return n;
  };
  const shown = () => {
    const out = new Set();
    try {
      for (const im of document.images) {
        const u = im.currentSrc || im.src;
        if (u) out.add(u);
      }
      for (const el of document.querySelectorAll('[style*="url("]')) {
        const st = el.getAttribute('style') || '';
        for (const m of st.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
          try {
            out.add(new URL(m[1], document.baseURI).href);
          } catch (e) {}
        }
      }
    } catch (e) {}
    return out;
  };
  const trim = limit => {
    let total = heldBytes();
    if (total <= limit) return;
    const on = shown();
    for (const [url, im] of held) {
      if (total <= limit) break;
      if (on.has(url)) continue;
      total -= bytesOf(im);
      held.delete(url);
    }
  };
  let trimTimer = 0;
  const trimSoon = () => {
    if (trimTimer || typeof setTimeout !== 'function') return;
    trimTimer = setTimeout(() => {
      trimTimer = 0;
      trim(budget());
    }, 2000);
  };
  const keep = (url, crossOrigin) => {
    if (!url || typeof url !== 'string' || url.startsWith('data:') || url.startsWith('blob:')) return;
    const had = held.get(url);
    if (had) {
      held.delete(url);
      held.set(url, had);
      trimSoon();
      return;
    }
    try {
      const im = new Image();
      if (crossOrigin != null) im.crossOrigin = crossOrigin;
      im.src = url;
      held.set(url, im);
    } catch (e) {
      return;
    }
    while (held.size > IMAGE_KEEP_MAX) held.delete(held.keys().next().value);
    trimSoon();
  };
  try {
    MEM_HELD.add('握る絵', heldBytes, {
      on: '*',
      release: () => trim(IMAGE_KEEP_CARRY_MB * MB)
    });
  } catch (e) {}
  const fromImg = im => {
    if (im.loading === 'lazy' && !im.complete) return;
    keep(im.currentSrc || im.src, im.getAttribute('crossorigin'));
  };
  const URL_IN_STYLE = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
  const fromStyle = el => {
    const st = el.getAttribute('style');
    if (!st || st.indexOf('url(') < 0) return;
    for (const m of st.matchAll(URL_IN_STYLE)) {
      try {
        keep(new URL(m[1], document.baseURI).href, null);
      } catch (e) {}
    }
  };
  const scan = node => {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'IMG') fromImg(node);else fromStyle(node);
    if (!node.firstElementChild) return;
    node.querySelectorAll('img').forEach(fromImg);
    node.querySelectorAll('[style*="url("]').forEach(fromStyle);
  };
  const start = () => {
    try {
      const target = document.body || document.documentElement;
      if (!target) return;
      new MutationObserver(list => {
        for (const m of list) {
          if (m.type === 'attributes') {
            if (m.target.tagName === 'IMG') fromImg(m.target);
          } else m.addedNodes.forEach(scan);
        }
      }).observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['src', 'srcset']
      });
      scan(target);
      target.addEventListener('load', e => {
        if (e.target && e.target.tagName === 'IMG') fromImg(e.target);
      }, true);
    } catch (e) {}
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof MutationObserver === 'function' && typeof Image !== 'undefined') {
    if (document.body) start();else document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  }
  const release = urls => {
    (urls || []).forEach(u => {
      try {
        held.delete(new URL(u, document.baseURI).href);
      } catch (e) {}
    });
  };
  return {
    size: () => held.size,
    release
  };
})();
const TUTORIAL_SEEN_KEY = 'mh_tutorial_seen_v1';
const BATTLE_TUTORIAL_SEEN_KEY = 'mh_battle_tutorial_seen_v1';
const BATTLE_TUTORIAL_GUIDE_SHOWN_KEY = 'mh_battle_tutorial_guide_shown_v1';
const BATTLE_TUTORIAL_FIRST_KEY = 'mh_battle_tutorial_first_v1';
const BATTLE_TUTORIAL_MORE_KEY = 'mh_battle_tutorial_more_v1';
const normalizeBattleTutorialFirst = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const h = r.hints && typeof r.hints === 'object' && !Array.isArray(r.hints) ? r.hints : {};
  return {
    done: r.done === true,
    at: Number.isFinite(Number(r.at)) ? Number(r.at) : 0,
    hints: {
      system: h.system === true,
      mode: h.mode === true,
      difficulty: h.difficulty === true
    }
  };
};
const normalizeBattleTutorialMore = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return {
    offered: r.offered === true,
    done: r.done === true,
    declined: r.declined === true
  };
};
const RHYTHM_TUTORIAL_SEEN_KEY = 'mh_rhythm_tutorial_seen_v1';
const DAILY_MASU_ADVICE_KEY = 'mh_daily_masu_advice_date_v1';
const UPDATE_NOTICE_SEEN_KEY = 'mh_seen_update_notices_v1';
const UPDATE_NOTICE_COVERS_UNLOCK = Object.freeze({
  update_notice_species_challenge_v1: 'unlock_species_challenge_v1'
});
const NOTICE_DESTINATIONS = {
  market: 'BREEDER_MARKET',
  battle: 'BATTLE_MODE_SELECT',
  training: 'TRAINING_INFO'
};
const noticeDestinationState = destination => NOTICE_DESTINATIONS[destination] || (typeof destination === 'string' && /^[A-Z][A-Z0-9_]*$/.test(destination) ? destination : null);
const UPDATE_NOTICE_LOGIN_LIMIT = 3;
const normalizeSeenUpdateNoticeIds = value => [...new Set((Array.isArray(value) ? value : []).filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
const updateNoticeOpenNow = (notice, nowMs) => {
  if (!notice) return false;
  if (notice.notifyFrom == null && notice.notifyUntil == null) return notice.enabled === true;
  return typeof assistantNoticeWithinPeriod === 'function' ? assistantNoticeWithinPeriod(notice, Number.isFinite(nowMs) ? nowMs : Date.now()) : notice.enabled === true;
};
const availableUpdateNotices = ({
  debug = false,
  nowMs = null
} = {}) => (typeof ASSISTANT_UPDATE_NOTICES !== 'undefined' && ASSISTANT_UPDATE_NOTICES || []).filter(notice => notice && updateNoticeOpenNow(notice, nowMs) && typeof notice.id === 'string' && !HIDDEN_UPDATE_NOTICE_IDS.has(notice.id) && (debug ? notice.debugOnly === true : notice.debugOnly !== true));
const planUpdateNoticesForLogin = (notices, seenIds) => {
  const seen = normalizeSeenUpdateNoticeIds(seenIds);
  const all = Array.isArray(notices) ? notices : [];
  const openIds = new Set(all.map(notice => notice && notice.id));
  const isSuperseded = notice => !!notice && typeof notice.supersededBy === 'string' && openIds.has(notice.supersededBy);
  const unseenAll = all.filter(notice => !seen.includes(notice.id));
  const superseded = unseenAll.filter(isSuperseded);
  const unseen = unseenAll.filter(notice => !isSuperseded(notice));
  return {
    queue: unseen.slice(0, UPDATE_NOTICE_LOGIN_LIMIT),
    seen: normalizeSeenUpdateNoticeIds([...seen, ...superseded.map(notice => notice.id), ...unseen.slice(UPDATE_NOTICE_LOGIN_LIMIT).map(notice => notice.id)])
  };
};
const localCalendarDate = (now = new Date()) => {
  const d = now instanceof Date ? now : new Date(now);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const rhythmSongFullName = song => song && song.subtitle ? `${song.displayName} ${song.subtitle}` : song ? song.displayName : '';
const rhythmAbilityEffectText = ability => {
  if (!ability) return '';
  if (ability.id === 'GENKI') return `取るとライフが +${ability.lifeGain}`;
  if (ability.id === 'MUTEKI') return `${Math.round(ability.durationMs / 1000)}秒のあいだライフが減らない`;
  if (ability.id === 'GAMAN') return `${Math.round(ability.durationMs / 1000)}秒のあいだライフの減りが${Math.round((1 - ability.reduceRate) * 100)}%小さくなる`;
  if (ability.id === 'HISSHI') return `${Math.round(ability.durationMs / 1000)}秒のあいだ、GREAT・EXCELLENTの判定がMARVELOUSになる`;
  if (ability.id === 'ITAZURA') return `${Math.round(ability.durationMs / 1000)}秒のあいだ、BAD・MISSでもライフが減らず、コンボも切れない`;
  if (ability.id === 'KONJO') return `倒れたときに1度だけライフ${ability.reviveLife}で復活（持っているときにもう1度取るとライフ +${ability.stockLifeGain}）`;
  return '';
};
const helpDataRows = id => {
  const marketItems = typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS || [];
  const skipIds = new Set(Object.values(SKIP_TICKETS));
  switch (id) {
    case 'difficulties':
      return Object.values(DIFFICULTY_SETTINGS).map(s => [s.label, `敵×${s.power} ／ スコア×${s.score} ／ ダイヤ×${s.gold}`]);
    case 'tacticsEnemyActions':
      return (typeof TACTICS_ACTION_DEFINITIONS !== 'undefined' ? TACTICS_ACTION_DEFINITIONS : []).filter(action => action.type !== 'WAIT' && action.type !== 'MOVE').map(action => [action.category, action.multiplier > 0 ? `威力 ×${action.multiplier}${action.hits > 1 ? `（${action.hits}ヒット）` : ''}` : 'ダメージなし']);
    case 'tacticsExSkills':
      return Object.keys(typeof TACTICS_EX_SKILLS !== 'undefined' && TACTICS_EX_SKILLS || {}).filter(monId => typeof ALL_PLAYER_MONSTERS === 'undefined' || !!ALL_PLAYER_MONSTERS[monId]).flatMap(monId => {
        const def = tacticsExDefOf(monId);
        const monName = (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[monId] || {}).name || monId;
        const rowOf = (d, role) => {
          const duration = d.duration === 'turns' ? `${d.turns}ターン` : {
            turn: 'そのターン',
            wave: 'そのWAVE',
            style: '選び直すまで'
          }[d.duration] || '';
          return [`${monName}「${d.name}」${role}`, `${d.unlimited ? '無制限' : `1ラン${d.maxUses}回`} ／ ${d.withCards ? 'カードと併用可' : 'そのモンスターはカード不可'} ／ ${duration}`];
        };
        const support = def.supportKey && TACTICS_EX_SKILLS[def.supportKey] ? tacticsExDefOf(def.supportKey) : null;
        return support ? [rowOf(def, '(勇者のとき)'), rowOf(support, '(供モンのとき)')] : [rowOf(def, '')];
      });
    case 'tacticsHateGains':
    case 'tacticsHateTypes':
    case 'tacticsHateOdds':
      return typeof tacticsHateHelpRows === 'function' ? tacticsHateHelpRows(id) : [];
    case 'raidJackTiersA':
      return (typeof RAID_JACK_A_TIERS !== 'undefined' ? RAID_JACK_A_TIERS : []).map(t => [t.name, `ライフ ${t.hp.toLocaleString()} ／ 技${t.actionCount}本`]);
    case 'raidJackTiersB':
      return (typeof RAID_JACK_B_TIERS !== 'undefined' ? RAID_JACK_B_TIERS : []).map(t => [t.name, `ライフ ${t.hp.toLocaleString()} ／ 技${t.actionCount}本`]);
    case 'proQuickLoops':
      {
        const row = (label, id, ex = null) => [label, `10WAVE完走 ${proQuickLoopsFor(10, id, ex).toLocaleString()}周 ／ 5WAVEクリア ${proQuickLoopsFor(5, id, ex).toLocaleString()}周`];
        return [...Object.entries(DIFFICULTY_SETTINGS).map(([id, s]) => row(s.label, id)), ...EXTREME_DIFFICULTIES.map(s => row(s.label, 'Normal', s.id))];
      }
    case 'cardBeatPointRewards':
      {
        if (typeof CARD_AI_LEVELS === 'undefined' || typeof CARD_LEVEL_ORDER === 'undefined') return [];
        const label = lv => typeof CARD_LEVEL_LABEL !== 'undefined' && CARD_LEVEL_LABEL[lv] || lv.toUpperCase();
        const lose = lv => typeof cardLosePoint === 'function' ? cardLosePoint(CARD_AI_LEVELS[lv]) : 0;
        const rows = CARD_LEVEL_ORDER.map(lv => [`フリー対戦 ${label(lv)}`, `勝ち ${CARD_AI_LEVELS[lv].point} ／ 負け ${lose(lv)}`]);
        if (typeof CARD_PVP_REWARD !== 'undefined') {
          const x = CARD_PVP_REWARD.x || 1;
          rows.push(['マルチ対戦', `勝ち ${CARD_PVP_REWARD.win.point * x} ／ 負け ${CARD_PVP_REWARD.lose.point * x}`]);
        }
        return rows;
      }
    case 'cardPacks':
      if (typeof CARD_PACKS === 'undefined') return [];
      return CARD_PACKS.map(pack => {
        const species = typeof cardPackSpeciesLabel === 'function' && typeof CARD_BATTLE_DATA !== 'undefined' && CARD_BATTLE_DATA ? cardPackSpeciesLabel(CARD_BATTLE_DATA, pack) : pack.species.join('・');
        const kira = `キラ${pack.rarity.kira}%${pack.rarity.alt ? `・レアキラ${pack.rarity.alt}%` : ''}`;
        return [pack.name, `${species} ／ ${kira}`];
      });
    case 'monsterLineages':
      return dexMonsterList().map(mon => {
        const {
          main,
          sub
        } = monsterLineageOf(mon.id);
        return [mon.name, `${main.name} × ${sub.name}（${monsterCategoryName(monsterCategoryOf(mon.id))}）`];
      });
    case 'rhythmWeeklyRewards':
      return Array.from({
        length: RHYTHM_WEEKLY_REWARD_RANKS
      }, (_, index) => {
        const reward = rhythmWeeklyRewardForRank(index + 1);
        return [`${index + 1}位`, `${HERO_PROOF_SHARD_ITEM.emoji} ${HERO_PROOF_SHARD_ITEM.name}×${reward.count}` + ` ／ 💗 虹のプシュケー×${reward.psyche.toLocaleString()}` + ` ／ 💎 ダイヤ×${reward.gold.toLocaleString()}` + ` ／ 🎵 ビートP×${reward.beatPoint.toLocaleString()}`];
      });
    case 'rhythmEventPlayBonus':
      return (typeof rhythmScoredDifficultyIds === 'function' ? rhythmScoredDifficultyIds() : RHYTHM_DEMO_DIFFICULTY_IDS).map(id => [RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id, rhythmEventPlayBonusPercentText(id)]);
    case 'extremeDifficulties':
      return PUBLIC_EXTREME_DIFFICULTIES.map(s => [s.label, s.available ? `敵×${s.power} ／ スコア×${s.score} ／ 経験値×${s.xp} ／ ダイヤ×${s.gold} ／ 虹のプシュケー ${s.psyche}個` : '？？？（未実装）']);
    case 'speciesChallengeLineages':
      return speciesChallengeLineages().map(lineage => {
        const members = dexMonsterList().filter(mon => monsterLineageOf(mon.id).main.id === lineage.id);
        const allyMax = Math.max(0, members.length - 1);
        return [`${lineage.name}種`, `${members.map(mon => mon.name).join('・')}（勇者モン1体＋供モン最大${allyMax}体）`];
      });
    case 'speciesChallengeRewards':
      return SPECIES_CHALLENGE_DIFFICULTY_IDS.map(id => {
        const setting = DIFFICULTY_SETTINGS[id] || ALL_EXTREME_DIFFICULTIES.find(s => s.id === id);
        return [setting?.label || id, `初回クリアで 超越の実 ×${speciesChallengeFirstClearReward(id)}`];
      });
    case 'levelUpPointMultipliers':
      {
        return [[`Lv.1 → ${ENHANCE_POINT_DOUBLE_LEVEL}`, 'レベルアップ1回につき 強化ポイント 1'], [`Lv.${ENHANCE_POINT_DOUBLE_LEVEL} → ${ENHANCE_POINT_TRIPLE_LEVEL}（虹★4）`, 'レベルアップ1回につき 強化ポイント 2'], [`Lv.${ENHANCE_POINT_TRIPLE_LEVEL} → ${MAX_MASU_LEVEL_CAP}（虹★5）`, 'レベルアップ1回につき 強化ポイント 3']];
      }
    case 'teachings':
      return (typeof TEACHING_CARDS !== 'undefined' && TEACHING_CARDS || []).filter(card => typeof teachingCardReleased !== 'function' || teachingCardReleased(card)).map(card => [card.baseName, `${card.desc}（消費ガッツ ${card.guts}）`]);
    case 'skipTickets':
      return marketItems.filter(item => skipIds.has(item.id)).map(item => [item.name, `${DIFFICULTY_SETTINGS[item.skipDifficulty]?.label || item.skipDifficulty} で使える ／ マーケット ${item.cost.toLocaleString()}ダイヤ`]);
    case 'items':
      return marketItems.filter(item => item.type === 'item' && !skipIds.has(item.id)).map(item => [item.name, `${item.shop === false ? 'マーケットでは買えない' : `${item.cost.toLocaleString()}ダイヤ`} ／ ${item.desc || ''}`]);
    case 'psycheRewards':
      return Object.entries(DIFFICULTY_SETTINGS).map(([key, setting]) => [setting.label, `クリアで ${clearPsycheReward(key)} 個`]);
    case 'loginBonus':
      return (typeof LOGIN_BONUS_REWARDS !== 'undefined' && LOGIN_BONUS_REWARDS || []).map((rewards, i) => [`${i + 1}日目`, rewards.map(giftRewardText).join(' ／ ')]);
    case 'monsakuRanks':
      {
        const ranks = typeof MASMON_CALC !== 'undefined' && Array.isArray(MASMON_CALC.RANKS) ? MASMON_CALC.RANKS : [];
        if (ranks.length === 0) return [['評価', '最終の総合力で決まります']];
        return ranks.map(([key, min], i, all) => [key, all[i + 1] ? `${min.toLocaleString()} 〜 ${(all[i + 1][1] - 1).toLocaleString()}` : `${min.toLocaleString()} 〜`]);
      }
    case 'monsakuAssists':
      {
        const T3 = globalThis.MONHERO_SUCCESS_ASSIST;
        if (T3 && T3.VERSION === 3 && Array.isArray(T3.LIST)) return T3.LIST.filter(a => a.from === 'core').map(a => [`${a.icon} ${a.name}`, (a.max > 1 ? `1目盛り ${T3.valueText(a.id, 1)}・${a.pt}ポイント ／ 最大 ${T3.valueText(a.id, a.max)}(${a.cost[a.max - 1]}ポイント)` : `${T3.valueText(a.id, 1)} ／ ${a.pt}ポイント`) + (typeof T3.capNote === 'function' && T3.capNote(a.id) ? ` ／ ${T3.capNote(a.id).replace(/^\(|\)$/g, '')}` : '')]);
        const list = globalThis.MONHERO_SUCCESS && globalThis.MONHERO_SUCCESS.ASSISTS || null;
        if (!list || typeof list !== 'object') return [['アシスト能力', '育て終えたとき、画面で選べます']];
        return Object.values(list).filter(a => a && a.name && Array.isArray(a.v) && Array.isArray(a.cost)).map(a => [a.name, `段1〜${a.v.length} ／ ポイント ${a.cost.join('・')}`]);
      }
    case 'monsakuBuffs':
      {
        const B = globalThis.MONHERO_SUCCESS_EVENTS && globalThis.MONHERO_SUCCESS_EVENTS.BUFFS;
        if (!B || typeof B !== 'object') return [['ひとときの状態', '育成中の出来事で付きます']];
        return Object.values(B).filter(b => b && b.name).map(b => [`${b.icon} ${b.name}(${b.left > 0 ? `${b.left}ターン` : '次の修行まで'})`, `${b.good === false ? '悪い: ' : '良い: '}${b.text}`]);
      }
    case 'masuCosts':
      return [['再生', `初回無料・2回目以降 ${REGENERATION_COST} ダイヤ`], ['合体（技継承なし）', '0 ダイヤ'], ['合体（技継承あり）', `${FUSION_INHERIT_COST} ダイヤ`], ['限界突破', `絆Lv × ${REBIRTH_COST_PER_LEVEL} ダイヤ`], ['転生', `絆Lv × ${REBIRTH_COST_PER_LEVEL} ダイヤ`], ['寄付', 'かからない（逆に累計絆経験値と同じ数のダイヤを受け取れる）']];
    case 'assistantBond':
      {
        const callUnlockLv = typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL || 6;
        const list = (typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST || []).filter(who => typeof assistantReleased !== 'function' || assistantReleased(who.id));
        const base = typeof ASSISTANT_BOND_LEVELS !== 'undefined' && ASSISTANT_BOND_LEVELS || [];
        return base.map(s => {
          const per = list.map(who => {
            const stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(s.level, who.id) : s;
            const call = s.level >= callUnlockLv ? '自由に設定' : String(stage.call).replace('{name}', 'あなたの名前');
            return `${who.name}「${stage.title}」呼び方 ${call}`;
          }).join(' ／ ');
          return [`Lv.${s.level}`, `${s.need} から ／ ${per}`];
        });
      }
    case 'profileFrames':
      return ((typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []) || []).map(frame => {
        const unlock = typeof profileFrameUnlock === 'function' ? profileFrameUnlock(frame) : null;
        const who = unlock && typeof assistantById === 'function' ? assistantById(unlock.assistantId) : null;
        const sales = typeof profileFrameSales === 'function' ? profileFrameSales(frame) : [];
        const cond = typeof profileFrameCondition === 'function' ? profileFrameCondition(frame) : null;
        const label = sale => `${PROFILE_FRAME_SHOPS[sale.shop].label} ${sale.cost.toLocaleString()}P`;
        const gated = sales.filter(sale => cond && typeof profileFrameConditionFor === 'function' && profileFrameConditionFor(frame, sale.shop));
        const free = sales.filter(sale => !gated.includes(sale));
        const gift = typeof profileFrameGift === 'function' ? profileFrameGift(frame) : null;
        const giftHow = gift === 'raidJackEnding' ? 'レイド「カボチャの大王ジャック」に参加した人へ、イベントの終わりのお話のあとにプレゼントで届くことがあります。' : '';
        const how = giftHow ? giftHow : unlock ? `${who && who.name || ''}との仲良し度 Lv${unlock.bondLevel}でもらえます。` : sales.length && cond && cond.kind === 'raidJackBossDown' ? `${cond.text}（マーケットの${sales.map(label).join(' か ')}）。` : sales.length ? `${gated.length ? `「${cond.text}」を達成すると、マーケットの${gated.map(label).join(' か ')}で買えます。${free.length ? `${free.map(label).join(' か ')}なら条件なしで買えます。` : ''}` : `マーケットの${free.map(label).join(' か ')}で買えます。`}` : '初めから選べます。';
        return [frame.name, `${how}${frame.desc ? ` ${frame.desc}` : ''}`];
      });
    case 'assistants':
      return (typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST || []).filter(who => typeof assistantReleased !== 'function' || assistantReleased(who.id)).map(who => [who.name, `${who.tagline || ''}${who.intro ? ` ／ ${who.intro}` : ''}`]);
    case 'monsterPower':
      return [['ライフ 1', `+${MONSTER_POWER_STAT_WEIGHT.hp}`], ['ちから 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.atk * 100) / 100}（強化P1つ=ちから+${STAT_POINT_GAIN.atk} で +10）`], ['丈夫さ 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.def * 100) / 100}（強化P1つ=丈夫さ+${STAT_POINT_GAIN.def} で +10）`], ['ガッツ 1', `+${Math.round(MONSTER_POWER_STAT_WEIGHT.guts * 100) / 100}（強化P1つ=ガッツ+${STAT_POINT_GAIN.guts} で +10）`], ['間合い適性', DIST_APTITUDE_GRADES.slice().reverse().map(g => `${g} ${MONSTER_POWER_APTITUDE[g] > 0 ? '+' : ''}${MONSTER_POWER_APTITUDE[g]}`).join(' ／ ') + '（4距離全てを合計）'], ['固有技を1つ持つ', `+${MONSTER_POWER_UNIQUE_OWNED}（Lv0でも付く。継承した固有技も同じ）`], ['固有技の強化Lv 1段階', `+${Math.round(MONSTER_POWER_UNIQUE_PER_LEVEL * 100) / 100}（3段階でちょうど+200）`]];
    case 'assistantBondRewards':
      return Object.entries(typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS || {}).map(([lv, rewards]) => [`Lv.${lv}`, rewards.map(r => typeof giftRewardText === 'function' ? giftRewardText(r) : '').join(' ／ ')]);
    case 'assistantBondActions':
      return Object.values(typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS || {}).filter(x => typeof releasedForPlayers !== 'function' || releasedForPlayers(x)).map(x => [x.label, `1回 +${x.amount} ／ 1日 ${x.dailyMax} まで`]);
    case 'rhythmDifficultyRanks':
      return (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES : []).filter(d => typeof RHYTHM_DIFFICULTIES !== 'undefined' && RHYTHM_DIFFICULTIES.some(x => x.id === d.id) || typeof rhythmDemoSongs !== 'undefined' && rhythmDemoSongs(RHYTHM_SONGS).some(song => song.difficulties?.[d.id]?.notes?.length > 0)).map(d => [d.id, `満点 ${d.maxScore.toLocaleString()}点 → 上限ランク ${rhythmRankForScore(d.maxScore)}`]);
    case 'rhythmHellEntry':
      {
        const entry = typeof rhythmHellEntrySong === 'function' ? rhythmHellEntrySong() : null;
        return entry ? [['初めての HELL', `「${entry.name}」Lv.${entry.level} から(HELL の中で1番やさしい曲)`]] : [];
      }
    case 'rhythmHellSongs':
      {
        const allSongs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
        const songs = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(allSongs) : allSongs;
        const hell = typeof RHYTHM_HELL_CHARTS !== 'undefined' ? RHYTHM_HELL_CHARTS : {};
        return songs.map(song => {
          const chart = song && hell[song.songId];
          if (!chart || !Number.isFinite(chart.level)) return null;
          return [song.displayName || song.songId, `Lv.${chart.level} ／ ${chart.totalNotes}ノーツ`];
        }).filter(Boolean);
      }
    case 'rhythmDemoSongLevels':
      {
        const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
        const song = typeof rhythmDemoSong !== 'undefined' ? rhythmDemoSong(songs) : null;
        if (!song) return [];
        const ids = typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
        const labels = typeof RHYTHM_DEMO_DIFFICULTY_LABELS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_LABELS : {};
        return ids.map(id => {
          const chart = song.difficulties[id];
          if (!chart) return null;
          const note = labels[id] && labels[id].note || '';
          return [labels[id] && labels[id].name || id, `Lv.${chart.level} ／ ${chart.totalNotes}ノーツ${note ? ` ／ ${note}` : ''}`];
        }).filter(Boolean);
      }
    case 'rhythmDemoSongList':
      {
        const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
        const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
        const ids = typeof RHYTHM_SELECTABLE_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_SELECTABLE_DIFFICULTY_IDS : typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
        return list.map(song => {
          const charts = ids.map(id => song.difficulties[id]).filter(chart => chart && chart.notes && chart.notes.length > 0);
          if (!charts.length) return null;
          const levels = charts.map(chart => Number(chart.level) || 0);
          const length = typeof rhythmSongLengthLabel !== 'undefined' ? rhythmSongLengthLabel(song, charts[0]) : '';
          const name = rhythmSongFullName(song);
          return [name, `Lv.${Math.min(...levels)}〜${Math.max(...levels)} ／ ${charts.length}難易度${length ? ` ／ ${length}` : ''}`];
        }).filter(Boolean);
      }
    case 'rhythmDifficultySpread':
      {
        const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
        const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
        const ids = typeof RHYTHM_SELECTABLE_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_SELECTABLE_DIFFICULTY_IDS : typeof RHYTHM_DEMO_DIFFICULTY_IDS !== 'undefined' ? RHYTHM_DEMO_DIFFICULTY_IDS : [];
        return ids.map(id => {
          const entries = list.map(song => ({
            song,
            chart: song.difficulties[id]
          })).filter(entry => entry.chart && entry.chart.notes && entry.chart.notes.length > 0 && Number.isFinite(Number(entry.chart.level)) && Number(entry.chart.level) > 0);
          if (!entries.length) return null;
          const levels = entries.map(entry => Number(entry.chart.level));
          const low = entries[levels.indexOf(Math.min(...levels))];
          const high = entries[levels.indexOf(Math.max(...levels))];
          return [id, `Lv.${Math.min(...levels)}〜${Math.max(...levels)}` + `（やさしい順の先頭: ${rhythmSongFullName(low.song)} ／ 1番重い: ${rhythmSongFullName(high.song)}）`];
        }).filter(Boolean);
      }
    case 'rhythmSongArtwork':
      {
        const songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : [];
        const list = typeof rhythmDemoSongs !== 'undefined' ? rhythmDemoSongs(songs) : [];
        const artOf = song => typeof rhythmSongArtSrc !== 'undefined' ? rhythmSongArtSrc(song) : song && typeof song.artwork === 'string' ? song.artwork : '';
        const uses = new Map();
        list.forEach(song => {
          const src = artOf(song);
          if (src) uses.set(src, (uses.get(src) || 0) + 1);
        });
        return list.map(song => {
          const src = artOf(song);
          return [rhythmSongFullName(song), src ? uses.get(src) > 1 ? '絵あり（ほかの曲と同じ絵）' : '絵あり' : '色タイルに曲名の頭文字'];
        });
      }
    case 'rhythmMonsterAbilities':
      {
        const abilities = typeof RHYTHM_MONSTER_ABILITIES !== 'undefined' ? RHYTHM_MONSTER_ABILITIES : {};
        return Object.values(abilities).map(ability => {
          const {
            lineages,
            monsters
          } = rhythmAbilityHolderNames(ability.id);
          return [ability.name, `${rhythmAbilityEffectText(ability)}（主血統: ${lineages.join(' / ')}${monsters.length ? `／${monsters.join('・')}だけはこの能力` : ''}）`];
        });
      }
    case 'missionsDaily':
    case 'missionsWeekly':
    case 'missionsMonthly':
      {
        const type = id === 'missionsDaily' ? 'daily' : id === 'missionsWeekly' ? 'weekly' : 'monthly';
        const defs = (typeof MISSION_DEFS !== 'undefined' && MISSION_DEFS || {})[type] || [];
        return defs.map(m => [m.name, `${m.condition} → ${m.rewards.map(giftRewardText).join(' ／ ')}`]);
      }
    default:
      return [];
  }
};
const HELP_DATA_TITLES = {
  difficulties: '難易度と倍率',
  cardBeatPointRewards: 'MFバトルカードの1戦でもらえるビートP',
  cardPacks: 'パックの弾と入っている種族',
  tacticsEnemyActions: 'タクティクスバトルの敵が使う技',
  raidJackTiersA: 'レイドバトルのジャック(段階別の共有ライフ)',
  raidJackTiersB: 'グランドスラムのジャック(段階別のライフ)',
  tacticsExSkills: 'タクティクスバトルのEXスキル',
  tacticsHateGains: '🔥(ヘイト)の増え方',
  tacticsHateTypes: 'タイプ別の🔥',
  tacticsHateOdds: '狙われやすさの目安',
  proQuickLoops: 'プロモードで入るクイック周回数',
  extremeDifficulties: '極限チャレンジの難易度',
  rhythmEventPlayBonus: 'イベントの回数ボーナス（1回あたり）',
  rhythmWeeklyRewards: '週間ランキングの順位報酬',
  levelUpPointMultipliers: 'レベルアップでもらえる強化ポイント',
  speciesChallengeLineages: '種族チャレンジで選べる種族',
  speciesChallengeRewards: '種族チャレンジの難易度と初回クリア報酬',
  teachings: 'ブリーダーの教え',
  skipTickets: 'スキップチケットの種類',
  items: 'アイテム一覧',
  loginBonus: '7日間のログインボーナス',
  missionsDaily: 'デイリーミッション',
  missionsWeekly: 'ウィークリーミッション',
  missionsMonthly: 'マンスリーミッション',
  masuCosts: '神殿でかかるダイヤ',
  monsakuRanks: '評価のランク(総合力)',
  monsakuAssists: 'アシスト能力の一覧',
  monsakuBuffs: 'ひとときの状態の一覧',
  assistants: '助手の種類',
  profileFrames: '選べるプロフィールフレーム',
  assistantBond: '仲良し度の段階と呼び方',
  assistantBondActions: '仲良し度が増える行動',
  assistantBondRewards: '仲良し度Lvのごほうび(助手ひとりにつき1回)',
  monsterPower: '総合力の内訳',
  monsterLineages: 'モンスターの血統一覧',
  psycheRewards: '難易度別にもらえる虹のプシュケー',
  rhythmDifficultyRanks: 'モンヒロビートの難易度別の満点と上限ランク',
  rhythmHellEntry: '初めての HELL の目安',
  rhythmHellSongs: 'HELL がある曲',
  rhythmDemoSongLevels: '遊べる難易度とレベル',
  rhythmDemoSongList: '先行公開している曲',
  rhythmDifficultySpread: '同じ難易度でも曲でどれだけ違うか',
  rhythmSongArtwork: '曲選びに絵が出る曲',
  rhythmMonsterAbilities: 'モンスターノーツで出る能力'
};
const HELP_NEW_SEEN_KEY = 'mh_help_new_seen_v1';
const helpNewSeenIds = () => {
  try {
    const v = JSON.parse(localStorage.getItem(HELP_NEW_SEEN_KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
};
const helpMarkTopicSeen = topic => {
  if (helpTopicAddedMs(topic) == null) return;
  try {
    const seen = helpNewSeenIds();
    if (!seen.includes(topic.id)) localStorage.setItem(HELP_NEW_SEEN_KEY, JSON.stringify([...seen, topic.id].slice(-200)));
  } catch (e) {}
};
