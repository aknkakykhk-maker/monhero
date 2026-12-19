const XP_CURVE_EXPONENT = 1.4;
const xpForLevel = level => Math.round(50 * Math.pow(level, XP_CURVE_EXPONENT));
const legacyLevelBefore160 = (totalXp, discount) => {
  let level = 1,
    xp = totalXp;
  for (let i = 0; i < 200; i++) {
    const need = Math.max(1, Math.round(50 * Math.pow(level, 1.8) * discount));
    if (xp < need) break;
    xp -= need;
    level++;
  }
  return level;
};
const BREEDER_XP_DISCOUNT = 0.08;
const xpForBreederLevel = level => Math.max(1, Math.round(xpForLevel(level) * BREEDER_XP_DISCOUNT));
const safeBreederXp = totalXp => {
  const value = Number(totalXp);
  return Number.isFinite(value) ? Math.min(Math.max(0, value), Number.MAX_SAFE_INTEGER) : 0;
};
const levelInfo = totalXp => {
  const safeTotal = safeBreederXp(totalXp);
  let level = 1,
    xp = safeTotal;
  while (true) {
    const need = xpForBreederLevel(level);
    if (xp < need) break;
    xp -= need;
    level++;
  }
  return {
    level,
    xpIntoLevel: xp,
    xpForNext: xpForBreederLevel(level),
    totalXp: safeTotal
  };
};
const TRANSCEND_LEVEL_CAP = 500;
const SOUL_RANK_BASE_LEVEL = 500;
const SOUL_RANK_MAX_STAGE = 5;
const SOUL_RANK_LEVEL_CAP = 1000;
const SOUL_RANK_LEVELS_PER_STAGE = 100;
const SOUL_RANK_EVOLUTION_STAGES = Object.freeze([Object.freeze({
  stage: 1,
  label: '魂格Ⅰ',
  requiredLevel: 500,
  levelCap: 600,
  diamondCost: 5000000,
  heroProofCost: 20,
  accent: '#60a5fa'
}), Object.freeze({
  stage: 2,
  label: '魂格Ⅱ',
  requiredLevel: 600,
  levelCap: 700,
  diamondCost: 10000000,
  heroProofCost: 30,
  accent: '#facc15'
}), Object.freeze({
  stage: 3,
  label: '魂格Ⅲ',
  requiredLevel: 700,
  levelCap: 800,
  diamondCost: 15000000,
  heroProofCost: 40,
  accent: '#4ade80'
}), Object.freeze({
  stage: 4,
  label: '魂格Ⅳ',
  requiredLevel: 800,
  levelCap: 900,
  diamondCost: 20000000,
  heroProofCost: 50,
  accent: '#f87171'
}), Object.freeze({
  stage: 5,
  label: '魂格Ⅴ',
  requiredLevel: 900,
  levelCap: 1000,
  diamondCost: 25000000,
  heroProofCost: 60,
  accent: '#e879f9'
})]);
const soulRankEvolutionForStage = stage => {
  const target = Math.floor(Number(stage) || 0);
  return target >= 1 && target <= SOUL_RANK_MAX_STAGE ? SOUL_RANK_EVOLUTION_STAGES.find(step => step.stage === target) || null : null;
};
const normalizeSoulRankStage = value => Math.max(0, Math.min(SOUL_RANK_MAX_STAGE, Math.floor(Number(value) || 0)));
const soulRankLevelCap = stage => SOUL_RANK_BASE_LEVEL + normalizeSoulRankStage(stage) * SOUL_RANK_LEVELS_PER_STAGE;
const normalizeSoulPointMaxReachedLevel = value => Math.max(SOUL_RANK_BASE_LEVEL, Math.min(SOUL_RANK_LEVEL_CAP, Math.floor(Number(value) || SOUL_RANK_BASE_LEVEL)));
const SOUL_TRAIT_DEFINITIONS = Object.freeze([Object.freeze({
  id: 'allDamage',
  category: 'attack',
  name: '闘魂',
  desc: '本人の全攻撃ダメージ +1%',
  costPerLevel: 5,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'uniqueDamage',
  category: 'attack',
  name: '奥義',
  desc: '本人の固有技ダメージ +1%',
  costPerLevel: 4,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'normalDamage',
  category: 'attack',
  name: '武技',
  desc: '本人の通常技・距離技ダメージ +1%',
  costPerLevel: 4,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'rangeZeroDamage',
  category: 'attack',
  name: '零距離の極意',
  desc: '本人の零距離ダメージ +1%',
  costPerLevel: 2,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'rangeNearDamage',
  category: 'attack',
  name: '近距離の極意',
  desc: '本人の近距離ダメージ +1%',
  costPerLevel: 2,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'rangeMidDamage',
  category: 'attack',
  name: '中距離の極意',
  desc: '本人の中距離ダメージ +1%',
  costPerLevel: 2,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'rangeFarDamage',
  category: 'attack',
  name: '遠距離の極意',
  desc: '本人の遠距離ダメージ +1%',
  costPerLevel: 2,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'comboFinalDamage',
  category: 'attack',
  name: '連撃強化',
  desc: '本人の連撃・追撃の最終ダメージ +1%',
  costPerLevel: 4,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'critRate',
  category: 'attack',
  name: '会心眼',
  desc: '本人の会心率 +1pt',
  costPerLevel: 4,
  effectPerLevel: 1,
  unit: 'pt',
  maxLevel: 90
}), Object.freeze({
  id: 'critDamage',
  category: 'attack',
  name: '会心極',
  desc: '本人の会心ダメージ +1%',
  costPerLevel: 3,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'partyDamageReduction',
  category: 'defense',
  name: '鉄壁',
  desc: 'パーティ被ダメージ -1%',
  costPerLevel: 20,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'partyEvasion',
  category: 'defense',
  name: '残像',
  desc: 'パーティ回避 +1pt',
  costPerLevel: 30,
  effectPerLevel: 1,
  unit: 'pt',
  maxLevel: 75
}), Object.freeze({
  id: 'partyReflect',
  category: 'defense',
  name: '鏡返し',
  desc: 'パーティ反射 +1pt',
  costPerLevel: 60,
  effectPerLevel: 1,
  unit: 'pt',
  maxLevel: 75
}), Object.freeze({
  id: 'partyAbsorb',
  category: 'defense',
  name: '吸収',
  desc: 'パーティ吸収 +1pt',
  costPerLevel: 60,
  effectPerLevel: 1,
  unit: 'pt',
  maxLevel: 75
}), Object.freeze({
  id: 'enemyDisable',
  category: 'defense',
  name: '威圧',
  desc: '敵の行動不能率 +1pt',
  costPerLevel: 25,
  effectPerLevel: 1,
  unit: 'pt',
  maxLevel: 100
}), Object.freeze({
  id: 'gutsCostReduction',
  category: 'support',
  name: '省気',
  desc: '本人のカード消費ガッツ -1%',
  costPerLevel: 10,
  effectPerLevel: 1,
  unit: '%',
  maxLevel: 100
}), Object.freeze({
  id: 'autoGutsRecovery',
  category: 'support',
  name: '活気',
  desc: 'パーティの実際の自動ガッツ回復量 +1%',
  costPerLevel: 10,
  effectPerLevel: 1,
  unit: '%'
}), Object.freeze({
  id: 'coordination',
  category: 'support',
  name: '連携',
  desc: '使えるカード +1枚',
  costPerLevel: 200,
  effectPerLevel: 1,
  unit: '枚',
  maxLevel: 1
})]);
const SOUL_TRAIT_BY_ID = Object.freeze(Object.fromEntries(SOUL_TRAIT_DEFINITIONS.map(trait => [trait.id, trait])));
const SOUL_TRAIT_CATEGORIES = Object.freeze([Object.freeze({
  id: 'attack',
  label: '攻撃'
}), Object.freeze({
  id: 'defense',
  label: '防御'
}), Object.freeze({
  id: 'support',
  label: '補助'
})]);
const normalizeSoulTraitLevels = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  Object.entries(value).forEach(([rawKey, rawLevel]) => {
    const key = String(rawKey);
    const trait = SOUL_TRAIT_BY_ID[key];
    if (!trait) return;
    const level = Math.max(0, Math.floor(Number(rawLevel) || 0));
    const capped = Number.isFinite(trait.maxLevel) ? Math.min(trait.maxLevel, level) : level;
    if (capped > 0) out[key] = capped;
  });
  return out;
};
const normalizeSoulBonusPoints = value => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1000000000) : 0;
};
const soulBonusPointsPatch = masu => {
  const n = normalizeSoulBonusPoints(masu?.soulBonusPoints);
  return n > 0 ? {
    soulBonusPoints: n
  } : {};
};
const soulPointEarned = masu => Math.max(0, Math.min(500, normalizeSoulPointMaxReachedLevel(masu?.soulPointMaxReachedLevel) - SOUL_RANK_BASE_LEVEL)) + normalizeSoulBonusPoints(masu?.soulBonusPoints);
const soulTraitLevel = (masu, traitId) => Math.max(0, Math.floor(Number(normalizeSoulTraitLevels(masu?.soulTraitLevels)[traitId]) || 0));
const soulTraitEffectValue = (masu, traitId) => {
  const trait = SOUL_TRAIT_BY_ID[traitId];
  return trait ? soulTraitLevel(masu, traitId) * trait.effectPerLevel : 0;
};
const soulTraitSpentPoints = masu => {
  const levels = normalizeSoulTraitLevels(masu?.soulTraitLevels);
  return SOUL_TRAIT_DEFINITIONS.reduce((sum, trait) => sum + Math.max(0, Math.floor(Number(levels[trait.id]) || 0)) * trait.costPerLevel, 0);
};
const soulTraitAvailablePoints = masu => Math.max(0, soulPointEarned(masu) - soulTraitSpentPoints(masu));
const soulTraitPointStatus = masu => {
  const earned = soulPointEarned(masu),
    spent = soulTraitSpentPoints(masu);
  return {
    earned,
    spent,
    available: Math.max(0, earned - spent),
    overspent: spent > earned
  };
};
const maxSoulTraitUpgradeLevels = (masu, traitId) => {
  const normalized = normalizeMasuProgression(masu);
  const trait = SOUL_TRAIT_BY_ID[traitId];
  if (!trait || normalized.soulRankStage < 1) return 0;
  const byPoints = Math.floor(soulTraitAvailablePoints(normalized) / trait.costPerLevel);
  const current = soulTraitLevel(normalized, traitId);
  const byCap = Number.isFinite(trait.maxLevel) ? Math.max(0, trait.maxLevel - current) : byPoints;
  return Math.max(0, Math.min(byPoints, byCap));
};
const buildSoulTraitUpgrade = (masu, traitId, requestedLevels = 1) => {
  const normalized = normalizeMasuProgression(masu);
  const trait = SOUL_TRAIT_BY_ID[traitId];
  if (!trait || normalized.soulRankStage < 1) return null;
  const levels = Math.max(0, Math.floor(Number(requestedLevels) || 0));
  const maxLevels = maxSoulTraitUpgradeLevels(normalized, traitId);
  if (levels <= 0 || levels > maxLevels) return null;
  const currentLevel = soulTraitLevel(normalized, traitId);
  const nextLevel = currentLevel + levels;
  const cost = levels * trait.costPerLevel;
  const soulTraitLevels = {
    ...normalizeSoulTraitLevels(normalized.soulTraitLevels),
    [traitId]: nextLevel
  };
  return {
    trait,
    levels,
    cost,
    currentLevel,
    nextLevel,
    beforeEffect: currentLevel * trait.effectPerLevel,
    afterEffect: nextLevel * trait.effectPerLevel,
    beforeAvailable: soulTraitAvailablePoints(normalized),
    afterAvailable: soulTraitAvailablePoints(normalized) - cost,
    nextMasu: {
      ...normalized,
      soulTraitLevels
    }
  };
};
const buildMasuSoulTraitReset = masu => {
  const normalized = normalizeMasuProgression(masu);
  const refundedPoints = soulTraitSpentPoints(normalized);
  if (refundedPoints <= 0) return null;
  return {
    refundedPoints,
    nextMasu: {
      ...normalized,
      soulTraitLevels: {}
    }
  };
};
const SOUL_RANK_RESPEC_ITEM_ID = 'soul_rank_respec_scroll';
const SOUL_RANK_RESPEC_DIAMOND_COST = 1000000;
const buildSoulRankRespecProofExchange = (ownedItems, quantity = 1) => {
  const before = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const count = Math.max(1, Math.floor(Number(quantity) || 1));
  const proofHave = ownedItemCount(before, HERO_PROOF_ITEM_ID);
  if (proofHave < count) return {
    ok: false,
    quantity: count,
    proofCost: count,
    ownedItems: before
  };
  return {
    ok: true,
    quantity: count,
    proofCost: count,
    ownedItems: {
      ...before,
      [HERO_PROOF_ITEM_ID]: proofHave - count,
      [SOUL_RANK_RESPEC_ITEM_ID]: ownedItemCount(before, SOUL_RANK_RESPEC_ITEM_ID) + count
    }
  };
};
const buildHeroProofShardExchange = (ownedItems, quantity = 1) => {
  const before = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const count = Math.max(1, Math.floor(Number(quantity) || 1));
  const shardCost = count * HERO_PROOF_SHARD_PER_PROOF;
  const shardHave = ownedItemCount(before, HERO_PROOF_SHARD_ITEM_ID);
  if (shardHave < shardCost) return {
    ok: false,
    quantity: count,
    shardCost,
    shardHave,
    ownedItems: before
  };
  return {
    ok: true,
    quantity: count,
    shardCost,
    shardHave,
    ownedItems: {
      ...before,
      [HERO_PROOF_SHARD_ITEM_ID]: shardHave - shardCost,
      [HERO_PROOF_ITEM_ID]: ownedItemCount(before, HERO_PROOF_ITEM_ID) + count
    }
  };
};
const formatSoulTraitEffect = (traitOrId, value) => {
  const trait = typeof traitOrId === 'string' ? SOUL_TRAIT_BY_ID[traitOrId] : traitOrId;
  if (!trait) return '';
  const amount = Math.max(0, Number(value) || 0);
  if (trait.id === 'coordination') return `カード+${amount}枚`;
  const sign = trait.id === 'partyDamageReduction' || trait.id === 'gutsCostReduction' ? '-' : '+';
  return `${sign}${amount}${trait.unit}`;
};
const combineSoulProbabilityPoints = values => {
  const remaining = (Array.isArray(values) ? values : []).reduce((product, raw) => {
    const rate = Math.max(0, Math.min(100, Number(raw) || 0)) / 100;
    return product * (1 - rate);
  }, 1);
  return Math.max(0, Math.min(100, (1 - remaining) * 100));
};
const soulTraitPartyPreview = masus => {
  const party = (Array.isArray(masus) ? masus : []).filter(Boolean).map(normalizeMasuProgression);
  const values = id => party.map(masu => soulTraitEffectValue(masu, id)).filter(value => value > 0);
  const damageReduction = combineSoulProbabilityPoints(values('partyDamageReduction'));
  const evasion = combineSoulProbabilityPoints(values('partyEvasion'));
  const reflect = combineSoulProbabilityPoints(values('partyReflect'));
  const absorb = combineSoulProbabilityPoints(values('partyAbsorb'));
  const specialDefenseRate = Math.min(75, Math.max(evasion, reflect, absorb));
  const defenseTotal = evasion + reflect + absorb;
  const specialDefenseMix = defenseTotal > 0 ? {
    evasion: evasion / defenseTotal,
    reflect: reflect / defenseTotal,
    absorb: absorb / defenseTotal
  } : {
    evasion: 0,
    reflect: 0,
    absorb: 0
  };
  const intimidate = combineSoulProbabilityPoints(values('enemyDisable'));
  const autoGutsMultiplier = values('autoGutsRecovery').reduce((multiplier, point) => multiplier * (1 + point / 100), 1);
  const coordination = party.some(masu => soulTraitLevel(masu, 'coordination') > 0);
  return {
    damageReduction,
    evasion,
    reflect,
    absorb,
    specialDefenseRate,
    specialDefenseMix,
    intimidate,
    autoGutsMultiplier,
    coordinationCardBonus: coordination ? 1 : 0
  };
};
const buildUnifiedSpecialDefense = ({
  soulEvasion = 0,
  soulReflect = 0,
  soulAbsorb = 0,
  existingEvasion = 0,
  existingReflect = 0,
  existingAbsorb = 0
} = {}) => {
  const evasion = combineSoulProbabilityPoints([existingEvasion, soulEvasion]);
  const reflect = combineSoulProbabilityPoints([existingReflect, soulReflect]);
  const absorb = combineSoulProbabilityPoints([existingAbsorb, soulAbsorb]);
  const rate = Math.min(75, Math.max(evasion, reflect, absorb));
  const total = evasion + reflect + absorb;
  const mix = total > 0 ? {
    evasion: evasion / total,
    reflect: reflect / total,
    absorb: absorb / total
  } : {
    evasion: 0,
    reflect: 0,
    absorb: 0
  };
  return {
    evasion,
    reflect,
    absorb,
    rate,
    mix
  };
};
const rollUnifiedSpecialDefense = (profile, triggerRoll = Math.random(), outcomeRoll = Math.random()) => {
  const rate = Math.max(0, Math.min(75, Number(profile?.rate) || 0));
  const trigger = Math.max(0, Math.min(0.999999999, Number(triggerRoll) || 0));
  if (trigger >= rate / 100) return 'none';
  const mix = profile?.mix || {};
  const e = Math.max(0, Number(mix.evasion) || 0);
  const r = Math.max(0, Number(mix.reflect) || 0);
  const a = Math.max(0, Number(mix.absorb) || 0);
  const total = e + r + a;
  if (total <= 0) return 'none';
  const pick = Math.max(0, Math.min(0.999999999, Number(outcomeRoll) || 0)) * total;
  if (pick < e) return 'evasion';
  if (pick < e + r) return 'reflect';
  return 'absorb';
};
const SOUL_ATTACK_RANGE_TRAIT_IDS = Object.freeze(['rangeZeroDamage', 'rangeNearDamage', 'rangeMidDamage', 'rangeFarDamage']);
const soulTraitAttackProfile = (masu, card, slotIdx = null) => {
  const normalized = normalizeMasuProgression(masu);
  const isAttack = !!card && (['atk', 'range_atk', 'unique'].includes(card.type) || card.subType === 'stun_atsu');
  if (normalized.soulRankStage < 1 || !isAttack) {
    return {
      damagePct: 0,
      damageMultiplier: 1,
      comboFinalPct: 0,
      comboFinalMultiplier: 1,
      critRatePoints: 0,
      critRateBonus: 0,
      critDamagePct: 0,
      critDamageBonus: 0,
      gutsCostReductionPct: 0,
      gutsCostMultiplier: 1
    };
  }
  let damagePct = soulTraitEffectValue(normalized, 'allDamage');
  if (card.type === 'unique') damagePct += soulTraitEffectValue(normalized, 'uniqueDamage');else if (card.type === 'atk' || card.type === 'range_atk') damagePct += soulTraitEffectValue(normalized, 'normalDamage');
  const rangeIndex = Number.isInteger(Number(slotIdx)) ? Math.max(0, Math.min(3, Math.floor(Number(slotIdx)))) : null;
  if (rangeIndex != null) damagePct += soulTraitEffectValue(normalized, SOUL_ATTACK_RANGE_TRAIT_IDS[rangeIndex]);
  const comboFinalPct = soulTraitEffectValue(normalized, 'comboFinalDamage');
  const critRatePoints = soulTraitEffectValue(normalized, 'critRate');
  const critDamagePct = soulTraitEffectValue(normalized, 'critDamage');
  const gutsCostReductionPct = soulTraitEffectValue(normalized, 'gutsCostReduction');
  return {
    damagePct,
    damageMultiplier: 1 + damagePct / 100,
    comboFinalPct,
    comboFinalMultiplier: 1 + comboFinalPct / 100,
    critRatePoints,
    critRateBonus: critRatePoints / 100,
    critDamagePct,
    critDamageBonus: critDamagePct / 100,
    gutsCostReductionPct,
    gutsCostMultiplier: Math.max(0, 1 - gutsCostReductionPct / 100)
  };
};
const TRANSCEND_PSYCHE_COST = 5000;
const TRANSCEND_DIAMOND_COST = 1000000;
const TRANSCEND_XP_BASE_MULTIPLIER = 10;
const TRANSCEND_XP_MULTIPLIER_STEP = 0.1;
const TRANSCEND_PSYCHE_PER_POINT = 1000;
const TRANSCEND_STAT_KEYS = Object.freeze(['hp', 'atk', 'def', 'guts']);
const isTranscended = masu => !!(masu && masu.transcended);
const masuLevelCapLimit = masu => isTranscended(masu) ? soulRankLevelCap(masu?.soulRankStage) : MAX_MASU_LEVEL_CAP;
const normalizeTranscendStatPoints = value => Object.fromEntries(TRANSCEND_STAT_KEYS.map(key => [key, Math.max(0, Math.floor(Number(value?.[key]) || 0))]));
const normalizeTranscendAptBoosts = value => Array.from({
  length: 4
}, (_, index) => Math.max(0, Math.floor(Number(Array.isArray(value) ? value[index] : 0) || 0)));
const BOND_XP_DISCOUNT = 0.025;
const xpForBondLevel = level => Math.max(1, Math.round(xpForLevel(level) * BOND_XP_DISCOUNT));
const transcendXpMultiplier = level => TRANSCEND_XP_BASE_MULTIPLIER + (level - MAX_MASU_LEVEL_CAP) * TRANSCEND_XP_MULTIPLIER_STEP;
const soulRankXpForBondLevel = level => {
  const current = Math.max(SOUL_RANK_BASE_LEVEL, Math.min(SOUL_RANK_LEVEL_CAP - 1, Math.floor(Number(level) || SOUL_RANK_BASE_LEVEL)));
  if (current < 600) return 160000 + (current - 500) * 250;
  if (current < 700) return 210000 + (current - 600) * 250;
  if (current < 800) return 265000 + (current - 700) * 500;
  if (current < 900) return 345000 + (current - 800) * 500;
  return 430000 + (current - 900) * 900;
};
const xpForBondLevelAt = level => {
  const current = Math.max(1, Math.floor(Number(level) || 1));
  const cache = xpForBondLevelAt.cache || (xpForBondLevelAt.cache = new Map());
  const cached = cache.get(current);
  if (cached !== undefined) return cached;
  const normal = xpForBondLevel(current);
  const value = current < MAX_MASU_LEVEL_CAP ? normal : current < SOUL_RANK_BASE_LEVEL ? Math.max(1, Math.round(normal * transcendXpMultiplier(current))) : soulRankXpForBondLevel(current);
  cache.set(current, value);
  return value;
};
const bondLevelInfo = totalXp => {
  const safeTotal = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1,
    xp = safeTotal;
  for (let i = 0; i < MAX_BOND_LEVEL_ITERATIONS; i++) {
    const need = xpForBondLevelAt(level);
    if (xp < need) break;
    xp -= need;
    level++;
  }
  return {
    level,
    xpIntoLevel: xp,
    xpForNext: xpForBondLevelAt(level),
    totalXp: safeTotal
  };
};
const INITIAL_MASU_LEVEL_CAP = 30;
const MAX_BOND_LEVEL_ITERATIONS = SOUL_RANK_LEVEL_CAP - 1;
const BREAKTHROUGH_LEVEL_CAP_GAIN = 5;
const AUTO_REPEAT_BREAKTHROUGH_MIN_LEVEL = 35;
const autoRepeatBreakthroughReachableLevels = () => {
  const levels = [];
  for (let count = 1; count <= FINAL_BREAKTHROUGH_COUNT; count++) {
    const cap = breakthroughLevelCap(count);
    if (cap >= AUTO_REPEAT_BREAKTHROUGH_MIN_LEVEL && cap <= MAX_MASU_LEVEL_CAP && levels[levels.length - 1] !== cap) levels.push(cap);
  }
  return levels;
};
const autoRepeatBreakthroughLevelOptions = breederLevel => {
  const limit = Math.floor(Math.max(0, Number(breederLevel) || 0) / 2);
  return autoRepeatBreakthroughReachableLevels().filter(level => level <= limit);
};
const autoRepeatBreakthroughMaxLevel = breederLevel => {
  const levels = autoRepeatBreakthroughLevelOptions(breederLevel);
  return levels.length ? levels[levels.length - 1] : 0;
};
const normalizeAutoRepeatBreakthroughLevel = value => {
  const level = Math.floor(Number(value) || 0);
  if (level < AUTO_REPEAT_BREAKTHROUGH_MIN_LEVEL || level % BREAKTHROUGH_LEVEL_CAP_GAIN !== 0) return 0;
  const levels = autoRepeatBreakthroughReachableLevels();
  let normalized = 0;
  for (const cap of levels) {
    if (cap > level) break;
    normalized = cap;
  }
  return normalized;
};
const normalizeAutoRepeatBreakthroughMode = (value, levelValue) => {
  if (value === 'follow') return 'follow';
  if (value === 'off') return 'off';
  const level = normalizeAutoRepeatBreakthroughLevel(levelValue);
  if (value === 'fixed') return level > 0 ? 'fixed' : 'off';
  return level > 0 ? 'fixed' : 'off';
};
const AUTO_ENHANCE_STAT_KEYS = ['hp', 'atk', 'def', 'guts'];
const AUTO_ENHANCE_APT_TARGETS = ['apt0', 'apt1', 'apt2', 'apt3'];
const AUTO_ENHANCE_TARGETS = [...AUTO_ENHANCE_STAT_KEYS, ...AUTO_ENHANCE_APT_TARGETS];
const DEFAULT_AUTO_ENHANCE_ORDER = Object.freeze([...AUTO_ENHANCE_TARGETS]);
const autoEnhanceAptIndexOf = target => {
  const index = AUTO_ENHANCE_APT_TARGETS.indexOf(target);
  return index >= 0 ? index : null;
};
const AUTO_ENHANCE_STAT_LIMIT_MAX = 999999;
const AUTO_ENHANCE_SETTINGS_VERSION = 2;
const normalizeAutoEnhanceStatTarget = value => {
  if (value === null || value === undefined || value === '') return null;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;
  return Math.max(0, Math.min(AUTO_ENHANCE_STAT_LIMIT_MAX, Math.floor(amount)));
};
const normalizeAutoEnhanceAptLimit = value => typeof value === 'string' && DIST_APTITUDE_GRADES.includes(value) ? value : null;
const normalizeMasuAutoEnhance = value => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const version = Math.max(0, Math.floor(Number(source.version) || 0));
  const rawOrder = Array.isArray(source.order) ? source.order.filter(key => AUTO_ENHANCE_TARGETS.includes(key)) : [];
  const order = [...new Set(rawOrder)];
  AUTO_ENHANCE_TARGETS.forEach(key => {
    if (!order.includes(key)) order.push(key);
  });
  const rawStat = source.statTargets && typeof source.statTargets === 'object' && !Array.isArray(source.statTargets) ? source.statTargets : {};
  const statTargets = Object.fromEntries(AUTO_ENHANCE_STAT_KEYS.map(key => [key, Object.prototype.hasOwnProperty.call(rawStat, key) ? normalizeAutoEnhanceStatTarget(rawStat[key]) : 0]));
  const rawApt = Array.isArray(source.aptLimits) ? source.aptLimits : [];
  const aptLimits = [0, 1, 2, 3].map(index => normalizeAutoEnhanceAptLimit(rawApt[index]));
  const legacy = source.statLimits && typeof source.statLimits === 'object' && !Array.isArray(source.statLimits) ? source.statLimits : null;
  return {
    version,
    enabled: source.enabled === true,
    order,
    statTargets,
    aptLimits,
    distribution: source.distribution === 'even' ? 'even' : source.distribution === 'order' ? 'order' : source.enabled === true || version >= 1 ? 'order' : 'even',
    ...(version < AUTO_ENHANCE_SETTINGS_VERSION && legacy ? {
      statLimits: Object.fromEntries(AUTO_ENHANCE_STAT_KEYS.map(key => [key, Object.prototype.hasOwnProperty.call(legacy, key) ? normalizeAutoEnhanceStatTarget(legacy[key]) : 0]))
    } : {})
  };
};
const autoEnhanceStatTargetsOf = (masu, base) => {
  const settings = normalizeMasuAutoEnhance(masu?.autoEnhance);
  if (settings.version >= AUTO_ENHANCE_SETTINGS_VERSION || !settings.statLimits || !base) return settings.statTargets;
  const individual = resolveMasuIndividualStats(masu, base);
  return Object.fromEntries(AUTO_ENHANCE_STAT_KEYS.map(key => {
    const limit = settings.statLimits[key];
    if (limit === null) return [key, null];
    if (limit <= 0) return [key, 0];
    return [key, Math.max(0, Math.floor(Number(individual[key]) || 0)) + limit * (STAT_POINT_GAIN[key] || 1)];
  }));
};
const autoEnhanceHasTarget = (masu, base) => {
  const targets = autoEnhanceStatTargetsOf(masu, base);
  const settings = normalizeMasuAutoEnhance(masu?.autoEnhance);
  return AUTO_ENHANCE_STAT_KEYS.some(key => targets[key] === null || targets[key] > 0) || settings.aptLimits.some(grade => grade !== null);
};
const buildAutoEnhanceLimitsFromCurrent = (masu, base) => {
  if (!masu || !base) return null;
  const resolvedApt = resolveMasuDistAptitude(masu, base);
  const individual = resolveMasuIndividualStats(masu, base);
  return {
    version: AUTO_ENHANCE_SETTINGS_VERSION,
    statTargets: Object.fromEntries(AUTO_ENHANCE_STAT_KEYS.map(key => {
      const spent = Math.max(0, Number(masu.statPoints?.[key]) || 0);
      return [key, spent > 0 ? Math.max(0, Math.floor(Number(individual[key]) || 0)) + spent : 0];
    })),
    aptLimits: [0, 1, 2, 3].map(index => {
      const baseGrade = masuTranscendBaseAptitude(masu, base)[index];
      const current = resolvedApt[index];
      return DIST_APTITUDE_GRADES.indexOf(current) > DIST_APTITUDE_GRADES.indexOf(baseGrade) ? current : null;
    })
  };
};
const buildMasuAutoEnhancePlan = (masu, base) => {
  if (!masu || !base) return null;
  const settings = normalizeMasuAutoEnhance(masu.autoEnhance);
  if (!settings.enabled) return null;
  let remaining = Math.max(0, Math.floor(Number(masu.distAptPoints) || 0));
  if (remaining <= 0) return null;
  const resolvedApt = resolveMasuDistAptitude(masu, base);
  const individual = resolveMasuIndividualStats(masu, base);
  const statTargets = autoEnhanceStatTargetsOf(masu, base);
  const plan = {
    apt: [0, 0, 0, 0],
    stat: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    }
  };
  const capacityOf = target => {
    const aptIndex = autoEnhanceAptIndexOf(target);
    if (aptIndex != null) {
      const limitGrade = settings.aptLimits[aptIndex];
      if (limitGrade === null) return 0;
      const currentIndex = Math.max(0, DIST_APTITUDE_GRADES.indexOf(resolvedApt[aptIndex] || 'C'));
      const limitIndex = Math.min(DIST_APTITUDE_GRADES.length - 1, DIST_APTITUDE_GRADES.indexOf(limitGrade));
      return Math.max(0, limitIndex - currentIndex);
    }
    if (!AUTO_ENHANCE_STAT_KEYS.includes(target)) return 0;
    const goal = statTargets[target];
    if (goal === 0) return 0;
    if (goal === null) return null;
    const gain = STAT_POINT_GAIN[target] || 1;
    const currentValue = Math.max(0, Math.floor(Number(individual[target]) || 0)) + Math.max(0, Number(masu.statPoints?.[target]) || 0);
    return Math.max(0, Math.floor((goal - currentValue) / gain));
  };
  const give = (target, count) => {
    const aptIndex = autoEnhanceAptIndexOf(target);
    if (aptIndex != null) plan.apt[aptIndex] += count;else plan.stat[target] += count;
  };
  if (settings.distribution === 'even') {
    const room = new Map(settings.order.map(target => [target, capacityOf(target)]));
    let gave = true;
    while (remaining > 0 && gave) {
      gave = false;
      for (const target of settings.order) {
        if (remaining <= 0) break;
        const left = room.get(target);
        if (left !== null && left <= 0) continue;
        give(target, 1);
        remaining -= 1;
        if (left !== null) room.set(target, left - 1);
        gave = true;
      }
    }
  } else {
    for (const target of settings.order) {
      if (remaining <= 0) break;
      const capacity = capacityOf(target);
      const take = capacity === null ? remaining : Math.min(capacity, remaining);
      if (take <= 0) continue;
      give(target, take);
      remaining -= take;
    }
  }
  const used = plan.apt.reduce((sum, value) => sum + value, 0) + Object.values(plan.stat).reduce((sum, value) => sum + value, 0);
  return used > 0 ? {
    plan,
    used
  } : null;
};
const describeAutoEnhancePlan = plan => {
  const lines = [];
  (plan?.apt || []).forEach((count, index) => {
    if (count > 0) lines.push(`${RANGE_LABELS[index]}間合い適性 +${count}段階`);
  });
  Object.entries(plan?.stat || {}).forEach(([key, count]) => {
    if (count > 0) lines.push(`${STAT_POINT_KEYS[key]} +${count * (STAT_POINT_GAIN[key] || 1)}`);
  });
  return lines;
};
const masuAwaitsBondResetReallocation = masu => !!(masu && masu.bondResetAllocationSnapshot);
const applyMasuAutoEnhance = (masu, {
  manual = false
} = {}) => {
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu?.baseId] : null;
  if (!base) return null;
  if (!manual && masuAwaitsBondResetReallocation(masu)) return null;
  const planned = buildMasuAutoEnhancePlan(masu, base);
  if (!planned) return null;
  const applied = applyEnhancePlanToMasu(masu, planned.plan);
  if (!applied) return null;
  const {
    bondResetAllocationSnapshot: _usedResetSnapshot,
    ...withoutSnapshot
  } = applied.masu;
  return {
    masu: manual ? withoutSnapshot : applied.masu,
    used: applied.used,
    lines: describeAutoEnhancePlan(planned.plan)
  };
};
const applyAutoEnhanceToMasuMons = masuMons => {
  const list = Array.isArray(masuMons) ? masuMons : [];
  const results = [];
  const next = list.map(masu => {
    const applied = applyMasuAutoEnhance(masu);
    if (!applied) return masu;
    results.push({
      masuId: masu.id,
      name: masu.name,
      used: applied.used,
      lines: applied.lines
    });
    return applied.masu;
  });
  return results.length > 0 ? {
    next,
    results
  } : null;
};
const buildMasuAutoEnhanceUpdate = (masu, patch) => {
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu?.baseId] : null;
  const current = normalizeMasuAutoEnhance(masu?.autoEnhance);
  const migrated = {
    ...current,
    version: AUTO_ENHANCE_SETTINGS_VERSION,
    statTargets: autoEnhanceStatTargetsOf(masu, base)
  };
  delete migrated.statLimits;
  return {
    ...masu,
    autoEnhance: normalizeMasuAutoEnhance({
      ...migrated,
      ...(patch || {})
    })
  };
};
const buildMasuAutoEnhanceOrderMove = (masu, target, direction) => {
  const settings = normalizeMasuAutoEnhance(masu?.autoEnhance);
  const from = settings.order.indexOf(target);
  const to = from + (direction < 0 ? -1 : 1);
  if (from < 0 || to < 0 || to >= settings.order.length) return masu;
  const order = [...settings.order];
  [order[from], order[to]] = [order[to], order[from]];
  return buildMasuAutoEnhanceUpdate(masu, {
    order
  });
};
const MAX_UNIQUE_SKILL_LEVEL = 8;
const GUTS_RECOVERY_POINT_COST = 1;
const GUTS_RECOVERY_AMOUNT = 10;
const chooseAutoUniqueUpgradePlan = (uniques, upgradePoints, maxLevel = MAX_UNIQUE_SKILL_LEVEL, rng = Math.random) => {
  if (!Array.isArray(uniques) || !Number.isInteger(upgradePoints) || upgradePoints < 0 || !Number.isInteger(maxLevel) || maxLevel < 0 || typeof rng !== 'function') return null;
  const levels = {};
  const allocations = {};
  for (const entry of uniques) {
    const key = typeof entry?.key === 'string' ? entry.key : '';
    const level = entry?.level;
    if (!key || Object.prototype.hasOwnProperty.call(levels, key) || !Number.isInteger(level) || level < 0 || level > maxLevel) return null;
    levels[key] = level;
  }
  let remainingPoints = upgradePoints;
  while (remainingPoints > 0) {
    const candidates = Object.keys(levels).filter(key => levels[key] < maxLevel);
    if (candidates.length === 0) break;
    const roll = rng();
    if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return null;
    const key = candidates[Math.floor(roll * candidates.length)];
    levels[key] += 1;
    allocations[key] = (allocations[key] || 0) + 1;
    remainingPoints -= 1;
  }
  return {
    allocations,
    levels,
    remainingPoints
  };
};
const INHERITED_UNIQUE_LEVEL_KEY_PREFIX = 'inhId:';
let inheritedUniqueIdSequence = 0;
const createInheritedUniqueId = () => {
  inheritedUniqueIdSequence += 1;
  const random = Math.floor(Math.random() * 0x100000000).toString(36);
  return `iu_${Date.now().toString(36)}_${inheritedUniqueIdSequence.toString(36)}_${random}`;
};
const inheritedUniqueLevelKey = unique => {
  const id = typeof unique?.inheritedUniqueId === 'string' ? unique.inheritedUniqueId.trim() : '';
  return id ? `${INHERITED_UNIQUE_LEVEL_KEY_PREFIX}${id}` : null;
};
const resolveInheritedUniqueLevel = (masu, unique, index) => {
  const levels = masu?.uniqueSkillLevels && typeof masu.uniqueSkillLevels === 'object' ? masu.uniqueSkillLevels : {};
  const stableKey = inheritedUniqueLevelKey(unique);
  const value = stableKey && Object.prototype.hasOwnProperty.call(levels, stableKey) ? levels[stableKey] : Object.prototype.hasOwnProperty.call(levels, `inh:${index}`) ? levels[`inh:${index}`] : unique?.evoLevel;
  return Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(value) || 0)));
};
const isValidInheritedUnique = unique => unique && typeof unique === 'object' && typeof unique.name === 'string' && unique.name.trim();
const OWN_UNIQUE_KEY = 'own';
const uniqueSettingKeyOf = (unique, index = 0) => inheritedUniqueLevelKey(unique) || `inh:${index}`;
const isStableUniqueSettingKey = key => key === OWN_UNIQUE_KEY || typeof key === 'string' && key.startsWith(INHERITED_UNIQUE_LEVEL_KEY_PREFIX);
const defaultUniqueSettingKeys = masu => [OWN_UNIQUE_KEY, ...(Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : []).map((unique, index) => uniqueSettingKeyOf(unique, index))];
const normalizeUniqueOrder = masu => {
  const current = defaultUniqueSettingKeys(masu);
  const known = new Set(current);
  const saved = Array.isArray(masu?.uniqueOrder) ? masu.uniqueOrder : [];
  const ordered = [];
  const seen = new Set();
  saved.forEach(key => {
    if (typeof key !== 'string' || !known.has(key) || seen.has(key)) return;
    seen.add(key);
    ordered.push(key);
  });
  current.forEach(key => {
    if (!seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  });
  return ordered;
};
const normalizeInitialUniqueKey = masu => {
  const key = typeof masu?.initialUniqueKey === 'string' ? masu.initialUniqueKey.trim() : '';
  return key && defaultUniqueSettingKeys(masu).includes(key) ? key : OWN_UNIQUE_KEY;
};
const buildUniqueSettingUpdate = (masu, {
  order,
  initialKey
}) => {
  if (!masu) return null;
  return {
    ...masu,
    uniqueOrder: normalizeUniqueOrder({
      ...masu,
      uniqueOrder: order
    }).filter(isStableUniqueSettingKey),
    initialUniqueKey: normalizeInitialUniqueKey({
      ...masu,
      initialUniqueKey: initialKey
    })
  };
};
const buildUniqueSettingReset = masu => {
  if (!masu) return null;
  return {
    ...masu,
    uniqueOrder: defaultUniqueSettingKeys(masu).filter(isStableUniqueSettingKey),
    initialUniqueKey: OWN_UNIQUE_KEY
  };
};
const battleUniqueKeyFromSettingKey = (mon, settingKey) => {
  if (!settingKey || settingKey === OWN_UNIQUE_KEY) return OWN_UNIQUE_KEY;
  const list = Array.isArray(mon?.inheritedUniques) ? mon.inheritedUniques : [];
  const index = list.findIndex((unique, i) => uniqueSettingKeyOf(unique, i) === settingKey);
  return index >= 0 ? `inh${index}` : OWN_UNIQUE_KEY;
};
const activeSlotUniqueKey = (choice, slotIdx, mon) => choice && choice[slotIdx] || battleUniqueKeyFromSettingKey(mon, mon?.initialUniqueKey);
const sortUniqueOptionsByMasuOrder = (options, order) => {
  if (!Array.isArray(order) || order.length === 0) return options;
  const rank = new Map(order.map((key, index) => [key, index]));
  return options.map((option, index) => ({
    option,
    index,
    rank: rank.has(option.settingKey) ? rank.get(option.settingKey) : Number.MAX_SAFE_INTEGER
  })).sort((a, b) => a.rank - b.rank || a.index - b.index).map(entry => entry.option);
};
const orderUniqueChoicesByMasuOrder = (masu, choices) => {
  const rank = new Map(normalizeUniqueOrder(masu).map((key, index) => [key, index]));
  return (Array.isArray(choices) ? choices : []).map((choice, index) => ({
    choice,
    index,
    rank: rank.has(choice?.key) ? rank.get(choice.key) : Number.MAX_SAFE_INTEGER
  })).sort((a, b) => a.rank - b.rank || a.index - b.index).map(entry => entry.choice);
};
const moveUniqueOrderKey = (order, key, delta) => {
  const list = Array.isArray(order) ? [...order] : [];
  const from = list.indexOf(key);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length) return list;
  list.splice(to, 0, list.splice(from, 1)[0]);
  return list;
};
const UNIQUE_BOOST_STEP_COST = 100;
const UNIQUE_BOOST_COMBO_IDS = Object.freeze(['Zan', 'Eiki', 'KenshiMocchi', 'Ark', 'Iblis', 'Ghost', 'Spooky', 'Illumine']);
const UNIQUE_BOOST_EFFECT_IDS = Object.freeze(['Mocchi', 'Mitarashi', 'Golem', 'Tiger', 'Monol', 'Zan', 'Eiki', 'KenshiMocchi', 'Illumine', 'Dreamy', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy']);
const UNIQUE_BOOST_HEAL_IDS = Object.freeze(['Suezo', 'Oboro', 'Plant', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy']);
const UNIQUE_BOOST_DURATION_IDS = Object.freeze(['Pandora', 'Dreamy', 'Kyubi', 'Orihime', 'Spooky', 'Snegurochka', 'Undine', 'Yaobikuni']);
const UNIQUE_BOOST_CHANCE_IDS = Object.freeze(['Ghost', 'Spooky']);
const UNIQUE_BOOST_TABS = Object.freeze([Object.freeze({
  id: 'attack',
  label: '攻撃'
}), Object.freeze({
  id: 'slayer',
  label: '特攻'
}), Object.freeze({
  id: 'support',
  label: '補助'
})]);
const UNIQUE_BOOST_DEFINITIONS = Object.freeze([Object.freeze({
  id: 'power',
  tab: 'attack',
  name: '威力',
  unit: '%',
  perStep: 0.1,
  stepCost: 100,
  maxValue: null,
  desc: 'この技のダメージが上がります。'
}), Object.freeze({
  id: 'critDamage',
  tab: 'attack',
  name: '会心ダメージ',
  unit: '%',
  perStep: 0.13,
  stepCost: 100,
  maxValue: null,
  desc: 'この技が会心になったときのダメージが上がります。'
}), Object.freeze({
  id: 'critRate',
  tab: 'attack',
  name: '会心率',
  unit: 'pt',
  perStep: 0.1,
  stepCost: 100,
  maxValue: 50,
  desc: 'この技の会心率が上がります。'
}), Object.freeze({
  id: 'comboDamage',
  tab: 'attack',
  name: '連撃ダメージ',
  unit: '%',
  perStep: 0.1,
  stepCost: 100,
  maxValue: null,
  only: UNIQUE_BOOST_COMBO_IDS,
  desc: 'この技で出る連撃1本1本のダメージが上がります。'
}), Object.freeze({
  id: 'comboCount',
  tab: 'attack',
  name: '連撃数',
  unit: '本',
  perStep: 1,
  stepCost: 10000,
  maxValue: 3,
  only: UNIQUE_BOOST_COMBO_IDS,
  desc: 'この技で攻撃するたびに、元のダメージの10%の連撃が1本増えます。'
}), Object.freeze({
  id: 'mooSlayer',
  tab: 'slayer',
  name: 'ムー特攻',
  unit: '%',
  perStep: 0.2,
  stepCost: 100,
  maxValue: null,
  desc: '相手がムー・覚醒ムーのとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'eventBossSlayer',
  tab: 'slayer',
  name: 'イベボス特攻',
  unit: '%',
  perStep: 0.2,
  stepCost: 100,
  maxValue: null,
  desc: '相手が期間イベントのボス(ジャックなど)のとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'chargeBreak',
  tab: 'slayer',
  name: '溜めくずし',
  unit: '%',
  perStep: 0.2,
  stepCost: 100,
  maxValue: null,
  desc: '相手が必殺技を溜めているとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'immobileSlayer',
  tab: 'slayer',
  name: '動けない敵へ',
  unit: '%',
  perStep: 0.2,
  stepCost: 100,
  maxValue: null,
  desc: '相手がスタン・絶氷の楔で動けないとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'finisher',
  tab: 'slayer',
  name: 'とどめ',
  unit: '%',
  perStep: 0.2,
  stepCost: 100,
  maxValue: null,
  desc: '相手のライフが3割以下のとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'rangeMatch',
  tab: 'slayer',
  name: '間合いの極意',
  unit: '%',
  perStep: 0.15,
  stepCost: 100,
  maxValue: null,
  desc: '相手と同じ距離から撃ったとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'heroPride',
  tab: 'slayer',
  name: '勇者の誇り',
  unit: '%',
  perStep: 0.15,
  stepCost: 100,
  maxValue: null,
  desc: 'この技を使ったのが勇者モンのとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'extremeChallenge',
  tab: 'slayer',
  name: '極限への挑戦',
  unit: '%',
  perStep: 0.15,
  stepCost: 100,
  maxValue: null,
  desc: '極限チャレンジで戦うとき、この技のダメージが上がります。'
}), Object.freeze({
  id: 'gutsSave',
  tab: 'support',
  name: '省気',
  unit: '%',
  sign: -1,
  perStep: 0.04,
  stepCost: 100,
  maxValue: 50,
  desc: 'この技の消費ガッツが減ります。'
}), Object.freeze({
  id: 'effectPower',
  tab: 'support',
  name: '効果の強さ',
  unit: '%',
  perStep: 0.1,
  stepCost: 100,
  maxValue: 100,
  only: UNIQUE_BOOST_EFFECT_IDS,
  desc: 'この技の効果の数字(被ダメ軽減・ちから・連撃ダメージなど)が、元の数字に対して強くなります。'
}), Object.freeze({
  id: 'healAmount',
  tab: 'support',
  name: '回復の量',
  unit: '%',
  perStep: 0.1,
  stepCost: 100,
  maxValue: 100,
  only: UNIQUE_BOOST_HEAL_IDS,
  desc: 'この技で回復するライフ・ガッツの量が、元の量に対して増えます。'
}), Object.freeze({
  id: 'effectDuration',
  tab: 'support',
  name: '効果の長さ',
  unit: 'ターン',
  perStep: 1,
  stepCost: 5000,
  maxValue: 1,
  only: UNIQUE_BOOST_DURATION_IDS,
  desc: 'この技の効果が続くターンが長くなります。'
}), Object.freeze({
  id: 'effectChance',
  tab: 'support',
  name: '効果の確率',
  unit: 'pt',
  perStep: 0.05,
  stepCost: 100,
  maxValue: 25,
  only: UNIQUE_BOOST_CHANCE_IDS,
  desc: 'この技の当たり(コインの表・運命の輪のダメージ3倍)が出やすくなります。'
}), Object.freeze({
  id: 'evade',
  tab: 'support',
  name: '見切り',
  unit: 'pt',
  perStep: 0.05,
  stepCost: 100,
  maxValue: 20,
  desc: 'この技を使ったターン、敵の攻撃をよける率が上がります。'
})]);
const UNIQUE_BOOST_BY_ID = Object.freeze(Object.fromEntries(UNIQUE_BOOST_DEFINITIONS.map(def => [def.id, def])));
const uniqueBoostMaxSteps = def => def && def.maxValue != null && Number.isFinite(Number(def.maxValue)) ? Math.floor(Number(def.maxValue) / def.perStep + 1e-9) : Infinity;
const uniqueBoostAppliesTo = (def, monId) => !!def && (!Array.isArray(def.only) || def.only.includes(String(monId || '')));
const normalizeUniqueBoostSteps = raw => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  UNIQUE_BOOST_DEFINITIONS.forEach(def => {
    const n = Math.floor(Number(raw[def.id]));
    if (!Number.isFinite(n) || n <= 0) return;
    out[def.id] = Math.min(n, uniqueBoostMaxSteps(def));
  });
  return out;
};
const normalizeUniqueSkillBoosts = masuOrBoosts => {
  const raw = masuOrBoosts && typeof masuOrBoosts === 'object' && !Array.isArray(masuOrBoosts) && Object.prototype.hasOwnProperty.call(masuOrBoosts, 'uniqueSkillBoosts') ? masuOrBoosts.uniqueSkillBoosts : masuOrBoosts;
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.entries(raw).forEach(([key, steps]) => {
    if (typeof key !== 'string' || !key) return;
    const normalized = normalizeUniqueBoostSteps(steps);
    if (Object.keys(normalized).length) out[key] = normalized;
  });
  return out;
};
const uniqueBoostStepsOf = (masu, key) => normalizeUniqueSkillBoosts(masu)[String(key || '')] || {};
const uniqueBoostSpentOfSteps = steps => Object.entries(normalizeUniqueBoostSteps(steps)).reduce((sum, [id, n]) => sum + n * (UNIQUE_BOOST_BY_ID[id]?.stepCost || UNIQUE_BOOST_STEP_COST), 0);
const uniqueSkillBoostSpentPoints = masu => {
  const all = normalizeUniqueSkillBoosts(masu);
  const owned = new Set([OWN_UNIQUE_KEY, ...(Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : []).map(unique => inheritedUniqueLevelKey(unique)).filter(Boolean)]);
  return Object.entries(all).reduce((sum, [key, steps]) => sum + (owned.has(key) ? uniqueBoostSpentOfSteps(steps) : 0), 0);
};
const uniqueBoostValue = (def, steps) => Math.max(0, Math.floor(Number(steps) || 0)) * (def?.perStep || 0);
const formatUniqueBoostValue = (def, steps) => {
  if (!def) return '';
  const value = uniqueBoostValue(def, steps);
  const sign = def.sign === -1 ? '−' : '+';
  if (def.unit === '本' || def.unit === 'ターン') return `${sign}${Math.round(value)}${def.unit}`;
  const digits = Math.round(def.perStep * 100) % 10 === 0 ? 1 : 2;
  return `${sign}${value.toFixed(digits)}${def.unit}`;
};
const uniqueBoostSummaryText = (steps, max = 2) => {
  const normalized = normalizeUniqueBoostSteps(steps);
  const parts = UNIQUE_BOOST_DEFINITIONS.filter(def => normalized[def.id] > 0).map(def => `${def.name}${formatUniqueBoostValue(def, normalized[def.id])}`);
  if (!parts.length) return '';
  return parts.length > max ? `${parts.slice(0, max).join('・')} ほか` : parts.join('・');
};
const uniqueBoostMonIdOfKey = (masu, key) => {
  if (key === OWN_UNIQUE_KEY) {
    const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu?.baseId] : null;
    return base?.unique?.monId || masu?.baseId || null;
  }
  const found = (Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : []).find(unique => inheritedUniqueLevelKey(unique) === key);
  return found?.monId || null;
};
const uniqueBoostSkillLevelOf = (masu, key) => {
  if (key === OWN_UNIQUE_KEY) return Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(masu?.uniqueSkillLevels?.own) || 0)));
  const list = Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : [];
  const index = list.findIndex(unique => inheritedUniqueLevelKey(unique) === key);
  return index < 0 ? 0 : resolveInheritedUniqueLevel(masu, list[index], index);
};
const applyUniqueBoostPlan = (masu, key, plan) => {
  if (!masu || typeof key !== 'string' || !plan || typeof plan !== 'object') return null;
  const normalized = normalizeMasuProgression(masu);
  const monId = uniqueBoostMonIdOfKey(normalized, key);
  if (!monId || uniqueBoostSkillLevelOf(normalized, key) < MAX_UNIQUE_SKILL_LEVEL) return null;
  const all = normalizeUniqueSkillBoosts(normalized);
  const current = all[key] || {};
  const next = {
    ...current
  };
  let cost = 0;
  for (const [id, rawTarget] of Object.entries(plan)) {
    const def = UNIQUE_BOOST_BY_ID[id];
    const target = Math.floor(Number(rawTarget));
    if (!def || !Number.isFinite(target)) return null;
    const have = current[id] || 0;
    if (target === have) continue;
    if (target < have || target > uniqueBoostMaxSteps(def) || !uniqueBoostAppliesTo(def, monId)) return null;
    cost += (target - have) * def.stepCost;
    next[id] = target;
  }
  if (cost <= 0 || cost > normalized.uniqueSkillPoints) return null;
  return {
    cost,
    nextMasu: {
      ...normalized,
      uniqueSkillBoosts: {
        ...all,
        [key]: next
      },
      uniqueSkillPoints: normalized.uniqueSkillPoints - cost
    }
  };
};
const withInheritedUniqueBoosts = (masu, newKey, steps) => {
  const normalized = normalizeUniqueBoostSteps(steps);
  if (!masu || !newKey || !Object.keys(normalized).length) return masu;
  return {
    ...masu,
    uniqueSkillBoosts: {
      ...normalizeUniqueSkillBoosts(masu),
      [newKey]: normalized
    }
  };
};
const uniqueBoostKeyOfCard = card => {
  if (!card || card.type !== 'unique') return null;
  const id = typeof card.inheritedUniqueId === 'string' ? card.inheritedUniqueId.trim() : '';
  return id ? `${INHERITED_UNIQUE_LEVEL_KEY_PREFIX}${id}` : OWN_UNIQUE_KEY;
};
const UNIQUE_BOOST_EMPTY_PROFILE = Object.freeze({
  damagePct: 0,
  comboFinalPct: 0,
  comboExtra: 0,
  critRatePoints: 0,
  critDamagePct: 0,
  gutsSavePct: 0,
  effectPct: 0,
  healPct: 0,
  durationTurns: 0,
  chancePoints: 0,
  evadePoints: 0
});
const uniqueBoostIsEventBoss = enemyId => typeof EVENT_BOSS_IDS !== 'undefined' && EVENT_BOSS_IDS.includes(String(enemyId || ''));
const uniqueBoostProfile = (masu, card, ctx = {}) => {
  const key = uniqueBoostKeyOfCard(card);
  if (!masu || !key) return UNIQUE_BOOST_EMPTY_PROFILE;
  const steps = uniqueBoostStepsOf(masu, key);
  if (!Object.keys(steps).length) return UNIQUE_BOOST_EMPTY_PROFILE;
  const monId = card.monId || uniqueBoostMonIdOfKey(masu, key);
  const v = id => uniqueBoostAppliesTo(UNIQUE_BOOST_BY_ID[id], monId) ? uniqueBoostValue(UNIQUE_BOOST_BY_ID[id], steps[id]) : 0;
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const eventBoss = !!c.eventBattle || uniqueBoostIsEventBoss(c.enemyId);
  const moo = !eventBoss && ['Moo', 'AwakenedMoo'].includes(String(c.enemyId || ''));
  const ratio = Number(c.enemyHpRatio);
  let damagePct = v('power');
  if (moo) damagePct += v('mooSlayer');
  if (eventBoss) damagePct += v('eventBossSlayer');
  if (c.enemyCharging) damagePct += v('chargeBreak');
  if (c.enemyImmobile) damagePct += v('immobileSlayer');
  if (Number.isFinite(ratio) && ratio > 0 && ratio <= 0.3) damagePct += v('finisher');
  if (c.sameDistance) damagePct += v('rangeMatch');
  if (c.isHero) damagePct += v('heroPride');
  if (c.extreme) damagePct += v('extremeChallenge');
  return {
    damagePct,
    comboFinalPct: v('comboDamage'),
    comboExtra: Math.round(v('comboCount')),
    critRatePoints: v('critRate'),
    critDamagePct: v('critDamage'),
    gutsSavePct: Math.min(50, v('gutsSave')),
    effectPct: v('effectPower'),
    healPct: v('healAmount'),
    durationTurns: Math.round(v('effectDuration')),
    chancePoints: v('effectChance'),
    evadePoints: v('evade')
  };
};
const attackBoostProfile = (masu, card, slotIdx = null, ctx = {}) => {
  const soul = soulTraitAttackProfile(masu, card, slotIdx);
  const ub = uniqueBoostProfile(masu, card, ctx);
  return {
    ...soul,
    soulDamagePct: soul.damagePct,
    damagePct: soul.damagePct + ub.damagePct,
    damageMultiplier: soul.damageMultiplier * (1 + ub.damagePct / 100),
    comboFinalMultiplier: soul.comboFinalMultiplier * (1 + ub.comboFinalPct / 100),
    critRateBonus: soul.critRateBonus + ub.critRatePoints / 100,
    critDamageBonus: soul.critDamageBonus + ub.critDamagePct / 100,
    gutsCostMultiplier: soul.gutsCostMultiplier * Math.max(0, 1 - ub.gutsSavePct / 100),
    uniqueBoost: ub
  };
};
const migrateInheritedUniqueLevelIds = (masuMons, makeId = createInheritedUniqueId) => {
  let changed = false;
  const usedIds = new Set();
  const nextMasuMons = (Array.isArray(masuMons) ? masuMons : []).map(raw => {
    const inherited = Array.isArray(raw?.inheritedUniques) ? raw.inheritedUniques : [];
    const levels = raw?.uniqueSkillLevels && typeof raw.uniqueSkillLevels === 'object' ? {
      ...raw.uniqueSkillLevels
    } : {};
    let monsterChanged = false;
    const inheritedUniques = inherited.map((unique, index) => {
      if (!isValidInheritedUnique(unique)) return unique;
      let id = typeof unique.inheritedUniqueId === 'string' ? unique.inheritedUniqueId.trim() : '';
      if (!id || usedIds.has(id)) {
        do {
          id = String(makeId());
        } while (!id || usedIds.has(id));
        monsterChanged = true;
      }
      usedIds.add(id);
      const nextUnique = id === unique.inheritedUniqueId ? unique : {
        ...unique,
        inheritedUniqueId: id
      };
      const stableKey = inheritedUniqueLevelKey(nextUnique);
      if (!Object.prototype.hasOwnProperty.call(levels, stableKey)) {
        levels[stableKey] = resolveInheritedUniqueLevel({
          ...raw,
          uniqueSkillLevels: levels
        }, unique, index);
        monsterChanged = true;
      }
      return nextUnique;
    });
    if (!monsterChanged) return raw;
    changed = true;
    return {
      ...raw,
      inheritedUniques,
      uniqueSkillLevels: levels
    };
  });
  return {
    changed,
    nextMasuMons
  };
};
const appendInheritedUnique = (masu, unique, level, makeId = createInheritedUniqueId) => {
  const existingIds = new Set((Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : []).map(entry => entry?.inheritedUniqueId).filter(Boolean));
  let inheritedUniqueId;
  do {
    inheritedUniqueId = String(makeId());
  } while (!inheritedUniqueId || existingIds.has(inheritedUniqueId));
  const inheritedUnique = {
    ...unique,
    inheritedUniqueId
  };
  return {
    ...masu,
    inheritedUniques: [...(Array.isArray(masu?.inheritedUniques) ? masu.inheritedUniques : []), inheritedUnique],
    uniqueSkillLevels: {
      ...(masu?.uniqueSkillLevels && typeof masu.uniqueSkillLevels === 'object' ? masu.uniqueSkillLevels : {}),
      [inheritedUniqueLevelKey(inheritedUnique)]: Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(level) || 0)))
    }
  };
};
const resolveInheritedUniqueDefinition = unique => {
  if (!unique || typeof unique !== 'object') return unique || null;
  const monId = unique.monId;
  const latest = monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[monId]?.unique : null;
  if (!latest) return unique;
  return {
    ...latest,
    monId,
    ...(unique.lineageId != null ? {
      lineageId: unique.lineageId
    } : {}),
    ...(unique.inheritedUniqueId != null ? {
      inheritedUniqueId: unique.inheritedUniqueId
    } : {}),
    ...(unique.sourceMasuName != null ? {
      sourceMasuName: unique.sourceMasuName
    } : {}),
    evoLevel: unique.evoLevel
  };
};
const uniqueSkillAtLevel = (unique, level = 0) => {
  if (!unique) return null;
  const definition = resolveInheritedUniqueDefinition(unique);
  const lvl = Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(level) || 0)));
  const mult = definition.baseMult + lvl * 0.5;
  return {
    ...definition,
    name: definition.names?.[lvl] || definition.name,
    evoLevel: lvl,
    mult,
    guts: Math.floor(definition.baseGuts * (mult / definition.baseMult)),
    crit: 0.10 + 0.05 * lvl
  };
};
const inheritedUniqueRunLevel = (unique, runLevel) => Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(runLevel != null ? runLevel : unique?.evoLevel) || 0)));
const myaruSelfDamageRate = (card, level = card?.evoLevel || 0) => Math.max(0.1, card.selfDmg - level * card.dmgStep);
const uniqueLineageId = (unique, fallbackMonId = null) => unique?.lineageId || unique?.monId || fallbackMonId || null;
const normalizeInheritedUniqueLineages = masuMons => (Array.isArray(masuMons) ? masuMons : []).map(raw => {
  const masu = normalizeMasuProgression(raw);
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  const ownedLineages = new Set([uniqueLineageId(base?.unique, masu.baseId)].filter(Boolean));
  const kept = [];
  const keptLevels = [];
  (Array.isArray(masu.inheritedUniques) ? masu.inheritedUniques : []).forEach((unique, index) => {
    const lineageId = uniqueLineageId(unique);
    if (!lineageId || ownedLineages.has(lineageId)) return;
    const level = resolveInheritedUniqueLevel(masu, unique, index);
    const existingIndex = kept.findIndex(entry => uniqueLineageId(entry) === lineageId);
    if (existingIndex < 0) {
      kept.push({
        ...unique,
        lineageId
      });
      keptLevels.push(level);
    } else if (level > keptLevels[existingIndex]) {
      kept[existingIndex] = {
        ...unique,
        lineageId
      };
      keptLevels[existingIndex] = level;
    }
  });
  const uniqueSkillLevels = {
    ...masu.uniqueSkillLevels
  };
  kept.forEach((unique, index) => {
    const key = inheritedUniqueLevelKey(unique);
    if (key && !Object.prototype.hasOwnProperty.call(uniqueSkillLevels, key)) uniqueSkillLevels[key] = keptLevels[index];
  });
  return {
    ...masu,
    inheritedUniques: kept,
    uniqueSkillLevels
  };
});
const totalBondXpForLevel = level => {
  const target = Math.max(1, Math.min(SOUL_RANK_LEVEL_CAP, Math.floor(Number(level) || 1)));
  const cache = totalBondXpForLevel.cache || (totalBondXpForLevel.cache = new Map());
  const cached = cache.get(target);
  if (cached !== undefined) return cached;
  let total = 0;
  for (let current = 1; current < target; current++) total += xpForBondLevelAt(current);
  cache.set(target, total);
  return total;
};
const MAX_MASU_LEVEL_CAP = 400;
const BREAKTHROUGH_FIRST_POINTS = 5;
const BREAKTHROUGH_POINTS = 1;
const totalBreakthroughPoints = count => {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return n === 0 ? 0 : BREAKTHROUGH_FIRST_POINTS + BREAKTHROUGH_POINTS * (n - 1);
};
const BREAKTHROUGH_STARS_PER_TIER = 5;
const BREAKTHROUGH_STAR_TIERS = [{
  key: 'blue',
  label: '青',
  color: '#60a5fa',
  shadow: '0 1px 2px rgba(0,0,0,.85),0 0 3px #1d4ed8'
}, {
  key: 'yellow',
  label: '黄色',
  color: '#fde047',
  shadow: '0 1px 2px rgba(0,0,0,.85)'
}, {
  key: 'pink',
  label: 'ピンク',
  color: '#f472b6',
  shadow: '0 1px 2px rgba(0,0,0,.85),0 0 3px #db2777'
}, {
  key: 'purple',
  label: '紫',
  color: '#c084fc',
  shadow: '0 1px 2px rgba(0,0,0,.85),0 0 3px #7e22ce'
}, {
  key: 'red',
  label: '赤',
  color: '#ef4444',
  shadow: '0 1px 2px rgba(0,0,0,.85),0 0 3px #991b1b'
}, {
  key: 'gold',
  label: '金',
  color: '#c88716',
  background: 'linear-gradient(165deg,#fffdf0 3%,#f8e7a1 22%,#ffc83d 43%,#b66a08 70%,#fff0a8 86%,#7a3d05 100%)',
  shadow: '0 -1px 0 #fffbdc,0 1px 0 #5b2b03,0 0 5px rgba(255,174,24,.9)',
  stroke: '0.45px #6b3605'
}];
const BREAKTHROUGH_MAX_COUNT = BREAKTHROUGH_STAR_TIERS.length * BREAKTHROUGH_STARS_PER_TIER;
const BREAKTHROUGH_FINAL_LEVEL_CAP = INITIAL_MASU_LEVEL_CAP + BREAKTHROUGH_LEVEL_CAP_GAIN * BREAKTHROUGH_MAX_COUNT;
const FINAL_BREAKTHROUGH_COUNT = BREAKTHROUGH_MAX_COUNT + BREAKTHROUGH_STARS_PER_TIER;
const BREAKTHROUGH_LEVEL_CAPS = {
  30: 180,
  31: 200,
  32: 230,
  33: 270,
  34: 330,
  35: 400
};
const breakthroughLevelCap = count => {
  const n = Math.max(0, Math.min(FINAL_BREAKTHROUGH_COUNT, Math.floor(Number(count) || 0)));
  return n <= BREAKTHROUGH_MAX_COUNT ? INITIAL_MASU_LEVEL_CAP + n * BREAKTHROUGH_LEVEL_CAP_GAIN : BREAKTHROUGH_LEVEL_CAPS[n];
};
const levelUpPointMultiplier = rebirthCount => {
  const n = Math.max(0, Math.floor(Number(rebirthCount) || 0));
  return n >= 35 ? 3 : n >= 34 ? 2 : 1;
};
const ENHANCE_POINT_DOUBLE_LEVEL = 270;
const ENHANCE_POINT_TRIPLE_LEVEL = 330;
const levelEnhancePointMultiplier = reachedLevel => {
  const level = Math.max(1, Math.floor(Number(reachedLevel) || 1));
  return level > ENHANCE_POINT_TRIPLE_LEVEL ? 3 : level > ENHANCE_POINT_DOUBLE_LEVEL ? 2 : 1;
};
const levelBasedEnhancePoints = level => {
  const capped = Math.max(1, Math.min(MAX_MASU_LEVEL_CAP, Math.floor(Number(level) || 1)));
  const single = Math.max(0, Math.min(capped, ENHANCE_POINT_DOUBLE_LEVEL) - 1);
  const doubled = Math.max(0, Math.min(capped, ENHANCE_POINT_TRIPLE_LEVEL) - ENHANCE_POINT_DOUBLE_LEVEL) * 2;
  const tripled = Math.max(0, capped - ENHANCE_POINT_TRIPLE_LEVEL) * 3;
  return single + doubled + tripled;
};
const gainedEnhancePointsBetweenLevels = (beforeLevel, afterLevel) => Math.max(0, levelBasedEnhancePoints(afterLevel) - levelBasedEnhancePoints(beforeLevel));
const legacyRetroactiveLevelBasedEnhancePoints = (level, rebirthCount) => Math.max(0, Math.min(MAX_MASU_LEVEL_CAP, Math.floor(Number(level) || 0)) - 1) * levelUpPointMultiplier(rebirthCount);
const RAINBOW_STAR_IMAGE = 'images/ui/breakthrough-rainbow-star.PNG';
const breakthroughStars = count => {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n <= 0) return [];
  if (n > BREAKTHROUGH_MAX_COUNT) {
    const rainbowCount = Math.min(BREAKTHROUGH_STARS_PER_TIER, n - BREAKTHROUGH_MAX_COUNT);
    const rainbow = Array.from({
      length: rainbowCount
    }, () => ({
      key: 'rainbow',
      image: RAINBOW_STAR_IMAGE
    }));
    const gold = BREAKTHROUGH_STAR_TIERS[BREAKTHROUGH_STAR_TIERS.length - 1];
    return rainbow.concat(Array.from({
      length: BREAKTHROUGH_STARS_PER_TIER - rainbowCount
    }, () => gold));
  }
  const capped = Math.min(n, BREAKTHROUGH_MAX_COUNT);
  const tierIndex = Math.floor((capped - 1) / BREAKTHROUGH_STARS_PER_TIER);
  const filled = (capped - 1) % BREAKTHROUGH_STARS_PER_TIER + 1;
  const tier = BREAKTHROUGH_STAR_TIERS[tierIndex];
  const prev = tierIndex > 0 ? BREAKTHROUGH_STAR_TIERS[tierIndex - 1] : null;
  const stars = Array.from({
    length: filled
  }, () => tier);
  if (prev) for (let i = filled; i < BREAKTHROUGH_STARS_PER_TIER; i++) stars.push(prev);
  return stars;
};
const isFinalBreakthroughCount = count => Math.max(0, Math.floor(Number(count) || 0)) >= FINAL_BREAKTHROUGH_COUNT;
const breakthroughStarStyle = star => ({
  color: star.color,
  textShadow: star.shadow,
  backgroundImage: star.background,
  WebkitBackgroundClip: star.background ? 'text' : undefined,
  backgroundClip: star.background ? 'text' : undefined,
  WebkitTextFillColor: star.background ? 'transparent' : undefined,
  WebkitTextStroke: star.stroke
});
const BREAKTHROUGH_ITEM_ID = 'rainbow_psyche';
const HERO_PROOF_ITEM_ID = 'hero_proof';
const HERO_PROOF_ITEM = Object.freeze({
  id: HERO_PROOF_ITEM_ID,
  name: '勇者の証',
  emoji: '🏅',
  usage: 'soulRank',
  desc: '魂格進化Ⅰ〜Ⅴに使う高難度クリア報酬。神殿の「魂格進化」で消費する。'
});
const HERO_PROOF_SHARD_ITEM_ID = 'hero_proof_shard';
const HERO_PROOF_SHARD_PER_PROOF = 20;
const HERO_PROOF_SHARD_ITEM = Object.freeze({
  id: HERO_PROOF_SHARD_ITEM_ID,
  name: '勇者の証片',
  emoji: '🎖️',
  usage: 'heroProofShard',
  desc: `モンヒロビートの週間ランキングと、クイックモードGODのクリアでもらえるかけら。マーケットで${HERO_PROOF_SHARD_PER_PROOF}個ごとに「勇者の証」1個と交換できる。`
});
const SOUL_CRYSTAL_ITEM_ID = 'soul_crystal';
const SOUL_CRYSTAL_ITEM = Object.freeze({
  id: SOUL_CRYSTAL_ITEM_ID,
  name: '魂格の結晶',
  emoji: '🔮',
  usage: 'soulCrystal',
  desc: 'マスモンの魂格特性で使うと、そのマスモンの魂格Pが1個につき+1される。ハロウィンのレイドボス「ジャック」の報酬。'
});
const buildSoulCrystalUse = (masu, ownedItems, quantity = 1) => {
  const before = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  if (!masu || typeof masu !== 'object') return {
    ok: false,
    reason: 'noMasu',
    quantity: 0,
    ownedItems: before
  };
  const have = ownedItemCount(before, SOUL_CRYSTAL_ITEM_ID);
  const count = Math.min(have, Math.max(1, Math.floor(Number(quantity) || 1)));
  if (count <= 0) return {
    ok: false,
    reason: 'noItem',
    quantity: 0,
    ownedItems: before
  };
  const bonusBefore = normalizeSoulBonusPoints(masu.soulBonusPoints);
  return {
    ok: true,
    quantity: count,
    bonusBefore,
    bonusAfter: bonusBefore + count,
    nextMasu: {
      ...masu,
      soulBonusPoints: bonusBefore + count
    },
    ownedItems: {
      ...before,
      [SOUL_CRYSTAL_ITEM_ID]: have - count
    }
  };
};
const buildSoulTraitRespec = (masu, ownedItems) => {
  const before = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  if (!masu || typeof masu !== 'object') return {
    ok: false,
    reason: 'noMasu'
  };
  const normalized = normalizeMasuProgression(masu);
  const refundedPoints = soulTraitSpentPoints(normalized);
  const refundedCrystals = normalizeSoulBonusPoints(masu.soulBonusPoints);
  if (refundedPoints <= 0 && refundedCrystals <= 0) return {
    ok: false,
    reason: 'nothing'
  };
  const scrollHave = ownedItemCount(before, SOUL_RANK_RESPEC_ITEM_ID);
  if (scrollHave <= 0) return {
    ok: false,
    reason: 'noScroll'
  };
  const {
    soulBonusPoints: _dropBonus,
    ...rest
  } = normalized;
  const nextItems = {
    ...before,
    [SOUL_RANK_RESPEC_ITEM_ID]: scrollHave - 1
  };
  if (refundedCrystals > 0) nextItems[SOUL_CRYSTAL_ITEM_ID] = ownedItemCount(before, SOUL_CRYSTAL_ITEM_ID) + refundedCrystals;
  return {
    ok: true,
    refundedPoints,
    refundedCrystals,
    nextMasu: {
      ...rest,
      soulTraitLevels: {}
    },
    ownedItems: nextItems
  };
};
const HERO_PROOF_CLEAR_REWARDS = Object.freeze({
  extreme: Object.freeze({
    GOD: 1,
    RAGNAROK: 2,
    HELHEIM: 3,
    ETERNAL: 4,
    INFERNO: 5,
    EREBUS: 5,
    ACHERON: 5,
    COCYTUS: 6
  }),
  speciesChallenge: Object.freeze({
    GOD: 1,
    RAGNAROK: 2,
    HELHEIM: 3,
    ETERNAL: 4,
    INFERNO: 5,
    EREBUS: 5,
    ACHERON: 5,
    COCYTUS: 6
  }),
  pro: Object.freeze({
    Master: 1,
    GrandMaster: 2,
    Hell: 3,
    Legend: 4
  })
});
const heroProofClearReward = ({
  runMode,
  difficulty,
  extremeDifficulty = null,
  speciesDifficulty = null,
  speciesSave = true,
  debug = false
} = {}) => {
  if (debug || runMode === BATTLE_MODE_QUICK) return 0;
  if (isSpeciesChallengeMode(runMode)) {
    return speciesSave ? HERO_PROOF_CLEAR_REWARDS.speciesChallenge[speciesDifficulty] || 0 : 0;
  }
  if (isProMode(runMode)) return HERO_PROOF_CLEAR_REWARDS.pro[difficulty] || 0;
  if (extremeDifficulty) return HERO_PROOF_CLEAR_REWARDS.extreme[extremeDifficulty] || 0;
  return 0;
};
const HERO_PROOF_SHARD_CLEAR_REWARDS = Object.freeze({
  quick: Object.freeze({
    GOD: 1
  })
});
const heroProofShardClearReward = ({
  runMode,
  difficulty,
  debug = false
} = {}) => debug || !isQuickMode(runMode) ? 0 : HERO_PROOF_SHARD_CLEAR_REWARDS.quick[difficulty] || 0;
const TRANSCEND_RESET_ITEM_ID = 'transcend_reset_scroll';
const BREAKTHROUGH_ITEM_BASE = 5;
const BREAKTHROUGH_ITEM_STEP = 1;
const breakthroughItemCost = nextCount => {
  const n = Math.max(1, Math.floor(Number(nextCount) || 1));
  return BREAKTHROUGH_ITEM_BASE + (n - 1) * BREAKTHROUGH_ITEM_STEP;
};
const buildFusionBreakthroughPlan = ({
  masu,
  fusionXp = 0,
  gold = 0,
  psycheOwned = 0
}) => {
  const normalized = normalizeMasuProgression(masu);
  const beforeXp = cappedBondXp(normalized);
  const gain = Math.max(0, Math.floor(Number(fusionXp) || 0));
  const uncappedXp = beforeXp + gain;
  const plannedLevel = bondLevelInfo(uncappedXp).level;
  let levelCap = normalized.levelCap;
  let rebirthCount = normalized.rebirthCount;
  let psycheCost = 0;
  let diamondCost = 0;
  const diamondCosts = [];
  let gainedPoints = 0;
  while (plannedLevel > levelCap && levelCap < MAX_MASU_LEVEL_CAP) {
    rebirthCount += 1;
    psycheCost += breakthroughItemCost(rebirthCount);
    const nextDiamondCost = masuRebirthCost(levelCap);
    diamondCost += nextDiamondCost;
    diamondCosts.push(nextDiamondCost);
    gainedPoints += rebirthCount === 1 ? BREAKTHROUGH_FIRST_POINTS : BREAKTHROUGH_POINTS;
    levelCap = breakthroughLevelCap(rebirthCount);
  }
  const count = rebirthCount - normalized.rebirthCount;
  const psycheHave = ownedItemCount({
    [BREAKTHROUGH_ITEM_ID]: psycheOwned
  }, BREAKTHROUGH_ITEM_ID);
  const goldHave = donationDiamondValue(gold);
  return {
    count,
    plannedLevel,
    levelCap,
    rebirthCount,
    psycheCost,
    diamondCost,
    diamondCosts,
    gainedPoints,
    psycheHave,
    goldHave,
    psycheShortage: Math.max(0, psycheCost - psycheHave),
    diamondShortage: Math.max(0, diamondCost - goldHave),
    canReceiveAll: plannedLevel <= levelCap,
    canAfford: plannedLevel <= levelCap && psycheHave >= psycheCost && goldHave >= diamondCost,
    nextPsyche: psycheHave - psycheCost,
    nextGold: goldHave - diamondCost,
    nextMasu: {
      ...normalized,
      levelCap,
      rebirthCount,
      distAptPoints: Math.max(0, Math.floor(Number(normalized.distAptPoints) || 0)) + gainedPoints,
      uniqueSkillPoints: Math.max(0, Math.floor(Number(normalized.uniqueSkillPoints) || 0)) + count
    }
  };
};
const ownedItemCount = (ownedItems, itemId) => Math.max(0, Math.floor(Number(ownedItems?.[itemId]) || 0));
const SPECIES_TRANSCEND_FRUIT_ITEM_ID_PREFIX = 'transcend_fruit_species_';
const RAINBOW_TRANSCEND_FRUIT_ITEM_ID = 'transcend_fruit_rainbow';
const speciesChallengeLineages = () => dexMainLineages();
let _speciesTranscendFruitItems = null;
const speciesTranscendFruitItems = () => {
  if (!_speciesTranscendFruitItems) {
    _speciesTranscendFruitItems = Object.freeze(Object.fromEntries(speciesChallengeLineages().map(lineage => [lineage.id, Object.freeze({
      id: `${SPECIES_TRANSCEND_FRUIT_ITEM_ID_PREFIX}${lineage.id}`,
      name: `超越の実（${lineage.name}種）`,
      lineageId: lineage.id,
      emoji: '🍇',
      usage: 'transcendFruit',
      desc: `${lineage.name}種のマスモンに使える。1個で超越ポイント+1。マスモン詳細の「超越強化」から使う。`
    })])));
  }
  return _speciesTranscendFruitItems;
};
const LEGACY_SPECIES_TRANSCEND_FRUIT_ITEMS = Object.freeze(Object.fromEntries(Object.keys(typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS : {}).map(baseId => [baseId, Object.freeze({
  id: `${SPECIES_TRANSCEND_FRUIT_ITEM_ID_PREFIX}${baseId}`,
  baseId
})])));
const legacySpeciesTranscendFruitItemId = baseId => typeof baseId === 'string' && Object.hasOwn(LEGACY_SPECIES_TRANSCEND_FRUIT_ITEMS, baseId) ? LEGACY_SPECIES_TRANSCEND_FRUIT_ITEMS[baseId].id : null;
const legacySpeciesTranscendFruitsForLineage = baseId => {
  const lineageId = typeof baseId === 'string' ? monsterLineageOf(baseId).main.id : null;
  if (!lineageId) return [];
  return Object.values(LEGACY_SPECIES_TRANSCEND_FRUIT_ITEMS).filter(item => monsterLineageOf(item.baseId).main.id === lineageId);
};
const legacySpeciesTranscendFruitIdsForLineage = baseId => legacySpeciesTranscendFruitsForLineage(baseId).map(item => item.id);
const RAINBOW_TRANSCEND_FRUIT_ITEM = Object.freeze({
  id: RAINBOW_TRANSCEND_FRUIT_ITEM_ID,
  name: '虹の超越の実',
  lineageId: null
});
BREEDER_MARKET_ITEMS.push({
  id: RAINBOW_TRANSCEND_FRUIT_ITEM_ID,
  name: RAINBOW_TRANSCEND_FRUIT_ITEM.name,
  type: 'item',
  emoji: '🌈',
  cost: 1000,
  currency: 'psyche',
  usage: 'transcendFruit',
  desc: 'どの種族のマスモンにも使える。1個で超越ポイント+1'
});
let _transcendFruitItemIds = null;
const transcendFruitItemIds = () => {
  if (!_transcendFruitItemIds) {
    _transcendFruitItemIds = new Set([RAINBOW_TRANSCEND_FRUIT_ITEM_ID, ...Object.values(speciesTranscendFruitItems()).map(item => item.id), ...Object.values(LEGACY_SPECIES_TRANSCEND_FRUIT_ITEMS).map(item => item.id)]);
  }
  return _transcendFruitItemIds;
};
const speciesTranscendFruitItemId = speciesId => {
  const items = speciesTranscendFruitItems();
  return typeof speciesId === 'string' && Object.hasOwn(items, speciesId) ? items[speciesId].id : null;
};
const masuSpeciesTranscendFruitItemId = baseId => speciesTranscendFruitItemId(typeof baseId === 'string' ? monsterLineageOf(baseId).main.id : null);
const transcendFruitOwnedCount = (ownedItems, itemId) => transcendFruitItemIds().has(itemId) ? ownedItemCount(ownedItems, itemId) : 0;
const changeTranscendFruitOwnedCount = (ownedItems, itemId, amount) => {
  const current = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const n = Number(amount);
  if (!transcendFruitItemIds().has(itemId) || !Number.isFinite(n) || !Number.isInteger(n) || n <= 0) return {
    ok: false,
    ownedItems: current
  };
  return {
    ok: true,
    ownedItems: {
      ...current,
      [itemId]: transcendFruitOwnedCount(current, itemId) + n
    }
  };
};
const consumeTranscendFruit = (ownedItems, itemId, amount) => {
  const current = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const n = Number(amount);
  const have = transcendFruitOwnedCount(current, itemId);
  if (!transcendFruitItemIds().has(itemId) || !Number.isFinite(n) || !Number.isInteger(n) || n <= 0 || have < n) return {
    ok: false,
    ownedItems: current
  };
  return {
    ok: true,
    ownedItems: {
      ...current,
      [itemId]: have - n
    }
  };
};
const useTranscendFruitOnMasu = (masu, ownedItems, itemId, amount) => {
  const currentItems = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const n = Number(amount);
  const speciesItemId = masuSpeciesTranscendFruitItemId(masu?.baseId);
  const legacyItemIds = legacySpeciesTranscendFruitIdsForLineage(masu?.baseId);
  const itemMatches = itemId === RAINBOW_TRANSCEND_FRUIT_ITEM_ID || speciesItemId !== null && itemId === speciesItemId || legacyItemIds.includes(itemId);
  if (!masu || typeof masu !== 'object' || Array.isArray(masu) || !itemMatches || !Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    return {
      ok: false,
      nextMasu: masu,
      nextOwnedItems: currentItems
    };
  }
  const consumed = consumeTranscendFruit(currentItems, itemId, n);
  if (!consumed.ok) return {
    ok: false,
    nextMasu: masu,
    nextOwnedItems: currentItems
  };
  return {
    ok: true,
    nextMasu: {
      ...masu,
      transcendPoints: Math.max(0, Math.floor(Number(masu.transcendPoints) || 0)) + n
    },
    nextOwnedItems: consumed.ownedItems
  };
};
const saveStoredValuesOrRollback = async (entries, getValue, setValue) => {
  const same = (actual, expected) => JSON.stringify(actual) === JSON.stringify(expected);
  const list = Array.isArray(entries) ? entries : [];
  try {
    await Promise.all(list.map(({
      key,
      next
    }) => setValue(key, next, false)));
    const saved = await Promise.all(list.map(({
      key
    }) => getValue(key, null, false)));
    if (list.every(({
      next
    }, i) => same(saved[i], next))) return true;
  } catch {}
  await Promise.allSettled(list.map(({
    key,
    before
  }) => setValue(key, before, false)));
  return false;
};
const saveTranscendFruitPair = (beforeMasuMons, beforeOwnedItems, nextMasuMons, nextOwnedItems, getValue, setValue) => saveStoredValuesOrRollback([{
  key: 'mh_masu_mons',
  before: beforeMasuMons,
  next: nextMasuMons
}, {
  key: 'mh_owned_items',
  before: beforeOwnedItems,
  next: nextOwnedItems
}], getValue, setValue);
const buildMarketItemPurchase = ({
  item,
  gold = 0,
  breederPoints = 0,
  ownedItems = {},
  quantity = 1
} = {}) => {
  const purchaseQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  const unitCost = Math.max(0, Math.floor(Number(item?.cost) || 0));
  const cost = unitCost * purchaseQuantity;
  const currency = item?.currency === 'psyche' ? 'psyche' : item?.type === 'disc' || item?.type === 'assist' || item?.type === 'item' || item?.type === 'costume' ? 'diamond' : 'breederPoint';
  const balances = {
    diamond: Math.max(0, Math.floor(Number(gold) || 0)),
    breederPoint: Math.max(0, Math.floor(Number(breederPoints) || 0)),
    psyche: ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID)
  };
  if (!item || item.available === false || balances[currency] < cost) return {
    ok: false,
    currency,
    cost,
    gold: balances.diamond,
    breederPoints: balances.breederPoint,
    ownedItems
  };
  const nextItems = item.type === 'item' ? {
    ...ownedItems,
    [item.id]: ownedItemCount(ownedItems, item.id) + purchaseQuantity
  } : ownedItems;
  if (currency === 'psyche') nextItems[BREAKTHROUGH_ITEM_ID] = balances.psyche - cost;
  return {
    ok: true,
    currency,
    cost,
    quantity: purchaseQuantity,
    gold: currency === 'diamond' ? balances.diamond - cost : balances.diamond,
    breederPoints: currency === 'breederPoint' ? balances.breederPoint - cost : balances.breederPoint,
    ownedItems: nextItems
  };
};
const saveMarketBalances = (beforeGold, beforeItems, nextGold, nextItems, getValue, setValue) => saveStoredValuesOrRollback([{
  key: 'mh_gold',
  before: beforeGold,
  next: nextGold
}, {
  key: 'mh_owned_items',
  before: beforeItems,
  next: nextItems
}], getValue, setValue);
const REINCARNATE_MIN_LEVEL = 100;
const REINCARNATE_LEVEL_DROP = 99;
const REINCARNATE_POINTS = 10;
const totalReincarnatePoints = count => Math.max(0, Math.floor(Number(count) || 0)) * REINCARNATE_POINTS;
const ownReincarnateBonusPoints = masu => Number.isFinite(Number(masu?.reincarnateBonusPoints)) ? Math.max(0, Math.floor(Number(masu.reincarnateBonusPoints))) : totalReincarnatePoints(masu?.reincarnateCount);
const inheritedReincarnateBonusPointsOf = masu => Math.max(0, Math.floor(Number(masu?.inheritedReincarnateBonusPoints) || 0));
const inheritedReincarnateCountOf = masu => Math.max(0, Math.floor(Number(masu?.inheritedReincarnateCount) || 0));
const transferableReincarnateBonus = masu => ({
  points: ownReincarnateBonusPoints(masu) + inheritedReincarnateBonusPointsOf(masu),
  count: Math.max(0, Math.floor(Number(masu?.reincarnateCount) || 0)) + inheritedReincarnateCountOf(masu)
});
const withNormalizedSoulBonus = (obj, source) => {
  const {
    soulBonusPoints: _drop,
    ...rest
  } = obj;
  return {
    ...rest,
    ...soulBonusPointsPatch(source)
  };
};
const normalizeMasuProgression = masu => withNormalizedSoulBonus({
  ...masu,
  autoRepeatBreakthroughMode: normalizeAutoRepeatBreakthroughMode(masu?.autoRepeatBreakthroughMode, masu?.autoRepeatBreakthroughLevel),
  autoRepeatBreakthroughLevel: normalizeAutoRepeatBreakthroughLevel(masu?.autoRepeatBreakthroughLevel),
  autoEnhance: normalizeMasuAutoEnhance(masu?.autoEnhance),
  rebirthCount: Math.max(0, Math.floor(Number(masu?.rebirthCount) || 0)),
  reincarnateCount: Math.max(0, Math.floor(Number(masu?.reincarnateCount) || 0)),
  reincarnateBonusPoints: ownReincarnateBonusPoints(masu),
  inheritedReincarnateBonusPoints: inheritedReincarnateBonusPointsOf(masu),
  inheritedReincarnateCount: inheritedReincarnateCountOf(masu),
  levelCap: Math.min(masuLevelCapLimit(masu), Math.max(INITIAL_MASU_LEVEL_CAP, Math.floor(Number(masu?.levelCap) || INITIAL_MASU_LEVEL_CAP))),
  soulRankStage: normalizeSoulRankStage(masu?.soulRankStage),
  soulPointMaxReachedLevel: normalizeSoulPointMaxReachedLevel(masu?.soulPointMaxReachedLevel),
  soulTraitLevels: normalizeSoulTraitLevels(masu?.soulTraitLevels),
  transcended: isTranscended(masu),
  transcendPoints: Math.max(0, Math.floor(Number(masu?.transcendPoints) || 0)),
  transcendStatPoints: normalizeTranscendStatPoints(masu?.transcendStatPoints),
  transcendAptBoosts: normalizeTranscendAptBoosts(masu?.transcendAptBoosts),
  uniqueSkillLevels: masu?.uniqueSkillLevels && typeof masu.uniqueSkillLevels === 'object' ? {
    ...masu.uniqueSkillLevels
  } : {},
  uniqueSkillPoints: Math.max(0, Math.floor(Number(masu?.uniqueSkillPoints) || 0))
}, masu);
const buildAutoRepeatBreakthroughSettingUpdate = (masu, mode, level = 0) => {
  const normalizedMode = mode === 'follow' ? 'follow' : mode === 'fixed' ? 'fixed' : 'off';
  const normalizedLevel = normalizedMode === 'fixed' ? normalizeAutoRepeatBreakthroughLevel(level) : 0;
  return {
    ...masu,
    autoRepeatBreakthroughMode: normalizedMode === 'fixed' && normalizedLevel <= 0 ? 'off' : normalizedMode,
    autoRepeatBreakthroughLevel: normalizedLevel
  };
};
const buildAutoRepeatBreakthroughUpdate = (masu, level) => {
  const normalizedLevel = normalizeAutoRepeatBreakthroughLevel(level);
  return buildAutoRepeatBreakthroughSettingUpdate(masu, normalizedLevel > 0 ? 'fixed' : 'off', normalizedLevel);
};
const applyUniqueSkillPointPlan = (masu, plan, allowedSkillKeys) => {
  const normalized = normalizeMasuProgression(masu);
  if (!plan || typeof plan !== 'object' || !Array.isArray(allowedSkillKeys)) return null;
  const allowed = new Set(allowedSkillKeys.map(String));
  const allocations = {};
  let total = 0;
  for (const [rawKey, rawAmount] of Object.entries(plan)) {
    const key = String(rawKey);
    const amount = Math.max(0, Math.floor(Number(rawAmount) || 0));
    if (!allowed.has(key) || amount <= 0) continue;
    const current = Math.max(0, Math.floor(Number(normalized.uniqueSkillLevels[key]) || 0));
    if (current + amount > MAX_UNIQUE_SKILL_LEVEL) return null;
    allocations[key] = amount;
    total += amount;
  }
  if (total <= 0 || total > normalized.uniqueSkillPoints) return null;
  const uniqueSkillLevels = {
    ...normalized.uniqueSkillLevels
  };
  Object.entries(allocations).forEach(([key, amount]) => {
    uniqueSkillLevels[key] = Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.max(0, Math.floor(Number(uniqueSkillLevels[key]) || 0)) + amount);
  });
  return {
    ...normalized,
    uniqueSkillLevels,
    uniqueSkillPoints: normalized.uniqueSkillPoints - total
  };
};
const buildUniqueSkillPointReset = masu => {
  const normalized = normalizeMasuProgression(masu);
  const refundedPoints = Object.entries(normalized.uniqueSkillLevels).reduce((sum, [key, level]) => {
    const legacyMatch = /^inh:(\d+)$/.exec(key);
    const stableShadowExists = legacyMatch && inheritedUniqueLevelKey(normalized.inheritedUniques?.[Number(legacyMatch[1])]) && Object.prototype.hasOwnProperty.call(normalized.uniqueSkillLevels, inheritedUniqueLevelKey(normalized.inheritedUniques[Number(legacyMatch[1])]));
    return sum + (stableShadowExists ? 0 : Math.max(0, Math.floor(Number(level) || 0)));
  }, 0);
  const boosts = normalizeUniqueSkillBoosts(normalized);
  const refundedBoostPoints = Object.values(boosts).reduce((sum, steps) => sum + uniqueBoostSpentOfSteps(steps), 0);
  const levelPoints = refundedPoints;
  const total = levelPoints + refundedBoostPoints;
  if (total <= 0) return null;
  const nextMasu = {
    ...normalized,
    uniqueSkillLevels: Object.fromEntries(Object.keys(normalized.uniqueSkillLevels).map(key => [key, 0])),
    uniqueSkillPoints: normalized.uniqueSkillPoints + total
  };
  if (Object.prototype.hasOwnProperty.call(normalized, 'uniqueSkillBoosts')) nextMasu.uniqueSkillBoosts = {};
  return {
    refundedPoints: total,
    refundedLevelPoints: levelPoints,
    refundedBoostPoints,
    nextMasu
  };
};
const resetMasuForRebirth = (masu, {
  rebirthCount,
  reincarnateCount,
  reincarnateBonusPoints,
  levelCap,
  uniqueSkillLevels,
  uniqueSkillPoints,
  toLevel,
  distAptPoints
} = {}) => {
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu?.baseId] : null;
  const reset = {
    id: masu?.id,
    baseId: masu?.baseId,
    name: masu?.name,
    bondXp: totalBondXpForLevel(Math.max(1, Math.floor(Number(toLevel) || 1))),
    distAptPoints: Math.max(0, Math.floor(Number(distAptPoints ?? 5) || 0)),
    distApt: [...(base?.distAptitude || ['C', 'C', 'C', 'C'])],
    statPoints: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    },
    createdAt: masu?.createdAt,
    rebirthCount: Math.max(0, Math.floor(Number(rebirthCount ?? masu?.rebirthCount) || 0)),
    reincarnateCount: Math.max(0, Math.floor(Number(reincarnateCount ?? masu?.reincarnateCount) || 0)),
    reincarnateBonusPoints: Math.max(0, Math.floor(Number(reincarnateBonusPoints ?? ownReincarnateBonusPoints(masu)) || 0)),
    inheritedReincarnateBonusPoints: inheritedReincarnateBonusPointsOf(masu),
    inheritedReincarnateCount: inheritedReincarnateCountOf(masu),
    levelCap: Math.min(masuLevelCapLimit(masu), Math.max(INITIAL_MASU_LEVEL_CAP, Math.floor(Number(levelCap ?? masu?.levelCap) || INITIAL_MASU_LEVEL_CAP))),
    autoEnhance: normalizeMasuAutoEnhance(masu?.autoEnhance),
    autoRepeatBreakthroughMode: normalizeAutoRepeatBreakthroughMode(masu?.autoRepeatBreakthroughMode, masu?.autoRepeatBreakthroughLevel),
    autoRepeatBreakthroughLevel: normalizeAutoRepeatBreakthroughLevel(masu?.autoRepeatBreakthroughLevel),
    soulRankStage: normalizeSoulRankStage(masu?.soulRankStage),
    soulPointMaxReachedLevel: normalizeSoulPointMaxReachedLevel(masu?.soulPointMaxReachedLevel),
    soulTraitLevels: normalizeSoulTraitLevels(masu?.soulTraitLevels),
    ...soulBonusPointsPatch(masu),
    transcended: isTranscended(masu),
    transcendPoints: Math.max(0, Math.floor(Number(masu?.transcendPoints) || 0)),
    transcendStatPoints: normalizeTranscendStatPoints(masu?.transcendStatPoints),
    transcendAptBoosts: normalizeTranscendAptBoosts(masu?.transcendAptBoosts),
    uniqueSkillLevels: {
      ...(uniqueSkillLevels ?? masu?.uniqueSkillLevels ?? {})
    },
    uniqueSkillPoints: Math.max(0, Math.floor(Number(uniqueSkillPoints ?? masu?.uniqueSkillPoints) || 0))
  };
  if (Array.isArray(masu?.colors)) reset.colors = [...masu.colors];else if (masu?.color != null) reset.color = masu.color;
  if (Array.isArray(masu?.inheritedUniques)) reset.inheritedUniques = masu.inheritedUniques.map(unique => ({
    ...unique
  }));
  if (Array.isArray(masu?.fusionHistory)) reset.fusionHistory = masu.fusionHistory.map(entry => ({
    ...entry
  }));
  if (Array.isArray(masu?.uniqueOrder)) reset.uniqueOrder = masu.uniqueOrder.filter(key => typeof key === 'string');
  if (typeof masu?.initialUniqueKey === 'string' && masu.initialUniqueKey) reset.initialUniqueKey = masu.initialUniqueKey;
  {
    const boosts = normalizeUniqueSkillBoosts(masu);
    if (Object.keys(boosts).length) reset.uniqueSkillBoosts = boosts;
  }
  if (masu?.individualStats && typeof masu.individualStats === 'object') reset.individualStats = {
    ...masu.individualStats
  };
  if (masu?.individualStatOffsets && typeof masu.individualStatOffsets === 'object') reset.individualStatOffsets = {
    ...masu.individualStatOffsets
  };
  if (Array.isArray(masu?.distAptBoosts)) reset.distAptBoosts = [0, 0, 0, 0];
  return reset;
};
const migrateRebornMasuToFullReset = masuMons => (Array.isArray(masuMons) ? masuMons : []).map(raw => {
  const masu = normalizeMasuProgression(raw);
  return masu.rebirthCount > 0 ? resetMasuForRebirth(masu) : masu;
});
const cappedBondXp = (masu, gain = 0, maxLevel = null) => {
  const normalized = normalizeMasuProgression(masu);
  const currentXp = donationDiamondValue(normalized.bondXp);
  const requestedMaxLevel = maxLevel != null && Number.isFinite(Number(maxLevel)) ? Math.max(1, Math.floor(Number(maxLevel))) : normalized.levelCap;
  const effectiveLevelCap = Math.min(normalized.levelCap, requestedMaxLevel);
  const cappedXp = Math.min(totalBondXpForLevel(effectiveLevelCap), currentXp + Math.max(0, Math.floor(Number(gain) || 0)));
  return maxLevel == null ? cappedXp : Math.max(currentXp, cappedXp);
};
const transcendPointGainForReachedLevel = reachedLevel => {
  const level = Math.max(1, Math.floor(Number(reachedLevel) || 1));
  if (level <= MAX_MASU_LEVEL_CAP) return 0;
  if (level <= 500) return 1;
  if (level <= 600) return 2;
  if (level <= 700) return 3;
  if (level <= 800) return 4;
  if (level <= 900) return 5;
  return level <= SOUL_RANK_LEVEL_CAP ? 6 : 0;
};
const gainedTranscendPointsBetweenLevels = (fromLevel, toLevel) => {
  const from = Math.max(1, Math.floor(Number(fromLevel) || 1));
  const to = Math.max(from, Math.min(SOUL_RANK_LEVEL_CAP, Math.floor(Number(toLevel) || from)));
  let total = 0;
  for (let reached = from + 1; reached <= to; reached++) total += transcendPointGainForReachedLevel(reached);
  return total;
};
const applyBondXpGain = (masu, gain = 0, maxLevel = null) => {
  const normalized = normalizeMasuProgression(masu);
  const before = masuBondLevelInfo(normalized);
  const bondXp = cappedBondXp(normalized, gain, maxLevel);
  const after = bondLevelInfo(bondXp);
  const gainedLevels = Math.max(0, after.level - before.level);
  const cap = MAX_MASU_LEVEL_CAP;
  const normalLevels = Math.max(0, Math.min(cap, after.level) - Math.min(cap, before.level));
  const gainedTranscendPoints = gainedTranscendPointsBetweenLevels(before.level, after.level);
  const gainedPoints = gainedEnhancePointsBetweenLevels(before.level, Math.min(cap, after.level));
  const previousSoulMax = normalizeSoulPointMaxReachedLevel(normalized.soulPointMaxReachedLevel);
  const nextSoulMax = Math.max(previousSoulMax, Math.min(SOUL_RANK_LEVEL_CAP, after.level));
  const gainedSoulPoints = Math.max(0, nextSoulMax - previousSoulMax);
  const sameBandMultiplier = normalLevels > 0 ? gainedPoints / normalLevels : 1;
  const pointMultiplier = Number.isInteger(sameBandMultiplier) ? sameBandMultiplier : 1;
  return {
    masu: {
      ...normalized,
      bondXp,
      soulPointMaxReachedLevel: nextSoulMax,
      distAptPoints: (normalized.distAptPoints || 0) + gainedPoints,
      ...(gainedTranscendPoints > 0 ? {
        transcendPoints: Math.max(0, Math.floor(Number(normalized.transcendPoints) || 0)) + gainedTranscendPoints
      } : {})
    },
    before,
    after,
    gainedLevels,
    gainedPoints,
    gainedTranscendPoints,
    gainedSoulPoints,
    pointMultiplier,
    xpGain: Math.max(0, bondXp - donationDiamondValue(normalized.bondXp))
  };
};
const buildRunBondAwards = ({
  gain,
  heroMasuId,
  participantMasuIds,
  monsterRosterIds,
  masuMons
}) => {
  const fullGain = Math.max(0, Math.floor(Number(gain) || 0));
  if (fullGain <= 0) return [];
  const ownedBondIds = new Set((Array.isArray(masuMons) ? masuMons : []).filter(masu => masu && masu.id != null && Object.prototype.hasOwnProperty.call(masu, 'bondXp')).map(masu => String(masu.id)));
  const heroId = heroMasuId != null && ownedBondIds.has(String(heroMasuId)) ? String(heroMasuId) : null;
  const participantIds = new Set((Array.isArray(participantMasuIds) ? participantMasuIds : []).filter(id => id != null && ownedBondIds.has(String(id)) && String(id) !== heroId).map(String));
  const rosterIds = new Set((Array.isArray(monsterRosterIds) ? monsterRosterIds : []).filter(entry => typeof entry === 'string' && entry.startsWith('masu:')).map(entry => entry.slice(5)).filter(id => ownedBondIds.has(String(id))));
  const awards = [];
  if (heroId) awards.push({
    masuId: heroId,
    gain: fullGain,
    rate: 1,
    showInResult: true
  });
  participantIds.forEach(masuId => awards.push({
    masuId,
    gain: Math.max(1, Math.floor(fullGain / 2)),
    rate: 0.5,
    showInResult: true
  }));
  rosterIds.forEach(masuId => {
    if (masuId === heroId || participantIds.has(masuId)) return;
    awards.push({
      masuId,
      gain: Math.max(1, Math.floor(fullGain / 4)),
      rate: 0.25,
      showInResult: false
    });
  });
  return awards;
};
const masuBondLevelInfo = masu => bondLevelInfo(cappedBondXp(masu));
const _withMasuColorsBefore = (masu, colors) => {
  const before = masu && Array.isArray(masu.colorsBefore) ? masu.colorsBefore : null;
  if (!before || !before.some(c => typeof c === 'string' && c) || typeof withMonsterBeforeColors !== 'function') return colors;
  return withMonsterBeforeColors(colors, before);
};
const getMasuColors = masu => {
  const colors = masu && masu.colors || (masu && masu.color ? [masu.color] : []);
  return typeof _withMasuColorsBefore === 'function' ? _withMasuColorsBefore(masu, colors) : colors;
};
const resolveMasuIndividualStats = (masu, base) => {
  const transcend = normalizeTranscendStatPoints(masu?.transcendStatPoints);
  const offsets = masu?.individualStatOffsets;
  if (offsets && typeof offsets === 'object' && !Array.isArray(offsets)) {
    const offset = key => Number.isFinite(Number(offsets[key])) ? Number(offsets[key]) : 0;
    return {
      hp: base.baseHp + offset('hp') + transcend.hp,
      atk: base.baseAtk + offset('atk') + transcend.atk,
      def: base.baseDef + offset('def') + transcend.def,
      guts: base.baseGuts + offset('guts') + transcend.guts
    };
  }
  return {
    hp: (masu?.individualStats?.hp ?? base.baseHp) + transcend.hp,
    atk: (masu?.individualStats?.atk ?? base.baseAtk) + transcend.atk,
    def: (masu?.individualStats?.def ?? base.baseDef) + transcend.def,
    guts: (masu?.individualStats?.guts ?? base.baseGuts) + transcend.guts
  };
};
const DIST_APTITUDE_GRADES = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'];
const raiseAptitudeGrade = (grade, steps) => {
  const current = Math.max(0, DIST_APTITUDE_GRADES.indexOf(grade));
  const up = Math.max(0, Math.floor(Number(steps) || 0));
  return DIST_APTITUDE_GRADES[Math.min(DIST_APTITUDE_GRADES.length - 1, current + up)];
};
const masuTranscendBaseAptitude = (masu, base) => {
  const baseApt = Array.isArray(base?.distAptitude) ? base.distAptitude.slice(0, 4) : ['C', 'C', 'C', 'C'];
  const boosts = normalizeTranscendAptBoosts(masu?.transcendAptBoosts);
  return baseApt.map((grade, index) => raiseAptitudeGrade(grade, boosts[index]));
};
const resolveMasuDistAptitude = (masu, base) => {
  const transcendBase = masuTranscendBaseAptitude(masu, base);
  if (Array.isArray(masu?.distAptBoosts)) return transcendBase.map((grade, index) => raiseAptitudeGrade(grade, masu.distAptBoosts[index]));
  const boosts = normalizeTranscendAptBoosts(masu?.transcendAptBoosts);
  return Array.isArray(masu?.distApt) ? masu.distApt.slice(0, 4).map((grade, index) => raiseAptitudeGrade(grade, boosts[index])) : transcendBase;
};
const mergeMasuIntoMon = masu => {
  const base = ALL_PLAYER_MONSTERS[masu?.baseId];
  if (!base) return null;
  const sp = masu.statPoints || {};
  const tsp = normalizeTranscendStatPoints(masu?.transcendStatPoints);
  const individual = resolveMasuIndividualStats(masu, base);
  return {
    ...base,
    masuId: masu.id,
    masuName: masu.name,
    name: masu.name,
    baseHp: individual.hp + (sp.hp || 0),
    baseAtk: individual.atk + (sp.atk || 0),
    baseDef: individual.def + (sp.def || 0),
    baseGuts: individual.guts + (sp.guts || 0),
    plusStats: {
      hp: (base.plusStats?.hp || 0) + (sp.hp || 0) + tsp.hp,
      atk: (base.plusStats?.atk || 0) + (sp.atk || 0) + tsp.atk,
      def: (base.plusStats?.def || 0) + (sp.def || 0) + tsp.def,
      guts: (base.plusStats?.guts || 0) + (sp.guts || 0) + tsp.guts
    },
    distAptitude: resolveMasuDistAptitude(masu, base),
    colors: getMasuColors(masu),
    unique: uniqueSkillAtLevel(base.unique, masu.uniqueSkillLevels?.own),
    inheritedUniques: (masu.inheritedUniques || []).map((unique, index) => uniqueSkillAtLevel(unique, resolveInheritedUniqueLevel(masu, unique, index))),
    uniqueOrder: normalizeUniqueOrder(masu),
    initialUniqueKey: normalizeInitialUniqueKey(masu),
    soulRankStage: normalizeSoulRankStage(masu?.soulRankStage),
    soulPointMaxReachedLevel: normalizeSoulPointMaxReachedLevel(masu?.soulPointMaxReachedLevel),
    soulTraitLevels: normalizeSoulTraitLevels(masu?.soulTraitLevels),
    uniqueSkillBoosts: normalizeUniqueSkillBoosts(masu)
  };
};
const masuGrowthBreakdown = (masu, mergedMon) => {
  if (!masu || !mergedMon) return null;
  const base = ALL_PLAYER_MONSTERS[masu.baseId];
  if (!base) return null;
  const sp = masu.statPoints || {};
  const tsp = normalizeTranscendStatPoints(masu.transcendStatPoints);
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const stat = (key, label, currentValue, color) => {
    const baseUp = Math.max(0, num(tsp[key]));
    const enhance = Math.max(0, num(sp[key]));
    const current = num(currentValue);
    return {
      key,
      label,
      color,
      current,
      baseUp,
      enhance,
      origin: current - baseUp - enhance
    };
  };
  const aptBaseUps = normalizeTranscendAptBoosts(masu.transcendAptBoosts);
  const newFormat = Array.isArray(masu.distAptBoosts);
  const savedApt = Array.isArray(masu.distApt) ? masu.distApt : null;
  const apt = Array.from({
    length: 4
  }, (_, index) => {
    const baseUp = Math.max(0, num(aptBaseUps[index]));
    const enhance = newFormat ? Math.max(0, num(masu.distAptBoosts[index])) : 0;
    const originGrade = newFormat ? base.distAptitude?.[index] || 'C' : savedApt?.[index] || base.distAptitude?.[index] || 'C';
    const grade = mergedMon.distAptitude?.[index] || originGrade;
    const originIndex = Math.max(0, DIST_APTITUDE_GRADES.indexOf(originGrade));
    const capped = originIndex + baseUp + enhance > DIST_APTITUDE_GRADES.length - 1;
    return {
      index,
      originGrade,
      grade,
      baseUp,
      enhance,
      capped
    };
  });
  return {
    stats: [stat('hp', 'ライフ', mergedMon.baseHp, 'text-pink-400'), stat('atk', 'ちから', mergedMon.baseAtk, 'text-red-400'), stat('def', '丈夫さ', mergedMon.baseDef, 'text-emerald-400'), stat('guts', 'ガッツ', mergedMon.baseGuts, 'text-amber-400')],
    apt
  };
};
const UNKNOWN_LINEAGE = Object.freeze({
  id: 'unknown',
  name: '？？？',
  rare: true
});
const lineageCatalog = () => typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES || {};
const lineageEntryMap = () => typeof MONSTER_LINEAGE_MAP !== 'undefined' && MONSTER_LINEAGE_MAP || {};
const lineageById = id => lineageCatalog()[id] || (id ? {
  id: String(id),
  name: String(id)
} : UNKNOWN_LINEAGE);
const monsterLineageOf = monsterId => {
  const entry = lineageEntryMap()[monsterId];
  return {
    main: lineageById(entry?.main),
    sub: lineageById(entry?.sub != null ? entry.sub : entry?.main),
    known: !!entry
  };
};
const monsterCategoryOf = monsterId => {
  const {
    main,
    sub
  } = monsterLineageOf(monsterId);
  if (main.rare || sub.rare) return 'rare';
  return main.id === sub.id ? 'pure' : 'derived';
};
const monsterCategoryName = categoryId => typeof MONSTER_CATEGORIES !== 'undefined' && MONSTER_CATEGORIES?.[categoryId]?.name || '不明';
const lineageIconUrl = lineage => {
  const base = lineage?.monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[lineage.monId] : null;
  if (base) return base.faceIconUrl || base.iconUrl || null;
  const draft = lineage?.id && typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' ? Object.values(UPCOMING_MONSTER_DRAFTS).find(d => d?.draftLineage?.main === lineage.id && d.draftLineage.sub === lineage.id) : null;
  if (draft) return draft.faceIconUrl || draft.iconUrl || null;
  const icons = typeof MONSTER_LINEAGE_ICONS !== 'undefined' ? MONSTER_LINEAGE_ICONS : null;
  return lineage?.id && lineage.id !== 'unknown' && icons && icons[lineage.id] || null;
};
const monsterDexDescription = monsterId => typeof MONSTER_DEX_DESCRIPTIONS !== 'undefined' && MONSTER_DEX_DESCRIPTIONS?.[monsterId] || 'この個体の記録はまだ集まっていません。調査が進むと図鑑へ追記されます。';
const dexMonsterList = () => {
  if (typeof ALL_PLAYER_MONSTERS === 'undefined') return [];
  const list = Object.values(ALL_PLAYER_MONSTERS).filter(mon => mon && !mon.debugOnly);
  const order = [];
  for (const mon of list) {
    const id = monsterLineageOf(mon.id).main?.id;
    if (id && !order.includes(id)) order.push(id);
  }
  const rank = mon => {
    const i = order.indexOf(monsterLineageOf(mon.id).main?.id);
    return i < 0 ? order.length : i;
  };
  const isRepresentative = mon => lineageById(monsterLineageOf(mon.id).main?.id)?.monId === mon.id;
  return list.map((mon, i) => ({
    mon,
    i
  })).sort((a, b) => rank(a.mon) - rank(b.mon) || (isRepresentative(b.mon) ? 1 : 0) - (isRepresentative(a.mon) ? 1 : 0) || a.i - b.i).map(x => x.mon);
};
const dexMainLineages = () => {
  const seen = new Set();
  return dexMonsterList().map(mon => monsterLineageOf(mon.id).main).filter(lineage => {
    if (!lineage || seen.has(lineage.id)) return false;
    seen.add(lineage.id);
    return true;
  });
};
const DEX_ENTRY_STATUSES = Object.freeze([Object.freeze({
  id: 'owned',
  label: '入手済み'
}), Object.freeze({
  id: 'locked',
  label: '未入手'
}), Object.freeze({
  id: 'draft',
  label: '未実装'
})]);
const dexDraftMonsterList = () => {
  if (typeof UPCOMING_MONSTER_DRAFTS === 'undefined' || !UPCOMING_MONSTER_DRAFTS) return [];
  const playable = typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
  const list = Object.values(UPCOMING_MONSTER_DRAFTS).filter(mon => mon && mon.id && !mon.debugOnly && !playable[mon.id]);
  return [...list.filter(dexDraftAnnounced), ...list.filter(mon => !dexDraftAnnounced(mon))];
};
const dexDraftAnnounced = mon => !!(mon && mon.draft && mon.draftAnnounced);
const dexEntryLineageOf = mon => {
  if (!mon) return monsterLineageOf(null);
  const draft = mon.draft && mon.draftLineage && !lineageEntryMap()[mon.id] ? mon.draftLineage : null;
  if (!draft) return monsterLineageOf(mon.id);
  return {
    main: lineageById(draft.main),
    sub: lineageById(draft.sub != null ? draft.sub : draft.main),
    known: true
  };
};
const dexEntryCategoryOf = mon => {
  const {
    main,
    sub
  } = dexEntryLineageOf(mon);
  if (main.rare || sub.rare) return 'rare';
  return main.id === sub.id ? 'pure' : 'derived';
};
const dexEntryStatusOf = (mon, unlockedIds) => {
  const playable = typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
  if (!mon || !playable[mon.id]) return 'draft';
  return Array.isArray(unlockedIds) && unlockedIds.includes(mon.id) ? 'owned' : 'locked';
};
const dexEntryDescription = mon => {
  const own = typeof MONSTER_DEX_DESCRIPTIONS !== 'undefined' && MONSTER_DEX_DESCRIPTIONS ? MONSTER_DEX_DESCRIPTIONS[mon?.id] : null;
  if (!own && dexEntryStatusOf(mon, []) === 'draft') return '？？？';
  return monsterDexDescription(mon?.id);
};
const dexScreenEntries = unlockedIds => {
  const base = dexMonsterList();
  const all = [...base, ...dexDraftMonsterList()];
  return DEX_ENTRY_STATUSES.flatMap(s => all.filter(mon => dexEntryStatusOf(mon, unlockedIds) === s.id));
};
const dexScreenMainLineages = () => {
  const list = dexMainLineages().slice();
  const seen = new Set(list.map(l => l.id));
  for (const mon of dexDraftMonsterList()) {
    const main = dexEntryLineageOf(mon).main;
    if (main && main.id !== 'unknown' && !seen.has(main.id)) {
      seen.add(main.id);
      list.push(main);
    }
  }
  return list;
};
const MONSTER_POWER_STAT_WEIGHT = {
  hp: 1,
  atk: 10 / 3,
  def: 10 / 3,
  guts: 10 / 3
};
const MONSTER_POWER_APTITUDE = {
  M: 70,
  'SS+': 60,
  SS: 50,
  'S+': 40,
  S: 30,
  A: 20,
  B: 10,
  C: 0,
  D: -10,
  E: -20,
  F: -30,
  G: -40
};
const MONSTER_POWER_UNIQUE_OWNED = 100;
const MONSTER_POWER_UNIQUE_PER_LEVEL = 200 / 3;
const monsterPowerUniques = mon => [mon?.unique, ...(mon?.inheritedUniques || [])].filter(u => u && typeof u === 'object' && typeof u.name === 'string' && Number.isFinite(Number(u.baseMult)));
const monsterPowerParts = mon => {
  if (!mon) return {
    stat: 0,
    aptitude: 0,
    unique: 0,
    soul: 0,
    boost: 0,
    boostSpent: 0,
    total: 0
  };
  const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const stat = num(mon.baseHp) * MONSTER_POWER_STAT_WEIGHT.hp + num(mon.baseAtk) * MONSTER_POWER_STAT_WEIGHT.atk + num(mon.baseDef) * MONSTER_POWER_STAT_WEIGHT.def + num(mon.baseGuts) * MONSTER_POWER_STAT_WEIGHT.guts;
  const apt = (Array.isArray(mon.distAptitude) ? mon.distAptitude : []).slice(0, 4).reduce((sum, grade) => sum + (MONSTER_POWER_APTITUDE[grade] ?? 0), 0);
  const uniques = monsterPowerUniques(mon);
  const uniquePower = uniques.length * MONSTER_POWER_UNIQUE_OWNED + uniques.reduce((sum, u) => sum + Math.max(0, Math.floor(num(u.evoLevel))), 0) * MONSTER_POWER_UNIQUE_PER_LEVEL;
  const soulPower = soulTraitSpentPoints(mon) * 10;
  const boostSpent = uniqueSkillBoostSpentPoints(mon);
  const boostPower = boostSpent * 10;
  return {
    stat,
    aptitude: apt,
    unique: uniquePower,
    soul: soulPower,
    boost: boostPower,
    boostSpent,
    total: stat + apt + uniquePower + soulPower + boostPower
  };
};
const monsterPowerOf = mon => Math.round(monsterPowerParts(mon).total);
const masuPowerOf = masu => monsterPowerOf(mergeMasuIntoMon(masu));
const masuBaselineRepresentationsMatch = masu => {
  if (!masu || !Array.isArray(masu.distAptBoosts)) return false;
  const legacy = {
    ...masu
  };
  delete legacy.individualStatOffsets;
  delete legacy.distAptBoosts;
  const oldResolved = mergeMasuIntoMon(legacy);
  const newResolved = mergeMasuIntoMon(masu);
  if (!oldResolved || !newResolved) return false;
  const values = mon => [mon.baseHp, mon.baseAtk, mon.baseDef, mon.baseGuts, ...mon.distAptitude];
  return JSON.stringify(values(oldResolved)) === JSON.stringify(values(newResolved)) && monsterPowerOf(oldResolved) === monsterPowerOf(newResolved);
};
const LEGACY_REGENERATION_STAT_BASELINES = {
  Pixie: [{
    id: 'pre-2026-08-14',
    hp: 250,
    atk: 160,
    def: 50,
    guts: 140
  }, {
    id: 'current',
    hp: 250,
    atk: 160,
    def: 50,
    guts: 170
  }],
  Mitarashi: [{
    id: 'pre-2026-08-14',
    hp: 600,
    atk: 120,
    def: 120,
    guts: 100
  }, {
    id: 'pre-2026-09-27',
    hp: 630,
    atk: 140,
    def: 105,
    guts: 90
  }, {
    id: 'current',
    hp: 680,
    atk: 150,
    def: 115,
    guts: 120
  }],
  Mocchi: [{
    id: 'pre-2026-09-27',
    hp: 600,
    atk: 120,
    def: 120,
    guts: 100
  }, {
    id: 'current',
    hp: 720,
    atk: 140,
    def: 140,
    guts: 140
  }]
};
const regenerationStatCouldBeGenerated = (value, baseValue) => {
  const stat = Number(value);
  const base = Number(baseValue);
  if (!Number.isInteger(stat) || !Number.isInteger(base) || base <= 0) return false;
  return base * 18 < stat * 20 + 10 && base * 22 > stat * 20 - 10;
};
const diagnoseLegacyRegenerationStatBaseline = masu => {
  const statKeys = ['hp', 'atk', 'def', 'guts'];
  const base = ALL_PLAYER_MONSTERS[masu?.baseId];
  const historical = LEGACY_REGENERATION_STAT_BASELINES[masu?.baseId] || (base ? [{
    id: 'current',
    hp: base.baseHp,
    atk: base.baseAtk,
    def: base.baseDef,
    guts: base.baseGuts
  }] : []);
  const candidates = historical.filter(candidate => statKeys.every(key => regenerationStatCouldBeGenerated(masu?.individualStats?.[key], candidate[key])));
  const result = {
    status: candidates.length === 1 ? 'SAFE_EXACT' : candidates.length > 1 ? 'AMBIGUOUS' : 'BLOCKED',
    candidates: candidates.map(candidate => ({
      ...candidate
    }))
  };
  if (candidates.length === 1) {
    const candidate = candidates[0];
    result.individualStatOffsets = Object.fromEntries(statKeys.map(key => [key, Number(masu.individualStats[key]) - candidate[key]]));
  }
  return result;
};
const diagnoseLegacyDistAptBoosts = masu => {
  const checks = {
    validGrades: false,
    notBelowBase: false,
    withinCap: false,
    pointsConsistent: false,
    totalPointsPreserved: false,
    aptitudePreserved: false,
    powerPreserved: false
  };
  const reasons = [];
  const base = ALL_PLAYER_MONSTERS[masu?.baseId];
  const validAptitudes = value => Array.isArray(value) && value.length === 4 && value.every(grade => DIST_APTITUDE_GRADES.includes(grade));
  const validBoosts = value => Array.isArray(value) && value.length === 4 && value.every(boost => Number.isInteger(Number(boost)) && Number(boost) >= 0);
  if (!masu || typeof masu !== 'object' || !base || !validAptitudes(base.distAptitude)) {
    reasons.push('ベースの距離適性が有効な4距離の等級ではない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed: {},
      checks
    };
  }
  const hasBoosts = Object.prototype.hasOwnProperty.call(masu, 'distAptBoosts');
  if (!hasBoosts && !validAptitudes(masu.distApt)) {
    reasons.push('保存済みdistAptが有効な4距離の等級ではない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed: {},
      checks
    };
  }
  checks.validGrades = true;
  if (hasBoosts && !validBoosts(masu.distAptBoosts)) {
    reasons.push('distAptBoostsが0以上の整数4要素ではない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed: {},
      checks
    };
  }
  if (!hasBoosts && masu.baseId === 'Golem') {
    reasons.push('ゴーレムは旧ベース適性A/C/E/Gと現行A/E/G/Gのどちらから強化されたか断定できない');
    return {
      status: 'AMBIGUOUS',
      reasons,
      proposed: {},
      checks
    };
  }
  const boosts = hasBoosts ? masu.distAptBoosts.map(Number) : masu.distApt.map((grade, index) => DIST_APTITUDE_GRADES.indexOf(grade) - DIST_APTITUDE_GRADES.indexOf(base.distAptitude[index]));
  checks.notBelowBase = boosts.every(boost => boost >= 0);
  checks.withinCap = boosts.every((boost, index) => DIST_APTITUDE_GRADES.indexOf(base.distAptitude[index]) + boost < DIST_APTITUDE_GRADES.length);
  const available = Number(masu.distAptPoints);
  if (!checks.notBelowBase) reasons.push('保存済みdistAptが現在のベースより低い');
  if (!checks.withinCap) reasons.push('投入段階を適用するとMを超える');
  if (!Number.isInteger(available) || available < 0) reasons.push('distAptPointsが0以上の整数ではない');
  if (reasons.length) return {
    status: 'BLOCKED',
    reasons,
    proposed: {},
    checks
  };
  const proposed = hasBoosts ? {} : {
    distAptBoosts: boosts
  };
  const candidate = {
    ...masu,
    ...proposed
  };
  const before = mergeMasuIntoMon(masu);
  const after = mergeMasuIntoMon(candidate);
  const recoveredBoostTotal = boosts.reduce((sum, value) => sum + value, 0);
  const proposedBoostTotal = (candidate.distAptBoosts || []).reduce((sum, value) => sum + Number(value), 0);
  const beforeReconciled = reconcileMasuPoints({
    ...masu,
    statPoints: {
      ...masu.statPoints
    }
  });
  const afterReconciled = reconcileMasuPoints({
    ...candidate,
    statPoints: {
      ...candidate.statPoints
    }
  });
  checks.pointsConsistent = beforeReconciled.distAptPoints === afterReconciled.distAptPoints;
  checks.totalPointsPreserved = recoveredBoostTotal === proposedBoostTotal && JSON.stringify(masu.statPoints) === JSON.stringify(candidate.statPoints) && masu.distAptPoints === candidate.distAptPoints;
  checks.aptitudePreserved = !!after && (hasBoosts || !!before && JSON.stringify(before.distAptitude) === JSON.stringify(after.distAptitude));
  checks.powerPreserved = !!after && Number.isFinite(monsterPowerOf(after)) && (hasBoosts || !!before && monsterPowerOf(before) === monsterPowerOf(after));
  if (!checks.totalPointsPreserved || !checks.aptitudePreserved || !checks.powerPreserved) {
    reasons.push('候補適用前後で強化ポイント総量・距離適性・総合力を維持できない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed,
      checks
    };
  }
  return {
    status: 'SAFE_EXACT',
    reasons,
    proposed,
    checks
  };
};
const diagnoseLegacyMasuBaselineMigration = masu => {
  const statKeys = ['hp', 'atk', 'def', 'guts'];
  const hasOwn = key => !!masu && Object.prototype.hasOwnProperty.call(masu, key);
  const proposed = {};
  const individualStats = {
    status: 'BLOCKED',
    proposedOffsets: {},
    reasons: []
  };
  const aptitude = {
    status: 'BLOCKED',
    proposedBoosts: {},
    reasons: []
  };
  const checks = {
    statOffsetsCorrect: false,
    statsMatchCurrentBase: false,
    statDeltaMatchesBaseline: false,
    aptitudePreserved: false,
    powerRecalculated: false,
    statPointsPreserved: false,
    distAptPointsPreserved: false
  };
  const base = ALL_PLAYER_MONSTERS[masu?.baseId];
  const validStatObject = value => value && typeof value === 'object' && !Array.isArray(value) && statKeys.every(key => Number.isFinite(Number(value[key])));
  const validIntegerStatOffsets = value => value && typeof value === 'object' && !Array.isArray(value) && statKeys.every(key => Number.isInteger(value[key]));
  const validStoredStatPoints = value => value && typeof value === 'object' && !Array.isArray(value) && statKeys.every(key => Number.isInteger(Number(value[key])) && Number(value[key]) >= 0 && Number(value[key]) % STAT_POINT_GAIN[key] === 0);
  if (!masu || typeof masu !== 'object' || !base || !validStoredStatPoints(masu.statPoints) || !Number.isInteger(Number(masu.distAptPoints)) || Number(masu.distAptPoints) < 0) {
    const reason = '個体・ベース・statPoints・distAptPointsのいずれかが不正';
    individualStats.reasons.push(reason);
    aptitude.reasons.push(reason);
    return {
      individualStats,
      aptitude,
      overallStatus: 'BLOCKED',
      checks
    };
  }
  const hasIndividualStats = hasOwn('individualStats');
  const hasOffsets = hasOwn('individualStatOffsets');
  if (!hasIndividualStats && !hasOffsets) {
    individualStats.status = 'ALREADY_MODERN';
    individualStats.reasons.push('通常個体は能力の移行が不要');
  } else if (!hasOffsets && !validStatObject(masu.individualStats) || hasOffsets && !validIntegerStatOffsets(masu.individualStatOffsets)) {
    individualStats.reasons.push('individualStatsまたはindividualStatOffsetsの4能力が不正');
  } else if (hasOffsets) {
    const newResolved = mergeMasuIntoMon(masu);
    individualStats.status = newResolved && Number.isFinite(monsterPowerOf(newResolved)) ? 'ALREADY_MODERN' : 'BLOCKED';
    if (individualStats.status === 'BLOCKED') individualStats.reasons.push('現在ベースとindividualStatOffsetsから能力を解決できない');
  } else {
    const result = diagnoseLegacyRegenerationStatBaseline(masu);
    individualStats.status = result.status;
    individualStats.reasons = result.candidates.length ? [] : ['再生時の基礎値候補を特定できない'];
    if (result.status === 'SAFE_EXACT') {
      individualStats.proposedOffsets = {
        ...result.individualStatOffsets
      };
      proposed.individualStatOffsets = {
        ...result.individualStatOffsets
      };
      individualStats.confirmedBaseline = {
        ...result.candidates[0]
      };
    }
  }
  const aptResult = diagnoseLegacyDistAptBoosts(masu);
  aptitude.status = aptResult.status === 'SAFE_EXACT' && hasOwn('distAptBoosts') ? 'ALREADY_MODERN' : aptResult.status;
  aptitude.reasons = [...aptResult.reasons];
  if (aptResult.status === 'SAFE_EXACT' && !hasOwn('distAptBoosts')) {
    aptitude.proposedBoosts = [...aptResult.proposed.distAptBoosts];
    proposed.distAptBoosts = [...aptResult.proposed.distAptBoosts];
  }
  const before = mergeMasuIntoMon(masu);
  const preservesAptitudeCandidate = candidate => {
    const resolved = mergeMasuIntoMon(candidate);
    const statField = key => `base${key === 'hp' ? 'Hp' : key[0].toUpperCase() + key.slice(1)}`;
    return !!before && !!resolved && statKeys.every(key => before[statField(key)] === resolved[statField(key)]) && JSON.stringify(before.distAptitude) === JSON.stringify(resolved.distAptitude) && monsterPowerOf(before) === monsterPowerOf(resolved) && JSON.stringify(masu.statPoints) === JSON.stringify(candidate.statPoints) && masu.distAptPoints === candidate.distAptPoints;
  };
  if (aptitude.status === 'SAFE_EXACT' && !preservesAptitudeCandidate({
    ...masu,
    distAptBoosts: proposed.distAptBoosts
  })) {
    aptitude.status = 'BLOCKED';
    aptitude.proposedBoosts = {};
    aptitude.reasons.push('間合い候補の適用前後で能力・適性・総合力・既存ポイントを維持できない');
  }
  const safeProposed = {};
  if (individualStats.status === 'SAFE_EXACT') safeProposed.individualStatOffsets = proposed.individualStatOffsets;
  if (aptitude.status === 'SAFE_EXACT') safeProposed.distAptBoosts = proposed.distAptBoosts;
  const candidate = {
    ...masu,
    ...safeProposed
  };
  const after = mergeMasuIntoMon(candidate);
  const statField = key => `base${key === 'hp' ? 'Hp' : key[0].toUpperCase() + key.slice(1)}`;
  const currentBaseStat = key => Number(base[statField(key)]);
  const spentStat = key => Number(masu.statPoints[key]);
  const confirmedBaseline = individualStats.confirmedBaseline;
  checks.statOffsetsCorrect = individualStats.status !== 'SAFE_EXACT' || !!confirmedBaseline && statKeys.every(key => proposed.individualStatOffsets[key] === Number(masu.individualStats[key]) - Number(confirmedBaseline[key]));
  checks.statsMatchCurrentBase = !!after && (individualStats.status !== 'SAFE_EXACT' || statKeys.every(key => after[statField(key)] === currentBaseStat(key) + proposed.individualStatOffsets[key] + spentStat(key)));
  checks.statDeltaMatchesBaseline = !!before && !!after && (individualStats.status !== 'SAFE_EXACT' || statKeys.every(key => after[statField(key)] - before[statField(key)] === currentBaseStat(key) - Number(confirmedBaseline[key])));
  checks.aptitudePreserved = !!before && !!after && JSON.stringify(before.distAptitude) === JSON.stringify(after.distAptitude);
  checks.powerRecalculated = !!after && monsterPowerOf(after) === Math.round(monsterPowerParts(after).total);
  checks.statPointsPreserved = JSON.stringify(masu.statPoints) === JSON.stringify(candidate.statPoints);
  checks.distAptPointsPreserved = masu.distAptPoints === candidate.distAptPoints;
  if (individualStats.status === 'SAFE_EXACT' && (!checks.statOffsetsCorrect || !checks.statsMatchCurrentBase || !checks.statDeltaMatchesBaseline || !checks.statPointsPreserved || !checks.powerRecalculated)) {
    individualStats.status = 'BLOCKED';
    individualStats.proposedOffsets = {};
    individualStats.reasons.push('能力候補が個体差・現行ベース・能力変化量・既存statPoints・総合力と一致しない');
  }
  const statuses = [individualStats.status, aptitude.status];
  const overallStatus = statuses.includes('BLOCKED') ? 'BLOCKED' : statuses.every(status => status === 'ALREADY_MODERN') ? 'ALREADY_MODERN' : statuses.every(status => status === 'AMBIGUOUS') ? 'AMBIGUOUS' : statuses.includes('AMBIGUOUS') ? 'PARTIAL' : 'SAFE_EXACT';
  return {
    individualStats,
    aptitude,
    overallStatus,
    checks
  };
};
const migrateSafeMasuBaselineRepresentations = (masuMons, diagnose = diagnoseLegacyMasuBaselineMigration) => {
  const summary = {
    migrated: 0,
    alreadyModern: 0,
    partial: 0,
    ambiguous: 0,
    blocked: 0,
    validationFailed: 0
  };
  if (!Array.isArray(masuMons)) return {
    nextMasuMons: masuMons,
    summary,
    changed: false
  };
  const statKeys = ['hp', 'atk', 'def', 'guts'];
  const statField = key => `base${key === 'hp' ? 'Hp' : key[0].toUpperCase() + key.slice(1)}`;
  const representation = masu => {
    const mon = mergeMasuIntoMon(masu);
    if (!mon) return null;
    return {
      stats: Object.fromEntries(statKeys.map(key => [key, mon[statField(key)]])),
      aptitude: Array.isArray(mon.distAptitude) ? mon.distAptitude.slice(0, 4) : [],
      power: monsterPowerOf(mon),
      powerPartsTotal: monsterPowerParts(mon).total,
      statPoints: JSON.stringify(masu.statPoints),
      distAptPoints: masu.distAptPoints
    };
  };
  let changed = false;
  const nextMasuMons = masuMons.map(masu => {
    const diagnosis = diagnose(masu);
    if (diagnosis.overallStatus !== 'SAFE_EXACT') {
      const key = diagnosis.overallStatus === 'ALREADY_MODERN' ? 'alreadyModern' : diagnosis.overallStatus === 'PARTIAL' ? 'partial' : diagnosis.overallStatus === 'AMBIGUOUS' ? 'ambiguous' : 'blocked';
      summary[key] += 1;
      return masu;
    }
    const candidate = {
      ...masu
    };
    if (diagnosis.individualStats.status === 'SAFE_EXACT') {
      candidate.individualStatOffsets = {
        ...diagnosis.individualStats.proposedOffsets
      };
    }
    if (diagnosis.aptitude.status === 'SAFE_EXACT') {
      candidate.distAptBoosts = [...diagnosis.aptitude.proposedBoosts];
    }
    const before = representation(masu);
    const after = representation(candidate);
    const base = ALL_PLAYER_MONSTERS[masu?.baseId];
    const confirmedBaseline = diagnosis.individualStats.confirmedBaseline;
    const offsets = diagnosis.individualStats.proposedOffsets;
    const statPoints = masu.statPoints || {};
    const statsValid = diagnosis.individualStats.status !== 'SAFE_EXACT' || !!base && !!confirmedBaseline && statKeys.every(key => after?.stats[key] === Number(base[statField(key)]) + Number(offsets[key]) + Number(statPoints[key]) && after.stats[key] - before?.stats[key] === Number(base[statField(key)]) - Number(confirmedBaseline[key]));
    const existingFieldsPreserved = Object.keys(masu).every(key => JSON.stringify(candidate[key]) === JSON.stringify(masu[key]));
    const candidateDiagnosis = diagnoseLegacyMasuBaselineMigration(candidate);
    const matches = !!before && !!after && statsValid && JSON.stringify(before.aptitude) === JSON.stringify(after.aptitude) && after.power === Math.round(after.powerPartsTotal) && before.statPoints === after.statPoints && before.distAptPoints === after.distAptPoints && existingFieldsPreserved && candidateDiagnosis.overallStatus === 'ALREADY_MODERN';
    if (!matches) {
      summary.blocked += 1;
      summary.validationFailed += 1;
      return masu;
    }
    if (JSON.stringify(candidate) === JSON.stringify(masu)) {
      summary.alreadyModern += 1;
      return masu;
    }
    summary.migrated += 1;
    changed = true;
    return candidate;
  });
  return {
    nextMasuMons,
    summary,
    changed
  };
};
const diagnoseMasuBaselineMigration = masu => {
  const reasons = [];
  const proposed = {};
  const checks = {
    statsPreserved: false,
    aptitudePreserved: false,
    powerPreserved: false,
    pointsPreserved: false
  };
  const base = ALL_PLAYER_MONSTERS[masu?.baseId];
  const statKeys = ['hp', 'atk', 'def', 'guts'];
  const validFiniteObject = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) && keys.every(key => Number.isFinite(Number(value[key])));
  const validAptitudes = value => Array.isArray(value) && value.length === 4 && value.every(grade => DIST_APTITUDE_GRADES.includes(grade));
  const validBoosts = value => Array.isArray(value) && value.length === 4 && value.every(boost => Number.isInteger(Number(boost)) && Number(boost) >= 0);
  if (!masu || typeof masu !== 'object' || !base || !validAptitudes(base.distAptitude)) {
    reasons.push('個体または最新ベース定義を正しく解決できない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed,
      checks
    };
  }
  const hasOffsets = Object.prototype.hasOwnProperty.call(masu, 'individualStatOffsets');
  const hasBoosts = Object.prototype.hasOwnProperty.call(masu, 'distAptBoosts');
  const hasIndividualStats = Object.prototype.hasOwnProperty.call(masu, 'individualStats');
  if (!validAptitudes(masu.distApt)) reasons.push('distAptが正しい4距離の等級配列ではない');
  if (hasBoosts && !validBoosts(masu.distAptBoosts)) reasons.push('distAptBoostsが0以上の整数4要素ではない');
  if (hasOffsets && !validFiniteObject(masu.individualStatOffsets, statKeys)) reasons.push('individualStatOffsetsの4能力が有限数ではない');
  if (hasIndividualStats && !validFiniteObject(masu.individualStats, statKeys)) reasons.push('individualStatsの4能力が有限数ではない');
  if (reasons.length) return {
    status: 'BLOCKED',
    reasons,
    proposed,
    checks
  };
  if (!hasBoosts) {
    const boosts = masu.distApt.map((grade, index) => DIST_APTITUDE_GRADES.indexOf(grade) - DIST_APTITUDE_GRADES.indexOf(base.distAptitude[index]));
    if (boosts.some(boost => boost < 0)) {
      reasons.push('保存済みdistAptが最新ベースより低く、投入段階として復元できない');
      return {
        status: 'BLOCKED',
        reasons,
        proposed,
        checks
      };
    }
    proposed.distAptBoosts = boosts;
    reasons.push('生成時点のベース適性が無いため、最新ベースとの差を投入ポイントと断定できない');
  }
  if (hasIndividualStats && !hasOffsets) {
    proposed.individualStatOffsets = {
      hp: Number(masu.individualStats.hp) - base.baseHp,
      atk: Number(masu.individualStats.atk) - base.baseAtk,
      def: Number(masu.individualStats.def) - base.baseDef,
      guts: Number(masu.individualStats.guts) - base.baseGuts
    };
    reasons.push('再生時点のベース能力が無いため、最新ベースとの差を個体差と断定できない');
  }
  const candidate = {
    ...masu,
    ...proposed
  };
  const before = mergeMasuIntoMon(masu);
  const after = mergeMasuIntoMon(candidate);
  checks.statsPreserved = !!before && !!after && statKeys.every(key => before[`base${key === 'hp' ? 'Hp' : key[0].toUpperCase() + key.slice(1)}`] === after[`base${key === 'hp' ? 'Hp' : key[0].toUpperCase() + key.slice(1)}`]);
  checks.aptitudePreserved = !!before && !!after && JSON.stringify(before.distAptitude) === JSON.stringify(after.distAptitude);
  checks.powerPreserved = !!before && !!after && monsterPowerOf(before) === monsterPowerOf(after);
  const validStoredPoints = Number.isFinite(Number(masu.distAptPoints ?? 0)) && Number(masu.distAptPoints ?? 0) >= 0 && statKeys.every(key => Number.isFinite(Number(masu.statPoints?.[key] ?? 0)) && Number(masu.statPoints?.[key] ?? 0) >= 0 && Number(masu.statPoints?.[key] ?? 0) % STAT_POINT_GAIN[key] === 0) && ['bondXp', 'rebirthCount', 'reincarnateCount', 'reincarnateBonusPoints', 'inheritedReincarnateBonusPoints'].every(key => Number.isFinite(Number(masu[key] ?? 0)) && Number(masu[key] ?? 0) >= 0);
  checks.pointsPreserved = hasBoosts && validStoredPoints;
  if (!checks.statsPreserved || !checks.aptitudePreserved || !checks.powerPreserved) {
    reasons.push('候補適用後に能力・適性・総合力のいずれかを維持できない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed,
      checks
    };
  }
  if (!validStoredPoints) {
    reasons.push('保存済みの未使用ポイント・能力強化・絆・転生成果に不正な値がある');
    return {
      status: 'BLOCKED',
      reasons,
      proposed,
      checks
    };
  }
  if (!hasBoosts || hasIndividualStats && !hasOffsets) {
    return {
      status: 'ESTIMATED',
      reasons,
      proposed,
      checks
    };
  }
  if (!masuBaselineRepresentationsMatch(masu)) {
    reasons.push('新旧フィールドの能力・適性・総合力が一致しない');
    return {
      status: 'BLOCKED',
      reasons,
      proposed,
      checks
    };
  }
  checks.pointsPreserved = true;
  reasons.push('第3段階以降の新形式で、新旧表現とポイント量が一致する');
  return {
    status: 'SAFE',
    reasons,
    proposed,
    checks
  };
};
const diagnoseMasuBaselineMigrationList = masuMons => {
  const results = (Array.isArray(masuMons) ? masuMons : []).map(diagnoseMasuBaselineMigration);
  const counts = {
    SAFE: 0,
    ESTIMATED: 0,
    BLOCKED: 0
  };
  results.forEach(result => {
    counts[result.status] += 1;
  });
  return {
    counts,
    results
  };
};
const formatMonsterPower = power => Number(power || 0).toLocaleString();
const sortDonationMasuMons = (masuList, sortKey, sortDir, activeIds = []) => {
  const dir = sortDir === 'asc' ? 1 : -1;
  const activeSet = new Set(activeIds);
  const value = masu => sortKey === 'bondXp' ? donationDiamondValue(masu.bondXp) : sortKey === 'bond' ? masuBondLevelInfo(masu).level : sortKey === 'power' ? masuPowerOf(masu) : sortKey === 'name' ? masu.name || '' : sortKey === 'lineage' ? (ALL_PLAYER_MONSTERS[masu.baseId] || {}).name || '' : sortKey === 'active' ? activeSet.has(`masu:${masu.id}`) ? 1 : 0 : Number(masu.createdAt) || Number(masu.id) || 0;
  return [...masuList].sort((a, b) => {
    const av = value(a),
      bv = value(b);
    const compared = typeof av === 'string' ? av.localeCompare(bv, 'ja') : av - bv;
    return compared * dir;
  });
};
const directEnhancePointAmount = (rawValue, maxValue) => {
  const text = String(rawValue ?? '').trim();
  const max = Math.max(0, Math.floor(Number(maxValue) || 0));
  if (!/^\d+$/.test(text)) return 0;
  const parsed = Number(text);
  const wanted = Number.isFinite(parsed) ? Math.floor(parsed) : Number.MAX_SAFE_INTEGER;
  return Math.min(Math.max(0, wanted), max);
};
const applyEnhancePlanToMasu = (masu, plan) => {
  if (!masu) return null;
  const available = masu.distAptPoints || 0;
  const aptPlan = plan && plan.apt || [0, 0, 0, 0];
  const statPlan = plan && plan.stat || {};
  const wanted = aptPlan.reduce((a, b) => a + (b || 0), 0) + Object.values(statPlan).reduce((a, b) => a + (b || 0), 0);
  if (wanted <= 0 || wanted > available) return null;
  const base = ALL_PLAYER_MONSTERS[masu.baseId];
  const distApt = [...resolveMasuDistAptitude(masu, base || {})];
  const distAptBoosts = Array.isArray(masu.distAptBoosts) ? masu.distAptBoosts.slice(0, 4).map(v => Math.max(0, Math.floor(Number(v) || 0))) : null;
  let used = 0;
  aptPlan.forEach((n, idx) => {
    for (let i = 0; i < (n || 0); i++) {
      const cur = DIST_APTITUDE_GRADES.indexOf(distApt[idx] || 'C');
      if (cur < 0 || cur >= DIST_APTITUDE_GRADES.length - 1) break;
      distApt[idx] = DIST_APTITUDE_GRADES[cur + 1];
      if (distAptBoosts) distAptBoosts[idx] = (distAptBoosts[idx] || 0) + 1;
      used++;
    }
  });
  const statPoints = {
    ...(masu.statPoints || {})
  };
  Object.entries(statPlan).forEach(([key, n]) => {
    if (!STAT_POINT_KEYS[key]) return;
    for (let i = 0; i < (n || 0); i++) {
      statPoints[key] = (statPoints[key] || 0) + (STAT_POINT_GAIN[key] || 1);
      used++;
    }
  });
  if (used <= 0) return null;
  return {
    masu: {
      ...masu,
      distApt,
      ...(distAptBoosts ? {
        distAptBoosts
      } : {}),
      statPoints,
      distAptPoints: available - used
    },
    used
  };
};
const canTranscendMasu = masu => {
  if (!masu) return {
    ok: false,
    reason: '対象のマスモンが見つかりません。'
  };
  const normalized = normalizeMasuProgression(masu);
  if (normalized.transcended) return {
    ok: false,
    reason: 'この個体はすでに超越しています。'
  };
  if (!isFinalBreakthroughCount(normalized.rebirthCount)) {
    return {
      ok: false,
      reason: `限界突破${FINAL_BREAKTHROUGH_COUNT}回（虹★${BREAKTHROUGH_STARS_PER_TIER}）まで進めると超越できます。`
    };
  }
  if (masuBondLevelInfo(masu).level < MAX_MASU_LEVEL_CAP) {
    return {
      ok: false,
      reason: `Lv.${MAX_MASU_LEVEL_CAP}に到達すると超越できます。`
    };
  }
  return {
    ok: true
  };
};
const buildMasuTranscendence = ({
  masu,
  gold = 0,
  psycheOwned = 0
} = {}) => {
  const psycheCost = TRANSCEND_PSYCHE_COST;
  const diamondCost = TRANSCEND_DIAMOND_COST;
  const psycheHave = Math.max(0, Math.floor(Number(psycheOwned) || 0));
  const goldHave = Math.max(0, Math.floor(Number(gold) || 0));
  const info = {
    psycheCost,
    diamondCost,
    psycheHave,
    goldHave
  };
  const eligible = canTranscendMasu(masu);
  if (!eligible.ok) return {
    ...info,
    ok: false,
    reason: eligible.reason
  };
  if (psycheHave < psycheCost) return {
    ...info,
    ok: false,
    reason: `虹のプシュケーが足りません（あと ${(psycheCost - psycheHave).toLocaleString()}）。`
  };
  if (goldHave < diamondCost) return {
    ...info,
    ok: false,
    reason: `ダイヤが足りません（あと ${(diamondCost - goldHave).toLocaleString()}）。`
  };
  const normalized = normalizeMasuProgression(masu);
  return {
    ...info,
    ok: true,
    nextPsyche: psycheHave - psycheCost,
    nextGold: goldHave - diamondCost,
    fromLevelCap: normalized.levelCap,
    toLevelCap: TRANSCEND_LEVEL_CAP,
    nextMasu: {
      ...normalized,
      transcended: true,
      levelCap: TRANSCEND_LEVEL_CAP
    }
  };
};
const soulRankEvolutionStatus = masu => {
  if (!masu) return {
    ok: false,
    reason: '対象のマスモンが見つかりません。',
    next: null
  };
  const normalized = normalizeMasuProgression(masu);
  const next = soulRankEvolutionForStage(normalized.soulRankStage + 1);
  const level = masuBondLevelInfo(normalized).level;
  if (!normalized.transcended) return {
    ok: false,
    reason: '先に神殿で超越する必要があります。',
    normalized,
    level,
    next
  };
  if (!next) return {
    ok: false,
    reason: '魂格Ⅴまで進化済みです。',
    normalized,
    level,
    next: null
  };
  return {
    ok: true,
    normalized,
    level,
    next,
    levelReady: level >= next.requiredLevel,
    currentStage: normalized.soulRankStage,
    currentLabel: normalized.soulRankStage > 0 ? `魂格${['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][normalized.soulRankStage]}` : '魂格なし'
  };
};
const buildMasuSoulRankEvolution = ({
  masu,
  gold = 0,
  ownedItems = {}
} = {}) => {
  const status = soulRankEvolutionStatus(masu);
  const goldHave = donationDiamondValue(gold);
  const heroProofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const next = status.next;
  const info = {
    ...status,
    goldHave,
    heroProofHave,
    diamondCost: next?.diamondCost || 0,
    heroProofCost: next?.heroProofCost || 0
  };
  if (!status.ok) return {
    ...info,
    ok: false
  };
  if (!status.levelReady) return {
    ...info,
    ok: false,
    reason: `Lv.${next.requiredLevel}に到達すると${next.label}へ進化できます。`
  };
  if (goldHave < next.diamondCost) return {
    ...info,
    ok: false,
    reason: `ダイヤが足りません（あと ${(next.diamondCost - goldHave).toLocaleString()}）。`
  };
  if (heroProofHave < next.heroProofCost) return {
    ...info,
    ok: false,
    reason: `勇者の証が足りません（あと ${(next.heroProofCost - heroProofHave).toLocaleString()}）。`
  };
  const nextOwnedItems = {
    ...(ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {}),
    [HERO_PROOF_ITEM_ID]: heroProofHave - next.heroProofCost
  };
  return {
    ...info,
    ok: true,
    nextGold: goldHave - next.diamondCost,
    nextOwnedItems,
    fromStage: status.normalized.soulRankStage,
    toStage: next.stage,
    fromLevelCap: status.normalized.levelCap,
    toLevelCap: next.levelCap,
    nextMasu: {
      ...status.normalized,
      soulRankStage: next.stage,
      levelCap: next.levelCap
    }
  };
};
const transcendPsycheExchange = (psycheOwned, wantedPoints) => {
  const have = Math.max(0, Math.floor(Number(psycheOwned) || 0));
  const maxPoints = Math.floor(have / TRANSCEND_PSYCHE_PER_POINT);
  const points = Math.max(0, Math.min(maxPoints, Math.floor(Number(wantedPoints) || 0)));
  const psycheCost = points * TRANSCEND_PSYCHE_PER_POINT;
  return {
    ok: points > 0,
    points,
    psycheCost,
    maxPoints,
    nextPsyche: have - psycheCost
  };
};
const applyTranscendExchange = (masu, psycheOwned, wantedPoints) => {
  const normalized = normalizeMasuProgression(masu);
  const plan = transcendPsycheExchange(psycheOwned, wantedPoints);
  if (!plan.ok) return null;
  return {
    ...plan,
    nextMasu: {
      ...normalized,
      transcendPoints: normalized.transcendPoints + plan.points
    }
  };
};
const applyTranscendPlanToMasu = (masu, plan) => {
  const normalized = normalizeMasuProgression(masu);
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[normalized.baseId] : null;
  if (!base) return null;
  const available = normalized.transcendPoints;
  const aptPlan = plan && plan.apt || [0, 0, 0, 0];
  const statPlan = plan && plan.stat || {};
  const wanted = aptPlan.reduce((a, b) => a + (b || 0), 0) + Object.values(statPlan).reduce((a, b) => a + (b || 0), 0);
  if (wanted <= 0 || wanted > available) return null;
  const baseApt = Array.isArray(base.distAptitude) ? base.distAptitude.slice(0, 4) : ['C', 'C', 'C', 'C'];
  const transcendAptBoosts = [...normalized.transcendAptBoosts];
  let used = 0;
  aptPlan.forEach((n, idx) => {
    for (let i = 0; i < (n || 0); i++) {
      const current = Math.max(0, DIST_APTITUDE_GRADES.indexOf(baseApt[idx] || 'C')) + transcendAptBoosts[idx];
      if (current >= DIST_APTITUDE_GRADES.length - 1) break;
      transcendAptBoosts[idx] += 1;
      used++;
    }
  });
  const transcendStatPoints = {
    ...normalized.transcendStatPoints
  };
  Object.entries(statPlan).forEach(([key, n]) => {
    if (!STAT_POINT_KEYS[key]) return;
    for (let i = 0; i < (n || 0); i++) {
      transcendStatPoints[key] += STAT_POINT_GAIN[key] || 1;
      used++;
    }
  });
  if (used <= 0) return null;
  return {
    masu: {
      ...normalized,
      transcendAptBoosts,
      transcendStatPoints,
      transcendPoints: available - used
    },
    used
  };
};
const transcendAptBoostTotal = masu => normalizeTranscendAptBoosts(masu?.transcendAptBoosts).reduce((sum, value) => sum + value, 0);
const transcendSpentPoints = masu => {
  const stat = normalizeTranscendStatPoints(masu?.transcendStatPoints);
  const statSpent = TRANSCEND_STAT_KEYS.reduce((sum, key) => sum + Math.ceil((stat[key] || 0) / (STAT_POINT_GAIN[key] || 1)), 0);
  return statSpent + transcendAptBoostTotal(masu);
};
const buildMasuTranscendReset = masu => {
  const normalized = normalizeMasuProgression(masu);
  const refunded = transcendSpentPoints(normalized);
  if (refunded <= 0) return null;
  return {
    refundedPoints: refunded,
    nextMasu: {
      ...normalized,
      transcendStatPoints: normalizeTranscendStatPoints(null),
      transcendAptBoosts: normalizeTranscendAptBoosts(null),
      transcendPoints: normalized.transcendPoints + refunded
    }
  };
};
const buildBondResetAllocationSnapshot = (masu, base) => {
  if (!masu || !base) return null;
  const baseApt = masuTranscendBaseAptitude(masu, base);
  const resolvedApt = resolveMasuDistAptitude(masu, base);
  const apt = Array.isArray(masu.distAptBoosts) ? [0, 1, 2, 3].map(i => Math.max(0, Math.floor(Number(masu.distAptBoosts[i]) || 0))) : [0, 1, 2, 3].map(i => Math.max(0, DIST_APTITUDE_GRADES.indexOf(resolvedApt[i]) - DIST_APTITUDE_GRADES.indexOf(baseApt[i])));
  const stat = Object.fromEntries(Object.keys(STAT_POINT_KEYS).map(key => [key, Math.max(0, Math.ceil((Number(masu.statPoints?.[key]) || 0) / (STAT_POINT_GAIN[key] || 1)))]));
  const total = apt.reduce((sum, value) => sum + value, 0) + Object.values(stat).reduce((sum, value) => sum + value, 0);
  return total > 0 ? {
    version: 1,
    apt,
    stat
  } : null;
};
const buildBondResetRestorePlan = (masu, snapshot) => {
  if (!masu || !snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.apt) || !snapshot.stat || typeof snapshot.stat !== 'object') return null;
  let remaining = Math.max(0, Math.floor(Number(masu.distAptPoints) || 0));
  const base = ALL_PLAYER_MONSTERS[masu.baseId] || {};
  const currentApt = resolveMasuDistAptitude(masu, base);
  const plan = {
    apt: [0, 0, 0, 0],
    stat: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    }
  };
  let requested = 0;
  [0, 1, 2, 3].forEach(idx => {
    const wanted = Math.max(0, Math.floor(Number(snapshot.apt[idx]) || 0));
    requested += wanted;
    const currentIndex = Math.max(0, DIST_APTITUDE_GRADES.indexOf(currentApt[idx] || 'C'));
    const capacity = Math.max(0, DIST_APTITUDE_GRADES.length - 1 - currentIndex);
    plan.apt[idx] = Math.min(wanted, capacity, remaining);
    remaining -= plan.apt[idx];
  });
  Object.keys(STAT_POINT_KEYS).forEach(key => {
    const wanted = Math.max(0, Math.floor(Number(snapshot.stat[key]) || 0));
    requested += wanted;
    plan.stat[key] = Math.min(wanted, remaining);
    remaining -= plan.stat[key];
  });
  const restored = plan.apt.reduce((sum, value) => sum + value, 0) + Object.values(plan.stat).reduce((sum, value) => sum + value, 0);
  return {
    plan,
    requested,
    restored,
    omitted: Math.max(0, requested - restored)
  };
};
const buildMasuBondPointReset = (masu, base) => {
  if (!masu || !base) return null;
  const baseApt = base.distAptitude || ['C', 'C', 'C', 'C'];
  const aptSpent = Array.isArray(masu.distAptBoosts) ? masu.distAptBoosts.reduce((sum, value) => sum + Math.max(0, Math.floor(Number(value) || 0)), 0) : (masu.distApt || baseApt).reduce((sum, g, i) => sum + Math.max(0, DIST_APTITUDE_GRADES.indexOf(g) - DIST_APTITUDE_GRADES.indexOf(baseApt[i])), 0);
  const statSpent = Object.entries(masu.statPoints || {}).reduce((sum, [key, val]) => sum + Math.ceil((val || 0) / (STAT_POINT_GAIN[key] || 1)), 0);
  const totalRefund = aptSpent + statSpent;
  if (totalRefund <= 0) return null;
  const allocationSnapshot = buildBondResetAllocationSnapshot(masu, base);
  return {
    refundedPoints: totalRefund,
    nextMasu: {
      ...masu,
      distApt: [...baseApt],
      ...(Array.isArray(masu.distAptBoosts) ? {
        distAptBoosts: [0, 0, 0, 0]
      } : {}),
      statPoints: {
        hp: 0,
        atk: 0,
        def: 0,
        guts: 0
      },
      distAptPoints: (masu.distAptPoints || 0) + totalRefund,
      bondResetAllocationSnapshot: allocationSnapshot
    }
  };
};
const plannedMasuPowerOf = (masu, plan) => {
  const applied = applyEnhancePlanToMasu(masu, plan);
  return masuPowerOf(applied ? applied.masu : masu);
};
const migrateMasuLevelCaps = (masuMons, gold) => {
  const capXp = totalBondXpForLevel(INITIAL_MASU_LEVEL_CAP);
  let compensation = 0;
  const nextMasuMons = (Array.isArray(masuMons) ? masuMons : []).map(raw => {
    const masu = normalizeMasuProgression(raw);
    if (masu.rebirthCount === 0 && donationDiamondValue(masu.bondXp) > capXp) {
      compensation += donationDiamondValue(masu.bondXp) - capXp;
      return {
        ...masu,
        bondXp: capXp
      };
    }
    return {
      ...masu,
      bondXp: cappedBondXp(masu)
    };
  });
  return {
    nextMasuMons,
    compensation,
    nextGold: donationDiamondValue(gold) + compensation
  };
};
const FUSION_INHERIT_COST = 3000;
const FUSION_INHERIT_MIN_SUB_LEVEL = 30;
const REGENERATION_COST = 100;
const REGENERATION_DISC_IMAGE = 'images/disc-icons/stone-base.png';
const REBIRTH_COST_PER_LEVEL = 50;
const masuFusionCost = (_mainLevel, _subLevel, inherit = false) => inherit ? FUSION_INHERIT_COST : 0;
const buildFusionDiamondSummary = ({
  masu,
  fusionXp = 0,
  gold = 0,
  psycheOwned = 0,
  mainLevel = 0,
  subLevel = 0,
  inherit = false,
  inheritCount = inherit ? 1 : 0
}) => {
  const goldBefore = donationDiamondValue(gold);
  const inheritCost = Math.max(0, Math.floor(Number(inheritCount) || 0)) * masuFusionCost(mainLevel, subLevel, true);
  const breakthroughPlan = buildFusionBreakthroughPlan({
    masu,
    fusionXp,
    gold: goldBefore - inheritCost,
    psycheOwned
  });
  const breakthroughDiamondCost = breakthroughPlan.diamondCost;
  const totalDiamondCost = inheritCost + breakthroughDiamondCost;
  return {
    goldBefore,
    inheritCost,
    breakthroughDiamondCost,
    totalDiamondCost,
    diamondAfter: goldBefore - totalDiamondCost,
    diamondShortage: Math.max(0, totalDiamondCost - goldBefore),
    normalDiamondCost: inheritCost,
    normalDiamondAfter: goldBefore - inheritCost,
    normalDiamondShortage: Math.max(0, inheritCost - goldBefore),
    breakthroughPlan
  };
};
const buildFusionInheritancePlan = ({
  main,
  subs,
  selectedSubIds,
  choiceBySubId = null
}) => {
  const selected = new Set(Array.isArray(selectedSubIds) ? selectedSubIds : []);
  const choices = choiceBySubId && typeof choiceBySubId === 'object' ? choiceBySubId : {};
  const mainBase = main ? ALL_PLAYER_MONSTERS[main.baseId] : null;
  const ownedLineageIds = new Set([uniqueLineageId(mainBase?.unique, mainBase?.id), ...(Array.isArray(main?.inheritedUniques) ? main.inheritedUniques : []).map(unique => uniqueLineageId(unique))].filter(Boolean));
  const entries = (Array.isArray(subs) ? subs : []).map(sub => {
    const subBase = sub ? ALL_PLAYER_MONSTERS[sub.baseId] : null;
    const options = !sub ? [] : [...(subBase?.unique ? [{
      key: OWN_UNIQUE_KEY,
      unique: subBase.unique,
      monId: subBase.id,
      lineageId: uniqueLineageId(subBase.unique, subBase.id),
      own: true,
      level: Math.max(0, Math.min(MAX_UNIQUE_SKILL_LEVEL, Math.floor(Number(sub.uniqueSkillLevels?.own) || Number(subBase.unique.evoLevel) || 0)))
    }] : []), ...(Array.isArray(sub.inheritedUniques) ? sub.inheritedUniques : []).map((unique, index) => {
      const key = inheritedUniqueLevelKey(unique);
      if (!key || !isValidInheritedUnique(unique)) return null;
      return {
        key,
        unique,
        monId: unique.monId || null,
        lineageId: uniqueLineageId(unique),
        own: false,
        level: resolveInheritedUniqueLevel(sub, unique, index)
      };
    }).filter(Boolean)].map(option => ({
      ...option,
      boosts: uniqueBoostStepsOf(sub, option.key),
      duplicate: !!option.lineageId && ownedLineageIds.has(option.lineageId)
    }));
    const chosenKey = typeof choices[sub?.id] === 'string' && options.some(o => o.key === choices[sub?.id]) ? choices[sub?.id] : OWN_UNIQUE_KEY;
    const chosen = options.find(o => o.key === chosenKey) || null;
    const lineageId = chosen ? chosen.lineageId : uniqueLineageId(subBase?.unique, subBase?.id);
    const eligible = !!sub && masuBondLevelInfo(sub).level >= FUSION_INHERIT_MIN_SUB_LEVEL && options.length > 0;
    const requested = !!sub && selected.has(sub.id);
    const duplicate = !!lineageId && ownedLineageIds.has(lineageId);
    const inherited = requested && eligible && !!chosen && !!lineageId && !duplicate;
    if (inherited) ownedLineageIds.add(lineageId);
    return {
      sub,
      subBase,
      lineageId,
      eligible,
      requested,
      duplicate,
      inherited,
      options,
      chosenKey,
      chosen
    };
  });
  const inheritedEntries = entries.filter(entry => entry.inherited);
  return {
    entries,
    inheritedEntries,
    inheritCount: inheritedEntries.length,
    inheritCost: inheritedEntries.length * FUSION_INHERIT_COST
  };
};
const buildFusionSoulRankInheritancePlan = ({
  main,
  subs,
  inherit = false,
  gold = 0,
  ownedItems = {}
} = {}) => {
  if (!main) return {
    eligible: false,
    inherit: false,
    ok: false,
    reason: '主モンが見つかりません。'
  };
  const normalized = normalizeMasuProgression(main);
  const subList = (Array.isArray(subs) ? subs : []).filter(Boolean).map(normalizeMasuProgression);
  const currentStage = normalized.soulRankStage;
  const targetStage = subList.reduce((max, sub) => Math.max(max, sub.soulRankStage), currentStage);
  const eligible = targetStage > currentStage;
  const steps = eligible ? Array.from({
    length: targetStage - currentStage
  }, (_, i) => soulRankEvolutionForStage(currentStage + i + 1)).filter(Boolean) : [];
  const diamondCost = steps.reduce((sum, step) => sum + step.diamondCost, 0);
  const heroProofCost = steps.reduce((sum, step) => sum + step.heroProofCost, 0);
  const goldHave = donationDiamondValue(gold);
  const heroProofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const targetLevelCap = soulRankLevelCap(targetStage);
  const previewMasu = eligible ? {
    ...normalized,
    soulRankStage: targetStage,
    levelCap: targetLevelCap,
    soulPointMaxReachedLevel: normalized.soulPointMaxReachedLevel,
    soulTraitLevels: normalizeSoulTraitLevels(normalized.soulTraitLevels)
  } : normalized;
  const base = {
    eligible,
    inherit: !!inherit,
    currentStage,
    targetStage,
    targetLevelCap,
    steps,
    previewMasu,
    diamondCost,
    heroProofCost,
    goldHave,
    heroProofHave,
    diamondShortage: Math.max(0, diamondCost - goldHave),
    heroProofShortage: Math.max(0, heroProofCost - heroProofHave)
  };
  if (!eligible || !inherit) {
    return {
      ...base,
      ok: true,
      nextGold: goldHave,
      nextOwnedItems: {
        ...(ownedItems || {})
      },
      nextMasu: normalized
    };
  }
  if (goldHave < diamondCost) return {
    ...base,
    ok: false,
    reason: `ダイヤが足りません（あと ${(diamondCost - goldHave).toLocaleString()}）。`
  };
  if (heroProofHave < heroProofCost) return {
    ...base,
    ok: false,
    reason: `勇者の証が足りません（あと ${(heroProofCost - heroProofHave).toLocaleString()}）。`
  };
  return {
    ...base,
    ok: true,
    nextGold: goldHave - diamondCost,
    nextOwnedItems: {
      ...(ownedItems || {}),
      [HERO_PROOF_ITEM_ID]: heroProofHave - heroProofCost
    },
    nextMasu: previewMasu
  };
};
const masuRebirthCost = level => Math.max(0, Math.floor(Number(level) || 0)) * REBIRTH_COST_PER_LEVEL;
const buildMasuBreakthrough = ({
  masu,
  skillKey,
  gold,
  psycheOwned = 0
}) => {
  if (!masu) return {
    ok: false,
    reason: '対象のマスモンが見つかりません。'
  };
  const normalized = normalizeMasuProgression(masu);
  const level = masuBondLevelInfo(normalized).level;
  const psycheCost = breakthroughItemCost(normalized.rebirthCount + 1);
  const psycheHave = Math.max(0, Math.floor(Number(psycheOwned) || 0));
  if (normalized.levelCap >= MAX_MASU_LEVEL_CAP) return {
    ok: false,
    reason: `レベル上限は Lv.${MAX_MASU_LEVEL_CAP} までです。`,
    psycheCost,
    psycheHave
  };
  if (level !== normalized.levelCap) return {
    ok: false,
    reason: `Lv.${normalized.levelCap}到達後に限界突破できます。`,
    psycheCost,
    psycheHave
  };
  const cost = masuRebirthCost(level);
  if (donationDiamondValue(gold) < cost) return {
    ok: false,
    reason: 'ダイヤが不足しています。',
    psycheCost,
    psycheHave
  };
  if (psycheHave < psycheCost) return {
    ok: false,
    reason: `虹のプシュケーが不足しています（必要 ${psycheCost} / 所持 ${psycheHave}）。`,
    psycheCost,
    psycheHave
  };
  const currentSkillLevel = Math.max(0, Math.floor(Number(normalized.uniqueSkillLevels[skillKey]) || 0));
  const raisesSkill = !!skillKey && currentSkillLevel < MAX_UNIQUE_SKILL_LEVEL;
  const uniqueSkillLevels = raisesSkill ? {
    ...normalized.uniqueSkillLevels,
    [skillKey]: currentSkillLevel + 1
  } : {
    ...normalized.uniqueSkillLevels
  };
  const keptSkillPoints = Math.max(0, Math.floor(Number(normalized.uniqueSkillPoints) || 0)) + (raisesSkill ? 0 : 1);
  const nextCount = normalized.rebirthCount + 1;
  const gainedPoints = nextCount === 1 ? BREAKTHROUGH_FIRST_POINTS : BREAKTHROUGH_POINTS;
  const isFinal = nextCount === FINAL_BREAKTHROUGH_COUNT;
  const nextLevelCap = breakthroughLevelCap(nextCount);
  return {
    ok: true,
    cost,
    skillKey: raisesSkill ? skillKey : null,
    skillLevel: raisesSkill ? currentSkillLevel + 1 : null,
    raisesSkill,
    keptSkillPoints,
    gainedPoints,
    finalBreakthrough: isFinal,
    psycheCost,
    psycheHave,
    nextPsyche: psycheHave - psycheCost,
    nextGold: donationDiamondValue(gold) - cost,
    nextMasu: {
      ...normalized,
      rebirthCount: nextCount,
      levelCap: nextLevelCap,
      distAptPoints: Math.max(0, Math.floor(Number(normalized.distAptPoints) || 0)) + gainedPoints,
      uniqueSkillLevels,
      uniqueSkillPoints: keptSkillPoints
    }
  };
};
const buildAutoRepeatBreakthroughs = ({
  masuIds,
  masuMons,
  gold,
  ownedItems,
  breederXp,
  reserveGold = 0,
  reservePsyche = 0
}) => {
  let nextMasuMons = Array.isArray(masuMons) ? masuMons : [];
  let nextGold = donationDiamondValue(gold);
  let nextOwnedItems = {
    ...(ownedItems || {})
  };
  const succeededMasuIds = [];
  const seen = new Set();
  const breederLevel = levelInfo(breederXp).level;
  const breederLevelLimit = breederLevel / 2;
  const followLevelLimit = autoRepeatBreakthroughMaxLevel(breederLevel);
  const protectedGold = donationDiamondValue(reserveGold);
  const protectedPsyche = Math.max(0, Math.floor(Number(reservePsyche) || 0));
  for (const rawId of Array.isArray(masuIds) ? masuIds : []) {
    const id = String(rawId);
    if (seen.has(id)) continue;
    seen.add(id);
    const masu = nextMasuMons.find(entry => String(entry.id) === id);
    if (!masu) continue;
    const normalized = normalizeMasuProgression(masu);
    const settingLevel = normalized.autoRepeatBreakthroughMode === 'follow' ? followLevelLimit : normalized.autoRepeatBreakthroughLevel;
    if (settingLevel <= 0 || normalized.autoRepeatBreakthroughMode === 'off') continue;
    const result = buildMasuBreakthrough({
      masu,
      skillKey: '',
      gold: nextGold,
      psycheOwned: ownedItemCount(nextOwnedItems, BREAKTHROUGH_ITEM_ID)
    });
    if (!result.ok || result.nextMasu.levelCap > settingLevel || result.nextMasu.levelCap > breederLevelLimit) continue;
    if (result.nextGold < protectedGold || result.nextPsyche < protectedPsyche) continue;
    nextMasuMons = nextMasuMons.map(entry => String(entry.id) === id ? result.nextMasu : entry);
    nextGold = result.nextGold;
    nextOwnedItems = {
      ...nextOwnedItems,
      [BREAKTHROUGH_ITEM_ID]: result.nextPsyche
    };
    succeededMasuIds.push(masu.id);
  }
  return {
    nextMasuMons,
    nextGold,
    nextOwnedItems,
    succeededMasuIds
  };
};
const buildMasuReincarnation = ({
  masu,
  skillKey,
  gold,
  lockedIds = []
}) => {
  if (!masu) return {
    ok: false,
    reason: '対象のマスモンが見つかりません。'
  };
  if (isMasuLocked(lockedIds, masu.id)) return {
    ok: false,
    reason: `「${masu.name}」は転生ロック(🔁)中なので転生できません。マスモン詳細でロックを外してから転生してください。`
  };
  const normalized = normalizeMasuProgression(masu);
  const level = masuBondLevelInfo(normalized).level;
  if (level < REINCARNATE_MIN_LEVEL) return {
    ok: false,
    reason: `Lv.${REINCARNATE_MIN_LEVEL}到達後に転生できます。`
  };
  const cost = masuRebirthCost(level);
  if (donationDiamondValue(gold) < cost) return {
    ok: false,
    reason: 'ダイヤが不足しています。'
  };
  const currentSkillLevel = Math.max(0, Math.floor(Number(normalized.uniqueSkillLevels[skillKey]) || 0));
  const raisesSkill = !!skillKey && currentSkillLevel < MAX_UNIQUE_SKILL_LEVEL;
  const uniqueSkillLevels = raisesSkill ? {
    ...normalized.uniqueSkillLevels,
    [skillKey]: currentSkillLevel + 1
  } : {
    ...normalized.uniqueSkillLevels
  };
  const keptSkillPoints = Math.max(0, Math.floor(Number(normalized.uniqueSkillPoints) || 0)) + (raisesSkill ? 0 : 1);
  const nextLevel = Math.max(1, level - REINCARNATE_LEVEL_DROP);
  const nextCount = normalized.reincarnateCount + 1;
  const nextOwnBonusPoints = normalized.reincarnateBonusPoints + REINCARNATE_POINTS;
  const nextPoints = levelBasedEnhancePoints(nextLevel) + totalBreakthroughPoints(normalized.rebirthCount) + nextOwnBonusPoints + normalized.inheritedReincarnateBonusPoints;
  return {
    ok: true,
    cost,
    skillKey: raisesSkill ? skillKey : null,
    skillLevel: raisesSkill ? currentSkillLevel + 1 : null,
    raisesSkill,
    keptSkillPoints,
    fromLevel: level,
    nextLevel,
    gainedPoints: REINCARNATE_POINTS,
    nextPoints,
    nextGold: donationDiamondValue(gold) - cost,
    nextMasu: resetMasuForRebirth(normalized, {
      reincarnateCount: nextCount,
      reincarnateBonusPoints: nextOwnBonusPoints,
      levelCap: normalized.levelCap,
      toLevel: nextLevel,
      distAptPoints: nextPoints,
      uniqueSkillLevels,
      uniqueSkillPoints: keptSkillPoints
    })
  };
};
const OFFERING_TICKET_DIAMONDS = 100;
const OFFERING_TICKET_XP = 15;
const OFFERING_MAX_REINCARNATIONS = 100000;
const OFFERING_MODES = Object.freeze(['diamonds', 'levels', 'reincarnate']);
const offeringXpForDiamonds = diamonds => Math.floor(donationDiamondValue(diamonds) * OFFERING_TICKET_XP / OFFERING_TICKET_DIAMONDS);
const offeringDiamondsForXp = xp => Math.ceil(donationDiamondValue(xp) * OFFERING_TICKET_DIAMONDS / OFFERING_TICKET_XP);
const offeringStopMessage = reason => ({
  funds: 'ダイヤが足りないため、ここまでで止まります。',
  psyche: '虹のプシュケーが足りないため、ここで止まります。',
  cap: 'レベル上限に届いたため、ここまでで止まります（限界突破も行うにすると先へ進めます）。',
  max: 'これ以上は上げられません（Lv.400の先は超越・魂格進化が必要です）。',
  locked: '転生ロック中のマスモンは転生できません。',
  level: '絆Lv.100に届かないため、転生できません。',
  none: ''
})[reason] || '';
const buildMasuOffering = ({
  masu,
  gold,
  ownedItems,
  lockedIds = [],
  mode = 'diamonds',
  amount = 0,
  autoBreakthrough = false
}) => {
  const empty = {
    ok: false,
    changed: false,
    reason: '',
    stopReason: 'none',
    stopMessage: '',
    spent: 0,
    xpDiamonds: 0,
    breakDiamonds: 0,
    reincDiamonds: 0,
    xpGained: 0,
    breakthroughs: 0,
    psycheUsed: 0,
    reincarnations: 0,
    fromLevel: 1,
    toLevel: 1,
    fromCap: 0,
    toCap: 0
  };
  if (!masu) return {
    ...empty,
    reason: '対象のマスモンが見つかりません。'
  };
  if (!OFFERING_MODES.includes(mode)) return {
    ...empty,
    reason: 'お布施の種類が正しくありません。'
  };
  const normalized = normalizeMasuProgression(masu);
  const goldHave = donationDiamondValue(gold);
  const psycheHave = Math.max(0, Math.floor(Number(ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID)) || 0));
  const requested = donationDiamondValue(amount);
  const fromLevel = masuBondLevelInfo(normalized).level;
  const base = {
    ...empty,
    fromLevel,
    toLevel: fromLevel,
    fromCap: normalized.levelCap,
    toCap: normalized.levelCap
  };
  if (requested <= 0) return {
    ...base,
    reason: mode === 'diamonds' ? 'お布施のダイヤを入力してください。' : mode === 'levels' ? '上げるレベルを選んでください。' : '転生の回数を選んでください。'
  };
  const limit = mode === 'diamonds' ? Math.min(goldHave, requested) : goldHave;
  const st = {
    masu: normalized,
    xp: 0,
    breakCost: 0,
    reincCost: 0,
    psyche: psycheHave,
    breakthroughs: 0,
    reincarnations: 0,
    stop: 'none',
    stopDetail: ''
  };
  const spent = () => offeringDiamondsForXp(st.xp) + st.breakCost + st.reincCost;
  const stop = (reason, detail = '') => {
    if (st.stop === 'none') {
      st.stop = reason;
      st.stopDetail = detail;
    }
  };
  const offerXp = xpWanted => {
    let left = Math.max(0, Math.floor(Number(xpWanted) || 0));
    for (let guard = 0; guard < 2000 && left > 0 && st.stop === 'none'; guard++) {
      const cur = st.masu;
      const room = Math.max(0, totalBondXpForLevel(cur.levelCap) - donationDiamondValue(cur.bondXp));
      if (room > 0) {
        const fundsXp = Math.max(0, offeringXpForDiamonds(limit - st.breakCost - st.reincCost) - st.xp);
        const take = Math.min(left, room, fundsXp);
        if (take <= 0) {
          stop('funds');
          break;
        }
        const res = applyBondXpGain(cur, take);
        if (res.xpGain <= 0) {
          stop('cap');
          break;
        }
        st.masu = res.masu;
        st.xp += res.xpGain;
        left -= res.xpGain;
        if (fundsXp < Math.min(left + res.xpGain, room)) stop('funds');
        continue;
      }
      if (!autoBreakthrough) {
        stop('cap');
        break;
      }
      const r = buildMasuBreakthrough({
        masu: cur,
        skillKey: '',
        gold: limit - spent(),
        psycheOwned: st.psyche
      });
      if (!r.ok) {
        const levelMax = cur.levelCap >= MAX_MASU_LEVEL_CAP;
        stop(levelMax ? 'max' : r.psycheHave < r.psycheCost ? 'psyche' : 'funds', r.reason);
        break;
      }
      st.masu = r.nextMasu;
      st.breakCost += r.cost;
      st.psyche = r.nextPsyche;
      st.breakthroughs++;
    }
    return left;
  };
  if (mode === 'diamonds') {
    offerXp(autoBreakthrough ? 1e12 : offeringXpForDiamonds(limit));
  } else if (mode === 'levels') {
    const target = Math.min(SOUL_RANK_LEVEL_CAP, fromLevel + requested);
    offerXp(totalBondXpForLevel(target) - donationDiamondValue(st.masu.bondXp));
  } else {
    const times = Math.min(OFFERING_MAX_REINCARNATIONS, requested);
    for (let i = 0; i < times && st.stop === 'none'; i++) {
      if (masuBondLevelInfo(st.masu).level < REINCARNATE_MIN_LEVEL) {
        offerXp(totalBondXpForLevel(REINCARNATE_MIN_LEVEL) - donationDiamondValue(st.masu.bondXp));
        if (masuBondLevelInfo(st.masu).level < REINCARNATE_MIN_LEVEL) {
          stop(st.stop === 'none' ? 'level' : st.stop);
          break;
        }
      }
      const r = buildMasuReincarnation({
        masu: st.masu,
        skillKey: '',
        gold: limit - spent(),
        lockedIds
      });
      if (!r.ok) {
        stop(isMasuLocked(lockedIds, st.masu.id) ? 'locked' : 'funds', r.reason);
        break;
      }
      st.masu = r.nextMasu;
      st.reincCost += r.cost;
      st.reincarnations++;
    }
  }
  const total = spent();
  const toLevel = masuBondLevelInfo(st.masu).level;
  const changed = st.xp > 0 || st.breakthroughs > 0 || st.reincarnations > 0;
  return {
    ...base,
    ok: changed && total <= goldHave,
    changed,
    reason: changed ? '' : offeringStopMessage(st.stop) || 'お布施できる内容がありません。',
    stopReason: st.stop,
    stopMessage: offeringStopMessage(st.stop),
    stopDetail: st.stopDetail,
    spent: total,
    xpDiamonds: offeringDiamondsForXp(st.xp),
    breakDiamonds: st.breakCost,
    reincDiamonds: st.reincCost,
    xpGained: st.xp,
    breakthroughs: st.breakthroughs,
    psycheUsed: psycheHave - st.psyche,
    reincarnations: st.reincarnations,
    toLevel,
    toCap: st.masu.levelCap,
    gainedPoints: Math.max(0, (st.masu.distAptPoints || 0) - (normalized.distAptPoints || 0)),
    nextGold: goldHave - total,
    nextOwnedItems: {
      ...(ownedItems || {}),
      [BREAKTHROUGH_ITEM_ID]: st.psyche
    },
    nextMasu: st.masu
  };
};
const REINCARNATE_BATCH_MAX = 100000;
const buildMasuReincarnationBatch = ({
  masu,
  skillKey,
  gold,
  lockedIds = [],
  count = 1
}) => {
  const wanted = Math.min(REINCARNATE_BATCH_MAX, Math.max(1, Math.floor(Number(count) || 1)));
  let cur = masu,
    goldLeft = donationDiamondValue(gold),
    spent = 0,
    done = 0,
    first = null,
    last = null,
    reason = '';
  for (let i = 0; i < wanted; i++) {
    const r = buildMasuReincarnation({
      masu: cur,
      skillKey,
      gold: goldLeft,
      lockedIds
    });
    if (!r.ok) {
      reason = r.reason;
      break;
    }
    if (!first) first = r;
    last = r;
    cur = r.nextMasu;
    goldLeft = r.nextGold;
    spent += r.cost;
    done++;
  }
  if (!last) return {
    ok: false,
    reason: reason || '転生できません。',
    count: 0,
    cost: 0
  };
  return {
    ...last,
    ok: true,
    count: done,
    cost: spent,
    fromLevel: first.fromLevel,
    stopReason: done < wanted ? reason : ''
  };
};
const buildMasuReincarnationMulti = ({
  masuMons = [],
  ids = [],
  gold = 0,
  lockedIds = [],
  times = 1
} = {}) => {
  const list = Array.isArray(masuMons) ? masuMons : [];
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).map(id => String(id)))];
  const perMon = times === 'max' ? REINCARNATE_BATCH_MAX : Math.min(REINCARNATE_BATCH_MAX, Math.max(1, Math.floor(Number(times) || 1)));
  let goldLeft = donationDiamondValue(gold),
    spent = 0,
    total = 0,
    reason = '',
    stoppedId = null,
    outOfGold = false;
  const done = [];
  const byId = new Map(list.map(m => [String(m?.id), m]));
  for (const id of wanted) {
    let cur = byId.get(id) || null,
      count = 0,
      cost = 0,
      first = null,
      last = null;
    for (let i = 0; i < perMon; i++) {
      const r = buildMasuReincarnation({
        masu: cur,
        skillKey: '',
        gold: goldLeft,
        lockedIds
      });
      if (!r.ok) {
        outOfGold = r.reason === 'ダイヤが不足しています。';
        if (!count || outOfGold) {
          reason = r.reason;
          stoppedId = id;
        }
        break;
      }
      if (!first) first = r;
      last = r;
      cur = r.nextMasu;
      goldLeft = r.nextGold;
      cost += r.cost;
      count++;
    }
    if (count) {
      done.push({
        id,
        count,
        cost,
        fromLevel: first.fromLevel,
        nextLevel: last.nextLevel,
        nextPoints: last.nextPoints,
        result: last
      });
      byId.set(id, cur);
      spent += cost;
      total += count;
    }
    if (stoppedId) break;
  }
  if (!done.length) return {
    ok: false,
    reason: reason || '転生できるマスモンがいません。',
    done: [],
    count: 0,
    total: 0,
    cost: 0,
    nextGold: donationDiamondValue(gold),
    nextMasuMons: list,
    stoppedId
  };
  const changed = new Map(done.map(d => [d.id, d.result.nextMasu]));
  return {
    ok: true,
    done,
    count: done.length,
    total,
    cost: spent,
    nextGold: goldLeft,
    nextMasuMons: list.map(m => changed.get(String(m?.id)) || m),
    gainedPoints: total * REINCARNATE_POINTS,
    keptSkillPointsGain: total,
    stopReason: stoppedId ? reason : '',
    stoppedId,
    outOfGold
  };
};
const donationDiamondValue = bondXp => {
  const value = Number(bondXp);
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
};
const donationPsycheValue = masu => Math.floor(masuBondLevelInfo(masu).level / 5);
const randomRegenerationStat = (baseValue, random = Math.random) => Math.round(baseValue * (0.9 + Math.max(0, Math.min(1, Number(random()) || 0)) * 0.2));
const buildRegeneratedMasu = (base, random = Math.random, now = Date.now()) => {
  if (!base) return null;
  const individualStats = {
    hp: randomRegenerationStat(base.baseHp, random),
    atk: randomRegenerationStat(base.baseAtk, random),
    def: randomRegenerationStat(base.baseDef, random),
    guts: randomRegenerationStat(base.baseGuts, random)
  };
  const masu = {
    id: `masu_regenerated_${now}_${Math.random().toString(36).slice(2, 8)}`,
    baseId: base.id,
    name: base.name,
    bondXp: 0,
    distAptPoints: 0,
    distApt: [...(base.distAptitude || ['C', 'C', 'C', 'C'])],
    distAptBoosts: [0, 0, 0, 0],
    statPoints: {
      hp: 0,
      atk: 0,
      def: 0,
      guts: 0
    },
    individualStats,
    individualStatOffsets: {
      hp: individualStats.hp - base.baseHp,
      atk: individualStats.atk - base.baseAtk,
      def: individualStats.def - base.baseDef,
      guts: individualStats.guts - base.baseGuts
    },
    createdAt: now
  };
  return masuBaselineRepresentationsMatch(masu) ? masu : null;
};
const rosterBaseId = (entryId, masuMons) => {
  if (typeof entryId !== 'string') return null;
  if (!entryId.startsWith('masu:')) return entryId;
  return masuMons.find(m => String(m.id) === entryId.slice(5))?.baseId || null;
};
const MONSTER_PARTY_SET_COUNT = 5;
const MONSTER_PARTY_SETS_KEY = 'mh_monster_roster_sets_v1';
const MONSTER_PARTY_SETS_MIGRATED_KEY = 'mh_monster_roster_sets_migrated_v1';
const defaultMonsterPartySetName = index => `セット${index + 1}`;
const normalizeMonsterPartySets = (saved, legacyRoster = []) => {
  const source = saved && typeof saved === 'object' ? saved : null;
  const sourceRosters = Array.isArray(source?.rosters) ? source.rosters : null;
  const sourceNames = Array.isArray(source?.names) ? source.names : [];
  const activeValue = Number(source?.activeIndex);
  const activeIndex = Number.isInteger(activeValue) && activeValue >= 0 && activeValue < MONSTER_PARTY_SET_COUNT ? activeValue : 0;
  return {
    version: 1,
    activeIndex,
    names: Array.from({
      length: MONSTER_PARTY_SET_COUNT
    }, (_, index) => {
      const name = typeof sourceNames[index] === 'string' ? sourceNames[index].trim().slice(0, 20) : '';
      return name || defaultMonsterPartySetName(index);
    }),
    rosters: Array.from({
      length: MONSTER_PARTY_SET_COUNT
    }, (_, index) => {
      const roster = sourceRosters ? sourceRosters[index] : index === 0 ? legacyRoster : [];
      return Array.isArray(roster) ? [...roster] : [];
    })
  };
};
const repairRosterAfterDonation = (roster, donated, remainingMasuMons, unlockedMonsterIds, validBaseIds, requiredCount) => {
  const donatedEntry = `masu:${donated.id}`;
  if (!roster.includes(donatedEntry)) return {
    ok: true,
    roster: [...roster]
  };
  const next = roster.filter(id => id !== donatedEntry);
  const usedBases = new Set(next.map(id => rosterBaseId(id, remainingMasuMons)).filter(Boolean));
  const candidates = [donated.baseId, ...unlockedMonsterIds];
  for (const baseId of candidates) {
    if (next.length >= requiredCount) break;
    if (!validBaseIds.includes(baseId) || usedBases.has(baseId)) continue;
    next.splice(Math.min(roster.indexOf(donatedEntry), next.length), 0, baseId);
    usedBases.add(baseId);
  }
  const valid = next.length === requiredCount && next.every(id => {
    const baseId = rosterBaseId(id, remainingMasuMons);
    return baseId && validBaseIds.includes(baseId);
  }) && new Set(next.map(id => rosterBaseId(id, remainingMasuMons))).size === next.length;
  return valid ? {
    ok: true,
    roster: next
  } : {
    ok: false,
    reason: '有効なモンスターを8体編成できないため、寄付を中止しました。'
  };
};
const normalizeHomePastureIds = (savedIds, masuMons, validBaseIds) => {
  const validBases = validBaseIds instanceof Set ? validBaseIds : new Set(validBaseIds || []);
  const ownedIds = (Array.isArray(masuMons) ? masuMons : []).filter(m => validBases.has(m.baseId)).map(m => String(m.id));
  if (!Array.isArray(savedIds)) return ownedIds.slice(0, 1);
  const owned = new Set(ownedIds);
  return [...new Set(savedIds.map(String))].filter(id => owned.has(id)).slice(0, 5);
};
const MASU_LOCK_KEY = 'mh_masu_locked_v1';
const MASU_REBIRTH_LOCK_KEY = 'mh_masu_lock_rebirth_v1';
const MASU_LOCK_KINDS = Object.freeze({
  keep: Object.freeze({
    key: MASU_LOCK_KEY,
    label: 'お気に入り',
    emoji: '🔒',
    blocks: '削除・合体の副・寄付'
  }),
  rebirth: Object.freeze({
    key: MASU_REBIRTH_LOCK_KEY,
    label: '転生ロック',
    emoji: '🔁',
    blocks: '転生'
  })
});
const normalizeMasuLockIds = saved => Array.isArray(saved) ? [...new Set(saved.filter(v => typeof v === 'string' && v || Number.isFinite(v)).map(String))] : [];
const isMasuLocked = (lockedIds, masuId) => Array.isArray(lockedIds) && masuId != null && lockedIds.includes(String(masuId));
const toggleMasuLockIds = (lockedIds, masuId) => {
  const ids = normalizeMasuLockIds(lockedIds),
    id = String(masuId);
  return ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
};
const buildMasuDonation = ({
  masuMons,
  targetId,
  gold,
  monsterRosterIds,
  draftMonsterRoster,
  unlockedMonsterIds,
  validBaseIds,
  requiredCount,
  lockedIds = []
}) => {
  const donated = masuMons.find(m => String(m.id) === String(targetId));
  if (!donated) return {
    ok: false,
    reason: '対象のマスモンはすでに所持していません。'
  };
  if (isMasuLocked(lockedIds, targetId)) return {
    ok: false,
    reason: `「${donated.name}」はお気に入り(🔒)なので寄付できません。お気に入りを外してから寄付してください。`
  };
  const nextMasuMons = masuMons.filter(m => String(m.id) !== String(targetId));
  const active = repairRosterAfterDonation(monsterRosterIds, donated, nextMasuMons, unlockedMonsterIds, validBaseIds, requiredCount);
  if (!active.ok) return active;
  const draft = repairRosterAfterDonation(draftMonsterRoster, donated, nextMasuMons, unlockedMonsterIds, validBaseIds, requiredCount);
  if (!draft.ok) return draft;
  const diamonds = donationDiamondValue(donated.bondXp);
  const psyche = donationPsycheValue(donated);
  return {
    ok: true,
    donated,
    diamonds,
    psyche,
    nextGold: donationDiamondValue(gold) + diamonds,
    nextMasuMons,
    nextRoster: active.roster,
    nextDraftRoster: draft.roster
  };
};
const buildMasuDonations = ({
  targetIds,
  ...state
}) => {
  const ids = [...new Set((Array.isArray(targetIds) ? targetIds : []).map(String))];
  if (!ids.length) return {
    ok: false,
    reason: '寄付するマスモンを選んでください。'
  };
  let current = {
    ...state
  };
  const donated = [];
  let diamonds = 0,
    psyche = 0;
  for (const targetId of ids) {
    const result = buildMasuDonation({
      ...current,
      targetId
    });
    if (!result.ok) return result;
    donated.push(result.donated);
    diamonds += result.diamonds;
    psyche += result.psyche;
    current = {
      ...current,
      masuMons: result.nextMasuMons,
      gold: result.nextGold,
      monsterRosterIds: result.nextRoster,
      draftMonsterRoster: result.nextDraftRoster
    };
  }
  return {
    ok: true,
    donated,
    diamonds,
    psyche,
    nextGold: current.gold,
    nextMasuMons: current.masuMons,
    nextRoster: current.monsterRosterIds,
    nextDraftRoster: current.draftMonsterRoster
  };
};
