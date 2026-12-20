const RAID_JACK_EVENT = Object.freeze({
  id: 'raid_jack_2026',
  name: 'カボチャの大王ジャック',
  startAt: '2026-10-05T04:00:00+09:00',
  endAt: '2026-11-01T04:00:00+09:00'
});
const RAID_JACK_BASE = Object.freeze({
  hp: 35000,
  atk: 700
});
const RAID_JACK_LIFE_MULTIPLIER = 10;
const RAID_JACK_TURNS = 20;
const RAID_JACK_FREE_PER_DAY = 3;
const RAID_JACK_A_EX_MAX_USES = 2;
const RAID_JACK_TEACHING_MAX = 3;
const RAID_JACK_ALLY_MAX = 3;
const RAID_JACK_EXTRA_COST_BEAT_P = 300;
const RAID_JACK_STORAGE_KEY = 'mh_raid_jack_v1';
const RAID_JACK_STORY_START_ID = 'raid_jack_story_1b';
const RAID_JACK_STORY_AFTER_TIER = Object.freeze({
  a1: 'raid_jack_story_2',
  a2: 'raid_jack_story_3',
  a3: 'raid_jack_story_4',
  a4: 'raid_jack_story_5',
  a5: 'raid_jack_story_6'
});
const RAID_JACK_ENDING_CLEARED_ID = 'raid_jack_ending_cleared';
const RAID_JACK_ENDING_NOTCLEARED_ID = 'raid_jack_ending_notcleared';
const RAID_JACK_STORY_IDS = Object.freeze([RAID_JACK_STORY_START_ID, ...Object.values(RAID_JACK_STORY_AFTER_TIER), RAID_JACK_ENDING_CLEARED_ID, RAID_JACK_ENDING_NOTCLEARED_ID]);
const raidJackStoryUnlockKey = id => `${String(id).replace(/^raid_jack_/, 'raidJack_').replace(/_([a-z0-9])/g, (m, c) => c.toUpperCase()).replace(/^raidJack(\w)/, (m, c) => 'raidJack' + c.toUpperCase())}Seen`;
const RAID_JACK_BGM_TRACK = 'melo_crazy_party_night_full';
const RAID_JACK_BGM_STATES = Object.freeze(['RAID_JACK', 'RAID_JACK_PREP']);
const RAID_JACK_BATTLE_BGM_TRACK = 'melo_monster';
const RAID_JACK_NORMAL_ART_SCALE = 0.5;
const RAID_JACK_PUMPKIN_ART_SCALE = 0.42;
const RAID_JACK_LEVEL_UP_TURNS = Object.freeze([3, 5, 8, 11]);
const RAID_JACK_UNIQUE_LEVEL_STEP = 2;
const RAID_JACK_TEACHING_MAX_LEVEL = 2;
const RAID_JACK_TURN_GROWTH = 1.05;
const RAID_JACK_TURN_REGEN_STEP = 0.015;
const raidJackGrowthAt = turn => {
  const t = Math.max(1, Math.floor(Number(turn) || 1));
  const steps = t - 1;
  const lifeRate = Math.round((0.1 + RAID_JACK_TURN_REGEN_STEP * steps) * 1000) / 10;
  const levelUps = RAID_JACK_LEVEL_UP_TURNS.filter(n => n <= t).length;
  const next = RAID_JACK_LEVEL_UP_TURNS.find(n => n > t);
  return {
    turn: t,
    steps,
    statPct: Math.round((Math.pow(RAID_JACK_TURN_GROWTH, steps) - 1) * 1000) / 10,
    stepPct: Math.round((RAID_JACK_TURN_GROWTH - 1) * 1000) / 10,
    lifeRate,
    gutsRate: Math.round((lifeRate - 5) * 10) / 10,
    levelUps,
    levelUpMax: RAID_JACK_LEVEL_UP_TURNS.length,
    nextLevelUpTurn: next === undefined ? null : next,
    levelUpNow: RAID_JACK_LEVEL_UP_TURNS.includes(t),
    teachingUpNow: RAID_JACK_LEVEL_UP_TURNS.includes(t) && levelUps <= RAID_JACK_TEACHING_MAX_LEVEL
  };
};
const RAID_JACK_ACTION_IDS = Object.freeze(['rush', 'sweep', 'roar', 'pierce', 'allout']);
const RAID_JACK_SKILL_NAMES = Object.freeze({
  normal: 'カボチャ張り手',
  special: 'めいどのトリート',
  sweep: 'おばけキッス',
  rush: 'ジャックラッシュ',
  pierce: 'かぼちゃ延髄斬り',
  roar: 'ハロウィンナイト',
  allout: 'おばけパレード'
});
const raidJackTier = (id, name, power, actionCount, atkPower = power, hpOverride = null) => {
  const fixedHp = Number.isFinite(hpOverride) && hpOverride > 0 ? Math.round(hpOverride) : null;
  const p = fixedHp ? fixedHp / (RAID_JACK_BASE.hp * RAID_JACK_LIFE_MULTIPLIER) : power;
  return Object.freeze({
    id,
    name,
    power: p,
    actionCount,
    atkPower,
    hp: fixedHp || Math.round(RAID_JACK_BASE.hp * power * RAID_JACK_LIFE_MULTIPLIER),
    atk: Math.round(RAID_JACK_BASE.atk * atkPower)
  });
};
const RAID_JACK_A_ATKS = Object.freeze([350, 500, 600, 800, 1000]);
const RAID_JACK_A_ATK_POWERS = Object.freeze(RAID_JACK_A_ATKS.map(atk => atk / RAID_JACK_BASE.atk));
const RAID_JACK_A_TIERS = Object.freeze([raidJackTier('a1', 'ジャック男爵', 5.0, 3, RAID_JACK_A_ATK_POWERS[0], 1750000), raidJackTier('a2', 'ジャック子爵', 6.5, 4, RAID_JACK_A_ATK_POWERS[1], 3200000), raidJackTier('a3', 'ジャック伯爵', 8.0, 5, RAID_JACK_A_ATK_POWERS[2], 8000000), raidJackTier('a4', 'ジャック公爵', 10.0, 5, RAID_JACK_A_ATK_POWERS[3], 35000000), raidJackTier('a5', 'ジャック大王', 13.0, 5, RAID_JACK_A_ATK_POWERS[4], 80000000)]);
const RAID_JACK_PUMPKIN = raidJackTier('a6', 'ぱんぷきん', 13.0, 5, 1.0, 4550000);
const RAID_JACK_RHYTHM_JUDGMENT_RATES = Object.freeze({
  JUST: 1.0,
  MARVELOUS: 0.95,
  EXCELLENT: 0.70,
  GREAT: 0.50,
  GOOD: 0.25,
  BAD: -0.15,
  MISS: -0.30
});
const RAID_JACK_RHYTHM_BASE = 1000;
const RAID_JACK_RHYTHM_DIFFICULTY_FACTORS = Object.freeze({
  EASY: 0.25,
  NORMAL: 0.40,
  HARD: 0.55,
  EXPERT: 0.75,
  MASTER: 1.0,
  HELL: 1.5
});
const RAID_JACK_RHYTHM_COMBO_PER_COMBO = 0.0005;
const RAID_JACK_RHYTHM_ACHIEVE_FACTORS = Object.freeze({
  NONE: 0.35,
  FULL_COMBO: 0.7,
  ALL_EXCELLENT: 0.9,
  ALL_MARVELOUS: 1.0
});
const RAID_JACK_RHYTHM_DAMAGE_LIMIT = null;
const RAID_JACK_RHYTHM_SEND_MAX = 100000000;
const RAID_JACK_RHYTHM_DAMAGE_PER_JUDGMENT = Object.freeze(Object.fromEntries(Object.entries(RAID_JACK_RHYTHM_DIFFICULTY_FACTORS).map(([id, factor]) => {
  const base = Math.round(RAID_JACK_RHYTHM_BASE * factor);
  return [id, Object.freeze(Object.fromEntries(Object.entries(RAID_JACK_RHYTHM_JUDGMENT_RATES).map(([j, rate]) => [j, Math.round(base * rate)])))];
})));
const raidJackRhythmDamage = input => {
  const i = input && typeof input === 'object' ? input : {};
  if (i.assist === true) return 0;
  const table = RAID_JACK_RHYTHM_DAMAGE_PER_JUDGMENT[i.difficultyId];
  if (!table || !i.judgments || typeof i.judgments !== 'object') return 0;
  const num = v => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  };
  const marvelous = num(i.judgments.MARVELOUS);
  const just = Math.min(marvelous, num(i.precise));
  const counts = {
    JUST: just,
    MARVELOUS: marvelous - just,
    EXCELLENT: num(i.judgments.EXCELLENT),
    GREAT: num(i.judgments.GREAT),
    GOOD: num(i.judgments.GOOD),
    BAD: num(i.judgments.BAD),
    MISS: num(i.judgments.MISS)
  };
  let raw = 0;
  Object.keys(table).forEach(j => {
    raw += counts[j] * table[j];
  });
  if (raw <= 0) return 0;
  const combo = num(i.maxCombo);
  const F = RAID_JACK_RHYTHM_ACHIEVE_FACTORS;
  const achieve = i.allMarvelous === true ? F.ALL_MARVELOUS : i.allExcellent === true ? F.ALL_EXCELLENT : i.fullCombo === true ? F.FULL_COMBO : F.NONE;
  let damage = Math.floor(raw * (1 + combo * RAID_JACK_RHYTHM_COMBO_PER_COMBO) * achieve + 1e-9);
  if (Number.isFinite(RAID_JACK_RHYTHM_DAMAGE_LIMIT)) damage = Math.min(RAID_JACK_RHYTHM_DAMAGE_LIMIT, damage);
  return Math.max(0, Math.min(RAID_JACK_RHYTHM_SEND_MAX, damage));
};
const raidJackRhythmDamageOf = (result, difficulty) => {
  const r = result && typeof result === 'object' ? result : {};
  const tickJust = Math.max(0, Math.floor(Number(r.tickJust) || 0)),
    tickMiss = Math.max(0, Math.floor(Number(r.tickMiss) || 0));
  const judgments = (tickJust || tickMiss) && r.judgments && typeof r.judgments === 'object' ? {
    ...r.judgments,
    MARVELOUS: Math.floor(Number(r.judgments.MARVELOUS) || 0) + tickJust,
    MISS: Math.floor(Number(r.judgments.MISS) || 0) + tickMiss
  } : r.judgments;
  const precise = Math.floor(Number(r.precise) || 0) + tickJust;
  return raidJackRhythmDamage({
    judgments,
    precise,
    maxCombo: r.maxCombo,
    difficultyId: difficulty && difficulty.id,
    assist: r.assist === true,
    fullCombo: r.fullCombo === true,
    allExcellent: r.allExcellent === true,
    allMarvelous: r.allMarvelous === true
  });
};
const raidJackBossDown = totals => !!totals && !!totals.a && !!totals.a[5] && (Number(totals.a[5].total) || 0) >= RAID_JACK_A_TIERS[RAID_JACK_A_TIERS.length - 1].hp;
const RAID_JACK_B_TIERS = Object.freeze([raidJackTier('b1', '初級ジャック', 0.2, 3), raidJackTier('b2', '中級ジャック', 2, 4), raidJackTier('b3', '上級ジャック', 10, 5), raidJackTier('b4', '超級ジャック', 40, 5), raidJackTier('b5', '極級ジャック', 100, 5)]);
const raidJackTiers = kind => kind === 'b' ? RAID_JACK_B_TIERS : RAID_JACK_A_TIERS;
const raidJackTierAt = (kind, index) => {
  const list = raidJackTiers(kind);
  const i = Number.isFinite(index) ? Math.floor(index) : 0;
  return list[Math.min(Math.max(i, 0), list.length - 1)];
};
const raidJackWindowAt = nowMs => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const start = Date.parse(RAID_JACK_EVENT.startAt);
  const end = Date.parse(RAID_JACK_EVENT.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'before';
  if (now < start) return 'before';
  if (now >= end) return 'after';
  return 'open';
};
const raidJackStoryCandidates = (totals, nowMs) => {
  const out = [];
  const a = totals && totals.a ? totals.a : null;
  const defeatedAt = i => !!a && !!a[i + 1] && (Number(a[i + 1].total) || 0) >= RAID_JACK_A_TIERS[i].hp;
  if (a) {
    RAID_JACK_A_TIERS.forEach((t, i) => {
      if (defeatedAt(i)) out.push(RAID_JACK_STORY_AFTER_TIER[t.id]);
    });
  }
  if (raidJackWindowAt(nowMs) === 'after' && a) {
    out.push(defeatedAt(RAID_JACK_A_TIERS.length - 1) ? RAID_JACK_ENDING_CLEARED_ID : RAID_JACK_ENDING_NOTCLEARED_ID);
  }
  return out.filter(Boolean);
};
const RAID_JACK_ENDING_REPLAY_KEY = 'mh_raid_jack_ending_replay_v1';
const RAID_JACK_ENDING_REPLAY_READY = true;
const raidJackEndingReplayIdFor = seenStoryIds => {
  const seen = Array.isArray(seenStoryIds) ? seenStoryIds : [];
  if (seen.includes(RAID_JACK_ENDING_CLEARED_ID)) return RAID_JACK_ENDING_CLEARED_ID;
  if (seen.includes(RAID_JACK_ENDING_NOTCLEARED_ID)) return RAID_JACK_ENDING_NOTCLEARED_ID;
  return null;
};
const RAID_JACK_BOSS_DOWN_KEY = 'mh_raid_jack_boss_down_v1';
const RAID_JACK_FRAME_GIFT_KEY = 'mh_raid_jack_frame_gift_v1';
const RAID_JACK_FRAME_GIFT_FRAME_ID = 'frame_halloween_pumpkin';
const raidJackFrameGift = () => ({
  id: `${RAID_JACK_EVENT.id}_frame_gift`,
  title: 'ハロウィン・ナイトのお礼',
  source: 'raidJack',
  rewards: [{
    type: 'profileFrame',
    frameId: RAID_JACK_FRAME_GIFT_FRAME_ID,
    amount: 1
  }]
});
const raidJackParticipated = raw => {
  const st = raidJackNormalizeState(raw);
  return !!(st.a.day || st.b.day || st.b.total > 0 || st.a.defeated.length || st.b.defeated.length || st.claimed.length || st.pending.length);
};
const raidJackDayKey = nowMs => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const jst = new Date(now + 9 * 3600 * 1000 - 4 * 3600 * 1000);
  return jst.toISOString().slice(0, 10);
};
const raidJackDefaultState = () => ({
  a: {
    day: '',
    used: 0,
    extra: 0,
    defeated: []
  },
  b: {
    day: '',
    used: 0,
    extra: 0,
    defeated: [],
    total: 0
  },
  claimed: [],
  pending: [],
  repaired: false,
  giftsChecked: false
});
const raidJackNormalizeSide = (raw, withTotal) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {
    day: typeof src.day === 'string' ? src.day : '',
    used: Number.isFinite(src.used) && src.used >= 0 ? Math.floor(src.used) : 0,
    extra: Number.isFinite(src.extra) && src.extra >= 0 ? Math.floor(src.extra) : 0,
    defeated: Array.isArray(src.defeated) ? src.defeated.filter(v => typeof v === 'string').slice(0, 16) : []
  };
  if (withTotal) out.total = Number.isFinite(src.total) && src.total >= 0 ? Math.floor(src.total) : 0;
  return out;
};
const raidJackNormalizePending = raw => (Array.isArray(raw) ? raw : []).map(h => {
  const x = h && typeof h === 'object' ? h : {};
  const tier = Number.isFinite(x.tier) ? Math.floor(x.tier) : 0;
  const damage = Number.isFinite(x.damage) ? Math.floor(x.damage) : -1;
  if (typeof x.hitId !== 'string' || !/^[0-9A-Za-z_-]{8,64}$/.test(x.hitId)) return null;
  if (x.kind !== 'a' && x.kind !== 'b') return null;
  if (tier < 1 || tier > 5 || damage < 0 || damage > 100000000) return null;
  return {
    hitId: x.hitId,
    kind: x.kind,
    tier,
    damage,
    defeated: x.defeated === true,
    source: x.source === 'rhythm' || x.source === 'card' ? x.source : 'battle'
  };
}).filter(Boolean).slice(0, 30);
const raidJackNormalizeState = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    a: raidJackNormalizeSide(src.a, false),
    b: raidJackNormalizeSide(src.b, true),
    claimed: Array.isArray(src.claimed) ? src.claimed.filter(v => typeof v === 'string').slice(0, 64) : [],
    pending: raidJackNormalizePending(src.pending),
    repaired: src.repaired === true,
    giftsChecked: src.giftsChecked === true
  };
};
const raidJackRemaining = (side, nowMs) => {
  const s = raidJackNormalizeSide(side, false);
  const today = raidJackDayKey(nowMs);
  const used = s.day === today ? s.used : 0;
  const extra = s.day === today ? s.extra : 0;
  return Math.max(0, RAID_JACK_FREE_PER_DAY + extra - used);
};
const raidJackUnlockedCount = (kind, defeatedIds) => {
  const list = raidJackTiers(kind);
  const defeated = Array.isArray(defeatedIds) ? defeatedIds : [];
  let n = 1;
  for (let i = 0; i < list.length - 1; i += 1) {
    if (defeated.includes(list[i].id)) n = i + 2;else break;
  }
  return n;
};
const raidJackMakeEnemy = (kind, tierIndex, mode, opts = {}) => {
  if (opts.ev === 'xmas') {
    const xt = raidXmasTierAt(kind, tierIndex);
    const base = createBattleEnemy(1, 'Normal', 'Jack', xt.power, 1, {
      mode,
      actionCount: xt.actionCount
    });
    if (!base) return null;
    const after = opts.pumpkin === true && kind === 'a' && tierIndex === RAID_XMAS_A_TIERS.length - 1;
    const t = after ? RAID_XMAS_AFTER_BOSS : xt;
    const sn = RAID_XMAS_SKILL_NAMES;
    return {
      ...base,
      name: t.name,
      maxHp: t.hp,
      hp: t.hp,
      atk: t.atk,
      raidJackTier: xt.id,
      raidXmas: true,
      emoji: '🎅',
      normal: sn.normal,
      special: sn.special,
      actions: {
        ...(base.actions || {}),
        sweep: sn.sweep,
        rush: sn.rush,
        pierce: sn.pierce,
        roar: sn.roar,
        allout: sn.allout
      },
      imgUrl: after ? typeof RAID_XMAS_SANTA_IMG !== 'undefined' ? RAID_XMAS_SANTA_IMG : base.imgUrl : typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : base.imgUrl,
      poseImgUrl: null
    };
  }
  const tier = raidJackTierAt(kind, tierIndex);
  const enemy = createBattleEnemy(1, 'Normal', 'Jack', tier.power, 1, {
    mode,
    actionCount: tier.actionCount
  });
  if (!enemy) return null;
  if (opts.pumpkin === true && kind === 'a' && tierIndex === RAID_JACK_A_TIERS.length - 1) {
    const p = RAID_JACK_PUMPKIN;
    return {
      ...enemy,
      name: p.name,
      maxHp: p.hp,
      hp: p.hp,
      atk: p.atk,
      raidJackTier: tier.id,
      raidJackPumpkin: true,
      imgUrl: typeof PUMPKIN_ICON_IMG !== 'undefined' ? PUMPKIN_ICON_IMG : enemy.imgUrl,
      poseImgUrl: null
    };
  }
  return {
    ...enemy,
    name: tier.name,
    maxHp: tier.hp,
    hp: tier.hp,
    atk: tier.atk,
    raidJackTier: tier.id
  };
};
const raidJackReward = ({
  diamond = 0,
  psyche = 0,
  crystal = 0,
  fruit = 0,
  proof = 0
} = {}) => Object.freeze({
  diamond,
  psyche,
  crystal,
  fruit,
  proof
});
const RAID_JACK_REWARDS = Object.freeze({
  participation: raidJackReward({
    diamond: 30000,
    psyche: 50
  }),
  aClear: Object.freeze([raidJackReward({
    diamond: 100000,
    psyche: 50
  }), raidJackReward({
    diamond: 200000,
    psyche: 60
  }), raidJackReward({
    diamond: 300000,
    psyche: 70
  }), raidJackReward({
    diamond: 400000,
    psyche: 80
  }), raidJackReward({
    diamond: 1000000,
    psyche: 100,
    proof: 5
  })]),
  aRank: Object.freeze([Object.freeze([raidJackReward({
    diamond: 1000000,
    psyche: 3000,
    crystal: 3,
    fruit: 50
  }), raidJackReward({
    diamond: 800000,
    psyche: 2500,
    crystal: 2,
    fruit: 40
  }), raidJackReward({
    diamond: 600000,
    psyche: 2000,
    crystal: 2,
    fruit: 30
  }), raidJackReward({
    diamond: 400000,
    psyche: 1500,
    crystal: 1,
    fruit: 20
  }), raidJackReward({
    diamond: 200000,
    psyche: 1000,
    crystal: 1,
    fruit: 10
  })]), Object.freeze([raidJackReward({
    diamond: 2000000,
    psyche: 6000,
    crystal: 6,
    fruit: 100
  }), raidJackReward({
    diamond: 1600000,
    psyche: 5000,
    crystal: 4,
    fruit: 80
  }), raidJackReward({
    diamond: 1200000,
    psyche: 4000,
    crystal: 4,
    fruit: 60
  }), raidJackReward({
    diamond: 800000,
    psyche: 3000,
    crystal: 2,
    fruit: 40
  }), raidJackReward({
    diamond: 400000,
    psyche: 2000,
    crystal: 2,
    fruit: 20
  })]), Object.freeze([raidJackReward({
    diamond: 3000000,
    psyche: 8000,
    crystal: 8,
    fruit: 150,
    proof: 5
  }), raidJackReward({
    diamond: 2400000,
    psyche: 6500,
    crystal: 6,
    fruit: 120,
    proof: 4
  }), raidJackReward({
    diamond: 1800000,
    psyche: 5000,
    crystal: 5,
    fruit: 100,
    proof: 3
  }), raidJackReward({
    diamond: 1200000,
    psyche: 4000,
    crystal: 3,
    fruit: 80,
    proof: 2
  }), raidJackReward({
    diamond: 600000,
    psyche: 3000,
    crystal: 2,
    fruit: 60,
    proof: 1
  })]), Object.freeze([raidJackReward({
    diamond: 5000000,
    psyche: 12000,
    crystal: 12,
    fruit: 250,
    proof: 10
  }), raidJackReward({
    diamond: 4000000,
    psyche: 10000,
    crystal: 10,
    fruit: 200,
    proof: 8
  }), raidJackReward({
    diamond: 3000000,
    psyche: 8000,
    crystal: 8,
    fruit: 150,
    proof: 6
  }), raidJackReward({
    diamond: 2000000,
    psyche: 6000,
    crystal: 6,
    fruit: 100,
    proof: 4
  }), raidJackReward({
    diamond: 1000000,
    psyche: 4000,
    crystal: 4,
    fruit: 50,
    proof: 2
  })]), Object.freeze([raidJackReward({
    diamond: 6000000,
    psyche: 14000,
    crystal: 15,
    fruit: 300,
    proof: 15
  }), raidJackReward({
    diamond: 5000000,
    psyche: 12000,
    crystal: 12,
    fruit: 250,
    proof: 12
  }), raidJackReward({
    diamond: 4000000,
    psyche: 10000,
    crystal: 10,
    fruit: 200,
    proof: 9
  }), raidJackReward({
    diamond: 3000000,
    psyche: 8000,
    crystal: 8,
    fruit: 150,
    proof: 6
  }), raidJackReward({
    diamond: 2000000,
    psyche: 6000,
    crystal: 6,
    fruit: 100,
    proof: 3
  })])]),
  bClear: Object.freeze([raidJackReward({
    diamond: 1000000,
    psyche: 5000,
    crystal: 1,
    fruit: 20
  }), raidJackReward({
    diamond: 2000000,
    psyche: 7000,
    crystal: 2,
    fruit: 40,
    proof: 5
  }), raidJackReward({
    diamond: 3000000,
    psyche: 9000,
    crystal: 3,
    fruit: 60,
    proof: 10
  }), raidJackReward({
    diamond: 4000000,
    psyche: 11000,
    crystal: 4,
    fruit: 80,
    proof: 15
  }), raidJackReward({
    diamond: 5000000,
    psyche: 13000,
    crystal: 5,
    fruit: 100,
    proof: 20
  })]),
  bFinal: Object.freeze([raidJackReward({
    crystal: 25,
    fruit: 100,
    proof: 10
  }), raidJackReward({
    crystal: 20,
    fruit: 90,
    proof: 8
  }), raidJackReward({
    crystal: 15,
    fruit: 80,
    proof: 6
  }), raidJackReward({
    crystal: 10,
    fruit: 70,
    proof: 4
  }), raidJackReward({
    crystal: 5,
    fruit: 60,
    proof: 2
  })])
});
const RAID_JACK_REWARD_RANKS = 5;
const raidJackRewardParts = reward => {
  const r = reward && typeof reward === 'object' ? reward : {};
  const defs = [['diamond', '💎', 'ダイヤ'], ['psyche', '💗', '虹のプシュケー'], ['crystal', '🔮', '魂格の結晶'], ['fruit', '🌈', '虹の超越の実'], ['proof', '🏅', '勇者の証']];
  return defs.map(([key, emoji, label]) => ({
    key,
    emoji,
    label,
    amount: Math.max(0, Math.floor(Number(r[key]) || 0))
  })).filter(p => p.amount > 0);
};
const raidJackRewardText = reward => raidJackRewardParts(reward).map(p => `${p.emoji} ${p.label}×${p.amount.toLocaleString()}`).join(' ／ ');
const raidJackRewardGiftItems = reward => {
  const r = reward && typeof reward === 'object' ? reward : {};
  const out = [];
  const add = item => {
    if (item.amount > 0) out.push(item);
  };
  add({
    type: 'diamond',
    amount: Math.max(0, Math.floor(Number(r.diamond) || 0))
  });
  add({
    type: 'rainbowPsyche',
    amount: Math.max(0, Math.floor(Number(r.psyche) || 0))
  });
  add({
    type: 'gameItem',
    itemId: SOUL_CRYSTAL_ITEM_ID,
    amount: Math.max(0, Math.floor(Number(r.crystal) || 0))
  });
  add({
    type: 'gameItem',
    itemId: RAINBOW_TRANSCEND_FRUIT_ITEM_ID,
    amount: Math.max(0, Math.floor(Number(r.fruit) || 0))
  });
  add({
    type: 'gameItem',
    itemId: HERO_PROOF_ITEM_ID,
    amount: Math.max(0, Math.floor(Number(r.proof) || 0))
  });
  return out;
};
const raidJackClaimId = (kind, tierIndex, rank) => {
  const n = Math.floor(Number(tierIndex)) + 1;
  if (kind === 'part_a' || kind === 'part_b') return kind;
  if (kind === 'final_b') return 'final_b';
  return `${kind}${n}`;
};
const raidJackNoneId = id => `${id}_none`;
const raidJackPlaceId = (rankId, place) => `${rankId}_p${Math.max(1, Math.floor(Number(place)) || 1)}`;
const raidJackRewardTitle = (kind, tierIndex, rank) => {
  const aName = RAID_JACK_A_TIERS[Math.min(Math.max(tierIndex || 0, 0), 4)].name;
  const bName = RAID_JACK_B_TIERS[Math.min(Math.max(tierIndex || 0, 0), 4)].name;
  if (kind === 'part_a') return 'ジャック レイドバトル 参加賞';
  if (kind === 'part_b') return 'ジャック グランドスラム 参加賞';
  if (kind === 'clear_a') return `${aName} 討伐報酬`;
  if (kind === 'rank_a') return `${aName} 貢献${rank}位の報酬`;
  if (kind === 'clear_b') return `${bName} 初討伐報酬`;
  return `グランドスラム 累計ダメージ${rank}位の報酬`;
};
const RAID_JACK_QUICK_LOOPS_PER_TURN = 2;
const raidJackQuickLoops = turnsUsed => {
  const turns = Math.max(0, Math.min(RAID_JACK_TURNS, Math.trunc(Number(turnsUsed) || 0)));
  return turns * RAID_JACK_QUICK_LOOPS_PER_TURN;
};
const RAID_JACK_TIMEOUT_MS = 8000;
const RAID_JACK_SEND_TIMEOUT_MS = 20000;
const RAID_JACK_SEND_RETRY_WAITS = Object.freeze([1500, 3500]);
let _raidJackUnavailable = false;
const raidJackUnavailable = () => _raidJackUnavailable;
let _raidJackSourceColumn = null;
const _raidJackUnavailableScopes = new Set();
const RAID_JACK_ESSENTIAL_SCOPES = Object.freeze(['raid_jack_hits', 'raid_jack_tier_totals']);
const raidJackScopeOf = pathAndQuery => String(pathAndQuery || '').split('?')[0];
const raidJackSafeId = value => typeof value === 'string' && /^[0-9A-Za-z_-]{8,100}$/.test(value) ? value : '';
const raidJackMakeHitId = (nowMs = Date.now()) => {
  const rand = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `rj${Math.floor(nowMs).toString(36)}${rand}`.slice(0, 64);
};
const RAID_JACK_DEBUG_EVENT_ID = 'raid_jack_debug';
const raidJackSafeEventId = id => typeof id === 'string' && /^[0-9A-Za-z_-]{1,40}$/.test(id) ? id : RAID_JACK_EVENT.id;
const raidJackEventParam = eventId => `event_id=eq.${encodeURIComponent(raidJackSafeEventId(eventId))}`;
const raidJackRequest = async (pathAndQuery, init = {}) => {
  const scope = raidJackScopeOf(pathAndQuery);
  if (_raidJackUnavailable || _raidJackUnavailableScopes.has(scope)) return {
    ok: false,
    status: 0,
    body: '',
    notReady: true,
    error: null
  };
  const controller = new AbortController();
  const {
    timeoutMs,
    ...fetchInit
  } = init;
  const timer = setTimeout(() => controller.abort(), Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : RAID_JACK_TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
      cache: 'no-store',
      ...fetchInit,
      headers: {
        ...SB_HEADERS,
        ...(init.headers || {})
      },
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok && (_isMissingTableError(res.status, body) || res.status === 404)) {
      if (RAID_JACK_ESSENTIAL_SCOPES.includes(scope)) _raidJackUnavailable = true;else _raidJackUnavailableScopes.add(scope);
      return {
        ok: false,
        status: res.status,
        body,
        notReady: true,
        error: null
      };
    }
    return {
      ok: res.ok,
      status: res.status,
      body,
      notReady: false,
      error: null,
      headers: res.headers
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      body: '',
      notReady: false,
      error
    };
  } finally {
    clearTimeout(timer);
  }
};
const raidJackParseRows = result => {
  if (!result || !result.ok) return null;
  try {
    const rows = JSON.parse(result.body);
    return Array.isArray(rows) ? rows : null;
  } catch (e) {
    return null;
  }
};
const sbSendRaidJackHit = async (hit, breederId, eventId) => {
  const id = raidJackSafeId(breederId);
  const [clean] = raidJackNormalizePending([hit]);
  if (!id || !clean) return 'invalid';
  const row = {
    hit_id: clean.hitId,
    event_id: raidJackSafeEventId(eventId),
    kind: clean.kind,
    tier: clean.tier,
    breeder_id: id,
    damage: clean.damage,
    defeated: clean.defeated,
    app_build: typeof BUILD_DATE === 'string' ? BUILD_DATE.replace(/[^0-9]/g, '').slice(0, 12) : ''
  };
  const send = r => raidJackRequest('raid_jack_hits?on_conflict=hit_id', {
    method: 'POST',
    headers: {
      'Prefer': 'resolution=ignore-duplicates,return=minimal'
    },
    body: JSON.stringify(r),
    timeoutMs: RAID_JACK_SEND_TIMEOUT_MS
  });
  let result;
  if (_raidJackSourceColumn === false) {
    result = await send(row);
  } else {
    result = await send({
      ...row,
      source: clean.source
    });
    if (result.ok) _raidJackSourceColumn = true;else if (clean.source === 'card' && result.status === 400 && /source/i.test(String(result.body || ''))) return 'notready';else if (result.status === 400 && /source/i.test(String(result.body || '')) && _raidJackSourceColumn !== true) {
      _raidJackSourceColumn = false;
      result = await send(row);
    }
  }
  if (result.ok) return 'sent';
  if (result.notReady) return 'notready';
  if ([400, 409, 422].includes(result.status)) return 'invalid';
  return 'error';
};
const raidJackLoadState = async () => {
  try {
    return raidJackNormalizeState(await storeGet(RAID_JACK_STORAGE_KEY, null, false));
  } catch (e) {
    return raidJackDefaultState();
  }
};
const raidJackSaveState = async state => {
  try {
    await storeSet(RAID_JACK_STORAGE_KEY, raidJackNormalizeState(state), false);
    return true;
  } catch (e) {
    return false;
  }
};
const raidJackSubmitHit = async (state, hit, breederId, eventId) => {
  const next = raidJackNormalizeState(state);
  let outcome = await sbSendRaidJackHit(hit, breederId, eventId);
  for (const wait of RAID_JACK_SEND_RETRY_WAITS) {
    if (outcome !== 'error') break;
    await new Promise(resolve => setTimeout(resolve, wait));
    outcome = await sbSendRaidJackHit(hit, breederId, eventId);
  }
  if (outcome === 'error' || outcome === 'notready') {
    const [clean] = raidJackNormalizePending([hit]);
    if (clean && !next.pending.some(p => p.hitId === clean.hitId)) next.pending = [...next.pending, clean].slice(-30);
  }
  return {
    state: next,
    outcome
  };
};
const raidJackFlushPending = async (state, breederId, eventId) => {
  const next = raidJackNormalizeState(state);
  if (!next.pending.length || !raidJackSafeId(breederId)) return next;
  const keep = [];
  for (const hit of next.pending) {
    const outcome = await sbSendRaidJackHit(hit, breederId, eventId);
    if (outcome === 'error' || outcome === 'notready') keep.push(hit);
  }
  next.pending = keep;
  return next;
};
const raidJackFlushStoredPending = async (breederId, eventId) => {
  try {
    const state = await raidJackLoadState();
    if (!state.pending.length || !raidJackSafeId(breederId)) return 0;
    const before = state.pending.length;
    const next = await raidJackFlushPending(state, breederId, eventId);
    if (next.pending.length !== before) {
      const latest = await raidJackLoadState();
      const left = new Set(next.pending.map(p => p.hitId));
      latest.pending = latest.pending.filter(p => left.has(p.hitId));
      await raidJackSaveState(latest);
    }
    return before - next.pending.length;
  } catch (e) {
    return 0;
  }
};
const sbFetchRaidJackTierTotals = async eventId => {
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_tier_totals?${raidJackEventParam(eventId)}&select=kind,tier,total_damage,player_count,any_defeated`));
  if (!rows) return null;
  const out = {
    a: {},
    b: {}
  };
  rows.forEach(r => {
    if (r.kind !== 'a' && r.kind !== 'b' || !Number.isFinite(Number(r.tier))) return;
    out[r.kind][Number(r.tier)] = {
      total: Number(r.total_damage) || 0,
      players: Number(r.player_count) || 0,
      defeated: r.any_defeated === true
    };
  });
  return out;
};
let raidJackTotalsCache = {
  eventId: null,
  totals: undefined
};
const raidJackCachedTotals = eventId => raidJackTotalsCache.eventId === eventId ? raidJackTotalsCache.totals : undefined;
const raidJackRememberTotals = (eventId, totals) => {
  if (totals) raidJackTotalsCache = {
    eventId,
    totals
  };
};
const sbFetchRaidJackContributions = async (tier, limit = 100, eventId) => {
  const n = Math.min(Math.max(Math.floor(Number(limit)) || 100, 1), 200);
  const t = Math.min(Math.max(Math.floor(Number(tier)) || 1, 1), 5);
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_contributions?${raidJackEventParam(eventId)}&kind=eq.a&tier=eq.${t}&select=breeder_id,total_damage,last_hit_at&order=total_damage.desc,last_hit_at.asc&limit=${n}`));
  return rows ? rows.map(r => ({
    breederId: String(r.breeder_id),
    total: Number(r.total_damage) || 0
  })) : null;
};
const sbFetchRaidJackBRanking = async (limit = 100, eventId) => {
  const n = Math.min(Math.max(Math.floor(Number(limit)) || 100, 1), 200);
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_b_ranking?${raidJackEventParam(eventId)}&select=breeder_id,total_damage,last_hit_at&order=total_damage.desc,last_hit_at.asc&limit=${n}`));
  return rows ? rows.map(r => ({
    breederId: String(r.breeder_id),
    total: Number(r.total_damage) || 0
  })) : null;
};
const sbFetchRaidJackARanking = async (limit = 100, eventId) => {
  const n = Math.min(Math.max(Math.floor(Number(limit)) || 100, 1), 200);
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_a_ranking?${raidJackEventParam(eventId)}&select=breeder_id,total_damage,last_hit_at&order=total_damage.desc,last_hit_at.asc&limit=${n}`));
  return rows ? rows.map(r => ({
    breederId: String(r.breeder_id),
    total: Number(r.total_damage) || 0
  })) : null;
};
const raidJackMaxHitSource = (kind, tier) => {
  const t = Math.floor(Number(tier)) || 0;
  const k = kind === 'b' ? 'b' : 'a';
  return t >= 1 && t <= 5 ? `raid_jack_max_hit_by_tier?kind=eq.${k}&tier=eq.${t}` : `raid_jack_max_hit_ranking?kind=eq.${k}`;
};
const sbFetchRaidJackMaxHitRanking = async (kind, limit = 100, eventId, tier = 0) => {
  const n = Math.min(Math.max(Math.floor(Number(limit)) || 100, 1), 200);
  const rows = raidJackParseRows(await raidJackRequest(`${raidJackMaxHitSource(kind, tier).replace('?', `?${raidJackEventParam(eventId)}&`)}&select=breeder_id,max_damage,last_hit_at&order=max_damage.desc,last_hit_at.asc&limit=${n}`));
  return rows ? rows.map(r => ({
    breederId: String(r.breeder_id),
    total: Number(r.max_damage) || 0
  })) : null;
};
const sbFetchRaidJackMaxHitSelf = async (breederId, kind, eventId, tier = 0) => {
  const id = raidJackSafeId(breederId);
  if (!id) return null;
  const rows = raidJackParseRows(await raidJackRequest(`${raidJackMaxHitSource(kind, tier).replace('?', `?${raidJackEventParam(eventId)}&`)}&breeder_id=eq.${id}&select=max_damage&limit=1`));
  if (!rows) return null;
  return rows.length ? Number(rows[0].max_damage) || 0 : 0;
};
const sbCountRaidJackMaxHitAhead = async (kind, myMax, eventId, tier = 0) => {
  const mine = Math.max(0, Math.floor(Number(myMax)) || 0);
  const result = await raidJackRequest(`${raidJackMaxHitSource(kind, tier).replace('?', `?${raidJackEventParam(eventId)}&`)}&max_damage=gt.${mine}&select=breeder_id&limit=1`, {
    headers: {
      'Prefer': 'count=exact'
    }
  });
  if (!result.ok) return null;
  const range = result.headers && result.headers.get ? result.headers.get('content-range') : '';
  const m = /\/(\d+)$/.exec(String(range || ''));
  return m ? Number(m[1]) : null;
};
const raidJackSourceBase = (source, tier, metric) => {
  const src = source === 'rhythm' || source === 'card' ? source : 'battle';
  const t = Math.floor(Number(tier)) || 0;
  const col = metric === 'max' ? 'max_damage' : 'total_damage';
  return {
    col,
    path: t >= 1 && t <= 5 ? `raid_jack_source_by_tier?kind=eq.a&source=eq.${src}&tier=eq.${t}` : `raid_jack_source_ranking?kind=eq.a&source=eq.${src}`
  };
};
const raidJackSourceUrl = (b, eventId) => b.path.replace('?', `?${raidJackEventParam(eventId)}&`);
const sbFetchRaidJackSourceRanking = async (source, tier, metric, limit = 100, eventId) => {
  const n = Math.min(Math.max(Math.floor(Number(limit)) || 100, 1), 200);
  const b = raidJackSourceBase(source, tier, metric);
  const rows = raidJackParseRows(await raidJackRequest(`${raidJackSourceUrl(b, eventId)}&select=breeder_id,${b.col},last_hit_at&order=${b.col}.desc,last_hit_at.asc&limit=${n}`));
  return rows ? rows.map(r => ({
    breederId: String(r.breeder_id),
    total: Number(r[b.col]) || 0
  })) : null;
};
const sbFetchRaidJackSourceSelf = async (breederId, source, tier, metric, eventId) => {
  const id = raidJackSafeId(breederId);
  if (!id) return null;
  const b = raidJackSourceBase(source, tier, metric);
  const rows = raidJackParseRows(await raidJackRequest(`${raidJackSourceUrl(b, eventId)}&breeder_id=eq.${id}&select=${b.col}&limit=1`));
  if (!rows) return null;
  return rows.length ? Number(rows[0][b.col]) || 0 : 0;
};
const sbCountRaidJackSourceAhead = async (source, tier, metric, mine, eventId) => {
  const my = Math.max(0, Math.floor(Number(mine)) || 0);
  const b = raidJackSourceBase(source, tier, metric);
  const result = await raidJackRequest(`${raidJackSourceUrl(b, eventId)}&${b.col}=gt.${my}&select=breeder_id&limit=1`, {
    headers: {
      'Prefer': 'count=exact'
    }
  });
  if (!result.ok) return null;
  const range = result.headers && result.headers.get ? result.headers.get('content-range') : '';
  const m = /\/(\d+)$/.exec(String(range || ''));
  return m ? Number(m[1]) : null;
};
const sbFetchRaidJackSelf = async (breederId, eventId) => {
  const id = raidJackSafeId(breederId);
  if (!id) return null;
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_contributions?${raidJackEventParam(eventId)}&breeder_id=eq.${id}&select=kind,tier,total_damage`));
  if (!rows) return null;
  const out = {
    a: {},
    bTotal: 0
  };
  rows.forEach(r => {
    const total = Number(r.total_damage) || 0;
    if (r.kind === 'a') out.a[Number(r.tier)] = total;else if (r.kind === 'b') out.bTotal += total;
  });
  return out;
};
const sbCountRaidJackAhead = async (kind, tier, myTotal, eventId) => {
  const mine = Math.max(0, Math.floor(Number(myTotal)) || 0);
  const view = kind === 'b' ? 'raid_jack_b_ranking' : kind === 'a_all' ? 'raid_jack_a_ranking' : 'raid_jack_contributions';
  const extra = kind === 'b' || kind === 'a_all' ? '' : `&kind=eq.a&tier=eq.${Math.min(Math.max(Math.floor(Number(tier)) || 1, 1), 5)}`;
  const result = await raidJackRequest(`${view}?${raidJackEventParam(eventId)}${extra}&total_damage=gt.${mine}&select=breeder_id&limit=1`, {
    headers: {
      'Prefer': 'count=exact'
    }
  });
  if (!result.ok) return null;
  const range = result.headers && result.headers.get ? result.headers.get('content-range') : '';
  const m = /\/(\d+)$/.exec(String(range || ''));
  return m ? Number(m[1]) : null;
};
const raidJackCollectDueRewards = async (state, breederId, eventId, nowMs, ev = null) => {
  const none = {
    ok: false,
    due: [],
    noneIds: []
  };
  const id = raidJackSafeId(breederId);
  if (!id) return none;
  const rules = ev && typeof ev === 'object' ? ev : {};
  const aTiers = Array.isArray(rules.aTiers) ? rules.aTiers : RAID_JACK_A_TIERS;
  const bTiers = Array.isArray(rules.bTiers) ? rules.bTiers : RAID_JACK_B_TIERS;
  const rewards = rules.rewards || RAID_JACK_REWARDS;
  const rewardTitle = typeof rules.rewardTitle === 'function' ? rules.rewardTitle : raidJackRewardTitle;
  const windowState = (typeof rules.windowAt === 'function' ? rules.windowAt : raidJackWindowAt)(nowMs);
  if (windowState === 'before') return {
    ok: true,
    due: [],
    noneIds: []
  };
  const norm = raidJackNormalizeState(state);
  const claimed = new Set(norm.claimed);
  const [totals, self] = await Promise.all([sbFetchRaidJackTierTotals(eventId), sbFetchRaidJackSelf(id, eventId)]);
  if (!totals || !self) return none;
  const due = [];
  const noneIds = [];
  const add = (claimId, title, reward, place) => {
    if (!claimed.has(claimId)) due.push(place ? {
      id: claimId,
      title,
      reward,
      place
    } : {
      id: claimId,
      title,
      reward
    });
  };
  const mineA = i => self.a[i + 1] || 0;
  if (Object.values(self.a).some(v => v > 0)) add(raidJackClaimId('part_a'), rewardTitle('part_a'), rewards.participation);
  if (self.bTotal > 0) add(raidJackClaimId('part_b'), rewardTitle('part_b'), rewards.participation);
  for (let i = 0; i < aTiers.length; i += 1) {
    const total = totals.a[i + 1] ? totals.a[i + 1].total : 0;
    const defeated = total >= aTiers[i].hp;
    if (!defeated || mineA(i) <= 0) continue;
    add(raidJackClaimId('clear_a', i), rewardTitle('clear_a', i), rewards.aClear[i]);
    const rankId = raidJackClaimId('rank_a', i);
    if ((i < aTiers.length - 1 || windowState === 'after') && !claimed.has(rankId) && !claimed.has(raidJackNoneId(rankId))) {
      const top = await sbFetchRaidJackContributions(i + 1, RAID_JACK_REWARD_RANKS, eventId);
      if (!top) continue;
      const place = top.findIndex(r => r.breederId === id);
      if (place >= 0) add(rankId, rewardTitle('rank_a', i, place + 1), rewards.aRank[i][place], place + 1);else noneIds.push(raidJackNoneId(rankId));
    }
  }
  bTiers.forEach((tier, i) => {
    if (norm.b.defeated.includes(tier.id)) add(raidJackClaimId('clear_b', i), rewardTitle('clear_b', i), rewards.bClear[i]);
  });
  const finalId = raidJackClaimId('final_b');
  if (windowState === 'after' && self.bTotal > 0 && !claimed.has(finalId) && !claimed.has(raidJackNoneId(finalId))) {
    const top = await sbFetchRaidJackBRanking(RAID_JACK_REWARD_RANKS, eventId);
    if (top) {
      const place = top.findIndex(r => r.breederId === id);
      if (place >= 0) add(finalId, rewardTitle('final_b', 0, place + 1), rewards.bFinal[place], place + 1);else noneIds.push(raidJackNoneId(finalId));
    }
  }
  return {
    ok: true,
    due,
    noneIds
  };
};
const sbFetchRaidJackMyDefeats = async (breederId, eventId) => {
  const id = raidJackSafeId(breederId);
  if (!id) return null;
  const rows = raidJackParseRows(await raidJackRequest(`raid_jack_hits?${raidJackEventParam(eventId)}&breeder_id=eq.${id}&defeated=eq.true&select=kind,tier&limit=200`));
  return rows ? rows.filter(r => (r.kind === 'a' || r.kind === 'b') && Number.isFinite(Number(r.tier))).map(r => `${r.kind}${Number(r.tier)}`) : null;
};
const raidJackRepairState = async (state, breederId, eventId) => {
  const norm = raidJackNormalizeState(state);
  if (norm.repaired) return {
    state: norm,
    changed: false
  };
  const id = raidJackSafeId(breederId);
  if (!id) return {
    state: norm,
    changed: false
  };
  const [mine, self] = await Promise.all([sbFetchRaidJackMyDefeats(id, eventId), sbFetchRaidJackSelf(id, eventId)]);
  if (!mine || !self) return {
    state: norm,
    changed: false
  };
  const valid = new Set(mine);
  norm.pending.filter(p => p.defeated).forEach(p => valid.add(`${p.kind}${p.tier}`));
  const next = raidJackNormalizeState(norm);
  const before = JSON.stringify([next.a.defeated, next.b.defeated, next.b.total]);
  next.a.defeated = next.a.defeated.filter(v => valid.has(v));
  next.b.defeated = next.b.defeated.filter(v => valid.has(v));
  next.b.total = (Number(self.bTotal) || 0) + norm.pending.filter(p => p.kind === 'b').reduce((sum, p) => sum + p.damage, 0);
  next.repaired = true;
  return {
    state: next,
    changed: JSON.stringify([next.a.defeated, next.b.defeated, next.b.total]) !== before
  };
};
const raidJackRevokeUnearned = async (state, gifts, breederId, eventId) => {
  const norm = raidJackNormalizeState(state);
  const list = Array.isArray(gifts) ? gifts : [];
  if (norm.giftsChecked) return {
    ok: true,
    state: norm,
    gifts: list,
    changed: false,
    removed: 0
  };
  const id = raidJackSafeId(breederId);
  const mine = id ? await sbFetchRaidJackMyDefeats(id, eventId) : null;
  if (!mine) return {
    ok: false,
    state: norm,
    gifts: list,
    changed: false,
    removed: 0
  };
  const earned = new Set(mine);
  norm.pending.filter(p => p.defeated).forEach(p => earned.add(`${p.kind}${p.tier}`));
  let nextGifts = list;
  let nextClaimed = norm.claimed;
  let removed = 0;
  RAID_JACK_B_TIERS.forEach((tier, i) => {
    const claimId = raidJackClaimId('clear_b', i);
    if (earned.has(tier.id) || !nextClaimed.includes(claimId)) return;
    const giftId = `${eventId}_${claimId}`;
    const gift = nextGifts.find(g => g && g.id === giftId);
    if (gift && gift.claimedAt) return;
    if (gift) {
      nextGifts = nextGifts.filter(g => g !== gift);
      removed += 1;
    }
    nextClaimed = nextClaimed.filter(v => v !== claimId);
  });
  const next = raidJackNormalizeState({
    ...norm,
    claimed: nextClaimed,
    giftsChecked: true
  });
  return {
    ok: true,
    state: next,
    gifts: nextGifts,
    changed: removed > 0 || nextClaimed.length !== norm.claimed.length,
    removed
  };
};
const RAID_XMAS_EVENT = Object.freeze({
  id: 'raid_xmas_2026',
  debugId: 'raid_xmas_debug',
  title: '聖夜の名探偵',
  name: '黒いサンタ',
  startAt: '2026-11-28T10:00:00+09:00',
  endAt: '2026-12-31T04:00:00+09:00',
  storageKey: 'mh_raid_xmas_v1'
});
const RAID_XMAS_STORAGE_KEY = RAID_XMAS_EVENT.storageKey;
const RAID_XMAS_SOURCES = Object.freeze(['battle', 'rhythm', 'card']);
const RAID_XMAS_FREE_PER_DAY = 3;
const RAID_XMAS_EXTRA_COST_BEAT_P = 300;
const RAID_XMAS_TURNS = 20;
const RAID_XMAS_A_HPS = Object.freeze([8750000, 16000000, 40000000, 42000000, 96000000]);
const RAID_XMAS_A_ATKS = Object.freeze([350, 500, 600, 800, 1000]);
const RAID_XMAS_A_NAMES = Object.freeze(['黒いサンタ・咎', '黒いサンタ・戒', '黒いサンタ・罰', '黒いサンタ・断罪', '黒いサンタ・煉獄']);
const RAID_XMAS_A_TIERS = Object.freeze(RAID_XMAS_A_NAMES.map((name, i) => raidJackTier(`a${i + 1}`, name, [5.0, 6.5, 8.0, 10.0, 13.0][i], [3, 4, 5, 5, 5][i], RAID_XMAS_A_ATKS[i] / RAID_JACK_BASE.atk, RAID_XMAS_A_HPS[i])));
const RAID_XMAS_AFTER_BOSS = raidJackTier('a6', 'サンタ', 13.0, 5, 1.0, 4550000);
const RAID_XMAS_B_TIERS = Object.freeze([raidJackTier('b1', '初級 黒いサンタ', 0.2, 3), raidJackTier('b2', '中級 黒いサンタ', 2, 4), raidJackTier('b3', '上級 黒いサンタ', 10, 5), raidJackTier('b4', '超級 黒いサンタ', 40, 5), raidJackTier('b5', '極級 黒いサンタ', 100, 5)]);
const raidXmasTiers = kind => kind === 'b' ? RAID_XMAS_B_TIERS : RAID_XMAS_A_TIERS;
const raidXmasTierAt = (kind, index) => {
  const list = raidXmasTiers(kind);
  const i = Number.isFinite(index) ? Math.floor(index) : 0;
  return list[Math.min(Math.max(i, 0), list.length - 1)];
};
const RAID_XMAS_SKILL_NAMES = Object.freeze({
  normal: '正拳・闇',
  special: '瞬黒撃',
  sweep: '超宝屁',
  rush: '超飛び蹴り',
  pierce: '超暗けい',
  roar: '怪しこの夜',
  allout: 'X\u2019マスプレデター'
});
const RAID_XMAS_REWARDS = RAID_JACK_REWARDS;
const raidXmasWindowAt = nowMs => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const start = Date.parse(RAID_XMAS_EVENT.startAt);
  const end = Date.parse(RAID_XMAS_EVENT.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'before';
  if (now < start) return 'before';
  if (now >= end) return 'after';
  return 'open';
};
const raidXmasBossDown = totals => !!totals && !!totals.a && !!totals.a[RAID_XMAS_A_TIERS.length] && (Number(totals.a[RAID_XMAS_A_TIERS.length].total) || 0) >= RAID_XMAS_A_TIERS[RAID_XMAS_A_TIERS.length - 1].hp;
const raidXmasRemaining = (side, nowMs) => {
  const s = raidJackNormalizeSide(side, false);
  const today = raidJackDayKey(nowMs);
  const used = s.day === today ? s.used : 0;
  const extra = s.day === today ? s.extra : 0;
  return Math.max(0, RAID_XMAS_FREE_PER_DAY + extra - used);
};
const raidXmasRhythmDamageOf = (result, difficulty) => raidJackRhythmDamageOf(result, difficulty);
const RAID_XMAS_STORY_START_ID = 'raid_xmas_story_1b';
const RAID_XMAS_STORY_AFTER_TIER = Object.freeze({
  a1: 'raid_xmas_story_2',
  a2: 'raid_xmas_story_3',
  a3: 'raid_xmas_story_4',
  a4: 'raid_xmas_story_5',
  a5: 'raid_xmas_story_6'
});
const RAID_XMAS_ENDING_CLEARED_ID = 'raid_xmas_ending_cleared';
const RAID_XMAS_ENDING_NOTCLEARED_ID = 'raid_xmas_ending_notcleared';
const RAID_XMAS_STORY_IDS = Object.freeze([RAID_XMAS_STORY_START_ID, ...Object.values(RAID_XMAS_STORY_AFTER_TIER), RAID_XMAS_ENDING_CLEARED_ID, RAID_XMAS_ENDING_NOTCLEARED_ID]);
const raidXmasSceneBgOf = name => {
  const m = typeof name === 'string' ? name.match(/^xmas_([a-z0-9_]+?)(?:@([a-z]+))?$/) : null;
  if (!m || typeof XMAS_NOVEL_BG_IMG === 'undefined') return null;
  const img = XMAS_NOVEL_BG_IMG[m[1]];
  if (!img) return null;
  const tint = m[2] && typeof XMAS_NOVEL_TINT !== 'undefined' ? XMAS_NOVEL_TINT[m[2]] || '' : '';
  return {
    img,
    base: m[1],
    tint
  };
};
const raidXmasStoryCandidates = (totals, nowMs) => {
  const out = [];
  const a = totals && totals.a ? totals.a : null;
  const defeatedAt = i => !!a && !!a[i + 1] && (Number(a[i + 1].total) || 0) >= RAID_XMAS_A_TIERS[i].hp;
  if (a) RAID_XMAS_A_TIERS.forEach((t, i) => {
    if (defeatedAt(i)) out.push(RAID_XMAS_STORY_AFTER_TIER[t.id]);
  });
  if (raidXmasWindowAt(nowMs) === 'after' && a) {
    out.push(defeatedAt(RAID_XMAS_A_TIERS.length - 1) ? RAID_XMAS_ENDING_CLEARED_ID : RAID_XMAS_ENDING_NOTCLEARED_ID);
  }
  return out.filter(Boolean);
};
const RAID_XMAS_BATTLE_TIER_MULTS = Object.freeze([1.1, 1.2, 1.3, 1.4, 1.5]);
const RAID_XMAS_CHAIN = Object.freeze({
  perStage: 0.05,
  max: 15
});
const RAID_XMAS_CHAIN_KIND_LABELS = Object.freeze({
  melee: '近い攻撃',
  range: '距離の攻撃',
  unique: '固有技',
  teaching: 'アシカ'
});
const raidXmasChainInitial = () => ({
  stage: 0,
  last: null
});
const raidXmasIsChainEnemy = enemy => !!enemy && enemy.raidXmas === true && /^a[1-6]$/.test(String(enemy.raidJackTier || ''));
const raidXmasChainStageOf = chain => {
  const n = Math.floor(Number(chain && chain.stage) || 0);
  return Math.min(RAID_XMAS_CHAIN.max, Math.max(0, n));
};
const raidXmasBattleTierMult = enemy => {
  if (!raidXmasIsChainEnemy(enemy)) return 1;
  const i = Math.min(RAID_XMAS_BATTLE_TIER_MULTS.length, Math.max(1, Number(String(enemy.raidJackTier).slice(1)) || 1)) - 1;
  return RAID_XMAS_BATTLE_TIER_MULTS[i];
};
const raidXmasBattleDamageMult = (enemy, chain) => {
  if (!raidXmasIsChainEnemy(enemy)) return 1;
  return raidXmasBattleTierMult(enemy) * (1 + RAID_XMAS_CHAIN.perStage * raidXmasChainStageOf(chain));
};
const raidXmasChainStep = (chain, attacks, downed = false) => {
  let stage = raidXmasChainStageOf(chain);
  let prev = chain && chain.last && typeof chain.last === 'object' ? chain.last : null;
  let gained = 0,
    broke = false;
  (Array.isArray(attacks) ? attacks : []).forEach(a => {
    if (!a || !a.monId || !RAID_XMAS_CHAIN_KIND_LABELS[a.kind]) return;
    const cur = {
      monId: String(a.monId),
      kind: a.kind
    };
    if (prev) {
      if (prev.monId === cur.monId && prev.kind === cur.kind) broke = true;else if (prev.monId !== cur.monId && prev.kind !== cur.kind) gained += 1;
    }
    prev = cur;
  });
  stage = Math.min(RAID_XMAS_CHAIN.max, stage + gained);
  if (broke) stage = Math.floor(stage / 2);
  const halvedByDown = downed === true && stage > 0;
  if (halvedByDown) stage = Math.floor(stage / 2);
  return {
    stage,
    last: prev,
    gained,
    broke,
    halvedByDown
  };
};
const XMAS_BATTLE_BONUS_RATE = 1.5;
const xmasBattleBonusRateAt = nowMs => raidXmasWindowAt(nowMs) === 'open' ? XMAS_BATTLE_BONUS_RATE : 1;
const XMAS_STORY_LIST = Object.freeze([['招待状', 'read'], ['雪の音', 'fight'], ['夜中の足音', 'read'], ['開かずの部屋', 'read'], ['窓の外の影', 'fight'], ['柱時計', 'read'], ['十二の鐘', 'read'], ['足あとの先', 'fight'], ['ふたつめの空箱', 'read'], ['見張り番', 'fight'], ['閉じたノート', 'read'], ['ふたりの探偵助手', 'read'], ['鏡の中', 'read'], ['影の行進', 'fight'], ['みんなで眠る夜', 'read'], ['見回りのランタン', 'read'], ['雪の上の砂', 'fight'], ['13の鐘', 'fight'], ['そろう手がかり', 'read'], ['謎は全て解けた!', 'read'], ['おでじゃない', 'read'], ['そろいすぎた手がかり', 'read'], ['最後の手がかり', 'fight'], ['真実はいつもひとつ!', 'read'], ['やり直しのクリスマス会', 'read']]);
const xmasStoryOpenAtOf = no => no <= 1 ? RAID_XMAS_EVENT.startAt : `2026-12-${String(no - 1).padStart(2, '0')}T04:00:00+09:00`;
const XMAS_STORY_PROLOGUE_OPEN_AT = '2026-11-27T13:00:00+09:00';
const XMAS_STORY_CHAPTERS = Object.freeze([Object.freeze({
  id: 'xs00',
  no: 0,
  prologue: true,
  openAt: XMAS_STORY_PROLOGUE_OPEN_AT,
  type: 'read',
  title: '届いたゲーム',
  scriptId: 'xmas_story_00'
}), ...XMAS_STORY_LIST.map(([title, type], i) => Object.freeze({
  id: `xs${String(i + 1).padStart(2, '0')}`,
  no: i + 1,
  openAt: xmasStoryOpenAtOf(i + 1),
  type,
  title,
  scriptId: `xmas_story_${String(i + 1).padStart(2, '0')}`
}))]);
const xmasStoryPrevOf = chapter => {
  const i = XMAS_STORY_CHAPTERS.findIndex(c => c.id === chapter.id);
  return i > 0 ? XMAS_STORY_CHAPTERS[i - 1] : null;
};
const XMAS_STORY_STORAGE_KEY = 'mh_xmas_story_v1';
const xmasStoryNormalize = raw => {
  const ids = new Set(XMAS_STORY_CHAPTERS.map(c => c.id));
  const list = v => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && ids.has(x)))] : [];
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    v: 1,
    cleared: list(r.cleared),
    seen: list(r.seen),
    rewardClaimed: r.rewardClaimed === true
  };
};
const xmasStoryStatusOf = (chapter, progress, nowMs, allOpen = false) => {
  const p = xmasStoryNormalize(progress);
  if (p.cleared.includes(chapter.id)) return 'cleared';
  if (!allOpen) {
    const at = Date.parse(chapter.openAt);
    if (!Number.isFinite(at) || !Number.isFinite(nowMs) || nowMs < at) return 'locked';
    const prev = xmasStoryPrevOf(chapter);
    if (prev && !p.cleared.includes(prev.id)) return 'waiting';
  }
  return p.seen.includes(chapter.id) ? 'open' : 'new';
};
const xmasStoryReachedNo = progress => {
  const p = xmasStoryNormalize(progress);
  return XMAS_STORY_CHAPTERS.reduce((n, c) => p.cleared.includes(c.id) ? Math.max(n, c.no) : n, 0);
};
const XMAS_STORY_CAST = Object.freeze([{
  id: 'atsu',
  name: 'あつ',
  santa: true
}, {
  id: 'sorashido',
  name: 'ソラシド',
  santa: true
}, {
  id: 'myua',
  name: 'みゅあ',
  santa: true
}, {
  id: 'kiki',
  name: 'きき',
  santa: true
}, {
  id: 'momosuke',
  name: 'ももすけ',
  santa: true
}, {
  id: 'dra',
  name: 'ドラ',
  santa: true
}, {
  id: 'kyuko',
  name: 'きゅうこ',
  santa: true
}, {
  id: 'erubin',
  name: 'えるびん',
  santa: true
}, {
  id: 'ichika',
  name: 'イチーカ',
  face: 'images/monster-icons/face/snegurochka.png'
}, {
  id: 'mochimaru',
  name: 'もちまる',
  face: 'images/monster-icons/face/mocchi.png'
}]);
const xmasCastFaceOf = c => {
  if (!c) return '';
  if (!c.santa) return c.face || '';
  const dir = typeof STORY_OUTFIT_DIRS !== 'undefined' && STORY_OUTFIT_DIRS && STORY_OUTFIT_DIRS.santa;
  return dir ? `${dir}/face/${c.id}_normal.PNG` : '';
};
const XMAS_STORY_MISSING = Object.freeze([{
  id: 'momosuke',
  at: 7,
  found: 25,
  box: true
}, {
  id: 'kyuko',
  at: 9,
  found: 24,
  box: true
}, {
  id: 'erubin',
  at: 13,
  found: 25,
  box: true
}, {
  id: 'mochimaru',
  at: 16,
  found: 25,
  box: false
}]);
const xmasStoryCastAt = no => {
  const n = Number.isFinite(no) ? Math.floor(no) : 0;
  const away = XMAS_STORY_MISSING.filter(m => m.at <= n && n < m.found);
  const firstAt = Math.min(...XMAS_STORY_MISSING.map(m => m.at));
  return {
    shown: n >= firstAt,
    missing: away.map(m => m.id),
    newly: XMAS_STORY_MISSING.filter(m => m.at === n).map(m => m.id),
    left: XMAS_STORY_CAST.length - away.length,
    emptyBoxes: away.filter(m => m.box).length
  };
};
const XMAS_EVENT_BGM_TRACK = 'melo_kiss_mystery';
const XMAS_HOME_BGM_TRACK = 'melo_dear_santa';
const XMAS_RAID_BATTLE_BGM_TRACK = 'melo_winter_fall';
const xmasEventBgmOpenAt = nowMs => raidXmasWindowAt(nowMs) === 'open';
const raidXmasLoadState = async () => {
  try {
    return raidJackNormalizeState(await storeGet(RAID_XMAS_STORAGE_KEY, null, false));
  } catch (e) {
    return raidJackDefaultState();
  }
};
const raidXmasSaveState = async state => {
  try {
    await storeSet(RAID_XMAS_STORAGE_KEY, raidJackNormalizeState(state), false);
    return true;
  } catch (e) {
    return false;
  }
};
let _raidXmasDebug = {
  force: false,
  realRules: false
};
const raidXmasSetDebug = opts => {
  const o = opts && typeof opts === 'object' ? opts : {};
  _raidXmasDebug = {
    force: o.force === true,
    realRules: o.realRules === true
  };
};
const raidXmasEventId = () => _raidXmasDebug.force ? RAID_XMAS_EVENT.debugId : RAID_XMAS_EVENT.id;
const raidXmasSafeEventId = id => id === RAID_XMAS_EVENT.id || id === RAID_XMAS_EVENT.debugId ? id : raidXmasEventId();
const raidXmasFetchTotals = async (eventId, waitMs = 4000) => {
  try {
    return await Promise.race([sbFetchRaidJackTierTotals(raidXmasSafeEventId(eventId)), new Promise(resolve => setTimeout(() => resolve(null), waitMs))]);
  } catch (e) {
    return null;
  }
};
const raidXmasUseTry = async (kind = 'a', nowMs = Date.now()) => {
  const k = kind === 'b' ? 'b' : 'a';
  const eventId = raidXmasEventId();
  const hitId = raidJackMakeHitId(nowMs);
  if (_raidXmasDebug.force && !_raidXmasDebug.realRules) return {
    ok: true,
    hitId,
    eventId,
    remaining: null
  };
  if (!_raidXmasDebug.force && raidXmasWindowAt(nowMs) !== 'open') return {
    ok: false,
    hitId: '',
    eventId,
    remaining: 0
  };
  const state = await raidXmasLoadState();
  const side = state[k];
  const today = raidJackDayKey(nowMs);
  if (side.day !== today) {
    side.day = today;
    side.used = 0;
    side.extra = 0;
  }
  const left = raidXmasRemaining(side, nowMs);
  if (left <= 0) return {
    ok: false,
    hitId: '',
    eventId,
    remaining: 0
  };
  side.used += 1;
  if (!(await raidXmasSaveState(state))) return {
    ok: false,
    hitId: '',
    eventId,
    remaining: left
  };
  return {
    ok: true,
    hitId,
    eventId,
    remaining: left - 1
  };
};
const raidXmasAddDamage = async input => {
  const i = input && typeof input === 'object' ? input : {};
  const source = RAID_XMAS_SOURCES.includes(i.source) ? i.source : '';
  const kind = i.kind === 'b' ? 'b' : 'a';
  const list = raidXmasTiers(kind);
  const tierIndex = Math.min(Math.max(Math.floor(Number(i.tierIndex) || 0), 0), list.length - 1);
  const tier = list[tierIndex];
  const damage = Math.max(0, Math.min(100000000, Math.floor(Number(i.damage) || 0)));
  const eventId = raidXmasSafeEventId(i.eventId);
  const hitId = raidJackSafeId(i.hitId) && i.hitId.length <= 64 ? i.hitId : raidJackMakeHitId();
  const res = {
    way: source,
    outcome: 'sent',
    damage,
    defeated: false,
    opened: false,
    kind,
    tierIndex,
    tierName: tier.name,
    lifeBefore: null,
    lifeLeft: null,
    lifeMax: tier.hp,
    afterBoss: false,
    eventId,
    hitId,
    detail: i.detail && typeof i.detail === 'object' ? i.detail : null
  };
  if (!source || kind === 'b' && source !== 'battle') return {
    ...res,
    outcome: 'invalid'
  };
  if (kind === 'a') {
    const totals = await raidXmasFetchTotals(eventId);
    if (totals) {
      const done = totals.a && totals.a[tierIndex + 1] ? Number(totals.a[tierIndex + 1].total) || 0 : 0;
      res.afterBoss = tierIndex === list.length - 1 && raidXmasBossDown(totals);
      res.lifeBefore = res.afterBoss ? RAID_XMAS_AFTER_BOSS.hp : Math.max(0, tier.hp - done);
      if (res.afterBoss) {
        res.tierName = RAID_XMAS_AFTER_BOSS.name;
        res.lifeMax = RAID_XMAS_AFTER_BOSS.hp;
      }
    }
  }
  if (typeof i.defeated === 'boolean') res.defeated = i.defeated && !res.afterBoss;else res.defeated = kind === 'a' && !res.afterBoss && damage > 0 && res.lifeBefore !== null && res.lifeBefore > 0 && damage >= res.lifeBefore;
  res.lifeLeft = res.lifeBefore === null ? null : Math.max(0, res.lifeBefore - damage);
  if (damage <= 0) return res;
  const hit = {
    hitId,
    kind,
    tier: tierIndex + 1,
    damage,
    defeated: res.defeated,
    source
  };
  const isDebugRun = eventId !== RAID_XMAS_EVENT.id;
  let outcome = 'error';
  try {
    if (isDebugRun) {
      outcome = await sbSendRaidJackHit(hit, await ensureBreederId(), eventId);
    } else {
      let next = await raidXmasLoadState();
      const side = next[kind];
      const before = raidJackUnlockedCount(kind, side.defeated);
      if (res.defeated && !side.defeated.includes(tier.id)) side.defeated = [...side.defeated, tier.id];
      if (kind === 'b') side.total = (side.total || 0) + damage;
      res.opened = raidJackUnlockedCount(kind, side.defeated) > before;
      const sent = await raidJackSubmitHit(next, hit, await ensureBreederId(), eventId);
      next = sent.state;
      outcome = sent.outcome;
      await raidXmasSaveState(next);
    }
  } catch (e) {
    outcome = 'error';
  }
  res.outcome = outcome === 'sent' ? 'sent' : outcome === 'invalid' ? 'invalid' : 'pending';
  if (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true && !isDebugRun && source !== 'card') {
    try {
      const log = i.log && typeof i.log === 'object' ? i.log : {};
      void sbSendRaidBattleLog(buildRaidBattleLogRow({
        party: log.party,
        units: log.units,
        score: log.score,
        raid: {
          event: eventId,
          kind,
          tier: tierIndex + 1,
          source,
          damage,
          defeated: res.defeated,
          turns: log.turns
        }
      }));
    } catch (e) {}
  }
  return res;
};
const raidXmasFlushStoredPending = async breederId => {
  try {
    const state = await raidXmasLoadState();
    if (!state.pending.length || !raidJackSafeId(breederId)) return 0;
    const before = state.pending.length;
    const next = await raidJackFlushPending(state, breederId, RAID_XMAS_EVENT.id);
    if (next.pending.length !== before) {
      const latest = await raidXmasLoadState();
      const left = new Set(next.pending.map(p => p.hitId));
      latest.pending = latest.pending.filter(p => left.has(p.hitId));
      await raidXmasSaveState(latest);
    }
    return before - next.pending.length;
  } catch (e) {
    return 0;
  }
};
const raidXmasRewardTitle = (kind, tierIndex, rank) => {
  const at = list => list[Math.min(Math.max(tierIndex || 0, 0), list.length - 1)].name;
  if (kind === 'part_a') return `${RAID_XMAS_EVENT.name} レイドバトル 参加賞`;
  if (kind === 'part_b') return `${RAID_XMAS_EVENT.name} グランドスラム 参加賞`;
  if (kind === 'clear_a') return `${at(RAID_XMAS_A_TIERS)} 討伐報酬`;
  if (kind === 'rank_a') return `${at(RAID_XMAS_A_TIERS)} 貢献${rank}位の報酬`;
  if (kind === 'clear_b') return `${at(RAID_XMAS_B_TIERS)} 初討伐報酬`;
  return `${RAID_XMAS_EVENT.name} グランドスラム 累計ダメージ${rank}位の報酬`;
};
const raidXmasRewardRules = () => ({
  aTiers: RAID_XMAS_A_TIERS,
  bTiers: RAID_XMAS_B_TIERS,
  rewards: RAID_XMAS_REWARDS,
  windowAt: raidXmasWindowAt,
  rewardTitle: raidXmasRewardTitle
});
const raidXmasGiftId = claimId => `${RAID_XMAS_EVENT.id}_${claimId}`;
const raidEventShortName = (bossWord, name) => String(name || '').replace(`${bossWord}・`, '').replace(bossWord, '').trim();
const RAID_EVENT_JACK = Object.freeze({
  key: 'jack',
  id: RAID_JACK_EVENT.id,
  debugId: RAID_JACK_DEBUG_EVENT_ID,
  title: 'カボチャの大王ジャック',
  icon: '🎃',
  note: '全員でジャックを倒そう',
  bossWord: 'ジャック',
  aTiers: RAID_JACK_A_TIERS,
  bTiers: RAID_JACK_B_TIERS,
  tiers: raidJackTiers,
  tierAt: raidJackTierAt,
  afterBoss: RAID_JACK_PUMPKIN,
  afterBossBadge: 'あそびに来た',
  afterBossNote: '共有ライフは無限です。毎回ぜんかいのライフから戦い、与えたダメージが累計に足されます',
  lockedNote: '前の段階のジャックを倒すと姿をあらわします',
  lastTierWord: '大王',
  rankNote: '男爵〜公爵は倒れた時点、大王は期間の終わりに順位が決まります',
  endLabel: '11/1 4:00',
  rewards: RAID_JACK_REWARDS,
  freePerDay: RAID_JACK_FREE_PER_DAY,
  extraCost: RAID_JACK_EXTRA_COST_BEAT_P,
  turns: RAID_JACK_TURNS,
  storageKey: RAID_JACK_STORAGE_KEY,
  sources: Object.freeze([['all', '合計'], ['battle', 'バトル'], ['rhythm', 'モンヒロビート']]),
  windowAt: raidJackWindowAt,
  remaining: raidJackRemaining,
  bossDown: raidJackBossDown,
  loadState: raidJackLoadState,
  saveState: raidJackSaveState,
  flushPending: meId => raidJackFlushStoredPending(meId, RAID_JACK_EVENT.id),
  bossImg: () => JACK_IMG,
  afterBossImg: () => PUMPKIN_ICON_IMG,
  aura: true
});
const RAID_EVENT_XMAS = Object.freeze({
  key: 'xmas',
  id: RAID_XMAS_EVENT.id,
  debugId: RAID_XMAS_EVENT.debugId,
  title: RAID_XMAS_EVENT.name,
  icon: '🎅',
  note: `全員で${RAID_XMAS_EVENT.name}を止めよう`,
  bossWord: RAID_XMAS_EVENT.name,
  aTiers: RAID_XMAS_A_TIERS,
  bTiers: RAID_XMAS_B_TIERS,
  tiers: raidXmasTiers,
  tierAt: raidXmasTierAt,
  afterBoss: RAID_XMAS_AFTER_BOSS,
  afterBossBadge: 'あそびに来た',
  afterBossNote: '共有ライフは無限です。毎回いっぱいのライフから戦い、与えたダメージが累計に足されます',
  lockedNote: `前の段階の${RAID_XMAS_EVENT.name}を止めると姿を現します`,
  lastTierWord: '最後の段階',
  rankNote: '段階1〜4は倒れた時点、最後の段階は期間の終わりに順位が決まります',
  endLabel: '12/31 4:00',
  rewards: RAID_XMAS_REWARDS,
  freePerDay: RAID_XMAS_FREE_PER_DAY,
  extraCost: RAID_XMAS_EXTRA_COST_BEAT_P,
  turns: RAID_XMAS_TURNS,
  storageKey: RAID_XMAS_STORAGE_KEY,
  sources: Object.freeze([['all', '合計'], ['battle', 'バトル'], ['rhythm', 'モンヒロビート'], ['card', 'バトルカード']]),
  windowAt: raidXmasWindowAt,
  remaining: raidXmasRemaining,
  bossDown: raidXmasBossDown,
  loadState: raidXmasLoadState,
  saveState: raidXmasSaveState,
  flushPending: meId => raidXmasFlushStoredPending(meId),
  bossImg: () => RAID_XMAS_BOSS_IMG,
  afterBossImg: () => RAID_XMAS_SANTA_IMG,
  aura: false
});
const raidEventDef = key => key === 'xmas' ? RAID_EVENT_XMAS : RAID_EVENT_JACK;
const raidEventTierShort = (ev, tier) => raidEventShortName((ev || RAID_EVENT_JACK).bossWord, tier && tier.name);
const xmasStoryLoad = async () => {
  try {
    return xmasStoryNormalize(await storeGet(XMAS_STORY_STORAGE_KEY, null, false));
  } catch (e) {
    return xmasStoryNormalize(null);
  }
};
const xmasStorySave = async progress => {
  try {
    await storeSet(XMAS_STORY_STORAGE_KEY, xmasStoryNormalize(progress), false);
    return true;
  } catch (e) {
    return false;
  }
};
const xmasStoryMarkSeen = async chapterId => {
  const p = await xmasStoryLoad();
  if (p.seen.includes(chapterId) || !XMAS_STORY_CHAPTERS.some(c => c.id === chapterId)) return p;
  const next = {
    ...p,
    seen: [...p.seen, chapterId]
  };
  await xmasStorySave(next);
  return next;
};
const xmasStoryMarkCleared = async chapterId => {
  const p = await xmasStoryLoad();
  if (!XMAS_STORY_CHAPTERS.some(c => c.id === chapterId)) return {
    ok: false,
    progress: p
  };
  if (p.cleared.includes(chapterId)) return {
    ok: true,
    progress: p,
    already: true
  };
  const next = {
    ...p,
    cleared: [...p.cleared, chapterId],
    seen: p.seen.includes(chapterId) ? p.seen : [...p.seen, chapterId]
  };
  const ok = await xmasStorySave(next);
  return {
    ok,
    progress: ok ? next : p
  };
};
const RAID_JACK_AURA_TONGUES = Object.freeze([6, 10, 16, 24, 34]);
const RAID_JACK_AURA_EMBERS = Object.freeze([0, 0, 6, 12, 20]);
const RAID_JACK_AURA_WAVES = Object.freeze([0, 0, 1, 2, 3]);
const raidJackAuraEmbers = count => Array.from({
  length: count
}, (_, i) => {
  const r = n => {
    const v = Math.sin((i + 1) * 39.3467 + n * 11.135) * 24634.6345;
    return v - Math.floor(v);
  };
  return {
    x: 6 + r(1) * 88,
    w: 3 + r(2) * 4,
    d: -r(3) * 2.4,
    t: 1.4 + r(4) * 1.4,
    dx: (r(5) - 0.5) * 30,
    c: i % 5
  };
});
const RAID_JACK_AURA_EMBER_SETS = Object.freeze(RAID_JACK_AURA_EMBERS.map(raidJackAuraEmbers));
const raidJackAuraTongues = count => Array.from({
  length: count
}, (_, i) => {
  const r = n => {
    const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const side = i % 3;
  return {
    x: side === 0 ? 4 + r(1) * 26 : side === 1 ? 70 + r(1) * 26 : 34 + r(1) * 32,
    w: 10 + r(2) * 9,
    h: 50 + r(3) * 40,
    d: -r(4) * 1.6,
    t: 0.9 + r(5) * 0.7,
    s: (r(6) - 0.5) * 36,
    b: r(7) * 22,
    c: i % 5
  };
});
const RAID_JACK_AURA_TONGUE_SETS = Object.freeze(RAID_JACK_AURA_TONGUES.map(raidJackAuraTongues));
const RAID_JACK_AURA_GLOWS = Object.freeze([[[0, 'rgba(251,146,60,.7)', 8]], [[0, 'rgba(251,191,36,.95)', 14], [0, 'rgba(249,115,22,.7)', 28]], [[0, 'rgba(192,132,252,1)', 18], [0, 'rgba(251,146,60,.85)', 36], [0, 'rgba(126,34,206,.6)', 56]], [[0, 'rgba(248,113,113,1)', 22], [0, 'rgba(251,191,36,.95)', 44], [0, 'rgba(239,68,68,.8)', 68]], [[0, 'rgba(250,204,21,1)', 24], [0, 'rgba(244,114,182,1)', 48], [0, 'rgba(56,189,248,.9)', 76], [0, 'rgba(167,139,250,.7)', 100]]]);
const raidJackAuraGlowFilter = (tier, scale = 1) => {
  const n = Math.min(Math.max(Math.floor(Number(tier) || 0), 0), 5);
  if (n < 1) return '';
  return RAID_JACK_AURA_GLOWS[n - 1].map(([, color, blur]) => `drop-shadow(0 0 ${Math.round(blur * scale)}px ${color})`).join(' ');
};
const JackAuraLayer = ({
  tier,
  limit = 99
}) => {
  const n = Math.min(Math.max(Math.floor(Number(tier) || 0), 0), 5);
  if (n < 1) return null;
  return React.createElement("span", {
    "aria-hidden": "true",
    "data-jack-aura-el": true
  }, React.createElement("i", {
    "data-ja": "base"
  }), React.createElement("i", {
    "data-ja": "ring"
  }), React.createElement("i", {
    "data-ja": "ring2"
  }), limit > 12 && Array.from({
    length: RAID_JACK_AURA_WAVES[n - 1]
  }, (_, k) => React.createElement("i", {
    key: `w${k}`,
    "data-ja": "wave",
    style: {
      '--d': `${(-k * (2.4 / RAID_JACK_AURA_WAVES[n - 1])).toFixed(2)}s`
    }
  })), RAID_JACK_AURA_TONGUE_SETS[n - 1].slice(0, Math.max(0, limit)).map((t, k) => React.createElement("ins", {
    key: k,
    "data-ja": "tongue",
    "data-ja-c": t.c,
    style: {
      '--x': `${t.x.toFixed(1)}%`,
      '--w': `${t.w.toFixed(1)}%`,
      '--h': `${t.h.toFixed(1)}%`,
      '--b': `${t.b.toFixed(1)}%`,
      '--d': `${t.d.toFixed(2)}s`,
      '--t': `${t.t.toFixed(2)}s`,
      '--s': `${t.s.toFixed(1)}deg`
    }
  })), limit > 12 && RAID_JACK_AURA_EMBER_SETS[n - 1].map((e, k) => React.createElement("b", {
    key: `e${k}`,
    "data-ja": "ember",
    "data-ja-c": e.c,
    style: {
      '--x': `${e.x.toFixed(1)}%`,
      '--w': `${e.w.toFixed(1)}%`,
      '--d': `${e.d.toFixed(2)}s`,
      '--t': `${e.t.toFixed(2)}s`,
      '--dx': `${e.dx.toFixed(1)}%`
    }
  })));
};
const RaidJackIntro = ({
  enabled,
  enemyName,
  title = 'レイドバトル',
  tier = 1,
  friendly = false
}) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    if (!enabled) {
      lastRef.current = null;
      setShown(null);
      return undefined;
    }
    const key = `${enemyName || ''}:${title}:${tier}`;
    if (lastRef.current === key) return undefined;
    lastRef.current = key;
    setShown({
      key: Date.now()
    });
    try {
      if (typeof Audio_ !== 'undefined' && Audio_.se && Audio_.se.special) Audio_.se.special();
    } catch (e) {}
    const timer = setTimeout(() => setShown(null), 2600);
    return () => clearTimeout(timer);
  }, [enabled, enemyName, title, tier]);
  if (!shown) return null;
  const n = Math.min(Math.max(Math.floor(Number(tier) || 1), 1), 5);
  return React.createElement("div", {
    key: shown.key,
    "data-wave-intro": "1",
    "data-raid-jack-intro": true,
    "data-jack-aura": n,
    "aria-hidden": "true",
    className: "mh-rjintro"
  }, React.createElement("i", {
    className: "mh-rjintro-flash"
  }), React.createElement("i", {
    className: "mh-rjintro-bar mh-rjintro-bar-top"
  }), React.createElement("i", {
    className: "mh-rjintro-bar mh-rjintro-bar-bottom"
  }), React.createElement("i", {
    className: "mh-rjintro-slash mh-rjintro-slash-a"
  }), React.createElement("i", {
    className: "mh-rjintro-slash mh-rjintro-slash-b"
  }), React.createElement("div", {
    className: "mh-rjintro-body"
  }, React.createElement("span", {
    className: "mh-rjintro-sub"
  }, friendly ? '♪ PLAY TIME ♪' : '⚠ BOSS APPEARS ⚠'), React.createElement("b", {
    className: "mh-rjintro-title"
  }, title), enemyName && React.createElement("span", {
    className: "mh-rjintro-name"
  }, "VS ", enemyName), !friendly && React.createElement("span", {
    className: "mh-rjintro-stars"
  }, '★'.repeat(n), React.createElement("span", {
    className: "mh-rjintro-stars-dim"
  }, '★'.repeat(5 - n)))));
};
const RAID_JACK_STINGERS = Object.freeze({
  defeated: {
    text: 'VICTORY!',
    tone: 'win'
  },
  turns: {
    text: 'TIME UP',
    tone: 'end'
  },
  wipe: {
    text: 'DEFEAT',
    tone: 'lose'
  },
  giveup: {
    text: 'RETIRE',
    tone: 'end'
  },
  rhythm: {
    text: 'FINISH',
    tone: 'end'
  },
  card: {
    text: 'FINISH',
    tone: 'end'
  }
});
const RaidJackResultStinger = ({
  reason
}) => {
  const def = RAID_JACK_STINGERS[reason] || RAID_JACK_STINGERS.turns;
  React.useEffect(() => {
    if (reason !== 'defeated') return;
    try {
      if (typeof Audio_ !== 'undefined' && Audio_.se && Audio_.se.victory) Audio_.se.victory();
    } catch (e) {}
  }, [reason]);
  return React.createElement("div", {
    "data-raid-jack-stinger": def.tone,
    "aria-hidden": "true",
    className: `mh-rjstinger mh-rjstinger-${def.tone}`
  }, React.createElement("i", {
    className: "mh-rjstinger-flash"
  }), React.createElement("i", {
    className: "mh-rjstinger-ring"
  }), def.tone === 'win' && React.createElement(EndConfetti, {
    count: 30
  }), React.createElement("b", {
    className: "mh-rjstinger-text"
  }, def.text));
};
const RaidJackDamageFx = ({
  fx,
  onDone
}) => {
  const doneRef = React.useRef(false);
  const startedRef = React.useRef(Date.now());
  const finish = React.useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);
  React.useEffect(() => {
    const total = setTimeout(finish, 4300);
    const se = setTimeout(() => {
      try {
        if (fx.damage > 0 && typeof Audio_ !== 'undefined' && Audio_.se && Audio_.se.crit) Audio_.se.crit();
      } catch (e) {}
    }, 1000);
    return () => {
      clearTimeout(total);
      clearTimeout(se);
    };
  }, [finish, fx.damage]);
  const n = Math.min(Math.max(Math.floor(Number(fx.tierIndex) || 0) + 1, 1), 5);
  const hasLife = Number.isFinite(fx.lifeBefore) && fx.lifeBefore >= 0 && fx.max > 0;
  const lifeAfter = hasLife ? fx.pumpkin ? fx.lifeBefore : Math.max(0, fx.lifeBefore - fx.damage) : null;
  const from = hasLife ? Math.min(1, fx.lifeBefore / fx.max) : 1;
  const to = hasLife ? Math.min(1, lifeAfter / fx.max) : 1;
  const defeated = hasLife && !fx.pumpkin && fx.damage > 0 && fx.damage >= fx.lifeBefore;
  const none = !(fx.damage > 0);
  return React.createElement("div", {
    "data-raid-jack-damage-fx": true,
    "data-jack-aura": fx.pumpkin || fx.bossImg ? undefined : n,
    className: "mh-rjdmg",
    role: "status",
    onClick: () => {
      if (Date.now() - startedRef.current > 1500) finish();
    }
  }, React.createElement("i", {
    className: "mh-rjdmg-flash"
  }), React.createElement("div", {
    className: "mh-rjdmg-score"
  }, React.createElement("small", null, "SCORE"), React.createElement("b", null, React.createElement(TrainingCountUp, {
    from: 0,
    to: Math.max(0, fx.score),
    delay: 250,
    duration: 700,
    format: v => v.toLocaleString()
  }))), React.createElement("div", {
    className: "mh-rjdmg-stage"
  }, !fx.pumpkin && !fx.bossImg && React.createElement(JackAuraLayer, {
    tier: n,
    limit: 10
  }), React.createElement("img", {
    src: fx.bossImg || (fx.pumpkin ? PUMPKIN_ICON_IMG : JACK_IMG),
    alt: "",
    draggable: false,
    className: `mh-rjdmg-jack${none ? ' mh-rjdmg-jack-none' : ''}`,
    style: fx.pumpkin || fx.bossImg ? undefined : {
      filter: raidJackAuraGlowFilter(n, 0.5)
    }
  }), !none && React.createElement(React.Fragment, null, React.createElement("i", {
    className: "mh-rjdmg-slash mh-rjdmg-slash-a"
  }), React.createElement("i", {
    className: "mh-rjdmg-slash mh-rjdmg-slash-b"
  }))), React.createElement("div", {
    className: "mh-rjdmg-name"
  }, fx.tierName), fx.pumpkin ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mh-rjdmg-bar mh-rjdmg-bar-inf",
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "mh-rjdmg-bar-fill"
  })), React.createElement("div", {
    className: "mh-rjdmg-life"
  }, "体力 ∞")) : hasLife && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mh-rjdmg-bar",
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "mh-rjdmg-bar-fill",
    style: {
      '--from': from,
      '--to': to,
      transform: `scaleX(${from})`
    }
  })), React.createElement("div", {
    className: "mh-rjdmg-life"
  }, lifeAfter.toLocaleString(), " / ", fx.max.toLocaleString())), React.createElement("div", {
    className: `mh-rjdmg-damage${none ? ' mh-rjdmg-damage-none' : ''}`
  }, none ? React.createElement("b", null, fx.assist ? 'ダメージにならない' : 'ダメージ 0') : React.createElement(React.Fragment, null, React.createElement("small", null, "DAMAGE"), React.createElement("b", {
    style: {
      fontSize: fx.damage >= 10000000 ? 40 : fx.damage >= 1000000 ? 46 : 52
    }
  }, React.createElement(TrainingCountUp, {
    from: 0,
    to: fx.damage,
    delay: 1000,
    duration: 1000,
    format: v => v.toLocaleString()
  }))), none && fx.assist && React.createElement("small", null, "アシストモードで遊んだので、ダメージになりません")), defeated && React.createElement("div", {
    className: "mh-rjdmg-down"
  }, "撃破！"), React.createElement("div", {
    className: "mh-rjdmg-skip"
  }, "タップでとばす"));
};
const RAID_JACK_HOME_LINES = Object.freeze({
  a1: Object.freeze({
    full: Object.freeze(['吾輩は男爵ジャックであるぞ！ ひれ伏すがよい！', 'このハロウィンの夜は、吾輩のものであるぞ！', 'ふははは！ 貴様ら程度、吾輩の敵ではないのである！', 'ランタンなど、ぜんぶ吾輩が割ってやるのであるぞ！']),
    half: Object.freeze(['ぬ、ぬぬ……なかなかやるではないか、であるぞ', 'ま、まだ本気を出していないだけであるぞ！', 'ちょっと痛いのである……い、いや痛くないのである！', 'そ、それ以上近づくでないぞ！']),
    low: Object.freeze(['ひぃっ！ ま、待つのである、話し合おうではないか！', '吾輩、ちょっとだけ……ほんのちょっとだけ弱気になったのであるぞ……', 'き、今日のところは引いてやってもよいのであるぞ！', 'もうやめるのである～！ 瓶が……瓶が重いのであるぞ……'])
  }),
  a2: Object.freeze({
    full: Object.freeze(['ほっほっほ。わたくしを止められるとお思いですかな？', '優雅に参りましょう。ランタンは、ぜんぶ割ってさしあげますぞ', '男爵などと一緒にされては困りますな。わたくしは子爵ですぞ', 'おや、また挑戦者ですかな。ご苦労なことですぞ']),
    half: Object.freeze(['ふむ……少々、骨のある方々のようですな', 'おほん。まだ余裕ですぞ。余裕ですとも', 'なぜか胸のあたりが、すうすういたしますな……', '楽しそう？ ……いえ、わたくしには関係のないことですぞ']),
    low: Object.freeze(['こ、これはいけませんな……紅茶が冷めてしまいますぞ', 'お待ちなさい！ もう少し、お手柔らかにお願いしたいですぞ', 'わたくしの優雅さが……崩れていきますぞ……', '……みなさん、ほんとうに楽しそうですな。うらやましい、ですぞ'])
  }),
  a3: Object.freeze({
    full: Object.freeze(['フフフ……余の夜へ、ようこそ。美しい悪夢をお見せしよう', 'ほう、また来たのかね。余興としては上々だ、フフフ', 'この夜は余の舞台。観客は多いほうがよいのだよ', '美しいものほど危ないのだ。覚えておきたまえ']),
    half: Object.freeze(['ふむ……少しだけ、舞台が揺れてきたようだね', 'フフ……やるではないか。拍手を送ろう', '余の衣装に傷がついた。これは高くつくよ、フフフ', 'どうして、そんなに楽しそうなのかね……余にも教えたまえ']),
    low: Object.freeze(['く……幕は、まだ降りんよ。降りんとも……', 'フ、フフフ……声が震えているのは、気のせいだよ', '待ちたまえ。もう少しだけ、余の話を聞いていかないかね', '……この舞台に、ひとりきりは、少し寒いのだよ'])
  }),
  a4: Object.freeze({
    full: Object.freeze(['……我が前に、ひざまずけ', '夜は、すべて我のものである', '退け。さもなくば、ひれ伏せ', '我は公爵。誰にも、我は止められぬ']),
    half: Object.freeze(['……なかなか、やる。認めよう', 'どうせ……また、置いていくのであろう', 'み、みな、そう言う。……そう言って、去るのだ', '我は、揺るがぬ。……揺るがぬ、はずだ']),
    low: Object.freeze(['……来い。我を、本当に止められるのなら', '……声が、震えている。気のせいである', '止めて、くれ……いや、何でもない', '畑は……暗かった。ここは、明るいな……'])
  }),
  a5: Object.freeze({
    full: Object.freeze(['ガハハ！ ワシが大王じゃ！ かかってこい！', '夜の街は、ワシの庭じゃぞ！ ガハハハ！', 'ワシを楽しませてみせい！ ガハハ……ガハ……', 'どうじゃ、ワシは強かろう！ 強いのじゃぞ！']),
    half: Object.freeze(['ガハハ……ま、まだまだ、これからじゃ！', 'む？ ワシの笑い声が、ちょっと空っぽじゃと？ ……気のせいじゃ', '楽しくなってきたわい！ ほんとうじゃぞ！', 'みんなの声が、聞こえるのう……にぎやかじゃのう……']),
    low: Object.freeze(['ガ、ガハ……まだ、倒れんぞ……倒れんぞ……', 'ワシは、大王じゃ……強くなければ、仲間に入れんのじゃ……', '……ほんとうは、ただ……いや、何でもないわい', 'もう、強がらなくても……よいのかのう……'])
  })
});
const RAID_JACK_HOME_LINES_PUMPKIN = Object.freeze(['やっほー！ ぼく、ぱんぷきん！ あそびにきたよ！', 'きょうも、みんなといっしょにあそべて、うれしいな', 'ぼく、ぜんぜんたおれないよ！ げんきいっぱいだもん！', 'ほら、もっと！ もっとあそぼうよ！', 'ぴかぴかのおなか、みてみて！ きれいでしょ？', 'ハロウィン・ナイト、たのしいね！ ぼく、だいすき！', 'みんなのこえ、はたけまでぜんぶきこえてたんだ。いまは、すぐそばにいるね', 'たくさんダメージをあたえたひとが、いちばんすごいんだって。ぼく、みてるよ！', 'ちょっとつかれた？ ぼくはまだまだいけるよー！', 'あ、おかしのにおいがする！ ……え、ちがう？ えへへ']);
const raidJackLifeBand = rate => {
  const r = Number(rate);
  if (!Number.isFinite(r)) return 'full';
  return r >= 0.7 ? 'full' : r >= 0.3 ? 'half' : 'low';
};
const raidJackHomeLines = (tierId, rate, pumpkin = false) => {
  if (pumpkin === true) return RAID_JACK_HOME_LINES_PUMPKIN;
  const set = RAID_JACK_HOME_LINES[tierId] || RAID_JACK_HOME_LINES.a1;
  return set[raidJackLifeBand(rate)];
};
const RHYTHM_BUDDY_RANK_TABLE = 'rhythm_buddy_ranks';
const RHYTHM_BUDDY_RANK_SELECT = 'user_name,breeder_id,individual_id,monster_id,mon_name,icon,profile_frame,colors,beat_level,beat_exp,lives,' + 'score_easy,score_normal,score_hard,score_expert,score_master,best_songs,updated_at';
const rhythmBuddyRankSelect = () => RHYTHM_BUDDY_RANK_SELECT + (rhythmBuddyShownDiffIds().includes('HELL') ? ',score_hell' : '');
const RHYTHM_BUDDY_RANK_FETCH_LIMIT = 150;
const RHYTHM_BUDDY_RANK_SHOW_LIMIT = 50;
const RHYTHM_BUDDY_RANK_SYNC_KEY = 'mh_rhythm_buddy_rank_sync_v1';
const RHYTHM_BUDDY_RANK_SYNC_DELAY_MS = 4000;
const RHYTHM_BUDDY_RANK_SYNC_MIN_INTERVAL_MS = 20000;
const RHYTHM_BUDDY_RANK_SYNC_CHUNK = 50;
const rhythmBuddyScoreColumn = diffId => `score_${String(diffId || '').toLowerCase()}`;
let _buddyRanksUnavailable = false;
const buddyRanksUnavailable = () => _buddyRanksUnavailable;
const rhythmBuddyRankRows = (userName, icon, masuMons, store, profileFrame = null, breederId = null) => {
  const mons = store && store.mons && typeof store.mons === 'object' ? store.mons : {};
  const rows = [];
  (Array.isArray(masuMons) ? masuMons : []).forEach(masu => {
    if (!masu || masu.id == null) return;
    const base = ALL_PLAYER_MONSTERS[masu.baseId];
    if (!base || !mons[String(masu.id)]) return;
    const m = rhythmBuddyNormalizeMon(mons[String(masu.id)]);
    if (m.lives <= 0 && m.exp <= 0) return;
    const colors = rankingPartyColors(masu.baseId, getMasuColors(masu));
    const frame = rankingProfileFrameValue(profileFrame);
    const row = {
      user_name: userName || '名無しのブリーダー',
      ...(typeof breederId === 'string' && breederId ? {
        breeder_id: breederId
      } : {}),
      individual_id: String(masu.id),
      monster_id: masu.baseId,
      mon_name: String(masu.name || base.name || '').slice(0, 40) || null,
      icon: icon ?? null,
      ...(frame ? {
        profile_frame: frame
      } : {}),
      colors: colors.some(Boolean) ? colors : null,
      beat_level: rhythmBuddyLevelInfo(m.exp).level,
      beat_exp: Math.floor(m.exp),
      lives: Math.floor(m.lives)
    };
    const songs = {};
    rhythmBuddyShownDiffIds().forEach(id => {
      const b = m.best[id];
      row[rhythmBuddyScoreColumn(id)] = b ? Math.floor(b.score) : null;
      if (b && b.songId) songs[id] = b.songId;
    });
    row.best_songs = songs;
    rows.push(row);
  });
  return rows;
};
const rhythmBuddyRankSyncKeyOf = row => `${row.user_name}\u001f${row.individual_id}`;
const rhythmBuddyRankRowsToSync = (rows, sent) => (Array.isArray(rows) ? rows : []).filter(row => (sent || {})[rhythmBuddyRankSyncKeyOf(row)] !== bondLevelRowSignature(row));
const normalizeRhythmBuddyRankSync = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.sent && typeof raw.sent === 'object' && !Array.isArray(raw.sent) ? raw.sent : {};
  const sent = {};
  Object.keys(src).forEach(key => {
    if (typeof src[key] === 'string') sent[key] = src[key];
  });
  return {
    version: 1,
    sent
  };
};
const rhythmBuddyRankEntryFromRow = row => {
  if (!row || typeof row !== 'object' || !row.individual_id || !ALL_PLAYER_MONSTERS[row.monster_id]) return null;
  const scores = {};
  rhythmBuddyShownDiffIds().forEach(id => {
    const n = Number(row[rhythmBuddyScoreColumn(id)]);
    if (Number.isFinite(n) && n > 0) scores[id] = Math.floor(n);
  });
  const songs = row.best_songs && typeof row.best_songs === 'object' && !Array.isArray(row.best_songs) ? row.best_songs : {};
  const level = Number(row.beat_level);
  return {
    userName: String(row.user_name || '名無しのブリーダー'),
    breederId: typeof row.breeder_id === 'string' ? row.breeder_id : '',
    icon: row.icon || null,
    profileFrame: normalizeProfileFrameId(row.profile_frame),
    individualId: String(row.individual_id),
    monsterId: row.monster_id,
    monName: String(row.mon_name || ALL_PLAYER_MONSTERS[row.monster_id].name || ''),
    colors: Array.isArray(row.colors) ? row.colors : [],
    beatLevel: Number.isFinite(level) ? Math.max(0, Math.floor(level)) : 0,
    beatExp: Math.max(0, Math.floor(Number(row.beat_exp) || 0)),
    lives: Math.max(0, Math.floor(Number(row.lives) || 0)),
    scores,
    songs,
    updatedAt: String(row.updated_at || '')
  };
};
const rhythmBuddyRankMerge = entries => {
  const byKey = new Map();
  (Array.isArray(entries) ? entries : []).forEach(e => {
    if (!e) return;
    const key = `${e.breederId || `name:${e.userName}`}\u001f${e.individualId}`;
    const cur = byKey.get(key);
    if (!cur || e.updatedAt > cur.updatedAt) byKey.set(key, e);
  });
  return [...byKey.values()];
};
const sbFetchRhythmBuddyRanks = async (kind, diffId = 'MASTER') => {
  if (_buddyRanksUnavailable) return null;
  const column = rhythmBuddyScoreColumn(diffId);
  const order = kind === 'score' ? `${column}.desc.nullslast,updated_at.asc` : 'beat_level.desc.nullslast,beat_exp.desc.nullslast,updated_at.asc';
  const filter = kind === 'score' ? `&${column}=gt.0` : '&beat_level=gt.0';
  const url = `${SUPABASE_URL}/rest/v1/${RHYTHM_BUDDY_RANK_TABLE}?select=${rhythmBuddyRankSelect()}${filter}` + `&order=${order}&limit=${RHYTHM_BUDDY_RANK_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body)) {
        _buddyRanksUnavailable = true;
        return null;
      }
      throw new Error(`rhythm_buddy_ranks ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    const entries = rhythmBuddyRankMerge((Array.isArray(rows) ? rows : []).map(rhythmBuddyRankEntryFromRow));
    entries.sort(kind === 'score' ? (a, b) => (b.scores[diffId] || 0) - (a.scores[diffId] || 0) : (a, b) => b.beatLevel - a.beatLevel || b.beatExp - a.beatExp);
    return entries;
  } finally {
    clearTimeout(timer);
  }
};
const sbUpsertRhythmBuddyRanks = async rows => {
  if (_buddyRanksUnavailable || !Array.isArray(rows) || rows.length === 0) return false;
  const url = `${SUPABASE_URL}/rest/v1/${RHYTHM_BUDDY_RANK_TABLE}?on_conflict=user_name,individual_id`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(rows),
      signal: controller.signal
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) {
        _buddyRanksUnavailable = true;
        return false;
      }
      throw new Error(`rhythm_buddy_ranks upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
const PLAYER_RANK_TABLES = Object.freeze({
  beat: {
    table: 'rhythm_beat_ranks',
    put: 'rhythm_beat_rank_put',
    place: 'rhythm_beat_rank_place'
  },
  card: {
    table: 'card_ranks',
    put: 'card_rank_put',
    place: 'card_rank_place'
  }
});
const PLAYER_RANK_SELECT = 'breeder_id,user_name,icon,profile_frame,rank,xp_total,updated_at';
const PLAYER_RANK_SHOW_LIMIT = 100;
const _playerRanksUnavailable = {
  beat: false,
  card: false
};
const playerRanksUnavailable = kind => !!_playerRanksUnavailable[kind];
const playerRankMissing = (status, body) => status === 404 && /PGRST20[25]|Could not find the (table|function)|does not exist/i.test(String(body || ''));
const beatRankNewKey = () => {
  const a = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  const b = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  return `${a}${b}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 96);
};
const playerRankEntryFromRow = row => ({
  breederId: typeof row.breeder_id === 'string' ? row.breeder_id : '',
  name: typeof row.user_name === 'string' && row.user_name ? row.user_name.slice(0, 40) : 'ブリーダー',
  icon: row.icon ?? null,
  profileFrame: row.profile_frame ?? null,
  rank: Math.max(1, Math.floor(Number(row.rank) || 1)),
  xp: playerRankSafeXp(row.xp_total)
});
const playerRankTimed = async (url, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
};
const sbFetchPlayerRanks = async kind => {
  const t = PLAYER_RANK_TABLES[kind];
  if (!t || _playerRanksUnavailable[kind]) return null;
  const url = `${SUPABASE_URL}/rest/v1/${t.table}?select=${PLAYER_RANK_SELECT}` + `&order=rank.desc,xp_total.desc,updated_at.asc&limit=${PLAYER_RANK_SHOW_LIMIT}`;
  const res = await playerRankTimed(url, {
    headers: SB_HEADERS,
    cache: 'no-store'
  });
  const body = await res.text();
  if (!res.ok) {
    if (playerRankMissing(res.status, body)) {
      _playerRanksUnavailable[kind] = true;
      return null;
    }
    throw new Error(`${t.table} ${res.status}: ${body || res.statusText}`);
  }
  const rows = JSON.parse(body || '[]');
  return (Array.isArray(rows) ? rows : []).map(playerRankEntryFromRow);
};
const sbFetchPlayerRankMine = async (kind, breederId) => {
  const t = PLAYER_RANK_TABLES[kind];
  if (!t || _playerRanksUnavailable[kind] || typeof breederId !== 'string' || !breederId) return null;
  const rowRes = await playerRankTimed(`${SUPABASE_URL}/rest/v1/${t.table}?select=${PLAYER_RANK_SELECT}&breeder_id=eq.${encodeURIComponent(breederId)}`, {
    headers: SB_HEADERS,
    cache: 'no-store'
  });
  const rowBody = await rowRes.text();
  if (!rowRes.ok) {
    if (playerRankMissing(rowRes.status, rowBody)) _playerRanksUnavailable[kind] = true;
    return null;
  }
  const rows = JSON.parse(rowBody || '[]');
  if (!Array.isArray(rows) || !rows[0]) return null;
  const placeRes = await playerRankTimed(`${SUPABASE_URL}/rest/v1/rpc/${t.place}`, {
    method: 'POST',
    headers: SB_HEADERS,
    body: JSON.stringify({
      p_id: breederId
    })
  });
  const placeBody = await placeRes.text();
  const place = placeRes.ok ? Number(JSON.parse(placeBody || 'null')) : NaN;
  return {
    ...playerRankEntryFromRow(rows[0]),
    place: Number.isFinite(place) && place > 0 ? Math.floor(place) : null
  };
};
const sbPutPlayerRank = async (kind, {
  breederId,
  key,
  name,
  icon,
  profileFrame,
  xp
}) => {
  const t = PLAYER_RANK_TABLES[kind];
  if (!t || _playerRanksUnavailable[kind] || typeof breederId !== 'string' || !breederId || typeof key !== 'string' || !key) return null;
  const res = await playerRankTimed(`${SUPABASE_URL}/rest/v1/rpc/${t.put}`, {
    method: 'POST',
    headers: SB_HEADERS,
    body: JSON.stringify({
      p_id: breederId,
      p_key: key,
      p_name: String(name || '名無しのブリーダー').slice(0, 40),
      p_icon: icon ?? null,
      p_frame: profileFrame ?? null,
      p_xp: playerRankSafeXp(xp)
    })
  });
  const body = await res.text();
  if (!res.ok) {
    if (playerRankMissing(res.status, body)) _playerRanksUnavailable[kind] = true;
    return null;
  }
  try {
    const v = JSON.parse(body);
    return typeof v === 'string' ? v : null;
  } catch (_) {
    return null;
  }
};
const sbFetchBeatRanks = () => sbFetchPlayerRanks('beat');
const sbFetchBeatRankMine = breederId => sbFetchPlayerRankMine('beat', breederId);
const sbPutBeatRank = row => sbPutPlayerRank('beat', row);
const RHYTHM_SONG_OWNED_KEY = 'mh_rhythm_owned_songs_v1';
const RHYTHM_SONG_DEFAULT_PRICE = 500;
const RHYTHM_SONG_PRICES = Object.freeze({
  the_kiosk_beat: 500,
  departure: 500,
  rpg: 500,
  midnight_studio: 500,
  hopes_and_dreams: 500,
  sparkling_pink_overture: 500,
  seasons_of_a_little_plaza: 500,
  eiyuu_no_akashi: 500,
  gourmet_race_64: 500,
  dr_wily_stage_1: 500,
  erfolg: 500,
  amakakeru_tsubasa: 500,
  beyond_the_same_sky: 500,
  desert_crown: 500,
  walkure: 500,
  battle_5: 500,
  kiss_mystery: 500,
  dear_santa: 500,
  winter_fall: 500,
  glass_crown: 500,
  three_y_three_s: 500,
  reason: 500,
  nnrt: 500,
  thunderbolt: 500,
  almagest: 500,
  coconatsu: 500,
  sweet_trap: 500,
  neji_wa_ippon: 500,
  datte_sukidamon: 500,
  matane_no_atode: 500,
  make_room: 500,
  mu_itsuwari_no_gaika: 500,
  paranoia_revolution: 500,
  beyond_the_falling_sky: 500
});
const RHYTHM_SONG_BUNDLE_OWNER = Object.freeze({
  departure_short: 'departure',
  rpg_short: 'rpg',
  midnight_studio_short: 'midnight_studio',
  hopes_and_dreams_short: 'hopes_and_dreams',
  gourmet_race_dx: 'gourmet_race_64',
  eiyuu_no_akashi_milktea: 'eiyuu_no_akashi',
  dr_wily_stage_1_okkussenman: 'dr_wily_stage_1',
  erfolg_piano: 'erfolg',
  beyond_the_same_sky_short: 'beyond_the_same_sky',
  walkure_short: 'walkure',
  battle_5_short: 'battle_5',
  kiss_mystery_short: 'kiss_mystery',
  dear_santa_short: 'dear_santa',
  winter_fall_short: 'winter_fall',
  glass_crown_short: 'glass_crown',
  reason_short: 'reason',
  sweet_trap_short: 'sweet_trap'
});
const rhythmSongOwnerId = songId => {
  const id = String(songId || '');
  return RHYTHM_SONG_BUNDLE_OWNER[id] || id;
};
const rhythmSongHasBundle = songId => Object.values(RHYTHM_SONG_BUNDLE_OWNER).includes(rhythmSongOwnerId(songId));
const rhythmSongBundleIds = songId => {
  const owner = rhythmSongOwnerId(songId);
  return Object.keys(RHYTHM_SONG_BUNDLE_OWNER).filter(id => RHYTHM_SONG_BUNDLE_OWNER[id] === owner && id !== owner);
};
const rhythmSongBundleLabels = songId => rhythmSongBundleIds(songId).map(id => typeof rhythmSongVersionLabel === 'function' ? rhythmSongVersionLabel(id) : '').filter(Boolean);
const rhythmSongBundleSongs = songId => {
  if (typeof RHYTHM_SONGS === 'undefined') return [];
  const owner = rhythmSongOwnerId(songId);
  return [owner, ...rhythmSongBundleIds(owner)].map(id => RHYTHM_SONGS.find(song => song && song.songId === id)).filter(Boolean);
};
const rhythmSongFreeUntilMs = songId => {
  const ms = typeof rhythmEventFreeSongUntilMs === 'function' ? rhythmEventFreeSongUntilMs(rhythmSongOwnerId(songId)) : null;
  return Number.isFinite(ms) ? ms : null;
};
const rhythmSongPrice = (songId, nowMs = Date.now()) => {
  const freeUntil = rhythmSongFreeUntilMs(songId);
  if (freeUntil !== null && Number(nowMs) < freeUntil) return 0;
  const listed = RHYTHM_SONG_PRICES[rhythmSongOwnerId(songId)];
  const n = Math.floor(Number(listed === undefined && freeUntil !== null ? RHYTHM_SONG_DEFAULT_PRICE : listed));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const rhythmSongIsPaid = songId => rhythmSongPrice(songId) > 0;
const normalizeRhythmOwnedSongs = value => {
  const list = Array.isArray(value) ? value : [];
  return [...new Set(list.filter(id => typeof id === 'string' && id).map(id => rhythmSongOwnerId(id)))];
};
const rhythmSongLocked = (songId, owned) => rhythmSongIsPaid(songId) && !normalizeRhythmOwnedSongs(owned).includes(rhythmSongOwnerId(songId));
const rhythmPaidSongList = () => (typeof rhythmDemoSongs === 'function' && typeof RHYTHM_SONGS !== 'undefined' ? rhythmDemoSongs(RHYTHM_SONGS) : []).filter(song => song && rhythmSongIsPaid(song.songId) && rhythmSongOwnerId(song.songId) === song.songId);
const RHYTHM_SONG_OWNED = (() => {
  let list = [];
  let loading = null;
  const subs = new Set();
  const emit = () => subs.forEach(fn => {
    try {
      fn(list);
    } catch (_) {}
  });
  const api = {
    get: () => list,
    replace(next) {
      list = normalizeRhythmOwnedSongs(next);
      emit();
    },
    reload() {
      if (!loading) {
        loading = Promise.resolve().then(() => storeGet(RHYTHM_SONG_OWNED_KEY, [], false)).then(v => {
          list = normalizeRhythmOwnedSongs(v);
          emit();
        }).catch(() => {}).then(() => {
          loading = null;
          return list;
        });
      }
      return loading;
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    }
  };
  return api;
})();
const useRhythmOwnedSongs = () => {
  const [owned, setOwned] = React.useState(() => RHYTHM_SONG_OWNED.get());
  React.useEffect(() => {
    const off = RHYTHM_SONG_OWNED.subscribe(setOwned);
    RHYTHM_SONG_OWNED.reload();
    return off;
  }, []);
  return owned;
};
const rhythmSongPickable = songIds => {
  const ids = Array.isArray(songIds) ? songIds : [];
  const owned = RHYTHM_SONG_OWNED.get();
  const kept = ids.filter(id => !rhythmSongLocked(id, owned));
  return kept.length ? kept : ids;
};
const rhythmSongBuy = async songId => {
  const asked = String(songId || '');
  if (!asked || !(typeof RHYTHM_SONGS !== 'undefined' && RHYTHM_SONGS.some(song => song && song.songId === asked))) return {
    ok: false,
    reason: 'unknown'
  };
  const id = rhythmSongOwnerId(asked);
  const price = rhythmSongPrice(id);
  if (!price) return {
    ok: false,
    reason: 'free'
  };
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(RHYTHM_SONG_OWNED_KEY, [], false);
  const cur = normalizeRhythmOwnedSongs(stored);
  if (cur.includes(id)) return {
    ok: false,
    reason: 'owned',
    eventPoints: beforePoints
  };
  if (!(beforePoints >= price)) return {
    ok: false,
    reason: 'points',
    eventPoints: beforePoints,
    cost: price
  };
  const next = [...cur, id];
  const nextPoints = beforePoints - price;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: RHYTHM_SONG_OWNED_KEY,
    before: stored,
    next
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save',
    eventPoints: beforePoints
  };
  RHYTHM_SONG_OWNED.replace(next);
  return {
    ok: true,
    eventPoints: nextPoints,
    cost: price
  };
};
const rhythmSongBuyReasonText = reason => reason === 'points' ? 'ビートPが足りません。' : reason === 'owned' ? 'この曲はもう持っています。' : reason === 'save' ? '買うのを保存できませんでした。ビートPと持っている曲は変わっていません。' : '買えませんでした。';
const rhythmSongShopMeta = song => {
  const charts = song && song.difficulties ? Object.values(song.difficulties) : [];
  const hell = typeof RHYTHM_HELL_CHARTS !== 'undefined' && song ? RHYTHM_HELL_CHARTS[song.songId] : null;
  const levels = [...charts, hell].map(c => Number(c && c.level)).filter(n => Number.isFinite(n) && n > 0);
  const track = typeof BGM_TRACK_BY_ID !== 'undefined' && song ? BGM_TRACK_BY_ID[song.bgmTrackId] : null;
  const first = charts.find(c => c && Number(c.durationMs) > 0) || null;
  return {
    creator: track && typeof track.creator === 'string' ? track.creator : '',
    length: typeof rhythmSongLengthLabel === 'function' ? rhythmSongLengthLabel(song, first) : '',
    levels: levels.length ? Math.min(...levels) === Math.max(...levels) ? `Lv.${levels[0]}` : `Lv.${Math.min(...levels)}〜${Math.max(...levels)}` : ''
  };
};
function RhythmSongShopList({
  points = 0,
  busy = false,
  disabled = false,
  openSheet,
  onExchange,
  onZoomIcon = null
}) {
  const owned = useRhythmOwnedSongs();
  const songs = rhythmPaidSongList();
  const [playingId, setPlayingId] = React.useState('');
  const [frontBySong, setFrontBySong] = React.useState({});
  const handleRef = React.useRef(null),
    resumeKeyRef = React.useRef(null),
    reqRef = React.useRef(0);
  const stopListen = () => {
    ++reqRef.current;
    const h = handleRef.current;
    handleRef.current = null;
    if (h) {
      try {
        h.stop();
      } catch (_) {}
    }
    const key = resumeKeyRef.current;
    resumeKeyRef.current = null;
    if (key) {
      try {
        Audio_.playBGM(key);
      } catch (_) {}
    }
  };
  React.useEffect(() => () => {
    try {
      stopListen();
      Audio_.stopPreview();
    } catch (_) {}
  }, []);
  if (!songs.length) return null;
  const toggleListen = async song => {
    try {
      if (playingId === song.songId) {
        stopListen();
        setPlayingId('');
        return;
      }
      const hadHandle = !!handleRef.current;
      const prevKey = resumeKeyRef.current || (Audio_.currentBgmKey ? Audio_.currentBgmKey() : null);
      if (hadHandle) {
        const h = handleRef.current;
        handleRef.current = null;
        try {
          h.stop();
        } catch (_) {}
      }
      const req = ++reqRef.current;
      resumeKeyRef.current = prevKey || null;
      await Audio_.unlock();
      const saved = normalizeRhythmSettings(await storeGet(RHYTHM_SETTINGS_KEY, DEFAULT_RHYTHM_SETTINGS, false));
      const audio = await Audio_.startRhythmTrack(song.bgmTrackId, saved.bgmVolume, {
        loop: true
      });
      if (req !== reqRef.current || !audio) {
        if (audio) {
          try {
            audio.stop();
          } catch (_) {}
        }
        if (req === reqRef.current) {
          const key = resumeKeyRef.current;
          resumeKeyRef.current = null;
          if (key) Audio_.playBGM(key);
          setPlayingId('');
        }
        return;
      }
      handleRef.current = audio;
      setPlayingId(song.songId);
    } catch (_) {
      setPlayingId('');
    }
  };
  const anyBundle = songs.some(song => rhythmSongHasBundle(song.songId));
  return React.createElement(React.Fragment, null, React.createElement("p", {
    "data-rhythm-song-shop-note": true,
    className: "col-span-full -mt-1 text-[11px] font-bold leading-snug text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, React.createElement("span", {
    className: "inline-block"
  }, "買うと、その曲を全部の難易度で遊べます。"), ' ', anyBundle && [...new Set(songs.flatMap(song => rhythmSongBundleLabels(song.songId)))].map((label, i, arr) => React.createElement("span", {
    key: label,
    className: "inline-block"
  }, i < arr.length - 1 ? `${label}、` : `${label} も一緒に遊べます。`)), ' ', React.createElement("span", {
    className: "inline-block"
  }, "みんなで対戦なら、"), React.createElement("span", {
    className: "inline-block"
  }, "持っていなくてもその回だけ遊べます")), songs.map(song => {
    const price = rhythmSongPrice(song.songId);
    const has = owned.includes(song.songId);
    const src = typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
    const meta = rhythmSongShopMeta(song);
    const bundle = rhythmSongHasBundle(song.songId);
    const item = {
      id: `song_${song.songId}`,
      name: rhythmSongFullName(song),
      emoji: '🎵',
      icon: src || undefined,
      type: 'song',
      currency: 'beatPoint',
      cost: price,
      desc: bundle ? `新曲(全難易度・${rhythmSongBundleLabels(song.songId).join('・')} もセット)` : '新曲(全難易度で遊べます)'
    };
    const offer = {
      id: `song_${song.songId}`,
      kind: 'song',
      songId: song.songId,
      cost: price
    };
    const canBuy = !has && points >= price && !busy && !disabled;
    const listening = playingId === song.songId;
    const bundleArts = rhythmSongBundleSongs(song.songId).map(entry => ({
      entry,
      artSrc: typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(entry) : ''
    })).filter(x => x.artSrc);
    const multiJacket = bundleArts.length >= 2 && new Set(bundleArts.map(x => x.artSrc.split('?')[0])).size >= 2;
    const frontEntry = multiJacket ? bundleArts.find(x => x.entry.songId === (frontBySong[song.songId] || song.songId)) || bundleArts[0] : null;
    const backEntry = multiJacket ? bundleArts.find(x => x.entry.songId !== frontEntry.entry.songId) : null;
    const cardName = multiJacket ? song.displayName || item.name : item.name;
    return React.createElement("div", {
      key: song.songId,
      "data-rhythm-song-offer": song.songId,
      className: `relative flex min-w-0 flex-col items-center gap-1 rounded-2xl border p-2 ${has ? 'border-emerald-500/60 bg-emerald-900/30' : 'border-white/10 bg-slate-900'}`
    }, multiJacket ? (() => {
      const frontItem = {
        ...item,
        id: `song_${frontEntry.entry.songId}`,
        name: rhythmSongFullName(frontEntry.entry),
        icon: frontEntry.artSrc
      };
      const frontLabel = typeof rhythmSongVersionLabel === 'function' ? rhythmSongVersionLabel(frontEntry.entry.songId) || '原曲' : '';
      const swapFront = () => setFrontBySong(prev => ({
        ...prev,
        [song.songId]: backEntry.entry.songId
      }));
      return React.createElement("div", {
        className: "w-full cursor-pointer",
        role: "button",
        tabIndex: 0,
        "data-rhythm-song-jacket-stack": song.songId,
        "aria-label": `${cardName}のジャケット入れ替え(いま手前は${frontLabel})`,
        onClick: swapFront,
        onKeyDown: e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            swapFront();
          }
        }
      }, React.createElement("div", {
        className: "relative w-full"
      }, React.createElement("div", {
        className: "absolute bottom-0 right-0 w-[86%] brightness-[0.7]",
        style: {
          transform: 'rotate(8deg)'
        }
      }, React.createElement("div", {
        className: "[container-type:inline-size]"
      }, typeof RhythmSongArt === 'function' ? React.createElement(RhythmSongArt, {
        song: backEntry.entry,
        large: true
      }) : null)), React.createElement("div", {
        className: "relative z-10 mb-[10%] w-[76%]"
      }, React.createElement("div", {
        className: "rounded-lg shadow-[0_6px_16px_rgba(0,0,0,0.55)] [container-type:inline-size]"
      }, typeof RhythmSongArt === 'function' ? React.createElement(RhythmSongArt, {
        song: frontEntry.entry,
        large: true
      }) : null), onZoomIcon && React.createElement("button", {
        type: "button",
        "data-rhythm-song-art-zoom": true,
        onClick: e => {
          e.stopPropagation();
          onZoomIcon(frontItem);
        },
        "aria-label": `${frontItem.name}のジャケットを大きく見る`,
        className: "absolute bottom-1 right-1 z-20 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950/70 text-base leading-none shadow"
      }, "🔍"))), React.createElement("div", {
        className: "-ml-2 w-[calc(100%+1rem)] [container-type:inline-size]"
      }, React.createElement("span", {
        className: "mt-0.5 block whitespace-nowrap text-center font-black leading-[1.1] text-slate-300",
        style: {
          fontSize: typeof rhythmTitleFitSize === 'function' ? rhythmTitleFitSize(`⇄ ${frontLabel}`, 12, 8) : 12
        }
      }, `⇄ ${frontLabel}`)));
    })() : React.createElement("div", {
      className: "w-full [container-type:inline-size]"
    }, typeof RhythmSongArt === 'function' ? React.createElement(RhythmSongArt, {
      song: song,
      large: true,
      onZoom: src && onZoomIcon ? () => onZoomIcon(item) : null
    }) : null), React.createElement("div", {
      className: "w-full [container-type:inline-size]"
    }, React.createElement("b", {
      "data-rhythm-song-offer-name": true,
      className: "block w-full text-center font-black leading-tight text-white",
      style: {
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere',
        fontSize: typeof rhythmTitleFitSize === 'function' ? rhythmTitleFitSize(cardName, 11, 8) : undefined
      }
    }, multiJacket ? cardName : typeof RhythmSongName === 'function' ? React.createElement(RhythmSongName, {
      song: song
    }) : cardName)), React.createElement("small", {
      "data-rhythm-song-offer-meta": true,
      className: "w-full text-center text-[9px] font-bold leading-tight text-slate-300",
      style: {
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere'
      }
    }, meta.creator && React.createElement("span", {
      className: "block"
    }, meta.creator), React.createElement("span", {
      className: "block"
    }, [meta.length, meta.levels].filter(Boolean).join(' ／ ')), bundle && React.createElement("span", {
      className: "block text-lime-300"
    }, multiJacket ? `${bundleArts.map(x => (typeof rhythmSongVersionLabel === 'function' ? rhythmSongVersionLabel(x.entry.songId) : '') || '原曲').join('・')} セット` : `${rhythmSongBundleLabels(song.songId).join('・')} つき`)), React.createElement("div", {
      "data-rhythm-song-offer-foot": true,
      className: "mt-auto flex w-full flex-col items-center gap-1"
    }, React.createElement("button", {
      type: "button",
      "data-rhythm-song-listen": song.songId,
      onClick: () => toggleListen(song),
      "aria-pressed": listening,
      "aria-label": `${item.name}を試し聴き${listening ? '(止める)' : ''}`,
      className: `mh-hit-expand relative min-h-[32px] w-full rounded-lg border px-1 text-[11px] font-black active:scale-95 ${listening ? 'border-lime-300/70 bg-lime-500/25 text-lime-100' : 'border-white/20 bg-white/10 text-white'}`
    }, listening ? '■ とめる' : '▶ 試し聴き'), React.createElement("div", {
      className: "flex min-h-[44px] w-full items-center justify-center pt-1"
    }, has ? React.createElement("div", {
      className: "whitespace-nowrap rounded-full bg-emerald-950/50 px-2 py-1 text-[10px] font-black text-emerald-400"
    }, "所持済み") : React.createElement("button", {
      type: "button",
      "data-rhythm-song-buy": song.songId,
      onClick: () => openSheet({
        item,
        confirm: () => onExchange ? onExchange(offer, 1) : false
      }),
      disabled: !canBuy,
      "aria-label": `${item.name}を${price}ビートPで交換`,
      className: `mh-button mh-button-primary flex min-h-[44px] w-full max-w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-[11px] font-black ${canBuy ? 'bg-violet-500 text-white active:scale-95' : 'bg-slate-800 text-slate-500'}`
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, "🎟️"), React.createElement("span", null, price.toLocaleString())))));
  }));
}
const RHYTHM_DUNGEON_WEEKLY_TABLE = 'rhythm_dungeon_weekly';
const RHYTHM_DUNGEON_WEEKLY_SELECT = 'breeder_id,week,user_name,icon,profile_frame,depth,score,updated_at';
const RHYTHM_DUNGEON_WEEKLY_SHOW_LIMIT = 100;
let _rhythmDungeonWeeklyUnavailable = false;
const rhythmDungeonWeeklyUnavailable = () => _rhythmDungeonWeeklyUnavailable;
const RHYTHM_DUNGEON_WEEKLY_GEAR_TABLE = 'rhythm_dungeon_weekly_gear';
let _rhythmDungeonWeeklyGearUnavailable = false;
const rhythmDungeonWeeklyNames = geared => geared ? {
  table: RHYTHM_DUNGEON_WEEKLY_GEAR_TABLE,
  put: 'rhythm_dungeon_weekly_gear_put',
  place: 'rhythm_dungeon_weekly_gear_place'
} : {
  table: RHYTHM_DUNGEON_WEEKLY_TABLE,
  put: 'rhythm_dungeon_weekly_put',
  place: 'rhythm_dungeon_weekly_place'
};
const rhythmDungeonWeeklyOff = geared => geared ? _rhythmDungeonWeeklyGearUnavailable : _rhythmDungeonWeeklyUnavailable;
const rhythmDungeonWeeklySetOff = geared => {
  if (geared) _rhythmDungeonWeeklyGearUnavailable = true;else _rhythmDungeonWeeklyUnavailable = true;
};
const rhythmDungeonWeeklyRow = row => ({
  breederId: typeof row.breeder_id === 'string' ? row.breeder_id : '',
  name: typeof row.user_name === 'string' && row.user_name ? row.user_name.slice(0, 40) : 'ブリーダー',
  icon: row.icon ?? null,
  profileFrame: row.profile_frame ?? null,
  depth: Math.max(0, Math.floor(Number(row.depth) || 0)),
  score: Math.max(0, Math.floor(Number(row.score) || 0))
});
const rhythmDungeonWeeklyTimed = async (url, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
};
const rhythmDungeonWeeklyMissing = (status, body) => status === 404 && /PGRST20[25]|Could not find the (table|function)|does not exist/i.test(String(body || ''));
const rhythmDungeonWeeklyOk = week => typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week);
const sbFetchRhythmDungeonWeekly = async (week, geared = false) => {
  if (rhythmDungeonWeeklyOff(geared) || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const names = rhythmDungeonWeeklyNames(geared);
  const url = `${SUPABASE_URL}/rest/v1/${names.table}?select=${RHYTHM_DUNGEON_WEEKLY_SELECT}&week=eq.${week}` + `&order=depth.desc,score.desc,updated_at.asc&limit=${RHYTHM_DUNGEON_WEEKLY_SHOW_LIMIT}`;
  const res = await rhythmDungeonWeeklyTimed(url, {
    headers: SB_HEADERS,
    cache: 'no-store'
  });
  const body = await res.text();
  if (!res.ok) {
    if (rhythmDungeonWeeklyMissing(res.status, body)) {
      rhythmDungeonWeeklySetOff(geared);
      return null;
    }
    throw new Error(`${names.table} ${res.status}: ${body || res.statusText}`);
  }
  const rows = JSON.parse(body || '[]');
  return (Array.isArray(rows) ? rows : []).map(rhythmDungeonWeeklyRow);
};
const sbFetchRhythmDungeonWeeklyPlace = async (breederId, week, geared = false) => {
  if (rhythmDungeonWeeklyOff(geared) || typeof breederId !== 'string' || !breederId || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const res = await rhythmDungeonWeeklyTimed(`${SUPABASE_URL}/rest/v1/rpc/${rhythmDungeonWeeklyNames(geared).place}`, {
    method: 'POST',
    headers: SB_HEADERS,
    body: JSON.stringify({
      p_id: breederId,
      p_week: week
    })
  });
  const body = await res.text();
  if (!res.ok) {
    if (rhythmDungeonWeeklyMissing(res.status, body)) rhythmDungeonWeeklySetOff(geared);
    return null;
  }
  const place = Number(JSON.parse(body || 'null'));
  return Number.isFinite(place) && place > 0 ? Math.floor(place) : null;
};
const sbPutRhythmDungeonWeekly = async ({
  breederId,
  key,
  week,
  name,
  icon,
  profileFrame,
  depth,
  score,
  geared = false
}) => {
  if (rhythmDungeonWeeklyOff(geared) || typeof breederId !== 'string' || !breederId || typeof key !== 'string' || !key || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const n = v => Math.max(0, Math.floor(Number(v) || 0));
  const res = await rhythmDungeonWeeklyTimed(`${SUPABASE_URL}/rest/v1/rpc/${rhythmDungeonWeeklyNames(geared).put}`, {
    method: 'POST',
    headers: SB_HEADERS,
    body: JSON.stringify({
      p_id: breederId,
      p_key: key,
      p_week: week,
      p_name: String(name || '名無しのブリーダー').slice(0, 40),
      p_icon: icon ?? null,
      p_frame: profileFrame ?? null,
      p_depth: n(depth),
      p_score: n(score)
    })
  });
  const body = await res.text();
  if (!res.ok) {
    if (rhythmDungeonWeeklyMissing(res.status, body)) rhythmDungeonWeeklySetOff(geared);
    return null;
  }
  try {
    const v = JSON.parse(body);
    return typeof v === 'string' ? v : null;
  } catch (_) {
    return null;
  }
};
const RHYTHM_DUNGEON_PUBLIC_RELEASE = true;
const RHYTHM_DUNGEON_BEST_KEY = 'mh_rhythm_dungeon_best_v1';
const RHYTHM_DUNGEON_RUN_KEY = 'mh_rhythm_dungeon_run_v1';
const RHYTHM_DUNGEON_TITLES_KEY = 'mh_rhythm_dungeon_titles_v1';
const RHYTHM_DUNGEON_DAILY_KEY = 'mh_rhythm_dungeon_daily_v1';
const RHYTHM_DUNGEON_GEAR_KEY = 'mh_rhythm_dungeon_gear_v1';
const RHYTHM_DUNGEON_LOADOUT_KEY = 'mh_rhythm_dungeon_loadout_v1';
const RHYTHM_DUNGEON_BEST_SHORT_KEY = 'mh_rhythm_dungeon_best_short_v1';
const RHYTHM_DUNGEON_HOME_KEY = 'mh_rhythm_dungeon_home_v1';
const RHYTHM_DUNGEON_COURSES = Object.freeze({
  beginner: Object.freeze({
    id: 'beginner',
    kind: 'dungeon',
    label: '初級',
    range: 'NORMAL〜HARD',
    low: 'NORMAL',
    high: 'HARD',
    floors: 5,
    perDay: 3,
    need: 'NORMAL'
  }),
  middle: Object.freeze({
    id: 'middle',
    kind: 'dungeon',
    label: '中級',
    range: 'HARD〜EXPERT',
    low: 'HARD',
    high: 'EXPERT',
    floors: 10,
    perDay: 3,
    need: 'HARD'
  }),
  upper: Object.freeze({
    id: 'upper',
    kind: 'dungeon',
    label: '上級',
    range: 'EXPERT〜MASTER',
    low: 'EXPERT',
    high: 'MASTER',
    floors: 10,
    perDay: 3,
    need: 'MASTER'
  }),
  hell: Object.freeze({
    id: 'hell',
    kind: 'dungeon',
    label: 'HELL',
    range: 'HELL だけ',
    low: 'HELL',
    high: 'HELL',
    floors: 10,
    perDay: 3,
    need: 'HELL'
  }),
  endless: Object.freeze({
    id: 'endless',
    kind: 'endless',
    label: '無限回廊',
    range: 'HARD→MASTER',
    low: 'HARD',
    high: 'MASTER',
    floors: 0,
    perDay: 1,
    need: 'HARD'
  })
});
const RHYTHM_DUNGEON_TIER_IDS = Object.freeze(['beginner', 'middle', 'upper', 'hell']);
const RHYTHM_DUNGEON_COURSE_IDS = Object.freeze(Object.keys(RHYTHM_DUNGEON_COURSES));
const RHYTHM_DUNGEON_LIFE = 1000;
const RHYTHM_DUNGEON_LIFE_CUT_MAX = 60;
const RHYTHM_DUNGEON_BOSS_EVERY = 5;
const RHYTHM_DUNGEON_ENDLESS_TOP = 21;
const RHYTHM_DUNGEON_ENDLESS_BANDS = Object.freeze({
  upper: Object.freeze({
    id: 'upper',
    low: 'EXPERT',
    high: 'MASTER',
    floors: 10
  })
});
const RHYTHM_DUNGEON_SHORT_AT = 0;
const RHYTHM_DUNGEON_SHORT_FLOORS = Object.freeze({
  beginner: 3,
  middle: 3,
  upper: 5,
  hell: 5
});
const rhythmDungeonShortOn = (nowMs = Date.now()) => Number(nowMs) >= RHYTHM_DUNGEON_SHORT_AT;
const RHYTHM_DUNGEON_UPPER_MASTER = Object.freeze({
  ...RHYTHM_DUNGEON_COURSES.upper,
  range: 'MASTER だけ',
  low: 'MASTER',
  high: 'MASTER'
});
const RHYTHM_DUNGEON_CHOICE_COUNT = 3;
const RHYTHM_DUNGEON_REWARD = Object.freeze({
  floor: 40,
  boss: 100
});
const RHYTHM_DUNGEON_OFFER_COUNT = 3;
const RHYTHM_DUNGEON_BOONS = Object.freeze([Object.freeze({
  id: 'life200',
  mark: '+200',
  name: '最大ライフ +200',
  desc: '上限 +200。いまも200戻る',
  heal: true,
  max: 0
}), Object.freeze({
  id: 'heal80',
  mark: '回復80',
  name: '階ごとに回復 80',
  desc: '階を越えるたびにライフ +80',
  heal: true,
  max: 0
}), Object.freeze({
  id: 'wide',
  mark: '幅＋',
  name: '判定の幅 ＋',
  desc: 'BAD を GOOD に(2つめは GOOD を GREAT に)',
  max: 2
}), Object.freeze({
  id: 'x2',
  mark: '×2',
  name: '点数 ×2',
  desc: '次の階だけ。MISS の減りも2倍',
  max: 1,
  once: true
}), Object.freeze({
  id: 'combo',
  mark: 'コンボ',
  name: 'コンボ倍率',
  desc: '100コンボごとに点数 +5%',
  max: 0
}), Object.freeze({
  id: 'redraw',
  mark: '引直',
  name: '曲の引き直し',
  desc: '次の階の曲を1回だけ別の曲に',
  max: 1
}), Object.freeze({
  id: 'bossguard',
  mark: 'ボス',
  name: 'ボス殺し',
  desc: 'ボスの階のライフの減りが半分',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'foresight',
  mark: '予知',
  name: '予知',
  desc: '分かれ道で扉の先の曲の Lv. と中身が見える',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'cursebreak',
  mark: '呪返',
  name: '呪い返し',
  desc: '呪いの階の点数 ×1.5・ごほうびも倍',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'perfect',
  mark: '加護',
  name: '完璧の加護',
  desc: 'FULL COMBO で越えるとライフが満タン',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'shield',
  mark: '盾',
  name: '盾',
  desc: 'MISS を1回だけ GOOD に(階ごとに戻る)',
  max: 2,
  v2: true
}), Object.freeze({
  id: 'revive',
  mark: '不屈',
  name: '不屈',
  desc: 'ライフが0になったら1度だけ3割で立ち上がる',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'marvheal',
  mark: '癒し',
  name: '癒やしの MARVELOUS',
  desc: 'MARVELOUS 10回ごとにライフ +10',
  max: 2,
  v2: true
}), Object.freeze({
  id: 'chainheal',
  mark: 'なぞ',
  name: 'なぞり回復',
  desc: 'CHAIN SLIDE をなぞり切るとライフ +20',
  max: 2,
  v2: true
}), Object.freeze({
  id: 'drain',
  mark: '吸収',
  name: '吸い取り',
  desc: '50コンボごとにライフ +15',
  max: 2,
  v2: true
}), Object.freeze({
  id: 'backwater',
  mark: '背水',
  name: '背水',
  desc: 'ライフ3割未満で越えると点数 +30%',
  max: 1,
  v2: true
}), Object.freeze({
  id: 'buddy',
  mark: '助手',
  name: '助手と一緒に',
  desc: '助手が1レーンを叩く(そのレーンの点数は半分)',
  max: 1,
  v2: true
})]);
const RHYTHM_DUNGEON_BOON_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_BOONS.map(b => [b.id, b])));
const RHYTHM_DUNGEON_V2_RELEASE = true;
const RHYTHM_DUNGEON_V2_START_AT = Date.parse('2026-12-13T19:00:00Z');
const rhythmDungeonV2Released = (nowMs = Date.now()) => RHYTHM_DUNGEON_V2_RELEASE === true && Number(nowMs) >= RHYTHM_DUNGEON_V2_START_AT;
const rhythmDungeonCrossedV2Start = (run, nowMs = Date.now()) => !!run && Number(run.startedAt) > 0 && Number(run.startedAt) < RHYTHM_DUNGEON_V2_START_AT && Number(nowMs) >= RHYTHM_DUNGEON_V2_START_AT;
const RHYTHM_DUNGEON_CURSES = Object.freeze([Object.freeze({
  id: 'mirror',
  name: '左右反転',
  desc: '譜面が左右反対になる'
}), Object.freeze({
  id: 'sudden',
  name: '急に現れる',
  desc: 'レーンの奥を幕で隠す'
}), Object.freeze({
  id: 'fast',
  name: '速いノーツ',
  desc: 'ノーツの速さ +3'
}), Object.freeze({
  id: 'heavy',
  name: '重い一打',
  desc: 'ライフの減りが 1.5 倍'
}), Object.freeze({
  id: 'noheal',
  name: '回復なし',
  desc: 'この階はライフが戻らない'
}), Object.freeze({
  id: 'hidden',
  name: '消えるノーツ',
  desc: '判定ラインの手前でノーツが見えなくなる'
}), Object.freeze({
  id: 'wobble',
  name: '速さが揺れる',
  desc: '流れが速くなったり遅くなったり'
}), Object.freeze({
  id: 'swap',
  name: 'レーン入れ替え',
  desc: '左の3レーンと右の3レーンが入れ替わる'
}), Object.freeze({
  id: 'onehand',
  name: '片手だけ',
  desc: 'ノーツが左の3レーンに集まる(重なる分は消える)'
})]);
const RHYTHM_DUNGEON_CURSE_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_CURSES.map(c => [c.id, c])));
const RHYTHM_DUNGEON_CURSE_COVER = 40;
const RHYTHM_DUNGEON_CURSE_SPEED_UP = 3;
const RHYTHM_DUNGEON_CURSE_HEAVY = 1.5;
const RHYTHM_DUNGEON_DOUBLE_CURSE_AT = 20;
const RHYTHM_DUNGEON_REST_HEAL = 300;
const RHYTHM_DUNGEON_ROOMS = Object.freeze({
  normal: Object.freeze({
    id: 'normal',
    name: '普通の部屋',
    stamp: '曲',
    desc: 'いつもの1曲',
    gain: 'ふつう'
  }),
  curse: Object.freeze({
    id: 'curse',
    name: '呪いの部屋',
    stamp: '呪',
    desc: '呪いつきの曲',
    gain: 'ほうび多め'
  }),
  rest: Object.freeze({
    id: 'rest',
    name: '休憩所',
    stamp: '休',
    desc: '曲なし',
    gain: `ライフ +${RHYTHM_DUNGEON_REST_HEAL}`
  }),
  mystery: Object.freeze({
    id: 'mystery',
    name: '謎の部屋',
    stamp: '謎',
    desc: '入るまで秘密',
    gain: '運しだい'
  }),
  ante: Object.freeze({
    id: 'ante',
    name: '番人の前室',
    stamp: '前',
    desc: '曲なし',
    gain: '強化の入れ替え'
  }),
  treasure: Object.freeze({
    id: 'treasure',
    name: '宝箱の部屋',
    stamp: '宝',
    desc: '短めの曲',
    gain: '落とし物 1つ'
  }),
  altar: Object.freeze({
    id: 'altar',
    name: '祭壇',
    stamp: '祭',
    desc: 'ライフ −300',
    gain: 'レア以上'
  }),
  shop: Object.freeze({
    id: 'shop',
    name: 'ビートPの店',
    stamp: '店',
    desc: '曲なし',
    gain: 'ビートPで買う'
  }),
  helper: Object.freeze({
    id: 'helper',
    name: '助手の部屋',
    stamp: '助',
    desc: '曲なし',
    gain: '次の階を一緒に'
  })
});
const RHYTHM_DUNGEON_QUIET_ROOMS = Object.freeze(['rest', 'ante', 'altar', 'shop', 'helper']);
const RHYTHM_DUNGEON_SHOP_PRICES = Object.freeze({
  heal: 100,
  boon: 150,
  item: 250
});
const RHYTHM_DUNGEON_SHOP_HEAL = 300;
const RHYTHM_DUNGEON_ALTAR_COST = 300;
const RHYTHM_DUNGEON_SINGING_ROOMS = Object.freeze(['normal', 'curse', 'treasure']);
const RHYTHM_DUNGEON_BOSS_FX = Object.freeze([Object.freeze({
  id: 'dark',
  name: '重い足音',
  desc: 'ときどき流れがぐっと遅くなり、すぐ元に戻る'
}), Object.freeze({
  id: 'tempo',
  name: '揺らぎのテンポ',
  desc: '曲の途中で流れが速くなる・遅くなる'
}), Object.freeze({
  id: 'roar',
  name: '咆哮',
  desc: 'ときどきレーンの奥が隠れる'
}), Object.freeze({
  id: 'sap',
  name: '吸い取り',
  desc: 'ノーツごとにライフが少しずつ減る'
}), Object.freeze({
  id: 'second',
  name: '第2形態',
  desc: '番人が呪いを1つかけてくる'
})]);
const RHYTHM_DUNGEON_BOSS_FX_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_BOSS_FX.map(x => [x.id, x])));
const RHYTHM_DUNGEON_GUARD_HP = 900000;
const RHYTHM_DUNGEON_GUARD_BONUS = 60;
const RHYTHM_DUNGEON_SAP = 1.5;
const rhythmDungeonBossRoom = (state, rand = Math.random) => {
  if (!state || !state.v2 || !rhythmDungeonRunBoss(state)) return null;
  const fx = RHYTHM_DUNGEON_BOSS_FX[rhythmDungeonRandIndex(rand, RHYTHM_DUNGEON_BOSS_FX.length)].id;
  return {
    kind: 'boss',
    fx,
    curses: fx === 'second' ? rhythmDungeonPickCurses(1, rand) : []
  };
};
const RHYTHM_DUNGEON_STOMP = Object.freeze({
  start: 10000,
  every: 9000,
  low: 0.5,
  high: 1.2
});
const rhythmDungeonScrollTable = kind => {
  if (kind === 'stomp') {
    const s = RHYTHM_DUNGEON_STOMP,
      out = [[0, 1]];
    for (let t = s.start; t <= 420000; t += s.every) out.push([t, 'LERP', s.low], [t + 1200, 'LERP', s.high], [t + 2000, 1]);
    return out;
  }
  if (kind === 'wobble') {
    const out = [];
    for (let t = 0, i = 0; t <= 420000; t += 2000, i++) out.push([t, 'LERP', i % 2 ? 0.75 : 1.3]);
    return out;
  }
  if (kind === 'tempo') return [[0, 1], [40000, 'LERP', 1], [44000, 1.35], [80000, 'LERP', 1.35], [84000, 0.85], [110000, 'LERP', 0.85], [114000, 1.3]];
  return null;
};
const rhythmDungeonPlayGain = (dg, run, judgment, chainDone = false) => {
  if (!dg || !run) return 0;
  let gain = 0;
  const scale = Number(dg.healScale) > 0 ? Number(dg.healScale) : 1;
  if (judgment === 'MARVELOUS') {
    run.dgMarv = (run.dgMarv || 0) + 1;
    if (dg.marvHeal > 0 && run.dgMarv % 10 === 0) gain += 10 * dg.marvHeal;
  }
  if (judgment === 'BAD' || judgment === 'MISS') run.dgStreak = 0;else if (judgment) {
    run.dgStreak = (run.dgStreak || 0) + 1;
    if (dg.drain > 0 && run.dgStreak % 50 === 0) gain += 15 * dg.drain;
  }
  if (chainDone && dg.chainHeal > 0) gain += dg.chainHeal;
  const sap = dg.sap === true && judgment ? RHYTHM_DUNGEON_SAP : 0;
  return gain * scale - sap;
};
const rhythmDungeonNeedsDoors = state => !!(state && state.v2 && !state.ended && !state.room && !state.next && !(state.picksLeft > 0) && !state.swap && !state.shop && Number(state.floor) >= 2 && !rhythmDungeonRunBoss(state));
const rhythmDungeonRandIndex = (rand, n) => {
  const r = Number(rand());
  return Math.min(n - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * n)));
};
const rhythmDungeonPickCurses = (n, rand = Math.random, avoid = []) => {
  const pool = RHYTHM_DUNGEON_CURSES.map(c => c.id).filter(id => !avoid.includes(id));
  const out = [];
  while (pool.length && out.length < n) out.push(pool.splice(rhythmDungeonRandIndex(rand, pool.length), 1)[0]);
  return out;
};
const rhythmDungeonCurseCount = floor => Number(floor) >= RHYTHM_DUNGEON_DOUBLE_CURSE_AT ? 2 : 1;
const rhythmDungeonDoorChoices = (state, rand = Math.random, pickSong = null) => {
  if (!state) return [];
  const f = Number(state.floor) || 1;
  const kinds = ['normal'];
  const extra = ['curse', 'curse', 'rest', 'mystery', 'treasure', 'treasure'];
  if (rhythmDungeonRunBoss(state, f + 1) && Array.isArray(state.boons) && state.boons.length > 0) extra.push('ante', 'ante');
  if (Number(state.life) > RHYTHM_DUNGEON_ALTAR_COST + 100) extra.push('altar');
  if (!state.shopDone && f >= 3) extra.push('shop');
  if (!state.buddyNext) extra.push('helper');
  const count = Math.min(4, (f <= 2 ? 2 : 3) + (rhythmDungeonGearStats(state).extraDoor > 0 ? 1 : 0));
  while (kinds.length < count && extra.length) {
    const k = extra.splice(rhythmDungeonRandIndex(rand, extra.length), 1)[0];
    if (k !== 'curse' && kinds.includes(k)) continue;
    if (k === 'shop' && kinds.includes('helper') || k === 'helper' && kinds.includes('shop')) continue;
    kinds.push(k);
  }
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = rhythmDungeonRandIndex(rand, i + 1);
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const usedCurses = [];
  const seeing = rhythmDungeonBoonCount(state.boons, 'foresight') > 0;
  let used = Array.isArray(state.used) ? [...state.used] : [];
  return kinds.map(kind => {
    const door = {
      kind
    };
    if (kind === 'curse') {
      door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses);
      usedCurses.push(...door.curses);
    }
    if (kind === 'mystery') {
      const inner = ['normal', 'curse', 'rest', 'treasure'][rhythmDungeonRandIndex(rand, 4)];
      door.inner = inner;
      if (inner === 'curse') door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses);
    }
    const sings = RHYTHM_DUNGEON_SINGING_ROOMS.includes(kind) || kind === 'mystery' && RHYTHM_DUNGEON_SINGING_ROOMS.includes(door.inner);
    if (seeing && sings && typeof pickSong === 'function') {
      const p = pickSong({
        ...state,
        used
      }, kind === 'treasure' || door.inner === 'treasure');
      if (p) {
        door.pick = p;
        used = [...used, p.owner];
      }
    }
    return door;
  });
};
const rhythmDungeonChooseDoor = (state, index, rand = Math.random) => {
  if (!rhythmDungeonNeedsDoors(state)) return {
    state,
    note: ''
  };
  const door = Array.isArray(state.doors) ? state.doors[index] : null;
  if (!door || !RHYTHM_DUNGEON_ROOMS[door.kind]) return {
    state,
    note: ''
  };
  const kind = door.kind === 'mystery' ? door.inner || 'normal' : door.kind;
  const base = {
    ...state,
    doors: []
  };
  if (kind === 'rest' || kind === 'ante' || kind === 'altar' || kind === 'shop' || kind === 'helper') {
    const row = {
      floor: state.floor,
      songId: '',
      diffId: '',
      level: 0,
      score: 0,
      cleared: true,
      room: kind
    };
    const next = {
      ...base,
      floors: [...state.floors, row],
      cleared: state.floor,
      floor: state.floor + 1,
      room: null
    };
    if (kind === 'altar') {
      const item = rhythmDungeonRollItem(next, rand, {
        minRarity: 'R',
        legendChance: 0.35,
        uidSeed: `${state.floor}a`
      });
      return {
        state: {
          ...next,
          life: Math.max(1, state.life - RHYTHM_DUNGEON_ALTAR_COST),
          ...rhythmDungeonAddLoot(next, item)
        },
        note: `祭壇にライフを ${RHYTHM_DUNGEON_ALTAR_COST} ささげた`
      };
    }
    if (kind === 'shop') {
      const item = rhythmDungeonRollItem(next, rand, {
        minRarity: 'U',
        uidSeed: `${state.floor}s`
      });
      return {
        state: {
          ...next,
          shopDone: true,
          shop: {
            offer: rhythmDungeonBoonChoices(next, rand),
            item,
            bought: []
          }
        },
        note: ''
      };
    }
    if (kind === 'helper') return {
      state: {
        ...next,
        buddyNext: true
      },
      note: '助手が次の階を一緒に叩いてくれる'
    };
    if (kind === 'rest') {
      const heal = RHYTHM_DUNGEON_REST_HEAL;
      return {
        state: {
          ...next,
          life: Math.min(state.maxLife, state.life + heal)
        },
        note: `休憩所でライフ +${heal}`
      };
    }
    return {
      state: {
        ...next,
        swap: true
      },
      note: ''
    };
  }
  const room = {
    kind,
    mystery: door.kind === 'mystery',
    short: kind === 'treasure',
    curses: kind === 'curse' && Array.isArray(door.curses) ? door.curses.filter(c => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : []
  };
  const out = {
    ...base,
    room
  };
  if (door.pick && typeof door.pick.songId === 'string') {
    out.next = {
      ...door.pick,
      boss: false
    };
    out.used = [...state.used, door.pick.owner];
  }
  return {
    state: out,
    note: ''
  };
};
const rhythmDungeonSwapBoon = (state, boonId) => {
  if (!state || !state.swap) return state;
  const i = Array.isArray(state.boons) ? state.boons.indexOf(boonId) : -1;
  if (i < 0) return state;
  const boons = [...state.boons.slice(0, i), ...state.boons.slice(i + 1)];
  const next = {
    ...state,
    boons,
    swap: false,
    picksLeft: 1,
    offer: []
  };
  if (boonId === 'life200') {
    next.maxLife = Math.max(RHYTHM_DUNGEON_LIFE - rhythmDungeonGearStats(state).lifeCut, state.maxLife - 200);
    next.life = Math.min(next.maxLife, state.life);
  }
  return next;
};
const rhythmDungeonSkipSwap = state => state && state.swap ? {
  ...state,
  swap: false
} : state;
const rhythmDungeonShopCan = (state, what, boonId = '') => {
  const sh = state && state.shop;
  if (!sh || !RHYTHM_DUNGEON_SHOP_PRICES[what] || Array.isArray(sh.bought) && sh.bought.includes(what)) return false;
  if (what === 'heal') return Number(state.life) < Number(state.maxLife);
  if (what === 'boon') {
    const b = RHYTHM_DUNGEON_BOON_BY_ID[boonId];
    return !!b && Array.isArray(sh.offer) && sh.offer.includes(boonId) && !(b.max && rhythmDungeonBoonCount(state.boons, boonId) >= b.max);
  }
  return !!sh.item && (Array.isArray(state.loot) ? state.loot.length : 0) < RHYTHM_DUNGEON_LOOT_RUN_MAX;
};
const rhythmDungeonShopBuy = (state, what, boonId = '') => {
  if (!rhythmDungeonShopCan(state, what, boonId)) return state;
  const shop = {
    ...state.shop,
    bought: [...(state.shop.bought || []), what]
  };
  if (what === 'heal') return {
    ...state,
    shop,
    life: Math.min(state.maxLife, state.life + RHYTHM_DUNGEON_SHOP_HEAL)
  };
  if (what === 'boon') {
    const next = {
      ...state,
      shop,
      boons: [...state.boons, boonId]
    };
    if (boonId === 'life200') {
      next.maxLife = state.maxLife + 200;
      next.life = Math.min(next.maxLife, state.life + 200);
    }
    return next;
  }
  return {
    ...state,
    shop,
    ...rhythmDungeonAddLoot(state, state.shop.item)
  };
};
const rhythmDungeonShopLeave = state => state && state.shop ? {
  ...state,
  shop: null
} : state;
const RHYTHM_DUNGEON_BUDDY_LANES = Object.freeze([2, 3, 1, 4, 2, 3, 0, 5]);
const rhythmDungeonBuddyLane = state => {
  if (!state || !state.v2 || !(state.buddyNext || rhythmDungeonBoonCount(state.boons, 'buddy') > 0)) return null;
  return RHYTHM_DUNGEON_BUDDY_LANES[Math.max(0, Math.floor(Number(state.floor) || 0)) % RHYTHM_DUNGEON_BUDDY_LANES.length];
};
const rhythmDungeonBuddyNotes = (notes, lane) => {
  if (!Array.isArray(notes) || !Number.isInteger(lane)) return [];
  return notes.filter(n => {
    if (!n || !['TAP', 'FLICK', 'HOLD'].includes(n.type) || Array.isArray(n.holdPoints) || Number(n.skyHeight) > 0) return false;
    const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
    const sub = Number(n.subLane);
    if (Number.isFinite(sub)) {
      const c = (sub + w / 2) / 2;
      return c >= lane && c < lane + 1;
    }
    return Number(n.lane) === lane;
  });
};
const RHYTHM_DUNGEON_HALF = 3;
const rhythmDungeonNoteSpan = n => {
  const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
  let lo = Infinity,
    hi = -Infinity;
  const put = (a, b) => {
    if (Number.isFinite(a) && Number.isFinite(b)) {
      lo = Math.min(lo, a, b);
      hi = Math.max(hi, a, b);
    }
  };
  if (n.type === 'SLIDE') {
    const c = (x, pw) => put(Number(x) + 0.5 - pw / 4, Number(x) + 0.5 + pw / 4);
    c(n.lane, w);
    c(n.endLane, w);
    for (const p of Array.isArray(n.slidePoints) ? n.slidePoints : []) if (p) c(p.lane, Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w);
  } else if (Number.isFinite(Number(n.subLane))) {
    put(Number(n.subLane) / 2, (Number(n.subLane) + w) / 2);
    for (const p of Array.isArray(n.holdPoints) ? n.holdPoints : []) if (p && Number.isFinite(Number(p.subLane))) {
      const pw = Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w;
      put(Number(p.subLane) / 2, (Number(p.subLane) + pw) / 2);
    }
  } else put(Number(n.lane), Number(n.lane) + 1);
  return Number.isFinite(lo) ? [lo, hi] : [0, 6];
};
const rhythmDungeonMoveNote = (n, map, flip) => {
  const next = {
    ...n
  };
  const laneOf = x => map(Number(x) + 0.5) - 0.5;
  const subOf = (s, w) => 2 * Math.min(map(s / 2), map((s + w) / 2));
  const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
  if (Number.isFinite(Number(n.lane))) next.lane = laneOf(n.lane);
  if (Number.isFinite(Number(n.endLane))) next.endLane = laneOf(n.endLane);
  if (Number.isFinite(Number(n.subLane))) next.subLane = subOf(Number(n.subLane), w);
  if (Array.isArray(n.slidePoints)) next.slidePoints = n.slidePoints.map(p => p && Number.isFinite(Number(p.lane)) ? {
    ...p,
    lane: laneOf(p.lane)
  } : p);
  if (Array.isArray(n.holdPoints)) next.holdPoints = n.holdPoints.map(p => {
    if (!p || !Number.isFinite(Number(p.subLane))) return p;
    const pw = Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w;
    return {
      ...p,
      subLane: subOf(Number(p.subLane), pw)
    };
  });
  if (Array.isArray(n.decor)) next.decor = n.decor.map(line => Array.isArray(line) ? line.map(p => p && Number.isFinite(Number(p.lane)) ? {
    ...p,
    lane: Math.max(0, Math.min(5, laneOf(p.lane)))
  } : p) : line);
  if (flip) {
    if (n.flickDir === 'left') next.flickDir = 'right';else if (n.flickDir === 'right') next.flickDir = 'left';
    if (n.hand === 'L') next.hand = 'R';else if (n.hand === 'R') next.hand = 'L';
  }
  return next;
};
const rhythmDungeonTransformChart = (chart, curses) => {
  const list = Array.isArray(curses) ? curses : [];
  const swap = list.includes('swap'),
    one = list.includes('onehand');
  if (!chart || !Array.isArray(chart.notes) || !swap && !one) return chart;
  const H = RHYTHM_DUNGEON_HALF,
    eps = 1e-6;
  let notes = chart.notes;
  if (swap) notes = notes.map(n => {
    if (!n || typeof n !== 'object') return n;
    const [lo, hi] = rhythmDungeonNoteSpan(n);
    if (hi <= H + eps) return rhythmDungeonMoveNote(n, x => x + H, false);
    if (lo >= H - eps) return rhythmDungeonMoveNote(n, x => x - H, false);
    return n;
  });
  if (one) {
    const moved = [];
    for (const n of notes) {
      if (!n || typeof n !== 'object') continue;
      const [lo, hi] = rhythmDungeonNoteSpan(n);
      if (hi <= H + eps) {
        moved.push(n);
        continue;
      }
      if (lo >= H - eps) {
        moved.push(rhythmDungeonMoveNote(n, x => 2 * H - x, true));
        continue;
      }
      if (n.type === 'SLIDE' || Array.isArray(n.holdPoints) || !Number.isFinite(Number(n.subLane))) continue;
      const w = Math.min(2 * H, Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2);
      const sub = Math.max(0, Math.min(Number(n.subLane), 2 * H - w));
      moved.push({
        ...n,
        subLane: sub,
        subLaneWidth: w,
        lane: Math.min(H - 1, Math.floor(sub / 2))
      });
    }
    moved.sort((a, b) => Number(a.timeMs) - Number(b.timeMs));
    const kept = [],
      live = [];
    for (const n of moved) {
      const t = Number(n.timeMs),
        e = Number(n.endTimeMs) > t ? Number(n.endTimeMs) : t;
      const [lo, hi] = rhythmDungeonNoteSpan(n);
      for (let i = live.length - 1; i >= 0; i--) if (live[i].e + 80 < t) live.splice(i, 1);
      const clash = live.some(k => lo < k.hi - eps && k.lo < hi - eps && (Math.abs(t - k.t) < 80 || t >= k.t && t <= k.e + 40));
      if (clash) continue;
      kept.push(n);
      live.push({
        t,
        e,
        lo,
        hi
      });
    }
    notes = kept;
  }
  return {
    ...chart,
    notes,
    totalNotes: notes.length
  };
};
const RHYTHM_DUNGEON_RARITIES = Object.freeze([Object.freeze({
  id: 'N',
  name: 'ふつう',
  affixes: 0,
  weight: 60
}), Object.freeze({
  id: 'U',
  name: 'めずらしい',
  affixes: 1,
  weight: 28
}), Object.freeze({
  id: 'R',
  name: 'レア',
  affixes: 2,
  weight: 10
}), Object.freeze({
  id: 'L',
  name: '伝説',
  affixes: 2,
  weight: 2
})]);
const RHYTHM_DUNGEON_RARITY_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_RARITIES.map(r => [r.id, r])));
const RHYTHM_DUNGEON_RARITY_ORDER = Object.freeze(['N', 'U', 'R', 'L']);
const RHYTHM_DUNGEON_SLOTS = Object.freeze([Object.freeze({
  id: 'arm',
  name: '腕'
}), Object.freeze({
  id: 'chest',
  name: '胸'
}), Object.freeze({
  id: 'charm',
  name: 'お守り'
})]);
const RHYTHM_DUNGEON_GEAR_BASES = Object.freeze([Object.freeze({
  id: 'mochi_band',
  slot: 'arm',
  rarity: 'N',
  name: 'もち肌の腕輪',
  art: {
    src: 'images/monster-icons/face/mocchi.png'
  },
  fx: {
    life: 100
  },
  desc: '最大ライフ +100'
}), Object.freeze({
  id: 'suezo_lens',
  slot: 'chest',
  rarity: 'N',
  name: '大目玉のレンズ',
  art: {
    src: 'images/monster-icons/face/suezo.png'
  },
  fx: {
    coverHalf: 1
  },
  desc: '「急に現れる」の幕が半分'
}), Object.freeze({
  id: 'ham_pouch',
  slot: 'charm',
  rarity: 'N',
  name: 'ほお袋の巾着',
  art: {
    src: 'images/monster-icons/face/ham.png'
  },
  fx: {
    drop: 5
  },
  desc: '落とし物の出る見込み +5%'
}), Object.freeze({
  id: 'oboro_leaf',
  slot: 'charm',
  rarity: 'N',
  name: '霧の葉',
  art: {
    src: 'images/monster-icons/oboro.png'
  },
  fx: {
    heavyImmune: 1
  },
  desc: '「重い一打」の呪いが効かない'
}), Object.freeze({
  id: 'tiger_claw',
  slot: 'arm',
  rarity: 'U',
  name: '雷の爪',
  art: {
    src: 'images/monster-icons/face/tiger.png'
  },
  fx: {
    claw: 3
  },
  desc: '50コンボごとに点数 +3%'
}), Object.freeze({
  id: 'pixie_feather',
  slot: 'chest',
  rarity: 'U',
  name: 'ピクシーの羽飾り',
  art: {
    src: 'images/monster-icons/face/pixie.png'
  },
  fx: {
    chainHeal: 10
  },
  desc: 'CHAIN SLIDE をなぞり切るとライフ +10'
}), Object.freeze({
  id: 'mia_score',
  slot: 'charm',
  rarity: 'U',
  name: 'ミーアの歌譜',
  art: {
    src: 'images/monster-icons/face/mia.png'
  },
  fx: {
    marvHeal: 15
  },
  desc: '越えたとき MARVELOUS 20回ごとにライフ +15'
}), Object.freeze({
  id: 'golem_plate',
  slot: 'chest',
  rarity: 'R',
  name: '番人の石の胸当て',
  art: {
    src: 'images/monster-icons/face/golem.png'
  },
  fx: {
    shield: 1
  },
  desc: 'MISS を1回 GOOD に(階ごと)'
}), Object.freeze({
  id: 'zan_guard',
  slot: 'arm',
  rarity: 'R',
  name: '二刀の鍔',
  art: {
    src: 'images/monster-icons/face/zan.png'
  },
  fx: {
    zanBoss: 1
  },
  desc: 'ボスの階を FULL COMBO で越えると強化をもう1つ'
}), Object.freeze({
  id: 'monol_mirror',
  slot: 'charm',
  rarity: 'L',
  name: '黒い鏡',
  art: {
    src: 'images/monster-icons/monol.png'
  },
  fx: {
    reflect: 1
  },
  desc: '呪いを1つ跳ね返す(ほうびは残る)'
}), Object.freeze({
  id: 'guard_crown',
  slot: 'chest',
  rarity: 'L',
  name: '欠けた番人の冠',
  art: {
    src: 'images/monster-icons/face/golem.png'
  },
  fx: {
    crown: 1
  },
  desc: 'ボスの階の点数 ×1.5・減りも +25%',
  only: 'boss10'
}), Object.freeze({
  id: 'green_shard',
  slot: 'charm',
  rarity: 'L',
  name: '緑の影のかけら',
  art: {
    src: 'images/monster-icons/face/plant.png'
  },
  fx: {
    extraDoor: 1
  },
  desc: '分かれ道の扉が1つ増える',
  only: 'deep50'
}), Object.freeze({
  id: 'charm_mua',
  slot: 'charm',
  rarity: 'L',
  name: 'みゅあのお守り',
  art: {
    assistant: 'mua'
  },
  fx: {
    shield: 3
  },
  desc: '1曲に3回、MISS を GOOD に拾ってくれる'
}), Object.freeze({
  id: 'charm_kiki',
  slot: 'charm',
  rarity: 'L',
  name: 'ききのお守り',
  art: {
    assistant: 'kiki'
  },
  fx: {
    shield: 3
  },
  desc: '1曲に3回、MISS を GOOD に拾ってくれる'
}), Object.freeze({
  id: 'charm_momosuke',
  slot: 'charm',
  rarity: 'L',
  name: 'もものお守り',
  art: {
    assistant: 'momosuke'
  },
  fx: {
    shield: 3
  },
  desc: '1曲に3回、MISS を GOOD に拾ってくれる'
}), Object.freeze({
  id: 'charm_atsu',
  slot: 'charm',
  rarity: 'L',
  name: 'あつのお守り',
  art: {
    assistant: 'atsu'
  },
  fx: {
    shield: 3
  },
  desc: '1曲に3回、MISS を GOOD に拾ってくれる'
}), Object.freeze({
  id: 'kiki_ribbon_n',
  slot: 'charm',
  rarity: 'N',
  name: 'ききのリボン',
  art: {
    src: 'images/accessory/kiki-ribbon-N.webp'
  },
  fx: {
    score: 2
  },
  desc: '点数 +2%'
}), Object.freeze({
  id: 'kiki_ribbon_u',
  slot: 'charm',
  rarity: 'U',
  name: 'ききのリボン',
  art: {
    src: 'images/accessory/kiki-ribbon-U.webp'
  },
  fx: {
    score: 3,
    lifeCut: 20
  },
  desc: '点数 +3%・最大ライフ −20'
}), Object.freeze({
  id: 'kiki_ribbon_r',
  slot: 'charm',
  rarity: 'R',
  name: 'ききのリボン',
  art: {
    src: 'images/accessory/kiki-ribbon-R.webp'
  },
  fx: {
    score: 4,
    lifeCut: 40
  },
  desc: '点数 +4%・最大ライフ −40'
}), Object.freeze({
  id: 'kiki_ribbon_l',
  slot: 'charm',
  rarity: 'L',
  name: 'ききのリボン',
  art: {
    src: 'images/accessory/kiki-ribbon-L.webp'
  },
  fx: {
    score: 6,
    lifeCut: 60
  },
  desc: '点数 +6%・最大ライフ −60'
})]);
const RHYTHM_DUNGEON_GEAR_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_GEAR_BASES.map(b => [b.id, b])));
const RHYTHM_DUNGEON_AFFIXES = Object.freeze([Object.freeze({
  k: 'life',
  lo: 30,
  hi: 80,
  label: v => `最大ライフ +${v}`
}), Object.freeze({
  k: 'heal',
  lo: 10,
  hi: 30,
  label: v => `階ごとに回復 +${v}`
}), Object.freeze({
  k: 'score',
  lo: 1,
  hi: 3,
  label: v => `点数 +${v}%`
}), Object.freeze({
  k: 'boss',
  lo: 5,
  hi: 15,
  label: v => `ボスの階の減り −${v}%`
}), Object.freeze({
  k: 'curse',
  lo: 10,
  hi: 30,
  label: v => `呪いのほうび +${v}%`
})]);
const RHYTHM_DUNGEON_AFFIX_BY_K = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_AFFIXES.map(a => [a.k, a])));
const RHYTHM_DUNGEON_DROP_BASE = 15;
const RHYTHM_DUNGEON_LOOT_RUN_MAX = 30;
const rhythmDungeonEquipped = state => {
  const loot = Array.isArray(state && state.loot) ? state.loot : [];
  const g = state && state.gear && typeof state.gear === 'object' ? state.gear : {};
  return RHYTHM_DUNGEON_SLOTS.map(sl => loot.find(it => it && it.uid === g[sl.id]) || null).filter(Boolean);
};
const rhythmDungeonGearStats = state => {
  const out = {
    life: 0,
    heal: 0,
    score: 0,
    boss: 0,
    curse: 0,
    drop: 0,
    shield: 0,
    coverHalf: 0,
    heavyImmune: 0,
    claw: 0,
    marvHeal: 0,
    zanBoss: 0,
    reflect: 0,
    crown: 0,
    extraDoor: 0,
    chainHeal: 0,
    lifeCut: 0
  };
  for (const it of rhythmDungeonEquipped(state)) {
    const b = RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
    if (!b) continue;
    const up = 1 + 0.1 * Math.max(0, Math.min(5, Number(it.plus) || 0));
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (['life', 'drop', 'claw', 'marvHeal', 'chainHeal'].includes(k) ? Math.round(v * up) : v);
    if (b.fx.lifeCut > 0) out.life -= b.fx.lifeCut;
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k] && Number.isFinite(Number(a.v))) out[a.k] += Number(a.v);
  }
  out.boss = Math.min(60, out.boss);
  return out;
};
const rhythmDungeonRollItem = (state, rand = Math.random, opts = {}) => {
  const r = () => {
    const v = Number(rand());
    return Number.isFinite(v) ? v : 0;
  };
  let rarity;
  if (Number.isFinite(opts.legendChance) && r() < opts.legendChance) rarity = 'L';else {
    const total = RHYTHM_DUNGEON_RARITIES.reduce((n, x) => n + x.weight, 0);
    let t = r() * total;
    rarity = 'N';
    for (const x of RHYTHM_DUNGEON_RARITIES) {
      if (t < x.weight) {
        rarity = x.id;
        break;
      }
      t -= x.weight;
    }
  }
  let idx = RHYTHM_DUNGEON_RARITY_ORDER.indexOf(rarity);
  if (opts.up && r() < opts.up) idx = Math.min(3, idx + 1);
  idx = Math.max(idx, RHYTHM_DUNGEON_RARITY_ORDER.indexOf(opts.minRarity || 'N'));
  rarity = RHYTHM_DUNGEON_RARITY_ORDER[idx];
  const f = Number(state && state.floor) || 1;
  const endless = state && rhythmDungeonIsEndless(state.course);
  const can = b => !b.later && (!b.only || b.only === 'boss10' && opts.boss && f >= 10 || b.only === 'deep50' && endless && f >= 50);
  let pool = RHYTHM_DUNGEON_GEAR_BASES.filter(b => b.rarity === rarity && can(b));
  if (!pool.length) pool = RHYTHM_DUNGEON_GEAR_BASES.filter(b => b.rarity === 'N' && can(b));
  const base = pool[rhythmDungeonRandIndex(r, pool.length)];
  const keys = RHYTHM_DUNGEON_AFFIXES.map(a => a.k);
  const affixes = [];
  for (let i = 0; i < RHYTHM_DUNGEON_RARITY_BY_ID[rarity].affixes && keys.length; i++) {
    const a = RHYTHM_DUNGEON_AFFIX_BY_K[keys.splice(rhythmDungeonRandIndex(r, keys.length), 1)[0]];
    affixes.push({
      k: a.k,
      v: a.lo + Math.floor(r() * (a.hi - a.lo + 1))
    });
  }
  const uid = `${Date.now().toString(36)}${String(opts.uidSeed || f)}${Math.floor(r() * 1e9).toString(36)}`.replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
  return {
    uid,
    base: base.id,
    rarity,
    affixes,
    plus: 0,
    floor: f,
    isNew: true
  };
};
const rhythmDungeonFloorDrop = (state, rand = Math.random) => {
  if (!state || !state.v2) return null;
  const room = state.room ? state.room.kind : 'normal';
  const boss = rhythmDungeonRunBoss(state);
  const cursed = rhythmDungeonRoomCurses(state) > 0;
  const deepBoss = boss && (Number(state.floor) >= 10 || rhythmDungeonRunTotal(state) > 0 && state.course !== 'beginner');
  const g = rhythmDungeonGearStats(state);
  if (!(boss || room === 'treasure')) {
    const v = Number(rand());
    if (!((Number.isFinite(v) ? v : 1) * 100 < RHYTHM_DUNGEON_DROP_BASE + g.drop)) return null;
  }
  return rhythmDungeonRollItem(state, rand, {
    minRarity: boss ? 'R' : 'N',
    up: cursed || state.slainNow === true ? 0.5 : 0,
    boss,
    legendChance: deepBoss ? 0.25 : undefined
  });
};
const rhythmDungeonAddLoot = (state, item) => {
  const loot = Array.isArray(state.loot) ? state.loot : [];
  if (!item || loot.length >= RHYTHM_DUNGEON_LOOT_RUN_MAX) return {
    loot,
    found: null
  };
  return {
    loot: [...loot, item],
    found: item
  };
};
const rhythmDungeonEquip = (state, uid) => {
  const it = (Array.isArray(state && state.loot) ? state.loot : []).find(x => x && x.uid === uid);
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return state;
  const st0 = rhythmDungeonGearStats(state),
    before = st0.life;
  const next = {
    ...state,
    gear: {
      ...(state.gear || {}),
      [b.slot]: uid
    }
  };
  const st1 = rhythmDungeonGearStats(next),
    diff = st1.life - before;
  const gain = st1.life + st1.lifeCut - (before + st0.lifeCut);
  next.maxLife = Math.max(RHYTHM_DUNGEON_LIFE - rhythmDungeonGearStats(next).lifeCut, state.maxLife + diff);
  next.life = Math.max(1, Math.min(next.maxLife, state.life + Math.max(0, Math.min(diff, gain))));
  return next;
};
const rhythmDungeonItemLines = it => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return [];
  return [{
    kind: 'main',
    text: b.desc
  }, ...(Array.isArray(it.affixes) ? it.affixes : []).filter(a => a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k]).map(a => ({
    kind: 'sub',
    text: RHYTHM_DUNGEON_AFFIX_BY_K[a.k].label(a.v)
  }))];
};
const RHYTHM_DUNGEON_AFFIX_NAMES = Object.freeze({
  life: Object.freeze({
    pre: '頑丈な',
    suf: '不屈'
  }),
  heal: Object.freeze({
    pre: '癒やしの',
    suf: '泉'
  }),
  score: Object.freeze({
    pre: '冴えた',
    suf: '星'
  }),
  boss: Object.freeze({
    pre: '狩人の',
    suf: '討伐'
  }),
  curse: Object.freeze({
    pre: '魔除けの',
    suf: '破魔'
  })
});
const rhythmDungeonItemName = (it, named = true) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return '';
  const af = named && Array.isArray(it.affixes) ? it.affixes.filter(a => a && RHYTHM_DUNGEON_AFFIX_NAMES[a.k]) : [];
  const pre = af[0] ? `${RHYTHM_DUNGEON_AFFIX_NAMES[af[0].k].pre} ` : '';
  const suf = af[1] && af[1].k !== af[0].k ? `・${RHYTHM_DUNGEON_AFFIX_NAMES[af[1].k].suf}` : '';
  return `${pre}${b.name}${suf}`;
};
const RHYTHM_DUNGEON_COMPARE_NUM = Object.freeze([Object.freeze({
  k: 'life',
  label: v => `最大ライフ ${v > 0 ? '+' : '−'}${Math.abs(v)}`
}), Object.freeze({
  k: 'heal',
  label: v => `階ごとの回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}`
}), Object.freeze({
  k: 'score',
  label: v => `点数 ${v > 0 ? '+' : '−'}${Math.abs(v)}%`
}), Object.freeze({
  k: 'boss',
  label: v => `ボスの階の減り ${v > 0 ? '−' : '+'}${Math.abs(v)}%`
}), Object.freeze({
  k: 'curse',
  label: v => `呪いのほうび ${v > 0 ? '+' : '−'}${Math.abs(v)}%`
}), Object.freeze({
  k: 'drop',
  label: v => `落とし物の見込み ${v > 0 ? '+' : '−'}${Math.abs(v)}%`
}), Object.freeze({
  k: 'shield',
  label: v => `MISS を GOOD に ${v > 0 ? '+' : '−'}${Math.abs(v)}回`
}), Object.freeze({
  k: 'claw',
  label: v => `50コンボごとの点数 ${v > 0 ? '+' : '−'}${Math.abs(v)}%`
}), Object.freeze({
  k: 'marvHeal',
  label: v => `MARVELOUS の回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}`
}), Object.freeze({
  k: 'chainHeal',
  label: v => `なぞり切りの回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}`
})]);
const RHYTHM_DUNGEON_COMPARE_FLAGS = Object.freeze(['coverHalf', 'heavyImmune', 'zanBoss', 'reflect', 'crown', 'extraDoor']);
const rhythmDungeonItemAlone = it => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  return rhythmDungeonGearStats(b ? {
    loot: [it],
    gear: {
      [b.slot]: it.uid
    }
  } : {});
};
const rhythmDungeonCompareItems = (next, now) => {
  const a = rhythmDungeonItemAlone(next),
    z = rhythmDungeonItemAlone(now);
  const out = [];
  for (const c of RHYTHM_DUNGEON_COMPARE_NUM) {
    const d = (a[c.k] || 0) - (z[c.k] || 0);
    if (d) out.push({
      up: d > 0,
      text: c.label(d)
    });
  }
  const nb = next && RHYTHM_DUNGEON_GEAR_BY_ID[next.base],
    zb = now && RHYTHM_DUNGEON_GEAR_BY_ID[now.base];
  const flagOf = st => RHYTHM_DUNGEON_COMPARE_FLAGS.filter(k => st[k] > 0).join();
  if (flagOf(a) !== flagOf(z)) {
    if (nb && RHYTHM_DUNGEON_COMPARE_FLAGS.some(k => a[k] > 0 && !(z[k] > 0))) out.push({
      up: true,
      text: nb.desc
    });
    if (zb && RHYTHM_DUNGEON_COMPARE_FLAGS.some(k => z[k] > 0 && !(a[k] > 0))) out.push({
      up: false,
      text: zb.desc
    });
  }
  return out;
};
const rhythmDungeonNormalizeItem = raw => {
  if (!raw || typeof raw !== 'object' || !RHYTHM_DUNGEON_GEAR_BY_ID[raw.base] || typeof raw.uid !== 'string' || !/^[A-Za-z0-9]{4,40}$/.test(raw.uid)) return null;
  const rarity = RHYTHM_DUNGEON_RARITY_BY_ID[raw.rarity] ? raw.rarity : RHYTHM_DUNGEON_GEAR_BY_ID[raw.base].rarity;
  const affixes = (Array.isArray(raw.affixes) ? raw.affixes : []).filter(a => a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k] && Number.isFinite(Number(a.v))).slice(0, 3).map(a => {
    const d = RHYTHM_DUNGEON_AFFIX_BY_K[a.k];
    return {
      k: a.k,
      v: Math.max(d.lo, Math.min(d.hi, Math.round(Number(a.v))))
    };
  });
  const n = (v, lo, hi) => Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : lo;
  return {
    uid: raw.uid,
    base: raw.base,
    rarity,
    affixes,
    plus: n(raw.plus, 0, 5),
    floor: n(raw.floor, 0, 9999),
    isNew: raw.isNew === true,
    ...(raw.lock === true ? {
      lock: true
    } : {})
  };
};
const RHYTHM_DUNGEON_BAG_MAX = 60;
const RHYTHM_DUNGEON_SHARD_GAIN = Object.freeze({
  N: 2,
  U: 4,
  R: 8,
  L: 15
});
const RHYTHM_DUNGEON_FORGE_COST = Object.freeze({
  N: 4,
  U: 6,
  R: 10,
  L: 16
});
const RHYTHM_DUNGEON_PLUS_MAX = 5;
const RHYTHM_DUNGEON_SHARD_MAX = 999999;
const rhythmDungeonNormalizeGear = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const seen = new Set();
  const items = [];
  for (const it of Array.isArray(src.items) ? src.items : []) {
    const n = rhythmDungeonNormalizeItem(it);
    if (n && !seen.has(n.uid)) {
      seen.add(n.uid);
      items.push(n);
    }
  }
  const shards = Number.isFinite(Number(src.shards)) ? Math.max(0, Math.min(RHYTHM_DUNGEON_SHARD_MAX, Math.floor(Number(src.shards)))) : 0;
  return {
    items: items.slice(0, RHYTHM_DUNGEON_BAG_MAX),
    shards
  };
};
const rhythmDungeonNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = gear && Array.isArray(gear.items) ? gear.items : [];
  const out = {};
  for (const sl of RHYTHM_DUNGEON_SLOTS) {
    const it = typeof src[sl.id] === 'string' ? items.find(x => x.uid === src[sl.id]) : null;
    if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot === sl.id) out[sl.id] = it.uid;
  }
  return out;
};
const rhythmDungeonCarryIn = (run, gear, loadout, bare = false) => {
  if (!run || !run.v2) return run;
  const g = rhythmDungeonNormalizeGear(gear);
  const lo = bare ? {} : rhythmDungeonNormalizeLoadout(loadout, g);
  const carried = RHYTHM_DUNGEON_SLOTS.map(sl => lo[sl.id]).filter(Boolean);
  const loot = carried.map(uid => ({
    ...g.items.find(x => x.uid === uid),
    isNew: false
  }));
  const next = {
    ...run,
    loot,
    gear: {
      ...lo
    },
    carried,
    geared: carried.length > 0,
    ...(bare ? {
      bare: true
    } : {})
  };
  const life = rhythmDungeonGearStats(next).life;
  return {
    ...next,
    maxLife: RHYTHM_DUNGEON_LIFE + life,
    life: RHYTHM_DUNGEON_LIFE + life
  };
};
const rhythmDungeonBringHome = (gear, run) => {
  const g = rhythmDungeonNormalizeGear(gear);
  if (!run || !run.v2) return {
    gear: g,
    brought: 0,
    overflow: 0
  };
  const carried = new Set(Array.isArray(run.carried) ? run.carried : []);
  const have = new Set(g.items.map(x => x.uid));
  const found = (Array.isArray(run.loot) ? run.loot : []).map(rhythmDungeonNormalizeItem).filter(it => it && !carried.has(it.uid) && !have.has(it.uid));
  const room = Math.max(0, RHYTHM_DUNGEON_BAG_MAX - g.items.length);
  const keep = found.slice(0, room).map(it => ({
    ...it,
    isNew: true
  }));
  const over = found.slice(room);
  const shards = Math.min(RHYTHM_DUNGEON_SHARD_MAX, g.shards + over.reduce((n, it) => n + RHYTHM_DUNGEON_SHARD_GAIN[it.rarity], 0));
  return {
    gear: {
      items: [...g.items, ...keep],
      shards
    },
    brought: keep.length,
    overflow: over.length
  };
};
const rhythmDungeonSalvage = (gear, loadout, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  const it = g.items.find(x => x.uid === uid);
  if (!it || it.lock || Object.values(loadout || {}).includes(uid)) return g;
  return {
    items: g.items.filter(x => x.uid !== uid),
    shards: Math.min(RHYTHM_DUNGEON_SHARD_MAX, g.shards + RHYTHM_DUNGEON_SHARD_GAIN[it.rarity])
  };
};
const rhythmDungeonForgeCost = it => it && it.plus < RHYTHM_DUNGEON_PLUS_MAX ? RHYTHM_DUNGEON_FORGE_COST[it.rarity] * (it.plus + 1) : 0;
const rhythmDungeonForge = (gear, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  const it = g.items.find(x => x.uid === uid);
  const cost = rhythmDungeonForgeCost(it);
  if (!it || !cost || g.shards < cost) return g;
  return {
    items: g.items.map(x => x.uid === uid ? {
      ...x,
      plus: x.plus + 1
    } : x),
    shards: g.shards - cost
  };
};
const rhythmDungeonSetLoadout = (gear, loadout, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  const lo = rhythmDungeonNormalizeLoadout(loadout, g);
  const it = g.items.find(x => x.uid === uid);
  if (!it) return lo;
  const slot = RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot;
  if (lo[slot] === uid) {
    const out = {
      ...lo
    };
    delete out[slot];
    return out;
  }
  return {
    ...lo,
    [slot]: uid
  };
};
const rhythmDungeonSeeItem = (gear, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  return {
    ...g,
    items: g.items.map(x => x.uid === uid && x.isNew ? {
      ...x,
      isNew: false
    } : x)
  };
};
const rhythmDungeonToggleLock = (gear, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  return {
    ...g,
    items: g.items.map(x => x.uid === uid ? x.lock ? (({
      lock,
      ...rest
    }) => rest)(x) : {
      ...x,
      lock: true
    } : x)
  };
};
const RHYTHM_DUNGEON_CODEX_KEY = 'mh_rhythm_dungeon_collection_v1';
const RHYTHM_DUNGEON_CODEX_COUNT_MAX = 99999;
const rhythmDungeonCodexBases = () => RHYTHM_DUNGEON_GEAR_BASES.filter(b => !b.later).slice().sort((a, b) => RHYTHM_DUNGEON_RARITY_ORDER.indexOf(a.rarity) - RHYTHM_DUNGEON_RARITY_ORDER.indexOf(b.rarity) || RHYTHM_DUNGEON_SLOTS.findIndex(x => x.id === a.slot) - RHYTHM_DUNGEON_SLOTS.findIndex(x => x.id === b.slot));
const rhythmDungeonNormalizeCodex = (raw, gear = null) => {
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  const seen = {};
  for (const [k, v] of Object.entries(src)) {
    if (!RHYTHM_DUNGEON_GEAR_BY_ID[k]) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 1) seen[k] = Math.min(RHYTHM_DUNGEON_CODEX_COUNT_MAX, Math.floor(n));
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base] && !seen[it.base]) seen[it.base] = 1;
  return {
    seen
  };
};
const rhythmDungeonCodexAddRun = (codex, run) => {
  const c = rhythmDungeonNormalizeCodex(codex);
  if (!run || !run.v2) return c;
  const carried = new Set(Array.isArray(run.carried) ? run.carried : []);
  const seen = {
    ...c.seen
  };
  for (const it of Array.isArray(run.loot) ? run.loot : []) {
    if (!it || carried.has(it.uid) || !RHYTHM_DUNGEON_GEAR_BY_ID[it.base]) continue;
    seen[it.base] = Math.min(RHYTHM_DUNGEON_CODEX_COUNT_MAX, (seen[it.base] || 0) + 1);
  }
  return {
    seen
  };
};
const rhythmDungeonCodexCount = codex => {
  const all = rhythmDungeonCodexBases();
  const seen = codex && codex.seen || {};
  return {
    have: all.filter(b => seen[b.id] > 0).length,
    all: all.length
  };
};
const rhythmDungeonCodexHint = b => {
  if (!b) return '';
  if (b.only === 'boss10') return 'B10 から先のボスの階で見つかる';
  if (b.only === 'deep50') return '無限回廊の B50 から先で見つかる';
  if (b.rarity === 'L') return 'ごくまれ。B10 から先のボスで出やすい';
  if (b.rarity === 'R') return 'ボスの階・祭壇で見つかりやすい';
  return 'どの階でも見つかる';
};
const rhythmDungeonCurseSettings = (settings, curses, coverHalf = false) => {
  const list = Array.isArray(curses) ? curses : [];
  if (!settings || !list.length) return settings;
  const out = {
    ...settings
  };
  if (list.includes('mirror')) out.mirrorChart = !settings.mirrorChart;
  if (list.includes('sudden')) out.laneCover = Math.max(Number(settings.laneCover) || 0, coverHalf ? RHYTHM_DUNGEON_CURSE_COVER / 2 : RHYTHM_DUNGEON_CURSE_COVER);
  if (list.includes('fast')) {
    const s = Number(settings.noteSpeed);
    out.noteSpeed = Math.min(12, (Number.isFinite(s) ? s : 6) + RHYTHM_DUNGEON_CURSE_SPEED_UP);
  }
  return out;
};
const rhythmDungeonIsBoss = floor => {
  const f = Number(floor);
  return Number.isFinite(f) && f > 0 && f % RHYTHM_DUNGEON_BOSS_EVERY === 0;
};
const rhythmDungeonIsBossOf = (floor, total = 0) => {
  const f = Number(floor);
  const t = Math.floor(Number(total) || 0);
  if (!Number.isFinite(f) || f <= 0) return false;
  return t > 0 ? f === t : rhythmDungeonIsBoss(f);
};
const rhythmDungeonCourse = id => RHYTHM_DUNGEON_COURSES[id] || RHYTHM_DUNGEON_COURSES.middle;
const rhythmDungeonIsEndless = id => rhythmDungeonCourse(id).floors === 0;
const rhythmDungeonCourseFor = (id, total = 0) => rhythmDungeonCourse(id).id === 'upper' && Math.floor(Number(total) || 0) > 0 ? RHYTHM_DUNGEON_UPPER_MASTER : rhythmDungeonCourse(id);
const rhythmDungeonCourseShown = (id, short = false) => short ? rhythmDungeonCourseFor(id, 1) : rhythmDungeonCourse(id);
const rhythmDungeonFloorsOf = (courseId, nowMs = Date.now(), preview = false) => {
  const c = rhythmDungeonCourse(courseId);
  return c.floors > 0 && (rhythmDungeonShortOn(nowMs) || preview === true) ? RHYTHM_DUNGEON_SHORT_FLOORS[c.id] || c.floors : c.floors;
};
const rhythmDungeonRunTotal = run => run && Number(run.total) > 0 ? Math.floor(Number(run.total)) : 0;
const rhythmDungeonRunFloors = run => rhythmDungeonRunTotal(run) || rhythmDungeonCourse(run && run.course).floors;
const rhythmDungeonRunBoss = (run, floor = run && run.floor) => rhythmDungeonIsBossOf(floor, rhythmDungeonRunTotal(run));
const rhythmDungeonEndlessAs = floor => {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  if (f <= 10) return {
    courseId: 'middle',
    floor: f
  };
  if (f < RHYTHM_DUNGEON_ENDLESS_TOP) return {
    courseId: 'upper',
    floor: f - 10
  };
  return {
    courseId: 'upper',
    floor: 10
  };
};
const rhythmDungeonEndlessBand = courseId => RHYTHM_DUNGEON_ENDLESS_BANDS[courseId] || rhythmDungeonCourse(courseId);
const rhythmDungeonFloorDiffs = (courseId, floor, total = 0) => {
  const a = rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessAs(floor) : null;
  const c = a ? rhythmDungeonEndlessBand(a.courseId) : rhythmDungeonCourseFor(courseId, total);
  const f = Math.max(1, Math.floor(Number(a ? a.floor : floor) || 1));
  if (c.low === c.high) return [c.high];
  const t = a ? 0 : Math.floor(Number(total) || 0);
  if (t > 0) return f <= 1 ? [c.low] : f >= t ? [c.high] : [c.low, c.high];
  if (f <= 3) return [c.low];
  if (f === 4) return [c.low, c.high];
  return [c.high];
};
const rhythmDungeonFloorDepth = (courseId, floor, total = 0) => {
  const a = rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessAs(floor) : null;
  const c = a ? rhythmDungeonEndlessBand(a.courseId) : rhythmDungeonCourseFor(courseId, total);
  const f = Math.max(1, Math.floor(Number(a ? a.floor : floor) || 1));
  const t = a ? 0 : Math.floor(Number(total) || 0);
  return Math.min(1, (f - 1) / Math.max(1, (t > 0 ? t : c.floors) - 1));
};
const RHYTHM_DUNGEON_NEW_LEVEL_AT = Date.parse('2026-12-13T19:00:00Z');
const rhythmDungeonOrderLevel = (songId, diffId, chart, nowMs = Date.now()) => Number(nowMs) < RHYTHM_DUNGEON_NEW_LEVEL_AT && typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart && chart.level);
const rhythmDungeonPool = (songs, pickableIds, diffIds, unlocked = null) => {
  const allow = new Set(Array.isArray(pickableIds) ? pickableIds : []);
  const out = [];
  for (const song of Array.isArray(songs) ? songs : []) {
    if (!song || !allow.has(song.songId)) continue;
    for (const diffId of diffIds) {
      const d = song.difficulties && song.difficulties[diffId];
      const level = Number(d && d.level),
        order = d ? rhythmDungeonOrderLevel(song.songId, diffId, d) : NaN;
      if (!d || !Number.isFinite(level) || level <= 0 || !Number.isFinite(order) || order <= 0) continue;
      const lazy = typeof mhChartLazyOf === 'function' && mhChartLazyOf(d);
      if (lazy ? d.totalNotes === 0 : Array.isArray(d.notes) && d.notes.length === 0) continue;
      if (typeof unlocked === 'function' && !unlocked(song.songId, diffId)) continue;
      const owner = typeof rhythmSongOwnerId === 'function' ? rhythmSongOwnerId(song.songId) : song.songId;
      out.push({
        songId: song.songId,
        owner,
        diffId,
        level,
        order,
        durationMs: Number(d.durationMs) || 0
      });
    }
  }
  if (typeof rhythmDungeonDropLongOriginals === 'function') rhythmDungeonDropLongOriginals(out);
  return out.sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
};
const rhythmDungeonSongBand = ({
  songs,
  pickableIds,
  courseId,
  floor,
  usedOwners = [],
  unlocked = null,
  short = false,
  total = 0
}) => {
  let pool = rhythmDungeonPool(songs, pickableIds, rhythmDungeonFloorDiffs(courseId, floor, total), unlocked);
  if (new Set(pool.map(p => p.owner)).size < RHYTHM_DUNGEON_MIN_SONGS) {
    const low = (rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessBand(rhythmDungeonEndlessAs(floor).courseId) : rhythmDungeonCourseFor(courseId, total)).low;
    if (!rhythmDungeonFloorDiffs(courseId, floor, total).includes(low)) pool = [...pool, ...rhythmDungeonPool(songs, pickableIds, [low], unlocked)].sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
  }
  if (!pool.length) return null;
  const used = new Set(usedOwners);
  const fresh = pool.filter(p => !used.has(p.owner));
  const list = fresh.length ? fresh : pool;
  const n = list.length;
  const depth = rhythmDungeonFloorDepth(courseId, floor, total);
  const boss = rhythmDungeonIsBossOf(floor, rhythmDungeonIsEndless(courseId) ? 0 : total);
  let lo = Math.floor(n * Math.max(0, depth - 0.2));
  let hi = Math.ceil(n * Math.min(1, depth + 0.15));
  if (boss) {
    lo = Math.floor(n * Math.max(0.6, depth));
    hi = n;
  }
  lo = Math.min(lo, n - 1);
  hi = Math.max(hi, lo + 1);
  let band = list.slice(lo, hi);
  if (boss && band.length > 3) {
    const byLen = [...band].sort((a, b) => b.durationMs - a.durationMs);
    band = byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 2)));
  }
  if (short && !boss && band.length > 3) {
    const byLen = [...band].sort((a, b) => a.durationMs - b.durationMs);
    band = byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 2)));
  }
  return {
    band,
    list,
    lo,
    hi,
    boss
  };
};
const rhythmDungeonPickOf = (p, boss) => ({
  songId: p.songId,
  owner: p.owner,
  diffId: p.diffId,
  level: p.level,
  boss
});
const rhythmDungeonPickSong = args => {
  const b = rhythmDungeonSongBand(args || {});
  if (!b || !b.band.length) return null;
  const rand = args && typeof args.rand === 'function' ? args.rand : Math.random;
  const r = Number(rand());
  const i = Math.min(b.band.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * b.band.length)));
  return rhythmDungeonPickOf(b.band[i], b.boss);
};
const rhythmDungeonPickChoices = args => {
  const a = args || {};
  const rand = typeof a.rand === 'function' ? a.rand : Math.random;
  const count = Math.max(1, Math.floor(Number(a.count) || RHYTHM_DUNGEON_CHOICE_COUNT));
  const used = Array.isArray(a.usedOwners) ? a.usedOwners : [];
  const avoid = Array.isArray(a.avoidOwners) ? a.avoidOwners : [];
  const keep = a.keep && typeof a.keep.songId === 'string' ? a.keep : null;
  const out = keep ? [{
    ...keep
  }] : [];
  const have = new Set(out.map(p => p.owner));
  let b = rhythmDungeonSongBand({
    ...a,
    usedOwners: [...used, ...avoid, ...have]
  });
  const distinct = list => new Set((list || []).filter(p => !have.has(p.owner)).map(p => p.owner)).size;
  if (!b || distinct(b.list) < count - out.length) b = rhythmDungeonSongBand({
    ...a,
    usedOwners: [...used, ...have]
  }) || b;
  if (!b) return out;
  const take = cands => {
    const pool = cands.filter(p => !have.has(p.owner));
    while (out.length < count && pool.length) {
      const p = pool.splice(rhythmDungeonRandIndex(rand, pool.length), 1)[0];
      if (have.has(p.owner)) continue;
      have.add(p.owner);
      out.push(rhythmDungeonPickOf(p, b.boss));
    }
  };
  take(b.band);
  if (out.length < count) {
    const mid = (b.lo + b.hi) / 2;
    const near = b.list.map((p, i) => ({
      p,
      d: b.boss ? b.list.length - i : Math.abs(i - mid)
    })).sort((x, y) => x.d - y.d).map(x => x.p);
    for (const p of near) {
      if (out.length >= count) break;
      if (!have.has(p.owner)) {
        have.add(p.owner);
        out.push(rhythmDungeonPickOf(p, b.boss));
      }
    }
  }
  return out;
};
const rhythmDungeonChooseSong = (state, index) => {
  const list = state && Array.isArray(state.choices) ? state.choices : [];
  const p = list[index];
  if (!state || state.ended || state.next || !p || typeof p.songId !== 'string') return state;
  return {
    ...state,
    next: {
      ...p
    },
    used: [...(Array.isArray(state.used) ? state.used : []), p.owner],
    choices: null,
    offered: list.map(x => x.owner)
  };
};
const rhythmDungeonBoonCount = (boons, id) => Array.isArray(boons) ? boons.filter(b => b === id).length : 0;
const rhythmDungeonBoonChoices = (state, rand = Math.random) => {
  const boons = Array.isArray(state && state.boons) ? state.boons : [];
  const can = RHYTHM_DUNGEON_BOONS.filter(b => (!b.v2 || state && state.v2) && (!b.max || rhythmDungeonBoonCount(boons, b.id) < b.max));
  const pool = [...can];
  const out = [];
  while (pool.length && out.length < RHYTHM_DUNGEON_OFFER_COUNT) {
    const r = Number(rand());
    const i = Math.min(pool.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * pool.length)));
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
};
const rhythmDungeonNewRun = (courseId, nowMs = Date.now(), dayKey = '', v2 = false, shortPreview = false) => ({
  ...(RHYTHM_DUNGEON_SHORT_FLOORS[rhythmDungeonCourse(courseId).id] && (rhythmDungeonShortOn(nowMs) || shortPreview === true) ? {
    total: RHYTHM_DUNGEON_SHORT_FLOORS[rhythmDungeonCourse(courseId).id],
    ...(rhythmDungeonShortOn(nowMs) ? {} : {
      preview: true
    })
  } : {}),
  ...(v2 ? {
    v2: true,
    doors: [],
    room: null,
    swap: false,
    loot: [],
    gear: {},
    found: null,
    played: 0,
    ...(rhythmDungeonV2Released(nowMs) ? {} : {
      preview: true
    })
  } : {}),
  v: 1,
  course: rhythmDungeonCourse(courseId).id,
  startedAt: nowMs,
  day: String(dayKey || ''),
  floor: 1,
  cleared: 0,
  life: RHYTHM_DUNGEON_LIFE,
  maxLife: RHYTHM_DUNGEON_LIFE,
  score: 0,
  boons: [],
  picksLeft: 0,
  used: [],
  floors: [],
  next: null,
  ended: false,
  down: false,
  points: 0,
  offer: [],
  assisted: false
});
const rhythmDungeonTakeBoon = (state, boonId) => {
  const boon = RHYTHM_DUNGEON_BOON_BY_ID[boonId];
  if (!state || !boon || !(state.picksLeft > 0)) return state;
  if (boon.max && rhythmDungeonBoonCount(state.boons, boonId) >= boon.max) return state;
  const next = {
    ...state,
    boons: [...state.boons, boonId],
    picksLeft: state.picksLeft - 1,
    offer: []
  };
  if (boonId === 'life200') {
    next.maxLife = state.maxLife + 200;
    next.life = Math.min(next.maxLife, state.life + 200);
  }
  return next;
};
const rhythmDungeonPlayConfig = state => {
  if (!state) return null;
  const maxLife = Math.max(1, Number(state.maxLife) || RHYTHM_DUNGEON_LIFE);
  const life = Math.max(0, Math.min(maxLife, Number(state.life) || 0));
  const x2 = rhythmDungeonBoonCount(state.boons, 'x2') > 0;
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  let curses = state.room && Array.isArray(state.room.curses) ? state.room.curses.filter(c => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : [];
  if (g && g.reflect > 0) curses = curses.slice(Math.min(curses.length, g.reflect));
  if (g && g.heavyImmune > 0) curses = curses.filter(c => c !== 'heavy');
  const boss = rhythmDungeonRunBoss(state);
  const heavy = curses.includes('heavy') ? RHYTHM_DUNGEON_CURSE_HEAVY : 1;
  const guard = boss && rhythmDungeonBoonCount(state.boons, 'bossguard') > 0 ? 0.5 : 1;
  const bossGear = g && boss ? (1 - g.boss / 100) * (g.crown > 0 ? 1.25 : 1) : 1;
  const shield = state.v2 ? rhythmDungeonBoonCount(state.boons, 'shield') + (g ? g.shield : 0) : 0;
  const revive = state.v2 && rhythmDungeonBoonCount(state.boons, 'revive') > 0;
  return {
    startLife: Math.max(1, Math.round(life * RHYTHM_DUNGEON_LIFE / maxLife)),
    damageScale: RHYTHM_DUNGEON_LIFE / maxLife * (x2 ? 2 : 1) * heavy * guard * bossGear,
    judgeLift: Math.min(2, rhythmDungeonBoonCount(state.boons, 'wide')),
    floor: state.floor,
    boss,
    boons: [...state.boons],
    ...(curses.length ? {
      curses,
      noHeal: curses.includes('noheal'),
      ...(g && g.coverHalf > 0 ? {
        coverHalf: true
      } : {})
    } : {}),
    ...(shield > 0 ? {
      shield
    } : {}),
    ...(revive ? {
      revive: true
    } : {}),
    ...rhythmDungeonPlayExtras(state, g, curses)
  };
};
const rhythmDungeonPlayExtras = (state, g, curses) => {
  if (!state || !state.v2) return {};
  const out = {};
  const marvHeal = rhythmDungeonBoonCount(state.boons, 'marvheal');
  if (marvHeal) out.marvHeal = marvHeal;
  const drain = rhythmDungeonBoonCount(state.boons, 'drain');
  if (drain) out.drain = drain;
  const chain = 20 * rhythmDungeonBoonCount(state.boons, 'chainheal') + (g ? g.chainHeal : 0);
  if (chain) out.chainHeal = chain;
  if (marvHeal || drain || chain) out.healScale = RHYTHM_DUNGEON_LIFE / Math.max(1, Number(state.maxLife) || RHYTHM_DUNGEON_LIFE);
  const fx = state.room && state.room.kind === 'boss' ? state.room.fx : '';
  if (fx === 'sap') out.sap = true;
  const play = [];
  if (curses.includes('hidden')) play.push('hidden');
  if (fx === 'roar') play.push(fx);
  if (play.length) out.fx = play;
  const scroll = curses.includes('wobble') ? 'wobble' : fx === 'tempo' ? 'tempo' : fx === 'dark' ? 'stomp' : '';
  if (scroll) out.scroll = rhythmDungeonScrollTable(scroll);
  const buddyLane = rhythmDungeonBuddyLane(state);
  if (buddyLane !== null) out.buddyLane = buddyLane;
  return out;
};
const rhythmDungeonLiftJudgment = (judgment, lift) => {
  const n = Number(lift) || 0;
  if (n >= 1 && judgment === 'BAD') return 'GOOD';
  if (n >= 2 && judgment === 'GOOD') return 'GREAT';
  return judgment;
};
const rhythmDungeonScaleLife = (before, after, scale, noHeal = false) => {
  if (noHeal === true && after > before) return before;
  const s = Number(scale);
  if (!Number.isFinite(s) || s === 1 || !(after < before)) return after;
  return Math.max(0, before - (before - after) * s);
};
const rhythmDungeonFloorReward = (floor, total = 0) => rhythmDungeonIsBossOf(floor, total) ? RHYTHM_DUNGEON_REWARD.boss : RHYTHM_DUNGEON_REWARD.floor;
const rhythmDungeonRoomCurses = state => state && state.room && Array.isArray(state.room.curses) ? state.room.curses.length : 0;
const rhythmDungeonCurseRewardRate = state => {
  const n = rhythmDungeonRoomCurses(state);
  if (!n) return 1;
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  return (1 + n * (rhythmDungeonBoonCount(state.boons, 'cursebreak') > 0 ? 1 : 0.5)) * (1 + (g ? g.curse : 0) / 100);
};
const rhythmDungeonFloorScore = (state, result) => {
  const raw = Math.max(0, Math.floor(Number(result && result.score) || 0));
  const x2 = rhythmDungeonBoonCount(state && state.boons, 'x2') > 0 ? 2 : 1;
  const comboSteps = Math.floor((Number(result && result.maxCombo) || 0) / 100);
  const combo = 1 + 0.05 * comboSteps * rhythmDungeonBoonCount(state && state.boons, 'combo');
  const cursed = rhythmDungeonRoomCurses(state) > 0 && rhythmDungeonBoonCount(state && state.boons, 'cursebreak') > 0 ? 1.5 : 1;
  let gear = 1;
  if (state && state.v2) {
    const g = rhythmDungeonGearStats(state);
    gear = (1 + g.score / 100 + g.claw / 100 * Math.floor((Number(result && result.maxCombo) || 0) / 50)) * (g.crown > 0 && rhythmDungeonRunBoss(state) ? 1.5 : 1);
  }
  const low = state && state.v2 && rhythmDungeonBoonCount(state.boons, 'backwater') > 0 && result && result.cleared !== false && Number.isFinite(Number(result.dungeonEndLife)) && Number(result.dungeonEndLife) > 0 && Number(result.dungeonEndLife) < RHYTHM_DUNGEON_LIFE * 0.3 ? 1.3 : 1;
  const share = state && state.v2 && result && Number.isFinite(Number(result.dungeonBuddyShare)) ? Math.max(0, Math.min(1, Number(result.dungeonBuddyShare))) : 0;
  return Math.floor(raw * x2 * combo * cursed * gear * low * (1 - share / 2) + 1e-9);
};
const RHYTHM_DUNGEON_MIN_SONGS = 10;
const rhythmDungeonCourseReady = (songs, pickableIds, courseId, unlocked = null) => {
  const c = rhythmDungeonCourse(courseId);
  const need = c.need;
  const n = new Set(rhythmDungeonPool(songs, pickableIds, [need], unlocked).map(p => p.owner)).size;
  return n >= RHYTHM_DUNGEON_MIN_SONGS;
};
const rhythmDungeonAfterFloor = (state, result, endLife, pick = null, rand = Math.random) => {
  if (!state || state.ended) return {
    state,
    reward: 0,
    cleared: false
  };
  const cleared = !!result && result.cleared !== false && Number(endLife) > 0;
  const floorScore = rhythmDungeonFloorScore(state, result);
  const row = {
    floor: state.floor,
    songId: pick && pick.songId || '',
    diffId: pick && pick.diffId || '',
    level: pick && pick.level || 0,
    score: floorScore,
    cleared,
    ...(state.room ? {
      room: state.room.kind,
      ...(state.room.curses && state.room.curses.length ? {
        curses: [...state.room.curses]
      } : {})
    } : {})
  };
  const base = {
    ...state,
    score: state.score + floorScore,
    floors: [...state.floors, row],
    next: null,
    choices: null,
    ...(state.v2 ? {
      room: null,
      doors: [],
      note: '',
      buddyNext: false
    } : {}),
    assisted: !!state.assisted || !!result && result.assist === true
  };
  if (!cleared) return {
    state: {
      ...base,
      life: 0,
      ended: true,
      down: true
    },
    reward: 0,
    cleared: false
  };
  const maxLife = state.maxLife;
  let life = Math.round(Math.max(0, Math.min(RHYTHM_DUNGEON_LIFE, Number(endLife))) * maxLife / RHYTHM_DUNGEON_LIFE);
  const noHeal = !!(state.room && Array.isArray(state.room.curses) && state.room.curses.includes('noheal'));
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  if (!noHeal) life = Math.min(maxLife, life + 80 * rhythmDungeonBoonCount(state.boons, 'heal80') + (g ? g.heal : 0) + (g && g.marvHeal > 0 ? g.marvHeal * Math.floor((Number(result && result.judgments && result.judgments.MARVELOUS) || 0) / 20) : 0));
  if (!noHeal && rhythmDungeonBoonCount(state.boons, 'perfect') > 0 && result && result.fullCombo === true) life = maxLife;
  let boons = state.boons.filter(b => !RHYTHM_DUNGEON_BOON_BY_ID[b] || !RHYTHM_DUNGEON_BOON_BY_ID[b].once);
  if (result && result.dungeonRevived === true) {
    const i = boons.indexOf('revive');
    if (i >= 0) boons = [...boons.slice(0, i), ...boons.slice(i + 1)];
  }
  const bossNow = rhythmDungeonRunBoss(state);
  const slain = !!(state.v2 && bossNow && result && Number(result.score) >= RHYTHM_DUNGEON_GUARD_HP);
  const reward = Math.round(rhythmDungeonFloorReward(state.floor, rhythmDungeonRunTotal(state)) * rhythmDungeonCurseRewardRate(state)) + (slain ? RHYTHM_DUNGEON_GUARD_BONUS : 0);
  const loot = state.v2 ? rhythmDungeonAddLoot(state, rhythmDungeonFloorDrop(slain ? {
    ...state,
    slainNow: true
  } : state, rand)) : null;
  if (slain) {
    base.slainCount = (Number(state.slainCount) || 0) + 1;
    base.note = `番人を撃破！ ビートP +${RHYTHM_DUNGEON_GUARD_BONUS}`;
  }
  const floors = rhythmDungeonRunFloors(state);
  if (floors > 0 && state.floor >= floors) return {
    state: {
      ...base,
      ...(loot || {}),
      life: Math.max(1, life),
      boons,
      cleared: state.floor,
      picksLeft: 0,
      points: state.points + reward,
      ended: true,
      down: false,
      conquered: true,
      ...(state.v2 ? {
        played: (Number(state.played) || 0) + 1
      } : {})
    },
    reward,
    cleared: true
  };
  const zan = g && g.zanBoss > 0 && bossNow && result && result.fullCombo === true ? 1 : 0;
  const picks = (bossNow ? 2 : 1) + zan;
  return {
    state: {
      ...base,
      ...(loot || {}),
      life: Math.max(1, life),
      boons,
      cleared: state.floor,
      floor: state.floor + 1,
      picksLeft: picks,
      points: state.points + reward,
      ...(state.v2 ? {
        played: (Number(state.played) || 0) + 1
      } : {})
    },
    reward,
    cleared: true
  };
};
const rhythmDungeonUseRedraw = state => {
  if (!state || rhythmDungeonBoonCount(state.boons, 'redraw') < 1) return state;
  const i = state.boons.indexOf('redraw');
  const shown = Array.isArray(state.choices) ? state.choices.map(x => x && x.owner).filter(o => typeof o === 'string') : [];
  return {
    ...state,
    boons: [...state.boons.slice(0, i), ...state.boons.slice(i + 1)],
    next: null,
    choices: null,
    ...(shown.length ? {
      offered: shown
    } : {})
  };
};
const rhythmDungeonRetreat = state => state && !state.ended ? {
  ...state,
  ended: true,
  down: false
} : state;
const rhythmDungeonWeekKey = nowMs => {
  const t = new Date(Number(nowMs) + 9 * 3600e3 - 4 * 3600e3);
  const day = (t.getUTCDay() + 6) % 7;
  const monday = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - day);
  return new Date(monday).toISOString().slice(0, 10);
};
const rhythmDungeonNormalizeBestRow = row => {
  const n = v => Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0;
  const r = row && typeof row === 'object' ? row : {};
  const last = typeof r.lastRun === 'string' && /^[a-z]+:\d+$/.test(r.lastRun) ? {
    lastRun: r.lastRun
  } : {};
  return {
    depth: n(r.depth),
    score: n(r.score),
    week: typeof r.week === 'string' ? r.week : '',
    weekDepth: n(r.weekDepth),
    weekScore: n(r.weekScore),
    runs: n(r.runs),
    ...last
  };
};
const rhythmDungeonNormalizeBest = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const withClears = (row, clears) => {
    const {
      lastRun,
      ...r
    } = rhythmDungeonNormalizeBestRow(row);
    return {
      ...r,
      clears,
      ...(lastRun ? {
        lastRun
      } : {})
    };
  };
  const rows = Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map(id => [id, withClears(src[id], rhythmDungeonNormalizeBestRow({
    depth: src[id] && src[id].clears
  }).depth)]));
  if (src.endlessGear && typeof src.endlessGear === 'object') rows.endlessGear = withClears(src.endlessGear, 0);
  return typeof src.k === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(src.k) ? {
    ...rows,
    k: src.k
  } : rows;
};
const rhythmDungeonRecordDepth = run => Math.max(0, Math.floor(Number(run && run.v2 && rhythmDungeonIsEndless(run.course) ? run.played : run && run.cleared) || 0));
const rhythmDungeonBetter = (aDepth, aScore, bDepth, bScore) => aDepth > bDepth || aDepth === bDepth && aScore > bScore;
const rhythmDungeonMergeBest = (best, run, nowMs = Date.now()) => {
  const all = rhythmDungeonNormalizeBest(best);
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course]) return all;
  if (run.assisted) return all;
  if (run.preview) return all;
  if (run.crossed) return all;
  const rowKey = run.course === 'endless' && run.geared ? 'endlessGear' : run.course;
  const row = all[rowKey] || {
    ...rhythmDungeonNormalizeBestRow(null),
    clears: 0
  };
  const depth = rhythmDungeonRecordDepth(run);
  const score = Math.max(0, Math.floor(Number(run.score) || 0));
  const runId = rhythmDungeonRunId(run);
  if (runId && row.lastRun === runId) return all;
  const week = rhythmDungeonWeekKey(nowMs);
  const next = {
    ...row,
    runs: row.runs + 1,
    clears: row.clears + (run.conquered ? 1 : 0),
    ...(runId ? {
      lastRun: runId
    } : {})
  };
  if (rhythmDungeonBetter(depth, score, row.depth, row.score)) {
    next.depth = depth;
    next.score = score;
  }
  if (row.week !== week) {
    next.week = week;
    next.weekDepth = depth;
    next.weekScore = score;
  } else if (rhythmDungeonBetter(depth, score, row.weekDepth, row.weekScore)) {
    next.weekDepth = depth;
    next.weekScore = score;
  }
  return {
    ...all,
    [rowKey]: next
  };
};
const rhythmDungeonNormalizeRun = (raw, dayKey = '') => {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !RHYTHM_DUNGEON_COURSES[raw.course] || raw.ended) return null;
  if (dayKey && raw.day && raw.day !== dayKey) return null;
  const n = (v, d) => Number.isFinite(Number(v)) ? Number(v) : d;
  const boons = Array.isArray(raw.boons) ? raw.boons.filter(b => RHYTHM_DUNGEON_BOON_BY_ID[b]) : [];
  const maxLife = Math.max(RHYTHM_DUNGEON_LIFE - RHYTHM_DUNGEON_LIFE_CUT_MAX, n(raw.maxLife, RHYTHM_DUNGEON_LIFE));
  return {
    ...rhythmDungeonNewRun(raw.course, n(raw.startedAt, 0), raw.day),
    floor: Math.max(1, Math.floor(n(raw.floor, 1))),
    cleared: Math.max(0, Math.floor(n(raw.cleared, 0))),
    life: Math.max(1, Math.min(maxLife, n(raw.life, maxLife))),
    maxLife,
    score: Math.max(0, Math.floor(n(raw.score, 0))),
    boons,
    picksLeft: Math.max(0, Math.min(3, Math.floor(n(raw.picksLeft, 0)))),
    used: Array.isArray(raw.used) ? raw.used.filter(s => typeof s === 'string') : [],
    floors: Array.isArray(raw.floors) ? raw.floors.filter(f => f && typeof f === 'object').slice(-200) : [],
    next: raw.next && typeof raw.next === 'object' && typeof raw.next.songId === 'string' ? raw.next : null,
    points: Math.max(0, Math.floor(n(raw.points, 0))),
    assisted: raw.assisted === true,
    offer: Array.isArray(raw.offer) ? raw.offer.filter(b => RHYTHM_DUNGEON_BOON_BY_ID[b]).slice(0, RHYTHM_DUNGEON_OFFER_COUNT) : [],
    ...(raw.v2 === true ? rhythmDungeonNormalizeV2(raw) : {}),
    ...rhythmDungeonNormalizeShort(raw)
  };
};
const rhythmDungeonNormalizePick = p => p && typeof p === 'object' && typeof p.songId === 'string' && typeof p.diffId === 'string' && typeof p.owner === 'string' ? {
  songId: p.songId,
  owner: p.owner,
  diffId: p.diffId,
  level: Number.isFinite(Number(p.level)) ? Number(p.level) : 0,
  boss: p.boss === true
} : null;
const rhythmDungeonNormalizeShort = raw => {
  const want = RHYTHM_DUNGEON_SHORT_FLOORS[raw.course];
  const total = want && Number(raw.total) === want ? want : 0;
  const choices = (Array.isArray(raw.choices) ? raw.choices : []).map(rhythmDungeonNormalizePick).filter(Boolean).slice(0, RHYTHM_DUNGEON_CHOICE_COUNT);
  const offered = (Array.isArray(raw.offered) ? raw.offered : []).filter(o => typeof o === 'string').slice(0, RHYTHM_DUNGEON_CHOICE_COUNT);
  return {
    total: total || undefined,
    ...(choices.length && !(raw.next && typeof raw.next === 'object') ? {
      choices
    } : {
      choices: null
    }),
    ...(offered.length ? {
      offered
    } : {}),
    ...(raw.preview === true ? {
      preview: true
    } : {})
  };
};
const rhythmDungeonStaleRun = (raw, dayKey, nowMs = Date.now()) => {
  if (!raw || typeof raw !== 'object' || !dayKey || !raw.day || raw.day === dayKey) return null;
  const run = rhythmDungeonNormalizeRun(raw, '');
  if (!run) return null;
  const crossed = rhythmDungeonWeekKey(Number(run.startedAt) || 0) !== rhythmDungeonWeekKey(nowMs);
  return {
    ...rhythmDungeonRetreat({
      ...run,
      next: null,
      choices: null,
      picksLeft: 0,
      offer: []
    }),
    stale: true,
    ...(crossed ? {
      crossed: true
    } : {})
  };
};
const RHYTHM_DUNGEON_HOME_MAX = 20;
const rhythmDungeonRunId = run => run && RHYTHM_DUNGEON_COURSES[run.course] && Number(run.startedAt) > 0 ? `${run.course}:${Math.floor(Number(run.startedAt))}` : '';
const rhythmDungeonNormalizeHome = raw => Array.isArray(raw) ? raw.filter(s => typeof s === 'string' && /^[a-z]+:\d+$/.test(s)).slice(0, RHYTHM_DUNGEON_HOME_MAX) : [];
const rhythmDungeonMarkHome = (home, run) => {
  const id = rhythmDungeonRunId(run);
  const list = rhythmDungeonNormalizeHome(home);
  return id ? [id, ...list.filter(x => x !== id)].slice(0, RHYTHM_DUNGEON_HOME_MAX) : list;
};
const rhythmDungeonHomeHas = (home, run) => {
  const id = rhythmDungeonRunId(run);
  return !!id && rhythmDungeonNormalizeHome(home).includes(id);
};
const rhythmDungeonNormalizeCurses = list => Array.isArray(list) ? list.filter(c => RHYTHM_DUNGEON_CURSE_BY_ID[c]).slice(0, 2) : [];
const rhythmDungeonNormalizeV2 = raw => {
  const doors = (Array.isArray(raw.doors) ? raw.doors : []).filter(d => d && typeof d === 'object' && RHYTHM_DUNGEON_ROOMS[d.kind]).slice(0, 4).map(d => ({
    kind: d.kind,
    ...(d.kind === 'curse' || d.inner === 'curse' ? {
      curses: rhythmDungeonNormalizeCurses(d.curses)
    } : {}),
    ...(d.kind === 'mystery' ? {
      inner: ['normal', 'curse', 'rest', 'treasure'].includes(d.inner) ? d.inner : 'normal'
    } : {}),
    ...(d.pick && typeof d.pick === 'object' && typeof d.pick.songId === 'string' && typeof d.pick.diffId === 'string' ? {
      pick: d.pick
    } : {})
  }));
  const r = raw.room && typeof raw.room === 'object' && (RHYTHM_DUNGEON_SINGING_ROOMS.includes(raw.room.kind) || raw.room.kind === 'boss' && RHYTHM_DUNGEON_BOSS_FX_BY_ID[raw.room.fx]) ? raw.room : null;
  const loot = (Array.isArray(raw.loot) ? raw.loot : []).map(rhythmDungeonNormalizeItem).filter(Boolean).slice(0, RHYTHM_DUNGEON_LOOT_RUN_MAX);
  const has = uid => typeof uid === 'string' && loot.some(it => it.uid === uid);
  const gear = {};
  const rg = raw.gear && typeof raw.gear === 'object' ? raw.gear : {};
  for (const sl of RHYTHM_DUNGEON_SLOTS) {
    const it = has(rg[sl.id]) ? loot.find(x => x.uid === rg[sl.id]) : null;
    if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot === sl.id) gear[sl.id] = it.uid;
  }
  const found = raw.found && has(raw.found.uid) ? loot.find(x => x.uid === raw.found.uid) : null;
  const played = Number.isFinite(Number(raw.played)) ? Math.max(0, Math.min(100000, Math.floor(Number(raw.played)))) : 0;
  const carried = (Array.isArray(raw.carried) ? raw.carried : []).filter(uid => has(uid)).slice(0, 3);
  const slainCount = Number.isFinite(Number(raw.slainCount)) ? Math.max(0, Math.min(9999, Math.floor(Number(raw.slainCount)))) : 0;
  const rs = raw.shop && typeof raw.shop === 'object' ? raw.shop : null;
  const shop = rs ? {
    offer: (Array.isArray(rs.offer) ? rs.offer : []).filter(b => RHYTHM_DUNGEON_BOON_BY_ID[b]).slice(0, RHYTHM_DUNGEON_OFFER_COUNT),
    item: rhythmDungeonNormalizeItem(rs.item),
    bought: (Array.isArray(rs.bought) ? rs.bought : []).filter(w => RHYTHM_DUNGEON_SHOP_PRICES[w]).slice(0, 3)
  } : null;
  const v5 = {
    ...(shop ? {
      shop
    } : {}),
    ...(raw.shopDone === true || shop ? {
      shopDone: true
    } : {}),
    ...(raw.buddyNext === true ? {
      buddyNext: true
    } : {})
  };
  return {
    v2: true,
    ...v5,
    played,
    ...(raw.preview === true ? {
      preview: true
    } : {}),
    carried,
    geared: raw.geared === true,
    ...(slainCount ? {
      slainCount
    } : {}),
    ...(raw.bare === true ? {
      bare: true
    } : {}),
    doors,
    room: r ? {
      kind: r.kind,
      mystery: r.mystery === true,
      ...(r.kind === 'treasure' ? {
        short: true
      } : {}),
      ...(r.kind === 'boss' ? {
        fx: r.fx
      } : {}),
      curses: rhythmDungeonNormalizeCurses(r.curses)
    } : null,
    swap: raw.swap === true,
    loot,
    gear,
    found,
    ...(typeof raw.note === 'string' ? {
      note: raw.note.slice(0, 40)
    } : {})
  };
};
const RHYTHM_DUNGEON_TITLE_MARKS = Object.freeze(['clear', 10, 20, 30]);
const rhythmDungeonNormalizeTitles = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map(id => [id, Array.isArray(src[id]) ? src[id].filter(m => RHYTHM_DUNGEON_TITLE_MARKS.includes(m)) : []]));
};
const rhythmDungeonNewTitles = (titles, run) => {
  const t = rhythmDungeonNormalizeTitles(titles);
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course] || run.assisted || run.preview || run.crossed) return [];
  if (!rhythmDungeonIsEndless(run.course)) return run.conquered && !t[run.course].includes('clear') ? ['clear'] : [];
  return [10, 20, 30].filter(m => rhythmDungeonRecordDepth(run) >= m && !t[run.course].includes(m));
};
const rhythmDungeonNormalizeDaily = (raw, dayKey) => {
  const src = raw && typeof raw === 'object' && raw.day === dayKey ? raw.counts : null;
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  return {
    day: String(dayKey || ''),
    counts: Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map(id => [id, n(src && src[id])]))
  };
};
const rhythmDungeonLeft = (daily, courseId) => Math.max(0, rhythmDungeonCourse(courseId).perDay - (daily && daily.counts && daily.counts[courseId] || 0));
const rhythmDungeonUseOne = (daily, courseId) => ({
  ...daily,
  counts: {
    ...daily.counts,
    [courseId]: (daily.counts && daily.counts[courseId] || 0) + 1
  }
});
const RHYTHM_DUNGEON_STORY_PUBLIC_RELEASE = true;
const RHYTHM_DUNGEON_STORY_ID_LIST = Object.freeze(['rhythm_dungeon_story_1', 'rhythm_dungeon_story_2', 'rhythm_dungeon_story_3', 'rhythm_dungeon_story_4', 'rhythm_dungeon_story_5']);
const rhythmDungeonStoryNextId = (seen, best) => {
  if (!Array.isArray(seen)) return null;
  const idx = RHYTHM_DUNGEON_STORY_ID_LIST.findIndex(id => !seen.includes(id));
  if (idx < 0) return null;
  if (idx === 0) return RHYTHM_DUNGEON_STORY_ID_LIST[0];
  const row = best && typeof best === 'object' ? best[RHYTHM_DUNGEON_TIER_IDS[idx - 1]] : null;
  return row && Number.isFinite(Number(row.clears)) && Number(row.clears) > 0 ? RHYTHM_DUNGEON_STORY_ID_LIST[idx] : null;
};
const rhythmDungeonStoryBest = (best, best2) => {
  const a = best && typeof best === 'object' ? best : {};
  const b = best2 && typeof best2 === 'object' ? best2 : {};
  return Object.fromEntries(RHYTHM_DUNGEON_TIER_IDS.map(id => [id, {
    clears: (Number(a[id] && a[id].clears) || 0) + (Number(b[id] && b[id].clears) || 0)
  }]));
};
const RHYTHM_DUNGEON_STORY_BOSS_LINES = Object.freeze({
  'beginner:5': {
    who: 'atsu',
    t: '次はボスだね笑 部屋の主、出てくるかも笑'
  },
  'middle:5': {
    who: 'momosuke',
    t: 'ここの主、さっきより大きい音してない？ w'
  },
  'middle:10': {
    who: 'kiki',
    t: '奥から、重い音がしまつ……。気を引きしめて、でつ'
  },
  'upper:5': {
    who: 'mua',
    t: '影の気配、まぢで近いぢゃん……！'
  },
  'upper:10': {
    who: 'atsu',
    t: 'ここまで来たら、ボスくらい笑って行こ笑'
  },
  'hell:5': {
    who: 'kiki',
    t: 'ここは部屋の中心に近いでつ。曲の音が、体にひびきまつ'
  },
  'hell:10': {
    who: 'mua',
    t: '最後の番人ぢゃん！ ここを越えたら、あの子に会えるかも！'
  }
});
const RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES = Object.freeze([{
  who: 'mua',
  t: 'また番人ぢゃん！'
}, {
  who: 'momosuke',
  t: '部屋が増えたぶん、番人も増えた？ w'
}, {
  who: 'kiki',
  t: '気を引きしめまつ、でつ'
}, {
  who: 'atsu',
  t: 'いつもの番人だよ笑 いつも通りいこ笑'
}]);
const RHYTHM_DUNGEON_STORY_MILESTONE_LINES = Object.freeze({
  10: {
    who: 'kiki',
    t: 'もう10階でつ……。部屋が、あとから増えているようでつ'
  },
  20: {
    who: 'mua',
    t: '20階！ まぢどこまで続くぢゃん！ ……でも曲、ずっと聞こえる！'
  },
  30: {
    who: 'momosuke',
    t: '30階だって w 部屋、わたしたちが降りるたびに増えてない？'
  },
  40: {
    who: 'atsu',
    t: '40階か笑 ここまで来たら、もう住めそうだよね笑'
  },
  50: {
    who: 'mua',
    t: '50階……！ 緑の子も、どこかで聞いててくれてるかな'
  }
});
const RHYTHM_DUNGEON_STORY_MILESTONE_POOL = Object.freeze({
  kiki: Object.freeze(['{f}階でつ……。曲は、ずっとやさしいままでつね', '部屋の数を、数えるのをやめまちた。……でも、曲は数えられまつ', 'ここまで潜ったことを、ちゃんと覚えておきたいでつ']),
  momosuke: Object.freeze(['{f}階って w もうただの旅じゃん', 'ねえ、緑の子、どこかで聞いてるかな。聞こえてたらうれしいんだけど', '部屋、増えるの早くない？ w わたしたちが追いつけないじゃん']),
  atsu: Object.freeze(['{f}階笑 ここまで来たら、もう家だね笑', '曲が鳴ってるかぎり、まだ行けるよね笑', '疲れたら帰ればいいしね笑 でも、あと1階だけ笑']),
  mua: Object.freeze(['{f}階！ まぢすごいぢゃん、あたしたち！', 'どこまで続くか分かんないけど、この曲があれば怖くないぢゃん！', '曲、さっきよりちょっと嬉しそうぢゃん？ 気のせいかな'])
});
const RHYTHM_DUNGEON_STORY_MILESTONE_ORDER = Object.freeze(['kiki', 'momosuke', 'atsu', 'mua']);
const RHYTHM_DUNGEON_STORY_HUNDRED = Object.freeze([{
  who: 'kiki',
  t: '{f}階でつ……。みなさんのおかげでつ'
}, {
  who: 'momosuke',
  t: '{f}階だって w ここ、もうわたしたちの部屋じゃん'
}, {
  who: 'atsu',
  t: '{f}階笑 おつかれ笑'
}, {
  who: 'mua',
  t: '全員そろって{f}階ぢゃん！ いえーい！'
}]);
const rhythmDungeonStoryBand = (courseId, nextFloor, total = 0) => {
  const c = RHYTHM_DUNGEON_COURSES[courseId];
  const f = Math.floor(Number(nextFloor));
  if (!c || !Number.isFinite(f) || f < 1) return null;
  const t = c.kind === 'endless' ? 0 : Math.max(0, Math.floor(Number(total) || 0));
  if (rhythmDungeonIsBossOf(f, t)) {
    const row = c.kind === 'endless' ? RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES[(f / RHYTHM_DUNGEON_BOSS_EVERY - 1) % RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES.length] : RHYTHM_DUNGEON_STORY_BOSS_LINES[`${courseId}:${t > 0 ? c.floors : f}`];
    return row ? {
      kind: 'boss',
      head: '',
      rows: [row]
    } : null;
  }
  const done = f - 1;
  if (c.kind !== 'endless' || done < 10 || done % 10 !== 0) return null;
  const fill = t => String(t).replace('{f}', String(done));
  if (done % 100 === 0) return {
    kind: 'milestone',
    head: `${done}階に到達`,
    rows: RHYTHM_DUNGEON_STORY_HUNDRED.map(r => ({
      who: r.who,
      t: fill(r.t)
    }))
  };
  const fixed = RHYTHM_DUNGEON_STORY_MILESTONE_LINES[done];
  if (fixed) return {
    kind: 'milestone',
    head: `${done}階に到達`,
    rows: [fixed]
  };
  const n = done / 10;
  const who = RHYTHM_DUNGEON_STORY_MILESTONE_ORDER[(n - 6) % RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length];
  const pool = RHYTHM_DUNGEON_STORY_MILESTONE_POOL[who];
  return {
    kind: 'milestone',
    head: `${done}階に到達`,
    rows: [{
      who,
      t: fill(pool[Math.floor((n - 6) / RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length) % pool.length])
    }]
  };
};
