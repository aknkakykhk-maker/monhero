const TACTICS_START_GUTS_RATE = 0.5;
const tacticsSafeInt = (value, fallback = 0) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? n : fallback;
};
const tacticsClamp = (value, min, max) => Math.max(min, Math.min(max, value));
const createTacticsUnit = (mon, {
  fullGuts = false
} = {}) => {
  if (!mon) return null;
  const maxHp = Math.max(1, tacticsSafeInt(mon.baseHp, 1));
  const maxGuts = Math.max(0, tacticsSafeInt(mon.baseGuts, 0));
  return {
    id: mon.id || null,
    masuId: mon.masuId ?? null,
    name: mon.masuName || mon.name || '',
    hp: maxHp,
    maxHp,
    baseMaxHp: maxHp,
    atk: Math.max(0, tacticsSafeInt(mon.baseAtk, 0)),
    def: Math.max(0, tacticsSafeInt(mon.baseDef, 0)),
    guts: fullGuts ? maxGuts : Math.floor(maxGuts * TACTICS_START_GUTS_RATE),
    maxGuts,
    baseMaxGuts: maxGuts,
    downed: false
  };
};
const normalizeTacticsUnit = unit => {
  if (!unit || typeof unit !== 'object') return null;
  const maxHp = Math.max(1, tacticsSafeInt(unit.maxHp, 1));
  const baseMaxHp = Math.max(1, tacticsSafeInt(unit.baseMaxHp, maxHp));
  const maxGuts = Math.max(0, tacticsSafeInt(unit.maxGuts, 0));
  const baseMaxGuts = Math.max(0, tacticsSafeInt(unit.baseMaxGuts, maxGuts));
  const hp = tacticsClamp(tacticsSafeInt(unit.hp, 0), 0, maxHp);
  return {
    ...unit,
    hp,
    maxHp,
    baseMaxHp,
    downed: hp <= 0 ? true : hp >= maxHp ? false : !!unit.downed,
    atk: Math.max(0, tacticsSafeInt(unit.atk, 0)),
    def: Math.max(0, tacticsSafeInt(unit.def, 0)),
    guts: tacticsClamp(tacticsSafeInt(unit.guts, 0), 0, maxGuts),
    maxGuts,
    baseMaxGuts
  };
};
const applyTacticsDamage = (unit, damage) => {
  const target = normalizeTacticsUnit(unit);
  if (!target || target.downed) return target;
  const hp = Math.max(0, target.hp - Math.max(0, tacticsSafeInt(damage, 0)));
  return {
    ...target,
    hp,
    downed: hp <= 0
  };
};
const healTacticsUnit = (unit, amount) => {
  const target = normalizeTacticsUnit(unit);
  if (!target) return target;
  return normalizeTacticsUnit({
    ...target,
    hp: Math.min(target.maxHp, target.hp + Math.max(0, tacticsSafeInt(amount, 0)))
  });
};
const reviveTacticsUnit = unit => {
  const target = normalizeTacticsUnit(unit);
  if (!target) return target;
  return normalizeTacticsUnit({
    ...target,
    hp: target.maxHp
  });
};
const payTacticsGuts = (unit, cost) => {
  const target = normalizeTacticsUnit(unit);
  const need = Math.max(0, tacticsSafeInt(cost, 0));
  if (!target || target.downed || target.guts < need) return {
    unit: target,
    payable: false
  };
  return {
    unit: {
      ...target,
      guts: target.guts - need
    },
    payable: true
  };
};
const recoverTacticsGuts = (unit, amount) => {
  const target = normalizeTacticsUnit(unit);
  if (!target || target.downed) return target;
  return {
    ...target,
    guts: Math.min(target.maxGuts, target.guts + Math.max(0, tacticsSafeInt(amount, 0)))
  };
};
const tacticsAliveSlots = units => (Array.isArray(units) ? units : []).map((unit, index) => unit && !normalizeTacticsUnit(unit).downed ? index : -1).filter(index => index >= 0);
const tacticsFilledSlots = units => (Array.isArray(units) ? units : []).map((unit, index) => unit ? index : -1).filter(index => index >= 0);
const tacticsDownedSlots = units => (Array.isArray(units) ? units : []).map((unit, index) => unit && normalizeTacticsUnit(unit).downed ? index : -1).filter(index => index >= 0);
const tacticsTotalHp = units => tacticsAliveSlots(units).reduce((sum, index) => sum + normalizeTacticsUnit(units[index]).hp, 0);
const tacticsTotalMaxHp = units => (Array.isArray(units) ? units : []).reduce((sum, unit) => sum + (unit ? normalizeTacticsUnit(unit).maxHp : 0), 0);
const tacticsTotalGuts = units => tacticsAliveSlots(units).reduce((sum, index) => sum + normalizeTacticsUnit(units[index]).guts, 0);
const tacticsTotalBaseMaxGuts = units => tacticsAliveSlots(units).reduce((sum, index) => sum + normalizeTacticsUnit(units[index]).baseMaxGuts, 0);
const tacticsHasGutsRoom = units => tacticsAliveSlots(units).some(index => {
  const unit = normalizeTacticsUnit(units[index]);
  return unit.guts < unit.maxGuts;
});
const tacticsTotalBaseMaxHp = units => (Array.isArray(units) ? units : []).reduce((sum, unit) => sum + (unit ? normalizeTacticsUnit(unit).baseMaxHp : 0), 0);
const tacticsExMaxRateOf = (unit, kind = 'hp', withShield = true) => {
  const own = kind === 'guts' ? Number(unit && unit.exMaxGutsRate) : NaN;
  const rate = Number.isFinite(own) ? own : Number(unit && unit.exMaxRate);
  const shield = withShield ? Number(unit && unit.exShieldRate) : 0;
  return (Number.isFinite(rate) && rate > 0 ? rate : 0) + (Number.isFinite(shield) && shield > 0 ? shield : 0);
};
const scaleTacticsUnitMaxHp = (unit, hpPct = 0) => {
  const target = normalizeTacticsUnit(unit);
  if (!target) return null;
  const pct = Number.isFinite(Number(hpPct)) ? Math.max(0, Number(hpPct)) : 0;
  const exRate = tacticsExMaxRateOf(target);
  const maxHp = Math.max(1, Math.floor(target.baseMaxHp * (1 + pct) * (1 + exRate)));
  return normalizeTacticsUnit({
    ...target,
    maxHp
  });
};
const scaleTacticsUnitMaxGuts = (unit, gutsPct = 0) => {
  const target = normalizeTacticsUnit(unit);
  if (!target) return null;
  const pct = Number.isFinite(Number(gutsPct)) ? Math.max(0, Number(gutsPct)) : 0;
  const exRate = tacticsExMaxRateOf(target, 'guts');
  const maxGuts = Math.max(0, Math.floor(target.baseMaxGuts * (1 + pct) * (1 + exRate)));
  return normalizeTacticsUnit({
    ...target,
    maxGuts
  });
};
const scaleTacticsUnits = (units, hpPct = 0, gutsPct = 0) => (Array.isArray(units) ? units : []).map(unit => unit ? scaleTacticsUnitMaxGuts(scaleTacticsUnitMaxHp(unit, hpPct), gutsPct) : null);
const damageTacticsTargets = (units, targetSlots, damage) => {
  const hit = new Set((Array.isArray(targetSlots) ? targetSlots : []).filter(Number.isInteger));
  return (Array.isArray(units) ? units : []).map((unit, index) => unit && hit.has(index) ? applyTacticsDamage(unit, damage) : unit);
};
const healTacticsBoard = (units, amount) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const give = Math.max(0, tacticsSafeInt(amount, 0));
  if (give <= 0) return list;
  const missing = tacticsFilledSlots(list).map(index => {
    const unit = normalizeTacticsUnit(list[index]);
    return {
      index,
      need: Math.max(0, unit.maxHp - unit.hp)
    };
  }).filter(entry => entry.need > 0).sort((a, b) => b.need - a.need);
  const totalNeed = missing.reduce((sum, entry) => sum + entry.need, 0);
  if (totalNeed <= 0) return list;
  const budget = Math.min(give, totalNeed);
  let handed = 0;
  const shares = missing.map(entry => {
    const value = Math.floor(budget * entry.need / totalNeed);
    handed += value;
    return {
      ...entry,
      value
    };
  });
  let left = budget - handed;
  for (let i = 0; i < shares.length && left > 0; i++) {
    const add = Math.min(left, shares[i].need - shares[i].value);
    shares[i].value += add;
    left -= add;
  }
  shares.forEach(entry => {
    if (entry.value > 0) list[entry.index] = healTacticsUnit(list[entry.index], entry.value);
  });
  return list;
};
const canTacticsSlotPay = (units, slotIndex, cost) => {
  const list = Array.isArray(units) ? units : [];
  if (!canTacticsSlotAct(list, slotIndex)) return false;
  return normalizeTacticsUnit(list[slotIndex]).guts >= Math.max(0, tacticsSafeInt(cost, 0));
};
const payTacticsGutsAt = (units, slotIndex, cost) => {
  const list = (Array.isArray(units) ? units : []).slice();
  if (!canTacticsSlotPay(list, slotIndex, cost)) return {
    units: list,
    payable: false
  };
  const paid = payTacticsGuts(list[slotIndex], cost);
  if (!paid.payable) return {
    units: list,
    payable: false
  };
  list[slotIndex] = paid.unit;
  return {
    units: list,
    payable: true
  };
};
const recoverTacticsGutsBoard = (units, amount) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const give = Math.max(0, tacticsSafeInt(amount, 0));
  if (give <= 0) return list;
  const missing = tacticsAliveSlots(list).map(index => {
    const unit = normalizeTacticsUnit(list[index]);
    return {
      index,
      need: Math.max(0, unit.maxGuts - unit.guts)
    };
  }).filter(entry => entry.need > 0).sort((a, b) => b.need - a.need);
  const totalNeed = missing.reduce((sum, entry) => sum + entry.need, 0);
  if (totalNeed <= 0) return list;
  const budget = Math.min(give, totalNeed);
  let handed = 0;
  const shares = missing.map(entry => {
    const value = Math.floor(budget * entry.need / totalNeed);
    handed += value;
    return {
      ...entry,
      value
    };
  });
  let left = budget - handed;
  for (let i = 0; i < shares.length && left > 0; i++) {
    const add = Math.min(left, shares[i].need - shares[i].value);
    shares[i].value += add;
    left -= add;
  }
  shares.forEach(entry => {
    if (entry.value > 0) list[entry.index] = recoverTacticsGuts(list[entry.index], entry.value);
  });
  return list;
};
const selfDamageTacticsBoard = (units, damage) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const total = Math.max(0, tacticsSafeInt(damage, 0));
  if (total <= 0) return list;
  const alive = tacticsAliveSlots(list).map(index => ({
    index,
    room: Math.max(0, normalizeTacticsUnit(list[index]).hp - 1)
  })).filter(entry => entry.room > 0);
  const room = alive.reduce((sum, entry) => sum + entry.room, 0);
  if (room <= 0) return list;
  const budget = Math.min(total, room);
  let handed = 0;
  const shares = alive.map(entry => {
    const value = Math.floor(budget * entry.room / room);
    handed += value;
    return {
      ...entry,
      value
    };
  });
  let left = budget - handed;
  for (let i = 0; i < shares.length && left > 0; i++) {
    const add = Math.min(left, shares[i].room - shares[i].value);
    shares[i].value += add;
    left -= add;
  }
  shares.forEach(entry => {
    if (entry.value > 0) list[entry.index] = applyTacticsDamage(list[entry.index], entry.value);
  });
  return list;
};
const healTacticsAt = (units, slotIndex, amount) => {
  const list = (Array.isArray(units) ? units : []).slice();
  if (!list[slotIndex]) return list;
  list[slotIndex] = healTacticsUnit(list[slotIndex], amount);
  return list;
};
const recoverTacticsGutsAt = (units, slotIndex, amount) => {
  const list = (Array.isArray(units) ? units : []).slice();
  if (!canTacticsSlotAct(list, slotIndex)) return list;
  list[slotIndex] = recoverTacticsGuts(list[slotIndex], amount);
  return list;
};
const selfDamageTacticsAt = (units, slotIndex, amount) => {
  const list = (Array.isArray(units) ? units : []).slice();
  if (!canTacticsSlotAct(list, slotIndex)) return list;
  const unit = normalizeTacticsUnit(list[slotIndex]);
  const hurt = Math.min(Math.max(0, tacticsSafeInt(amount, 0)), Math.max(0, unit.hp - 1));
  if (hurt <= 0) return list;
  list[slotIndex] = applyTacticsDamage(list[slotIndex], hurt);
  return list;
};
const reviveTacticsAt = (units, slotIndex) => {
  const list = (Array.isArray(units) ? units : []).slice();
  if (!list[slotIndex]) return list;
  list[slotIndex] = reviveTacticsUnit(list[slotIndex]);
  return list;
};
const applyTacticsTraining = (units, slotIndex, after, hpPct = 0, gutsPct = 0) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const target = list[slotIndex] ? normalizeTacticsUnit(list[slotIndex]) : null;
  if (!target || !after) return list;
  const grown = {
    ...target,
    atk: Math.max(0, tacticsSafeInt(after.atk, target.atk)),
    def: Math.max(0, tacticsSafeInt(after.def, target.def)),
    baseMaxHp: Math.max(1, tacticsSafeInt(after.hp, target.baseMaxHp)),
    baseMaxGuts: Math.max(0, tacticsSafeInt(after.guts, target.baseMaxGuts))
  };
  list[slotIndex] = scaleTacticsUnitMaxGuts(scaleTacticsUnitMaxHp(grown, hpPct), gutsPct);
  return list;
};
const tacticsPartyStat = (units, key) => {
  const filled = tacticsFilledSlots(units);
  if (!filled.length) return 0;
  return Math.floor(filled.reduce((sum, index) => sum + normalizeTacticsUnit(units[index])[key], 0) / filled.length);
};
const tacticsPartyAtk = units => tacticsPartyStat(units, 'atk');
const tacticsPartyDef = units => tacticsPartyStat(units, 'def');
const tacticsMaxDef = units => tacticsFilledSlots(units).reduce((best, index) => Math.max(best, normalizeTacticsUnit(units[index]).def), 0);
const wipeTacticsBoard = units => (Array.isArray(units) ? units : []).map(unit => unit ? applyTacticsDamage(unit, Number.MAX_SAFE_INTEGER) : null);
const isTacticsWipedOut = units => tacticsFilledSlots(units).length > 0 && tacticsAliveSlots(units).length === 0;
const canTacticsSlotAct = (units, slotIndex) => tacticsAliveSlots(units).includes(slotIndex);
const TACTICS_SCORE_DIVISOR = 1000;
const shrinkTacticsScore = score => {
  const raw = Math.floor(Number(score) || 0);
  if (!(raw > 0)) return 0;
  return Math.max(1, Math.floor(raw / TACTICS_SCORE_DIVISOR));
};
const shrinkBattleScore = shrinkTacticsScore;
const BATTLE_SCORE_SHRINK_MIGRATED_KEY = 'mh_battle_score_shrink_migrated_v1';
const shrinkSavedBattleScore = value => {
  const n = Number(value);
  if (!Number.isFinite(n) || !(n > 0)) return value;
  return shrinkBattleScore(n);
};
const isBattleScoreShrinkRankingKey = difficulty => {
  const d = String(difficulty || '');
  return d.length > 0 && !/^(tactics|rhythm)/i.test(d);
};
const shrinkSpeciesProgressScores = progress => {
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) return progress;
  if (!progress.species || typeof progress.species !== 'object' || Array.isArray(progress.species)) return progress;
  const species = {};
  Object.keys(progress.species).forEach(speciesId => {
    const entry = progress.species[speciesId];
    if (!entry || typeof entry !== 'object' || !entry.records || typeof entry.records !== 'object' || Array.isArray(entry.records)) {
      species[speciesId] = entry;
      return;
    }
    const records = {};
    Object.keys(entry.records).forEach(difficultyId => {
      const record = entry.records[difficultyId];
      records[difficultyId] = record && typeof record === 'object' && !Array.isArray(record) && 'bestScore' in record ? {
        ...record,
        bestScore: shrinkSavedBattleScore(record.bestScore)
      } : record;
    });
    species[speciesId] = {
      ...entry,
      records
    };
  });
  return {
    ...progress,
    species
  };
};
const shrinkLocalRankingEntries = list => (Array.isArray(list) ? list : []).map(entry => entry && typeof entry === 'object' && 'score' in entry ? {
  ...entry,
  score: shrinkSavedBattleScore(entry.score)
} : entry);
const migrateBattleScoresToShrunk = async (get, set, list, transaction) => {
  try {
    if (await get(BATTLE_SCORE_SHRINK_MIGRATED_KEY, false, false)) return {
      done: false,
      changed: 0
    };
    const entries = [];
    const plan = (key, before, next) => {
      if (JSON.stringify(before) !== JSON.stringify(next)) entries.push({
        key,
        before,
        next
      });
    };
    for (const prefix of ['mh_hs_', 'mh_quick_hs_', 'mh_pro_hs_', 'mh_extreme_hs_']) {
      for (const key of (await list(prefix, false)) || []) {
        const before = await get(key, 0, false);
        plan(key, before, shrinkSavedBattleScore(before));
      }
    }
    const speciesBefore = await get(SPECIES_CHALLENGE_PROGRESS_KEY, null, false);
    if (speciesBefore) plan(SPECIES_CHALLENGE_PROGRESS_KEY, speciesBefore, shrinkSpeciesProgressScores(speciesBefore));
    for (const key of (await list('mh_rank_', false)) || []) {
      if (!isBattleScoreShrinkRankingKey(key.slice('mh_rank_'.length))) continue;
      const before = await get(key, [], false);
      if (Array.isArray(before)) plan(key, before, shrinkLocalRankingEntries(before));
    }
    const cacheBefore = await get('mh_ranking_cache', null, false);
    if (cacheBefore) plan('mh_ranking_cache', cacheBefore, null);
    const changed = entries.length;
    entries.push({
      key: BATTLE_SCORE_SHRINK_MIGRATED_KEY,
      before: false,
      next: true
    });
    const ok = await transaction(entries, get, set);
    return {
      done: ok,
      changed: ok ? changed : 0
    };
  } catch (error) {
    console.error('[score-shrink] migration failed:', error && error.message ? error.message : error);
    return {
      done: false,
      changed: 0
    };
  }
};
const TACTICS_ENEMY_POWER_EXPONENT = 0.7;
const TACTICS_ENEMY_POWER_MAX = 6;
const tacticsEnemyPowerMultiplier = (startPower, nowPower, exponent = TACTICS_ENEMY_POWER_EXPONENT) => {
  const start = Math.max(0, Number(startPower) || 0);
  const now = Math.max(0, Number(nowPower) || 0);
  if (!(start > 0) || !(now > start)) return 1;
  const safeExponent = Number.isFinite(Number(exponent)) ? Math.max(0, Number(exponent)) : TACTICS_ENEMY_POWER_EXPONENT;
  const raw = Math.pow(now / start, safeExponent);
  if (!Number.isFinite(raw)) return 1;
  return Math.min(TACTICS_ENEMY_POWER_MAX, Math.max(1, raw));
};
const TACTICS_TARGET_LOW_HP_BIAS = 2;
const tacticsTargetWeights = (units, bias = TACTICS_TARGET_LOW_HP_BIAS, hate = null, copy = null) => {
  const safeBias = Number.isFinite(Number(bias)) ? Math.max(0, Number(bias)) : TACTICS_TARGET_LOW_HP_BIAS;
  const list = tacticsAliveSlots(units).map(index => {
    const unit = normalizeTacticsUnit(units[index]);
    const remain = unit.maxHp > 0 ? tacticsClamp(unit.hp / unit.maxHp, 0, 1) : 1;
    return {
      index,
      weight: (1 + safeBias * (1 - remain)) * tacticsHateWeightMult(hate, index)
    };
  });
  if (isTacticsAiCopyStanding(copy)) {
    const remain = copy.maxHp > 0 ? tacticsClamp(copy.hp / copy.maxHp, 0, 1) : 1;
    const mult = Array.isArray(hate) ? tacticsHateWeightMult([tacticsHateNum(copy.hate)], 0) : 1;
    list.push({
      index: TACTICS_AI_COPY_TARGET,
      weight: (1 + safeBias * (1 - remain)) * mult
    });
  }
  return list;
};
const tacticsTargetChancesWithCopy = (units, hate = null, bias = TACTICS_TARGET_LOW_HP_BIAS, copy = null) => {
  const out = {
    slots: [null, null, null, null],
    copy: null
  };
  const weights = tacticsTargetWeights(units, bias, hate, copy);
  const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
  if (!weights.length || !(total > 0)) return out;
  const order = index => index === TACTICS_AI_COPY_TARGET ? 99 : index;
  const parts = weights.map(entry => {
    const v = entry.weight / total * 100;
    return {
      index: entry.index,
      pct: Math.floor(v),
      rest: v - Math.floor(v)
    };
  });
  let left = 100 - parts.reduce((sum, p) => sum + p.pct, 0);
  [...parts].sort((a, b) => b.rest - a.rest || order(a.index) - order(b.index)).forEach(p => {
    if (left > 0) {
      p.pct += 1;
      left -= 1;
    }
  });
  parts.forEach(p => {
    if (p.index === TACTICS_AI_COPY_TARGET) out.copy = p.pct;else out.slots[p.index] = p.pct;
  });
  return out;
};
const tacticsTargetChances = (units, hate = null, bias = TACTICS_TARGET_LOW_HP_BIAS) => tacticsTargetChancesWithCopy(units, hate, bias, null).slots;
const chooseTacticsTarget = (units, random = Math.random, bias = TACTICS_TARGET_LOW_HP_BIAS, hate = null, copy = null) => {
  const weights = tacticsTargetWeights(units, bias, hate, copy);
  if (!weights.length) return null;
  const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
  if (!(total > 0)) return weights[0].index;
  const roll = tacticsClamp(Number(random()) || 0, 0, 0.999999999999) * total;
  let cursor = roll;
  for (const entry of weights) {
    cursor -= entry.weight;
    if (cursor < 0) return entry.index;
  }
  return weights[weights.length - 1].index;
};
const TACTICS_ALL_TARGET_LABEL = '全員';
const tacticsTargetName = (units, slotIndex) => {
  const unit = Array.isArray(units) ? units[slotIndex] : null;
  return unit && String(unit.name || '').trim() || `${slotIndex + 1}番目のモンスター`;
};
const TACTICS_TARGETED_TYPES = ['ATTACK', 'SPECIAL'];
const TACTICS_ENEMY_AI_DIST_MULT = Object.freeze([1.5, 1.3, 1.1, 0.9]);
const tacticsEnemyPressure = (units, slotBonus = [0, 0, 0, 0]) => [0, 1, 2, 3].map(d => {
  let sum = 0;
  tacticsAliveSlots(units).forEach(i => {
    const u = normalizeTacticsUnit(units[i]);
    if (!u) return;
    sum += Math.max(0, Number(u.atk) || 0) * TACTICS_ENEMY_AI_DIST_MULT[Math.abs(i - d)] * (1 + (Number((slotBonus || [])[i]) || 0));
  });
  return sum;
});
const withTacticsTarget = (intent, units, random = Math.random, bias = TACTICS_TARGET_LOW_HP_BIAS, hate = null, copy = null) => {
  if (!intent || !TACTICS_TARGETED_TYPES.includes(intent.type)) return intent;
  if (intent.targetsAll) return {
    ...intent,
    targetName: TACTICS_ALL_TARGET_LABEL
  };
  const sweepSlot = intent.variant === 'sweep' && Number.isInteger(intent.sweepDist) && tacticsAliveSlots(units).includes(intent.sweepDist) ? intent.sweepDist : null;
  const targetSlot = sweepSlot != null ? sweepSlot : chooseTacticsTarget(units, random, bias, hate, copy);
  if (targetSlot === TACTICS_AI_COPY_TARGET) return {
    ...intent,
    targetCopy: true,
    targetName: tacticsAiCopyName(copy)
  };
  return targetSlot == null ? intent : {
    ...intent,
    targetSlot,
    targetName: tacticsTargetName(units, targetSlot)
  };
};
const TACTICS_HATE = {
  decay: 0.7,
  cap: 100,
  weightCurve: [[0, 1], [20, 1.8], [40, 7.1], [100, 34]],
  cardFlames: [15, 40],
  cardDmgShareGuess: 0.5,
  start: {
    main: {
      tank: 20,
      healer: 10,
      attacker: 10,
      supporter: 5,
      shadow: 0
    },
    sub: {
      tank: 10,
      healer: 5,
      attacker: 5,
      supporter: 3,
      shadow: -5
    }
  },
  action: {
    atk: 2,
    unique: 4,
    dmgShare: 15,
    heal: 30,
    buff: 5,
    debuff: 8,
    guard: 5,
    taunt: 40,
    cover: 0,
    ex: 10
  },
  exByEffect: {
    coverAll: 60,
    partyGuard: 20,
    lifeSpring: 20,
    cookieBox: 15,
    partyBoost: 15,
    present: 10
  },
  assist: {
    atsu: 'taunt',
    kyuko: 'cover',
    sorashido: 'buff',
    erubin: 'buff',
    mua: 'heal',
    momosuke: 'heal',
    meloso: 'heal',
    oryo: 'buff',
    dra: 'buff',
    cadmium: 'buff',
    myaru: 'buff',
    kiki: 'buff',
    poltz: 'buff'
  },
  healAmount: {
    mua: [0.5, 1.05, 1.35],
    momosuke: [0.25, 1.05, 1.35],
    meloso: [0.45, 0.45, 0.45]
  },
  monsters: {
    Monol: {
      mult: 1.5,
      always: 3
    }
  }
};
const MONSTER_TYPES = {
  attacker: {
    label: 'アタッカー',
    icon: '⚔️',
    note: '攻めの主役',
    hateMult: 1.0,
    hateAdd: {}
  },
  tank: {
    label: 'タンク',
    icon: '🛡️',
    note: '前に立って攻撃を引き受ける',
    hateMult: 1.3,
    hateAdd: {
      guard: 2
    }
  },
  supporter: {
    label: 'サポーター',
    icon: '✨',
    note: '味方を強くする',
    hateMult: 1.1,
    hateAdd: {}
  },
  healer: {
    label: 'ヒーラー',
    icon: '💚',
    note: '味方を癒やす',
    hateMult: 1.2,
    hateAdd: {}
  },
  shadow: {
    label: 'シャドウ',
    icon: '🌙',
    note: 'かわして、目立たずに攻める',
    hateMult: 0.8,
    hateAdd: {}
  }
};
const MONSTER_TYPE_OF = {
  Mocchi: {
    main: 'attacker',
    sub: 'tank'
  },
  Mitarashi: {
    main: 'attacker',
    sub: 'tank'
  },
  Golem: {
    main: 'attacker',
    sub: 'attacker'
  },
  Suezo: {
    main: 'attacker',
    sub: 'supporter'
  },
  Ham: {
    main: 'attacker',
    sub: 'tank'
  },
  Pandora: {
    main: 'attacker',
    sub: 'shadow'
  },
  KenshiMocchi: {
    main: 'attacker',
    sub: 'shadow'
  },
  Eiki: {
    main: 'attacker',
    sub: 'shadow'
  },
  Kuromy: {
    main: 'attacker',
    sub: 'tank'
  },
  Spooky: {
    main: 'attacker',
    sub: 'shadow'
  },
  Monol: {
    main: 'tank',
    sub: 'tank'
  },
  Yggdrasil: {
    main: 'tank',
    sub: 'healer'
  },
  MelWhip: {
    main: 'tank',
    sub: 'attacker'
  },
  Oboro: {
    main: 'tank',
    sub: 'healer'
  },
  Plant: {
    main: 'tank',
    sub: 'healer'
  },
  Melody: {
    main: 'healer',
    sub: 'tank'
  },
  Undine: {
    main: 'healer',
    sub: 'supporter'
  },
  Pixie: {
    main: 'supporter',
    sub: 'attacker'
  },
  Mia: {
    main: 'supporter',
    sub: 'attacker'
  },
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: {
      main: 'supporter',
      sub: 'attacker'
    }
  } : {}),
  Ark: {
    main: 'supporter',
    sub: 'attacker'
  },
  Iblis: {
    main: 'supporter',
    sub: 'attacker'
  },
  Snegurochka: {
    main: 'supporter',
    sub: 'healer'
  },
  Yaobikuni: {
    main: 'supporter',
    sub: 'tank'
  },
  Tiger: {
    main: 'shadow',
    sub: 'attacker'
  },
  Zan: {
    main: 'shadow',
    sub: 'attacker'
  },
  Ghost: {
    main: 'shadow',
    sub: 'attacker'
  },
  Illumine: {
    main: 'shadow',
    sub: 'attacker'
  },
  Dreamy: {
    main: 'supporter',
    sub: 'shadow'
  },
  Kyubi: {
    main: 'attacker',
    sub: 'shadow'
  },
  Orihime: {
    main: 'supporter',
    sub: 'tank'
  }
};
const monsterTypeOf = monId => {
  const t = MONSTER_TYPE_OF[monId];
  const main = t && MONSTER_TYPES[t.main] ? t.main : 'attacker';
  const sub = t && MONSTER_TYPES[t.sub] ? t.sub : null;
  return {
    main,
    sub
  };
};
const TACTICS_HATE_EMPTY = [0, 0, 0, 0];
const tacticsHateNum = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const tacticsHateProfile = monId => {
  const type = monsterTypeOf(monId).main;
  const r = MONSTER_TYPES[type];
  const m = TACTICS_HATE.monsters[monId] || {};
  return {
    type,
    mult: Number.isFinite(m.mult) ? m.mult : r.hateMult,
    add: {
      ...r.hateAdd,
      ...(m.add || {})
    },
    always: tacticsHateNum(m.always)
  };
};
const tacticsHateCardKind = card => {
  if (!card) return null;
  if (TACTICS_HATE.assist[card.id]) return TACTICS_HATE.assist[card.id];
  if (card.type === 'guard' || card.type === 'weak_guard') return 'guard';
  if (card.type === 'unique') return 'unique';
  if (card.type === 'atk' || card.type === 'range_atk') return 'atk';
  if (card.type === 'buff') return 'buff';
  if (card.type === 'debuff') return 'debuff';
  return null;
};
const tacticsHateCardGain = (card, monId, effMul = 1) => {
  const kind = tacticsHateCardKind(card);
  if (!kind) return 0;
  const p = tacticsHateProfile(monId);
  const eff = Number.isFinite(Number(effMul)) ? Math.max(0, Number(effMul)) : 1;
  let base = tacticsHateNum(TACTICS_HATE.action[kind]);
  if (kind === 'heal') {
    const lv = Math.max(0, Math.min(2, Math.floor(tacticsHateNum(card.evoLevel))));
    base = TACTICS_HATE.action.heal * tacticsHateNum((TACTICS_HATE.healAmount[card.id] || [])[lv]) * eff;
  } else if (kind === 'taunt' || kind === 'buff' || kind === 'debuff') base *= eff;
  return base + tacticsHateNum(p.add[kind]) + p.always;
};
const tacticsHateExGain = (effect, monId) => {
  const p = tacticsHateProfile(monId);
  const base = Object.prototype.hasOwnProperty.call(TACTICS_HATE.exByEffect, effect) ? TACTICS_HATE.exByEffect[effect] : TACTICS_HATE.action.ex;
  return base + tacticsHateNum(p.add.ex) + p.always;
};
const tacticsHateGainLevel = gain => tacticsHateNum(gain) > 0 ? 1 + TACTICS_HATE.cardFlames.filter(x => gain >= x).length : 0;
const TACTICS_HATE_LEVEL_LABELS = ['', '小', '中', '大'];
const tacticsHateCardEstimate = (card, monId = null) => {
  const kind = tacticsHateCardKind(card);
  if (!kind) return 0;
  const share = kind === 'atk' || kind === 'unique' || kind === 'taunt' ? TACTICS_HATE.action.dmgShare * TACTICS_HATE.cardDmgShareGuess : 0;
  return tacticsHateProfile(monId).mult * (tacticsHateCardGain(card, monId) + share);
};
const tacticsHateCardLevel = (card, monId = null) => tacticsHateGainLevel(tacticsHateCardEstimate(card, monId));
const tacticsHateExLevel = (effect, monId) => tacticsHateGainLevel(tacticsHateProfile(monId).mult * tacticsHateExGain(effect, monId));
const normalizeTacticsHate = hate => [0, 1, 2, 3].map(i => tacticsClamp(tacticsHateNum(Array.isArray(hate) ? hate[i] : 0), 0, TACTICS_HATE.cap));
const tacticsHateStartOf = monId => {
  if (!monId) return 0;
  const t = monsterTypeOf(monId),
    st = TACTICS_HATE.start;
  return Math.min(TACTICS_HATE.cap, Math.max(0, tacticsHateNum(st.main[t.main]) + (t.sub ? tacticsHateNum(st.sub[t.sub]) : 0)));
};
const tacticsHateWaveStart = (monIds = []) => [0, 1, 2, 3].map(i => tacticsHateStartOf(Array.isArray(monIds) ? monIds[i] : null));
const tacticsHateStep = (hate, {
  gains = TACTICS_HATE_EMPTY,
  dealt = TACTICS_HATE_EMPTY
} = {}, units, monIds = []) => {
  const prev = normalizeTacticsHate(hate);
  const filled = tacticsFilledSlots(units);
  const team = filled.reduce((sum, i) => sum + Math.max(0, tacticsHateNum(dealt[i])), 0);
  return [0, 1, 2, 3].map(i => {
    if (!filled.includes(i)) return 0;
    if (normalizeTacticsUnit(units[i]).downed) return 0;
    const p = tacticsHateProfile(monIds[i]);
    const share = team > 0 ? TACTICS_HATE.action.dmgShare * Math.max(0, tacticsHateNum(dealt[i])) / team : 0;
    let v = prev[i] * TACTICS_HATE.decay + p.mult * (Math.max(0, tacticsHateNum(gains[i])) + share);
    return Math.min(TACTICS_HATE.cap, v);
  });
};
const tacticsHateWeightMult = (hate, index) => {
  if (!Array.isArray(hate)) return 1;
  const h = tacticsClamp(tacticsHateNum(hate[index]), 0, TACTICS_HATE.cap);
  const pts = TACTICS_HATE.weightCurve;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1],
      [x1, y1] = pts[i];
    if (h <= x1) return y0 + (y1 - y0) * (h - x0) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};
const tacticsHateHelpRows = id => {
  if (id === 'tacticsHateGains') {
    const a = TACTICS_HATE.action,
      ex = TACTICS_HATE.exByEffect || {};
    const exVals = Object.values(ex).concat([a.ex]).filter(v => Number.isFinite(v));
    const tankGuard = MONSTER_TYPES.tank && MONSTER_TYPES.tank.hateAdd && MONSTER_TYPES.tank.hateAdd.guard || 0;
    return [['通常攻撃', `+${a.atk}`], ['固有技', `+${a.unique}`], ['与えたダメージ', `味方の中の割合 × ${a.dmgShare}`], ['強化のカード', `+${a.buff}`], ['弱体のカード', `+${a.debuff}`], ['ガード', `+${a.guard}${tankGuard ? `（タンクは +${tankGuard}）` : ''}`], ['回復', `回復した割合 × ${a.heal}`], ['あつの挑発', `+${a.taunt}`], ['EXスキル', `+${Math.min(...exVals)}〜${Math.max(...exVals)}`], ['毎ターン', `×${TACTICS_HATE.decay}（${Math.round((1 - TACTICS_HATE.decay) * 10)}割へる）`], ['上限', `${TACTICS_HATE.cap}`]];
  }
  if (id === 'tacticsHateTypes') {
    const st = TACTICS_HATE.start;
    const sign = v => v > 0 ? `+${v}` : `${v}`;
    return Object.entries(MONSTER_TYPES).map(([key, t]) => [`${t.icon} ${t.label}`, `増え方 ×${t.hateMult} ／ 始め ${st.main[key] || 0}（サブ ${sign(st.sub[key] || 0)}）`]);
  }
  if (id === 'tacticsHateOdds') {
    const rows = TACTICS_HATE.weightCurve.map(([h, m]) => [`🔥ヘイト ${h}`, `狙われやすさ ×${m}`]);
    const bias = typeof TACTICS_TARGET_LOW_HP_BIAS !== 'undefined' ? TACTICS_TARGET_LOW_HP_BIAS : 0;
    rows.push(['ライフ満タン', '×1'], ['ライフ半分', `×${1 + bias * 0.5}`], ['ライフわずか', `×${1 + bias}近く`]);
    [0, 20, 40, 60, 90, 100].forEach(h => {
      const hate = [h, 0, 0, 0];
      const w = [0, 1, 2, 3].map(i => tacticsHateWeightMult(hate, i));
      const sum = w.reduce((x, y) => x + y, 0) || 1;
      rows.push([`1体が🔥${h}・ほか0`, `そのモンスター ${Math.round(w[0] / sum * 100)}% ／ ほか ${Math.round(w[1] / sum * 100)}%ずつ`]);
    });
    return rows;
  }
  return [];
};
const TACTICS_AI_COPY_TARGET = 'copy';
const isTacticsAiCopyStanding = copy => !!copy && tacticsHateNum(copy.hp) > 0 && tacticsHateNum(copy.maxHp) > 0;
const tacticsAiCopyName = copy => `${copy && String(copy.name || '').trim() || '仲間'}のコピー`;
const tacticsAiCopyPos = (units, srcSlot) => {
  const list = Array.isArray(units) ? units : [];
  const src = Number.isInteger(srcSlot) ? tacticsClamp(srcSlot, 0, 3) : 0;
  for (const p of [src + 1, src - 1]) if (p >= 0 && p <= 3 && !list[p]) return {
    pos: p,
    stacked: false
  };
  return {
    pos: src,
    stacked: true
  };
};
const tacticsAiCopyStartHate = (hate, srcSlot, rate = 0.5) => {
  const r = tacticsClamp(tacticsHateNum(rate), 0, 1);
  return Math.min(TACTICS_HATE.cap, Math.floor(normalizeTacticsHate(hate)[Number.isInteger(srcSlot) ? srcSlot : 0] * r));
};
const tacticsAiCopyHateStep = (copy, {
  gain = 0,
  dealt = 0,
  teamDealt = 0
} = {}, monId = null, gainMult = 1) => {
  if (!isTacticsAiCopyStanding(copy)) return 0;
  const base = tacticsHateProfile(monId);
  const p = {
    ...base,
    mult: base.mult * Math.max(0, tacticsHateNum(gainMult) || 1)
  };
  const team = Math.max(0, tacticsHateNum(teamDealt));
  const share = team > 0 ? TACTICS_HATE.action.dmgShare * Math.max(0, tacticsHateNum(dealt)) / team : 0;
  return Math.min(TACTICS_HATE.cap, tacticsHateNum(copy.hate) * TACTICS_HATE.decay + p.mult * (Math.max(0, tacticsHateNum(gain)) + share));
};
const tacticsIntentHitsAiCopy = (intent, copy) => {
  if (!intent || !isTacticsAiCopyStanding(copy)) return false;
  if (intent.targetsAll) return true;
  if (intent.targetCopy) return true;
  if (intent.variant === 'sweep' && !Number.isInteger(intent.targetSlot) && Number.isInteger(intent.sweepDist)) return copy.pos === intent.sweepDist;
  return false;
};
const damageTacticsAiCopy = (copy, amount) => {
  if (!copy) return null;
  const hp = Math.max(0, tacticsHateNum(copy.hp) - Math.max(0, Math.floor(tacticsHateNum(amount))));
  return hp > 0 ? {
    ...copy,
    hp
  } : null;
};
const isTacticsSweepOnSpot = (intent, units, enemyDist) => {
  if (!intent || intent.variant !== 'sweep') return true;
  if (!Number.isInteger(intent.targetSlot)) return true;
  return enemyDist === intent.targetSlot;
};
const tacticsSweepIntent = (intent, units, enemyDist) => intent && intent.variant === 'sweep' && !isTacticsSweepOnSpot(intent, units, enemyDist) ? {
  ...intent,
  value: Math.max(0, Math.floor(Number(intent.missValue) || 0))
} : intent;
const tacticsIntentTargets = (intent, units, enemyDist = null) => {
  const alive = tacticsAliveSlots(units);
  if (!intent || !alive.length) return [];
  if (intent.targetsAll) return alive;
  if (intent.targetCopy) return [];
  if (intent.variant === 'sweep' && !Number.isInteger(intent.targetSlot)) {
    const dist = Number.isInteger(intent.sweepDist) ? intent.sweepDist : enemyDist;
    const onSpot = alive.filter(index => index === dist);
    if (onSpot.length) return onSpot;
    const nearest = alive.reduce((best, index) => best === null || Math.abs(index - dist) < Math.abs(best - dist) ? index : best, null);
    return nearest === null ? [] : [nearest];
  }
  return Number.isInteger(intent.targetSlot) && alive.includes(intent.targetSlot) ? [intent.targetSlot] : [];
};
const TACTICS_RUSH_GUARD_CARDS = 2;
const TACTICS_SPREAD_GUARD_SLOTS = 2;
const tacticsGuardHits = (cards, hits = 1) => Math.max(0, tacticsSafeInt(cards, 0)) >= TACTICS_RUSH_GUARD_CARDS ? Math.max(1, tacticsSafeInt(hits, 1)) : 1;
const isTacticsSpreadGuard = guardBySlot => Object.values(guardBySlot || {}).filter(entry => entry && tacticsSafeInt(entry.cards, 0) > 0).length >= TACTICS_SPREAD_GUARD_SLOTS;
const splitTacticsGuardedHit = (incoming, hits, guardHits = 1) => {
  const total = Math.max(0, tacticsSafeInt(incoming, 0));
  const count = Math.max(1, tacticsSafeInt(hits, 1));
  const covered = Math.min(count, Math.max(1, tacticsSafeInt(guardHits, 1)));
  const perHit = count > 1 ? Math.floor(total / count) : total;
  const guarded = perHit * covered;
  return {
    guarded,
    through: total - guarded,
    covered,
    hits: count,
    perHit
  };
};
const splitTacticsHitAmounts = (total, count) => {
  const amount = Math.max(0, tacticsSafeInt(total, 0));
  const times = Math.max(1, tacticsSafeInt(count, 1));
  if (amount <= 0) return [];
  if (times <= 1) return [amount];
  const per = Math.floor(amount / times);
  const parts = new Array(times - 1).fill(per);
  parts.push(amount - per * (times - 1));
  return parts;
};
const splitTacticsGuardedAmounts = (incoming, hits, guard, guardHits = 1) => {
  const total = Math.max(0, tacticsSafeInt(incoming, 0));
  const count = Math.max(1, tacticsSafeInt(hits, 1));
  const {
    covered,
    perHit
  } = splitTacticsGuardedHit(total, count, guardHits);
  const value = Math.max(0, tacticsSafeInt(guard, 0));
  const amounts = [];
  for (let i = 0; i < count; i += 1) {
    const base = i === count - 1 ? total - perHit * (count - 1) : perHit;
    amounts.push(i < covered ? Math.max(0, base - value) : base);
  }
  return amounts;
};
const scaleTacticsHitAmounts = (parts, total) => {
  const list = (Array.isArray(parts) ? parts : []).map(value => Math.max(0, tacticsSafeInt(value, 0)));
  const sum = list.reduce((acc, value) => acc + value, 0);
  const goal = Math.max(0, tacticsSafeInt(total, 0));
  if (!(sum > 0) || !(goal > 0)) return [];
  const out = list.map(value => Math.floor(goal * value / sum));
  out[out.length - 1] += goal - out.reduce((acc, value) => acc + value, 0);
  return out;
};
const resolveTacticsGuardedHit = (incoming, hits, guard, guardHits = 1) => {
  const {
    guarded,
    through,
    covered,
    perHit
  } = splitTacticsGuardedHit(incoming, hits, guardHits);
  const amounts = splitTacticsGuardedAmounts(incoming, hits, guard, guardHits);
  if (covered >= amounts.length && through > 0) {
    const value = Math.max(0, tacticsSafeInt(guard, 0));
    const lastHit = perHit + through;
    const taken = amounts.reduce((sum, v) => sum + v, 0);
    return taken > 0 ? {
      taken,
      saved: 0,
      guarded: guarded + through,
      through: 0,
      covered,
      amounts,
      blocked: value >= perHit
    } : {
      taken: 0,
      saved: value - lastHit,
      guarded: guarded + through,
      through: 0,
      covered,
      amounts,
      blocked: true
    };
  }
  const left = Math.max(0, tacticsSafeInt(guard, 0)) - perHit;
  if (left < 0) return {
    taken: -left * covered + through,
    saved: 0,
    guarded,
    through,
    covered,
    amounts,
    blocked: false
  };
  return through > 0 ? {
    taken: through,
    saved: 0,
    guarded,
    through,
    covered,
    amounts,
    blocked: true
  } : {
    taken: 0,
    saved: left,
    guarded,
    through,
    covered,
    amounts,
    blocked: true
  };
};
const makeCardHalveCounter = (groupOf, isExempt) => {
  const used = {};
  const counts = card => !!card && !(typeof isExempt === 'function' && isExempt(card));
  const keyOf = slotIndex => String(typeof groupOf === 'function' ? groupOf(slotIndex) : 'turn');
  return {
    peek: (card, slotIndex) => counts(card) && (used[keyOf(slotIndex)] || 0) > 0,
    take: (card, slotIndex) => {
      if (!counts(card)) return false;
      const key = keyOf(slotIndex);
      const halved = (used[key] || 0) > 0;
      used[key] = (used[key] || 0) + 1;
      return halved;
    }
  };
};
const TACTICS_DOWNED_REGEN_RATE = 0.1;
const regenDownedTacticsBoard = (units, rate = TACTICS_DOWNED_REGEN_RATE) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const pct = Math.max(0, Number(rate) || 0);
  const healed = {};
  let hp = 0;
  if (pct > 0) {
    tacticsDownedSlots(list).forEach(index => {
      const before = normalizeTacticsUnit(list[index]);
      const gain = Math.floor(before.maxHp * pct);
      if (gain <= 0) return;
      const next = healTacticsUnit(list[index], gain);
      const got = normalizeTacticsUnit(next).hp - before.hp;
      if (got > 0) {
        healed[index] = got;
        hp += got;
      }
      list[index] = next;
    });
  }
  return {
    units: list,
    hp,
    healed
  };
};
const rateHealTacticsBoard = (units, hpRate, gutsRate, includeDowned = false) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const hpPct = Math.max(0, Number(hpRate) || 0);
  const gutsPct = Math.max(0, Number(gutsRate) || 0);
  const hpSlots = includeDowned ? tacticsFilledSlots(list) : tacticsAliveSlots(list);
  const gutsSlots = tacticsAliveSlots(list);
  let hp = 0,
    guts = 0;
  const healed = {},
    gutsHealed = {};
  tacticsFilledSlots(list).forEach(index => {
    const before = normalizeTacticsUnit(list[index]);
    let next = list[index];
    if (hpPct > 0 && hpSlots.includes(index)) {
      const gain = Math.floor(before.maxHp * hpPct);
      if (gain > 0) next = healTacticsUnit(next, gain);
    }
    if (gutsPct > 0 && gutsSlots.includes(index)) {
      const gain = Math.floor(before.maxGuts * gutsPct);
      if (gain > 0) next = recoverTacticsGuts(next, gain);
    }
    const after = normalizeTacticsUnit(next);
    const gotHp = after.hp - before.hp,
      gotGuts = after.guts - before.guts;
    if (gotHp > 0) healed[index] = gotHp;
    if (gotGuts > 0) gutsHealed[index] = gotGuts;
    hp += gotHp;
    guts += gotGuts;
    list[index] = next;
  });
  return {
    units: list,
    hp,
    guts,
    healed,
    gutsHealed
  };
};
const rateHealTacticsAt = (units, slotIndex, hpRate, gutsRate) => {
  const list = (Array.isArray(units) ? units : []).slice();
  const before = normalizeTacticsUnit(list[slotIndex]);
  if (!before) return {
    units: list,
    hp: 0,
    guts: 0
  };
  let next = list[slotIndex];
  const hpGain = Math.floor(before.maxHp * Math.max(0, Number(hpRate) || 0));
  if (hpGain > 0) next = healTacticsUnit(next, hpGain);
  const gutsGain = Math.floor(before.maxGuts * Math.max(0, Number(gutsRate) || 0));
  if (gutsGain > 0 && !before.downed) next = recoverTacticsGuts(next, gutsGain);
  const after = normalizeTacticsUnit(next);
  list[slotIndex] = next;
  return {
    units: list,
    hp: after.hp - before.hp,
    guts: after.guts - before.guts
  };
};
const TACTICS_JOIN_RATE_PER_TURN = 0.01;
const tacticsJoinWaveRate = remainingTurns => Math.max(0, tacticsSafeInt(remainingTurns, 0)) * TACTICS_JOIN_RATE_PER_TURN;
const addTacticsJoinCatchUp = (multiplier, remainingTurns) => {
  const base = Math.max(1, Number(multiplier) || 1);
  return base * (1 + tacticsJoinWaveRate(remainingTurns));
};
const applyTacticsJoinCatchUp = (unit, multiplier) => {
  const target = normalizeTacticsUnit(unit);
  if (!target) return unit;
  const rate = Math.max(1, Number(multiplier) || 1);
  const grow = value => Math.max(0, Math.floor(Math.max(0, tacticsSafeInt(value, 0)) * rate));
  const baseMaxHp = Math.max(1, grow(target.baseMaxHp));
  const baseMaxGuts = Math.max(0, grow(target.baseMaxGuts));
  return normalizeTacticsUnit({
    ...target,
    baseMaxHp,
    maxHp: baseMaxHp,
    hp: baseMaxHp,
    baseMaxGuts,
    maxGuts: baseMaxGuts,
    guts: Math.floor(baseMaxGuts * TACTICS_START_GUTS_RATE),
    atk: grow(target.atk),
    def: grow(target.def)
  });
};
const TACTICS_JOIN_DIST_BASE_TURNS = 10;
const tacticsJoinDistWaveRate = remainingTurns => (Math.max(0, tacticsSafeInt(remainingTurns, 0)) - TACTICS_JOIN_DIST_BASE_TURNS) * TACTICS_JOIN_RATE_PER_TURN;
const addTacticsJoinDistCatchUp = (multiplier, remainingTurns) => {
  const base = Math.max(0, Number(multiplier) || 0);
  return Math.max(0, base * (1 + tacticsJoinDistWaveRate(remainingTurns)));
};
const tacticsJoinDistBonus = (totalDamage, perDamage, multiplier) => {
  const damage = Math.max(0, Number(totalDamage) || 0);
  const rate = Math.max(0, Number(perDamage) || 0);
  const mult = Math.max(0, Number(multiplier) || 0);
  return damage * rate * mult;
};
const applyTacticsJoinDistBonus = (bonusList, joinedSlots, bonus) => {
  const list = Array.isArray(bonusList) ? bonusList : [];
  const joined = Array.isArray(joinedSlots) ? joinedSlots : [];
  const gained = Math.max(0, Number(bonus) || 0);
  if (!joined.length || !(gained > 0)) return list;
  return list.map((value, index) => {
    const now = Math.max(0, Number(value) || 0);
    return joined.includes(index) ? Math.max(now, gained) : now;
  });
};
const isSameTacticsUnit = (unit, mon) => !!(unit && mon && unit.id === (mon.id || null) && unit.masuId === (mon.masuId ?? null));
const tacticsJoinedSlots = (units, nextSlots) => {
  const before = Array.isArray(units) ? units : [];
  const list = Array.isArray(nextSlots) ? nextSlots : [];
  const joined = [];
  list.forEach((mon, index) => {
    if (!mon) return;
    if (!isSameTacticsUnit(before[index], mon)) joined.push(index);
  });
  return joined;
};
const tacticsSlotFlag = (bySlot, slotIndex, key) => ((bySlot || {})[slotIndex] || {})[key] === true;
const tacticsSlotRate = (bySlot, slotIndex, key, fallback = 1) => {
  const value = Number(((bySlot || {})[slotIndex] || {})[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};
const tacticsSlotTurns = (bySlot, slotIndex, key) => {
  const value = Math.floor(Number(((bySlot || {})[slotIndex] || {})[key]));
  return Number.isFinite(value) && value > 0 ? value : 0;
};
const withTacticsSlotBuff = (bySlot, slotIndex, key, value) => ({
  ...(bySlot || {}),
  [slotIndex]: {
    ...((bySlot || {})[slotIndex] || {}),
    [key]: value
  }
});
const carryTacticsSlotBuffs = (nextBySlot, currentBySlot, key) => {
  const merged = {
    ...(nextBySlot || {})
  };
  Object.entries(currentBySlot || {}).forEach(([slot, own]) => {
    const left = Math.max(0, Math.floor(Number((own || {})[key]) || 0) - 1);
    if (left > 0 && (merged[slot] || {})[key] == null) merged[slot] = {
      ...(merged[slot] || {}),
      [key]: left
    };
  });
  return merged;
};
const clearTacticsSlotFlag = (bySlot, key) => {
  const next = {};
  Object.entries(bySlot || {}).forEach(([slot, own]) => {
    const rest = {
      ...(own || {})
    };
    delete rest[key];
    if (Object.keys(rest).length > 0) next[slot] = rest;
  });
  return next;
};
const TACTICS_EX_DURATION_TEXT = Object.freeze({
  turn: '発動したターンだけ',
  wave: '発動したWAVEが終わるまで',
  style: 'もう1度使って選び直すまで'
});
const TACTICS_EX_DIST_MATCH_MULT = 1.7;
const tacticsExDistMatchDodges = (effect, slotIdx, enemyDist) => (effect === 'distMatch' || effect === 'dodgeCombo') && Number.isInteger(slotIdx) && Number.isInteger(enemyDist) && slotIdx === enemyDist;
const TACTICS_EX_COUNTER_MAX = 3;
const tacticsExCounterMax = cfg => {
  const m = tacticsSafeInt(cfg && cfg.max, 0);
  return m > 0 ? m : TACTICS_EX_COUNTER_MAX;
};
const TACTICS_EX_COUNTER_NAMES = Object.freeze([Object.freeze({
  name: 'クロスカウンター',
  tier: 'cross'
}), Object.freeze({
  name: 'フルカウンター',
  tier: 'full'
}), Object.freeze({
  name: 'リベンジカウンター',
  tier: 'revenge'
})]);
const tacticsExCounterNameOf = counter => TACTICS_EX_COUNTER_NAMES[Math.max(1, Math.min(TACTICS_EX_COUNTER_NAMES.length, tacticsSafeInt(counter, 1))) - 1];
const TACTICS_EX_SKILLS = Object.freeze({
  Monol: Object.freeze({
    id: 'monol_cover_all',
    name: 'みんなをかばう',
    useNote: '敵の攻撃を全部モノリスが受ける',
    desc: 'このターン、敵の攻撃を全てモノリスが引き受ける。\n・単体攻撃も全体攻撃も、モノリスが受ける（全体攻撃は、本来当たる人数ぶんを受ける）\n・連撃や貫通撃も、モノリスが受ける（貫通撃はガードで防げない）',
    maxUses: 10,
    unlimited: false,
    withCards: true,
    duration: 'turn',
    effect: 'coverAll'
  }),
  Mocchi: Object.freeze({
    id: 'mocchi_guts_full',
    name: 'ガッツ全開っちー',
    useNote: '5ターン 全ステータス+30%・満タン・自動回復+30%',
    desc: '5ターンのあいだ、モッチーが大きく強くなる。\n・ちから・丈夫さ・ライフ上限・ガッツ上限が+30%\n・ターン終わりの自動回復が、ライフ・ガッツとも上限の30%ぶん多くなる\n・使った瞬間に、ライフとガッツが満タンになる',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    statRate: 0.3,
    regenRate: 0.3,
    fullRecover: true,
    effect: 'statBoost'
  }),
  Mitarashi: Object.freeze({
    id: 'mitarashi_dragon',
    name: 'ドラゴンだっちー',
    useNote: '5ターン 力・ガッツ+40% 丈夫さ・ライフ+20%・満タン',
    desc: '5ターンのあいだ、ミタラシが強くなる。\n・ちから・ガッツ上限が+40%、丈夫さ・ライフ上限が+20%\n・ターン終わりの自動回復が、ガッツは上限の40%、ライフは上限の20%ぶん多くなる\n・使った瞬間に、ライフとガッツが満タンになる',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    statRate: 0.2,
    regenRate: 0.2,
    fullRecover: true,
    rates: Object.freeze({
      atk: 0.4,
      def: 0.2,
      hp: 0.2,
      guts: 0.4
    }),
    regenRates: Object.freeze({
      hp: 0.2,
      guts: 0.4
    }),
    effect: 'statBoost'
  }),
  Eiki: Object.freeze({
    id: 'eiki_dist_match',
    name: '緋桜瞬歩',
    useNote: '5ターン 距離補正×1.7・同じ距離は完全回避',
    desc: '5ターンのあいだ、エイキの攻撃が強くなり、敵の攻撃をよける。\n・攻撃の距離補正が、どの距離でも×1.7に固定される（ふだんは、敵と同じ距離で×1.5、離れるほど下がって×0.9）\n・敵と同じ距離の枠にいるとき、エイキが狙われた攻撃を完全に回避する\n・使ったターン、エイキはカードを使えない（ほかのモンスターは使える）',
    maxUses: 3,
    unlimited: false,
    withCards: false,
    duration: 'turns',
    turns: 5,
    effect: 'distMatch'
  }),
  Zan: Object.freeze({
    id: 'zan_dodge_combo',
    name: '血踊',
    useNote: '5ターン 同じ距離は完全回避・回避で連撃が増える',
    desc: '5ターンのあいだ、敵をよけるたびにザンの攻撃が増える。\n・敵と同じ距離の枠にいるとき、ザンが狙われた攻撃を完全に回避する\n・回避するたびに、攻撃へ「与えたダメージの10%の連撃」が1回ずつ増える（2回よければ2回）',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    dodgeComboRate: 0.1,
    effect: 'dodgeCombo'
  }),
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: Object.freeze({
      id: 'floriel_rondo',
      name: '花結びの輪舞',
      effect: 'florielRondo',
      useNote: '花を全て使い、仲間の固有技を手札に呼ぶ',
      desc: '仲間1体の固有技を引き、このターンはもう1枚使える。花1輪につき3ターン自分のちからが10%上がる。満開なら仲間全員の固有技を引き、使用枠が2つ増える。仲間2体以上が固有技を使うと、直撃の合計の半分で追撃する。',
      maxUses: 1,
      unlimited: false,
      usesPerWave: true,
      withCards: true,
      duration: 'turns',
      turns: 3
    })
  } : {}),
  Ark: Object.freeze({
    id: 'ark_chase_fate',
    name: '抗えぬ宿命を追え',
    useNote: '5ターン 与えるダメージ+30%・連撃10%・受けるダメージ−20%',
    desc: '5ターンのあいだ、アークが攻めも守りも強くなる。\n・与えるダメージ+30%\n・攻撃に「与えたダメージの10%の連撃」が1回付く\n・受けるダメージ−20%',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    dmgRate: 0.3,
    selfTakenRate: 0.2,
    extraCombos: Object.freeze({
      count: 1,
      rate: 0.1
    }),
    effect: 'multiBuff'
  }),
  Iblis: Object.freeze({
    id: 'iblis_fallen_brand',
    name: '堕天の烙印',
    useNote: '5ターン 連撃5%×5・会心アップ・丈夫さ+30%',
    desc: '最大ライフの30%を払って、5ターンのあいだ攻撃が鋭くなる。\n・攻撃に「与えたダメージの5%の連撃」が5回付く\n・会心率×1.5、会心ダメージ×1.3\n・丈夫さ+30%\n・ライフが払う量より多いときだけ使える（払って倒れることはない）',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    lifeCostRate: 0.3,
    conditionText: 'ライフが最大の30%より多いときだけ使える',
    rates: Object.freeze({
      def: 0.3
    }),
    critRateRate: 0.5,
    critDmgRate: 0.3,
    extraCombos: Object.freeze({
      count: 5,
      rate: 0.05
    }),
    effect: 'multiBuff'
  }),
  Pixie: Object.freeze({
    id: 'pixie_favorite_magic',
    name: 'お気に入りの魔法',
    useNote: '3ターン 毎ターン固有技が手札に・距離補正×1.5・固有技は必ず会心',
    desc: '3ターンのあいだ、固有技を撃ちやすくなり、近くから殴ったことになる。\n・毎ターン、ピクシーの固有技カードが必ず手札に出る\n・距離補正が、どの距離でも×1.5（敵と同じ距離から攻撃したときと同じ）\n・ピクシーの固有技が、必ず会心になる',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    distMult: 1.5,
    guaranteeUnique: true,
    uniqueCrit: true,
    effect: 'multiBuff'
  }),
  Mia: Object.freeze({
    id: 'mia_on_stage',
    name: 'オン・ステージ！',
    useNote: '4ターン カード+1・使うほどボルテージ上昇',
    desc: '4ターンのあいだ、味方全員が動きやすくなる。\n・1ターンに使えるカードが+1枚（ミーア自身も+1）\n・味方がカードを1枚使うたびに、ボルテージが1たまる（最大10）\n・ボルテージ1段階ごとに、味方全員の与えるダメージ+3%・回復カードの回復量+5%・ライフ自動回復+3%・ガッツ自動回復+2%\n・効果が終わると、ボルテージは0に戻る',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 4,
    cardBonus: 1,
    voltage: Object.freeze({
      max: 10,
      dmg: 0.03,
      heal: 0.05,
      guts: 0.02,
      hp: 0.03
    }),
    effect: 'stage'
  }),
  Snegurochka: Object.freeze({
    id: 'snegurochka_present',
    name: 'クリスマスプレゼント',
    useNote: '全員のガッツ回復＋ランダムで2つ(使うほど豪華に)',
    desc: '味方全員にプレゼントを配る（回数は各WAVEで1回）。\n・必ず：全員のガッツが上限の20%回復\n・さらにランダムで2回、中身を引く（同じものは出ない・3ターン続く）：\n　与えるダメージ+20%\n　受けるダメージ−20%\n　連撃 与えたダメージの10%×2回\n　全員のライフが上限の20%回復\n　全員のガッツがさらに上限の20%回復\n　会心率×1.3\n・引くたびに10%の確率で「大当たり」：6つ全部が起き、そこで抽選は終わる\n・WAVEをまたいで使うほど、そのランのプレゼントが豪華になる（効果量・ガッツ回復量・大当たりの確率が少しずつ上がる）\n・レイドバトルでは、WAVEの代わりに戦闘ターンが進むほど豪華になる（2ターンごとに1段階）。早く使えば安定、温存すれば強いプレゼントを狙える',
    maxUses: 1,
    unlimited: false,
    usesPerWave: true,
    withCards: true,
    duration: 'turns',
    turns: 3,
    present: Object.freeze({
      draws: 2,
      grow: Object.freeze({
        effect: 0.1,
        fixedGuts: 0.02,
        jackpot: 0.02,
        maxLevel: 10
      }),
      fixedGuts: 0.2,
      jackpot: 0.1,
      dmg: 0.2,
      taken: 0.2,
      crit: 0.3,
      heal: 0.2,
      guts: 0.2,
      combo: Object.freeze({
        count: 2,
        rate: 0.1
      })
    }),
    effect: 'present'
  }),
  Undine: Object.freeze({
    id: 'undine_spring_of_life',
    name: '生命の泉',
    useNote: '選んだ味方が満タン・ガッツ30%回復＋アクアフィールド(水牢/氷結)',
    desc: '味方1体（自分でもよい）を選んで、立て直す。使うと「アクアフィールド」も広がる。\n・ダウン中の子：すぐ立ち上がり、ライフが満タンになる。3ターンのあいだ「根性」がつく（ライフが0になる攻撃を、1回だけライフ1で踏ん張る）\n・立っている子：ライフが満タンになり、3ターンのあいだライフ上限が+30%・与えるダメージ+20%\n・どちらも、選んだモンスターのガッツが上限の30%回復する\n・アクアフィールド（3ターン）：広がった瞬間、味方全員のデバフが消える\n　ウンディーネ・ヤオビクニ・スネグーラチカが、フィールドで最初に使った技で道が決まる\n　通常技を最初に使う→「水牢」：通常技を使うたびに1たまり、1つごとに敵が与えるダメージ−10%\n　固有技を最初に使う→「氷結」：固有技を使うたびに1たまり、1つごとに敵が受けるダメージ+10%\n　決まった道は変わらず、水牢と氷結は同時にたまらない\n　3つたまると「アクアフィナーレ」：3つ使い切り、敵は1ターン動けず、2ターンのあいだ敵が受けるダメージが+50%',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    target: 'ally',
    lifeSpring: Object.freeze({
      maxUpRate: 0.3,
      gutsRate: 0.3,
      konjo: 1,
      dmgUp: 0.2
    }),
    aqua: Object.freeze({
      needed: 3,
      dmgPerStack: 0.1,
      takenPerStack: 0.1,
      finaleTaken: 0.5,
      finaleTurns: 2
    }),
    effect: 'lifeSpring'
  }),
  Yaobikuni: Object.freeze({
    id: 'yaobikuni_eternal_moment',
    name: '悠久の刻',
    useNote: '時間停止 このターン敵は動かない・味方の強化をコピー',
    desc: '時間を止める。\n・使ったターンは、敵が行動しない\n・そのターンは、WAVEの20ターンの数に入らない（ターンの数字が進まない）\n・止まっているあいだ、味方のバフ・敵のデバフの残りターンは減らない（味方だけが動ける）\n・使った瞬間、ほかの味方にかかっている強化をヤオビクニもそのターンだけ受ける\n　コピーする：与ダメ・被ダメ軽減・力・丈夫さ・会心率・会心ダメージ・ライフ／ガッツの自動回復\n　コピーしない：完全回避・連撃・カード枚数・形態変化・フィールド効果（全体バフは元から全員に効いている）',
    maxUses: 2,
    unlimited: false,
    withCards: true,
    duration: 'turn',
    effect: 'timeStop'
  }),
  Pandora: Object.freeze({
    id: 'pandora_box',
    name: 'パンドラの箱',
    useNote: '3ターン 毎ターン固有技が出る(強化ダイスキライライ)・最後の希望で味方全回復',
    desc: '3ターンのあいだ、天使と悪魔の力で戦う（ライフ・ガッツ・距離・狙われ方は1体のまま）。\n・パンドラが使えるカードが+1枚\n・毎ターン、パンドラの固有技のカードが必ず手札に出る\n・箱のあいだの固有技は「強化ダイスキライライ」になる：威力が2倍・悪魔の力で与えたダメージの50%の連撃が2回付く・天使の力で味方全員のライフ・ガッツが上限の15%回復する\n・1・2ターン目の終わりに、最大ライフの30%を払う\n・3ターン生き残ると「最後の希望」：ダウン中の味方は立ち上がり、味方全員のライフが満タン・ガッツが上限の80%回復する。パンドラはダウンしないが、反動で次の1ターンは動けない（味方のデバフ。アクアフィールドで消せる）\n・途中で倒れると「最後の希望」は起きず、倒れたときのガッツが、生きている味方へ均等に分けられる',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    pandoraBox: Object.freeze({
      costRate: 0.3,
      selfCardBonus: 1,
      devilDmg: 2,
      devilCombo: Object.freeze({
        count: 2,
        rate: 0.5
      }),
      angelRate: 0.15,
      hopeGutsRate: 0.8,
      guaranteeUnique: true,
      lockTurns: 1
    }),
    effect: 'pandoraBox',
    conditions: Object.freeze(['notActive'])
  }),
  Tiger: Object.freeze({
    id: 'tiger_thunder_shadow',
    name: '雷狼影',
    useNote: '3ターン雷をため、そのあと3ターン雷纏で強化',
    desc: '3ターンのあいだ雷をため、そのあと3ターン、雷をまとって戦う（効果は合計6ターン）。\n・前半3ターン：ライガーへ置いたカードを使う（行動する）たびに「雷」が1つたまる（ガード・アシストカードも数える。ききの効果でカードが増えたぶんも数える）\n・3ターン目の終わりに「雷纏」が始まる\n・後半3ターン：雷1つにつき、与えるダメージ+30%・会心率+10%・回避率+5%・ライフ自動回復+5%・ガッツ自動回復+5%・与えたダメージの10%の連撃が1回付く\n・効果中は、もう1度使えない',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 6,
    thunder: Object.freeze({
      chargeTurns: 3,
      dmg: 0.3,
      crit: 0.1,
      comboRate: 0.1,
      dodge: 0.05,
      regenHp: 0.05,
      regenGuts: 0.05
    }),
    effect: 'thunder',
    conditions: Object.freeze(['notActive'])
  }),
  Plant: Object.freeze({
    id: 'plant_green_blessing',
    name: '緑のめぐみ',
    useNote: '5ターン 味方全員 力・丈夫さ+10%・自動回復+10%',
    desc: '5ターンのあいだ、味方全員が緑の力に包まれる。\n・味方全員のちから・丈夫さが+10%\n・ターン終わりの自動回復が、ライフ・ガッツとも上限の10%ぶん多くなる\n・使ったモンスターが倒れても効果は続く',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    partyBoost: Object.freeze({
      statRate: 0.1,
      hpRegen: 0.1,
      gutsRegen: 0.1
    }),
    effect: 'partyBoost'
  }),
  Oboro: Object.freeze({
    id: 'oboro_misty_return',
    name: 'おぼろ返し',
    useNote: '3ターン 受けたダメージの50%がライフに戻る',
    desc: '3ターンのあいだ、受けたダメージを回復に変える。\n・味方が敵の攻撃で受けたダメージの50%を、受けたモンスターのライフへすぐ回復する\n・ガッツも、受けたダメージの5%ぶん回復する\n・倒れたモンスターには回復しない\n・使ったモンスターが倒れても効果は続く',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    damageBack: Object.freeze({
      hpRate: 0.5,
      gutsRate: 0.05
    }),
    effect: 'damageBack'
  }),
  Suezo: Object.freeze({
    id: 'suezo_psycho_lock_on',
    name: 'サイコロックオン',
    useNote: '5ターン 敵の距離を固定・敵が与えるダメージ−30%・敵が受けるダメージ+30%',
    desc: '5ターンのあいだ、念力で敵を縛りつける。\n・敵の距離を固定する（敵が「移動」を選んだときは、何もしない）\n・敵が与えるダメージが30%下がる\n・敵が受けるダメージが30%上がる（味方の攻撃が通りやすくなる）\n・使ったモンスターが倒れても効果は続く',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 5,
    psychoLock: Object.freeze({
      enemyDmgDown: 0.3,
      enemyTakenUp: 0.3
    }),
    effect: 'psychoLock'
  }),
  Ham: Object.freeze({
    id: 'ham_boxing',
    name: 'ハムボクシング',
    useNote: '3ターン カウンター1・狙われた日に攻撃するとカウンター発動(与えるダメージ×2×カウンター・最大3)',
    desc: '3ターンのあいだ、ハムがボクシングの構えで敵の攻撃を迎え撃つ。\n・使うと「カウンター」が1つ付く\n・敵が予告した攻撃がハムを狙っているターンに、ハムが攻撃すると、攻撃のタイミングでカウンターの技が発動する\n・敵の攻撃を回避し、そのターンにハムが与えるダメージが「2×カウンターの数」倍になる\n　カウンター1：クロスカウンター(2倍)\n　カウンター2：フルカウンター(4倍)\n　カウンター3：リベンジカウンター(6倍)\n・発動するたび、カウンターが1つ増える(最大3)\n・効果が切れると、カウンターもなくなる',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    counter: Object.freeze({
      start: 1,
      mult: 2,
      max: 3
    }),
    effect: 'counter',
    conditions: Object.freeze(['notActive'])
  }),
  Golem: Object.freeze({
    id: 'golem_all_in',
    name: '捨て身',
    useNote: '丈夫さが0になり、その50%が力へ',
    desc: '丈夫さを0にして、その分を力へ足す。\n・足す量は、0にした丈夫さの50%\n・効き目は、そのWAVEが終わるまで',
    maxUses: 3,
    unlimited: false,
    withCards: false,
    duration: 'wave',
    conditions: Object.freeze(['notActive']),
    effect: 'allIn'
  }),
  KenshiMocchi: Object.freeze({
    id: 'kenshi_mocchi_weapon_change',
    name: 'ソード・コンバージョン',
    useNote: '戦い方を切り替えた',
    desc: '戦い方（スタイル）を3つから選び直す。いまのスタイルは選べない。\n' + '片手剣：いつもの戦い方。固有技でソードスキルも出る。\n' + '片手盾：力と同じ数値を丈夫さへ足す。固有技を使ってもソードスキルは出ない。\n' + '二刀流：丈夫さが半分になる代わりに、連撃が全て2回ぶん入る（メインのダメージは1回のまま）。',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'style',
    styles: Object.freeze([Object.freeze({
      id: 'sword',
      label: '片手剣',
      desc: 'いつもの戦い方。ソードスキルも出る'
    }), Object.freeze({
      id: 'shield',
      label: '片手盾',
      desc: '力と同じ数値を丈夫さへ足す。固有技を使ってもソードスキルは出ない'
    }), Object.freeze({
      id: 'dual',
      label: '二刀流',
      desc: '丈夫さが半分になる代わりに、連撃が全て2回ぶん入る（メインのダメージは1回のまま）'
    })]),
    defaultStyle: 'sword',
    heroInitialStyle: true,
    effect: 'weaponChange'
  }),
  Yggdrasil: Object.freeze({
    id: 'yggdrasil_world_tree',
    name: '世界樹の守り',
    useNote: '3ターン 受けるダメージ−30%・毎ターン全員ライフ20%回復',
    desc: '3ターンのあいだ、味方全員を守り、癒やす。\n・味方全員の受けるダメージ−30%\n・ターン終わりに、味方全員のライフが上限の20%回復',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    partyTakenRate: 0.3,
    partyRegenRate: 0.2,
    effect: 'partyGuard'
  }),
  MelWhip: Object.freeze({
    id: 'melwhip_sweets_paradise',
    name: 'スイーツパラダイス',
    useNote: 'このターン 連撃30%×4・先にカードで攻撃',
    desc: 'このターンだけ、メルホイップの攻撃に連撃が付く。\n・与えたダメージの30%の連撃が4回追加される\n・先にEXを使ってから、同じターンにメルホイップのカードで攻撃する',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turn',
    extraCombos: Object.freeze({
      count: 4,
      rate: 0.3
    }),
    effect: 'comboBurst'
  }),
  Ghost: Object.freeze({
    id: 'ghost_offlia_avoid',
    name: 'オフリィアボイド',
    useNote: '完全回避×2・残っているあいだ会心確定と連撃10%×3',
    desc: 'ゴーストが「完全回避」を2回ぶんもらう。\n・ゴーストが狙われた攻撃を、完全にかわす（連撃も全体攻撃も、技1回ぶんで1回減る）\n・完全回避が残っているあいだ、ゴーストの攻撃は会心が確定し、与えたダメージの10%の連撃が3回付く\n・2回使い切るか、WAVEが変わると終わる',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'wave',
    avoidCharges: 2,
    extraCombos: Object.freeze({
      count: 3,
      rate: 0.1
    }),
    effect: 'avoidCharge'
  }),
  Kyubi: Object.freeze({
    id: 'kyubi_kyubi_gento',
    name: '九尾幻灯',
    useNote: '狐火5個(バトルの終わりまで残る)・3ターン 狐火1つにつき与ダメ+4%・被ダメ−3%',
    desc: '狐火を呼ぶ。狐火はバトルの終わりまで残る。\n・使うと狐火が5個(最大5)。3ターンごとに1つ戻る\n・攻撃したとき: 与ダメ10%の追加の一撃\n・ガードのカードで守るとき: 被ダメ−20%\n・助けのカードを使ったとき: ガッツを上限の5%ぶん回復\n・攻撃を受けたとき: 狐火1つが盾になって被ダメ−50%、その狐火は消える(完全回避したときは減らない)\n・幻灯強化(3ターン): 狐火1つにつき与ダメ+4%・被ダメ−3%\n・2回目に使うと、狐火が満タンに戻り、強化がかけ直される(重ならない)',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    effect: 'kitsunebi'
  }),
  Orihime: Object.freeze({
    id: 'orihime_hoshiai',
    name: '星合の刻',
    useNote: '逢瀬を全部使う・相方と続けて攻撃(逢瀬と間合いの差で強く長く)',
    desc: '逢瀬を全部使い、数ターン「星合」になる。\n・星合のあいだ、オリヒメか相方が攻撃すると、もう片方が続けて攻撃する(続く攻撃は与ダメ30%＋逢瀬1つにつき1.5%、間合いの差2なら+5%・差3なら+10%。上限50%)\n・続く攻撃は1ターンに2回まで。続く攻撃から、また続く攻撃は出ない\n・続くターン: 2ターン＋逢瀬4つごとに1ターン(最大5ターン)\n・終わると逢瀬は0に戻る',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turn',
    supportKey: 'OrihimeSupport',
    effect: 'hoshiai'
  }),
  OrihimeSupport: Object.freeze({
    id: 'orihime_kogare',
    name: '焦がれ待つ天ノ河',
    useNote: '3ターン 攻撃が当たると25%で敵が「意味不明」(1ターン2回まで)',
    desc: '3ターンのあいだ、オリヒメの攻撃が当たると、25%で敵の次の行動が「意味不明」になる。\n・確率を振るのは1ターンに2回まで\n・逢瀬は使わない\n・意味不明のターン、敵は動けず、味方の攻撃は会心確定(スプーキーの乱心と同じ)',
    maxUses: 3,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    effect: 'kogare'
  }),
  Spooky: Object.freeze({
    id: 'spooky_trick_confuse',
    name: 'トリックコンフューズ',
    useNote: '全員ライフ・ガッツ30%回復・3ターン 全員ちから丈夫さ+10%・当てると乱心',
    desc: '味方全員を回復し、3ターンのあいだ敵を惑わせる。\n・使った瞬間に、味方全員のライフとガッツが上限の30%回復\n・3ターンのあいだ、味方全員のちから・丈夫さ+10%\n・3ターンのあいだにスプーキーの攻撃を当てると、敵が3ターン「乱心」になる（乱心中にまた当てたら3ターンに数え直す）\n・乱心: 敵の行動が50%の確率で「意味不明」になる（次の行動に出る）。意味不明のターン、敵は動けず、味方の攻撃は会心が確定する',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    partyHealRate: 0.3,
    partyStatRate: 0.1,
    effect: 'trickConfuse'
  }),
  Melody: Object.freeze({
    id: 'melody_melody_box',
    name: 'おねがい♪メロディボックス',
    useNote: 'クッキーを全部配る・全員回復＋3ターン与えるダメージ↑受けるダメージ↓',
    desc: 'クッキーを全部使って、味方全員へ振る舞う（1個から使える）。\n・使った瞬間に、味方全員のライフが上限の「個数×5%」、ガッツが「個数×4%」回復\n・3ターンのあいだ、味方全員の与えるダメージ+「個数×2%」・受けるダメージ−「個数×2%」\n・10個で使うと、効果が5ターンに伸びる\n・使うとクッキーは0個に戻る',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    stackSpend: Object.freeze({
      full: 10,
      heal: 0.05,
      guts: 0.04,
      dmg: 0.02,
      taken: 0.02,
      fullTurns: 5
    }),
    conditions: Object.freeze(['hasStack']),
    effect: 'cookieBox'
  }),
  Kuromy: Object.freeze({
    id: 'kuromy_melody_key',
    name: '悪夢全開！メロディ・キー',
    useNote: '黒音符を全部使う・3ターン クロミーの与えるダメージ・会心率・敵が受けるダメージ↑',
    desc: '黒音符を全部使って、悪夢魔法を全開にする（1個から使える）。\n・3ターンのあいだ、クロミーの与えるダメージ+「個数×4%」・会心率+「個数×3%」\n・3ターンのあいだ、敵が受けるダメージ+「個数×2%」\n・10個で使うと、さらにクロミーの攻撃へ与えたダメージの30%の連撃が2回付く\n・使うと黒音符は0個に戻る',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    stackSpend: Object.freeze({
      full: 10,
      dmg: 0.04,
      crit: 0.03,
      enemyTaken: 0.02,
      fullCombo: Object.freeze({
        count: 2,
        rate: 0.3
      })
    }),
    conditions: Object.freeze(['hasStack']),
    effect: 'nightmareKey'
  }),
  Illumine: Object.freeze({
    id: 'illumine_the_end',
    name: 'ジエンド',
    useNote: '3ターン 楔が1回で2つ・上限12・使うとヘイト−30',
    desc: '影に潜み、敵へ楔を打ち込み続ける。\n・3ターンのあいだ、イルミネの攻撃が当たると楔が2つ付く（ふだんは1つ）\n・3ターンのあいだ、楔の上限が12になる（ふだんは6）。楔の連撃と回避率アップも、12個まで数が増える\n・使った瞬間に、イルミネのヘイトが30下がる（0より下がらない）\n・効果が切れると、楔は6個までに戻る',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    hateDown: 30,
    effect: 'kusabiDouble'
  }),
  Dreamy: Object.freeze({
    id: 'dreamy_millefeuille_shield',
    name: 'ミルフィーシールド',
    useNote: '全員に最大ライフぶんのシールド・3ターン シールドのあるモンスターは全ステータス+5%(楔1つごとに+5%)',
    desc: '夢の雲を何層にも重ねて、味方を包む。\n・使った瞬間に、立っている味方全員（ドリーミィも）へ、それぞれ自分の最大ライフと同じ量のシールドを張る。敵の攻撃はシールドが先に受け、0になってからライフが減る\n・シールドが残っているモンスターは、ちから・丈夫さ・ライフ上限・ガッツ上限が+5%。さらに、使った瞬間の敵の楔の数（1番多いもの）1つごとに+5%（楔0で+5%・3つで+20%・6つで+35%）\n・シールドが0になったモンスターは、アップもなくなる（ライフ・ガッツが元の上限より多ければ上限まで戻る。ほかのモンスターはそのまま）\n・3ターンたつと、残ったシールドもアップも消える\n・効いているあいだにもう1度使うと、シールドは残りに足され、残りターンは3に戻る。アップは、そのときの楔の数で決め直した値になる（重ならない）',
    maxUses: 5,
    unlimited: false,
    withCards: true,
    duration: 'turns',
    turns: 3,
    millefeuille: Object.freeze({
      statBase: 0.05,
      statPer: 0.05
    }),
    effect: 'millefeuille'
  })
});
const TACTICS_EX_CONDITIONS = Object.freeze({
  notActive: ctx => ctx && ctx.active ? '効果が続いているあいだは使えない' : null,
  hasStack: ctx => ctx && Number(ctx.stacks) > 0 ? null : `${ctx && ctx.stackLabel || 'スタック'}が1つも無いと使えない`
});
const TACTICS_EX_IMPLEMENTED_EFFECTS = Object.freeze(['florielRondo', 'coverAll', 'allIn', 'weaponChange', 'statBoost', 'distMatch', 'partyGuard', 'comboBurst', 'dodgeCombo', 'multiBuff', 'stage', 'present', 'lifeSpring', 'timeStop', 'pandoraBox', 'thunder', 'partyBoost', 'damageBack', 'psychoLock', 'counter', 'avoidCharge', 'trickConfuse', 'cookieBox', 'nightmareKey', 'kusabiDouble', 'millefeuille', 'kitsunebi', 'hoshiai', 'kogare']);
const TACTICS_EX_ALL_IN_ATK_RATE = 0.5;
const TACTICS_EX_DURATIONS = Object.freeze(['turn', 'wave', 'style', 'turns']);
const TACTICS_EX_DUAL_HIT_REPEAT = 2;
const normalizeTacticsExDef = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  const unlimited = raw.unlimited === true;
  const duration = TACTICS_EX_DURATIONS.includes(raw.duration) ? raw.duration : 'turn';
  const styles = Array.isArray(raw.styles) ? raw.styles.filter(st => st && typeof st.id === 'string' && st.id).map(st => ({
    id: st.id,
    label: String(st.label || st.id),
    desc: String(st.desc || '')
  })) : [];
  const safeDuration = duration === 'style' && styles.length < 2 ? 'turn' : duration;
  const defaultStyle = styles.some(st => st.id === raw.defaultStyle) ? raw.defaultStyle : styles[0] ? styles[0].id : null;
  return {
    id: raw.id,
    name: String(raw.name || raw.id),
    desc: String(raw.desc || ''),
    useNote: String(raw.useNote || ''),
    maxUses: unlimited ? 0 : Math.max(0, tacticsSafeInt(raw.maxUses, 0)),
    unlimited,
    withCards: raw.withCards === true,
    duration: safeDuration,
    styles: safeDuration === 'style' ? styles : [],
    defaultStyle: safeDuration === 'style' ? defaultStyle : null,
    heroInitialStyle: safeDuration === 'style' && raw.heroInitialStyle === true,
    turns: safeDuration === 'turns' ? Math.max(1, tacticsSafeInt(raw.turns, 1)) : 0,
    statRate: Math.max(0, Number.isFinite(Number(raw.statRate)) ? Number(raw.statRate) : 0),
    regenRate: Math.max(0, Number.isFinite(Number(raw.regenRate)) ? Number(raw.regenRate) : 0),
    rates: ['atk', 'def', 'hp', 'guts'].reduce((acc, key) => {
      const v = Number(raw.rates && raw.rates[key]);
      const fallback = Number(raw.statRate);
      acc[key] = Math.max(0, Number.isFinite(v) ? v : Number.isFinite(fallback) ? fallback : 0);
      return acc;
    }, {}),
    regenRates: ['hp', 'guts'].reduce((acc, key) => {
      const v = Number(raw.regenRates && raw.regenRates[key]);
      const fallback = Number(raw.regenRate);
      acc[key] = Math.max(0, Number.isFinite(v) ? v : Number.isFinite(fallback) ? fallback : 0);
      return acc;
    }, {}),
    fullRecover: raw.fullRecover === true,
    partyTakenRate: Math.min(0.9, Math.max(0, Number.isFinite(Number(raw.partyTakenRate)) ? Number(raw.partyTakenRate) : 0)),
    partyRegenRate: Math.max(0, Number.isFinite(Number(raw.partyRegenRate)) ? Number(raw.partyRegenRate) : 0),
    dodgeComboRate: Math.max(0, Number.isFinite(Number(raw.dodgeComboRate)) ? Number(raw.dodgeComboRate) : 0),
    avoidCharges: Math.min(9, Math.max(0, tacticsSafeInt(raw.avoidCharges, 0))),
    partyHealRate: Math.min(1, Math.max(0, Number.isFinite(Number(raw.partyHealRate)) ? Number(raw.partyHealRate) : 0)),
    partyStatRate: Math.min(1, Math.max(0, Number.isFinite(Number(raw.partyStatRate)) ? Number(raw.partyStatRate) : 0)),
    distMult: Math.max(0, Number.isFinite(Number(raw.distMult)) ? Number(raw.distMult) : 0),
    guaranteeUnique: raw.guaranteeUnique === true,
    uniqueCrit: raw.uniqueCrit === true,
    cardBonus: Math.min(3, Math.max(0, tacticsSafeInt(raw.cardBonus, 0))),
    voltage: raw.voltage && typeof raw.voltage === 'object' && tacticsSafeInt(raw.voltage.max, 0) > 0 ? {
      max: Math.min(99, tacticsSafeInt(raw.voltage.max, 0)),
      dmg: Math.max(0, Number(raw.voltage.dmg) || 0),
      heal: Math.max(0, Number(raw.voltage.heal) || 0),
      guts: Math.max(0, Number(raw.voltage.guts) || 0),
      hp: Math.max(0, Number(raw.voltage.hp) || 0)
    } : null,
    usesPerWave: raw.usesPerWave === true,
    target: raw.target === 'ally' ? 'ally' : null,
    counter: raw.counter && typeof raw.counter === 'object' ? {
      start: Math.max(0, tacticsSafeInt(raw.counter.start, 0)),
      mult: Math.max(0, Number(raw.counter.mult) || 0),
      max: Math.max(1, tacticsSafeInt(raw.counter.max, TACTICS_EX_COUNTER_MAX))
    } : null,
    psychoLock: raw.psychoLock && typeof raw.psychoLock === 'object' ? {
      enemyDmgDown: Math.min(0.9, Math.max(0, Number(raw.psychoLock.enemyDmgDown) || 0)),
      enemyTakenUp: Math.max(0, Number(raw.psychoLock.enemyTakenUp) || 0)
    } : null,
    damageBack: raw.damageBack && typeof raw.damageBack === 'object' ? {
      hpRate: Math.max(0, Number(raw.damageBack.hpRate) || 0),
      gutsRate: Math.max(0, Number(raw.damageBack.gutsRate) || 0)
    } : null,
    partyBoost: raw.partyBoost && typeof raw.partyBoost === 'object' ? {
      statRate: Math.max(0, Number(raw.partyBoost.statRate) || 0),
      hpRegen: Math.max(0, Number(raw.partyBoost.hpRegen) || 0),
      gutsRegen: Math.max(0, Number(raw.partyBoost.gutsRegen) || 0)
    } : null,
    thunder: raw.thunder && typeof raw.thunder === 'object' && tacticsSafeInt(raw.thunder.chargeTurns, 0) > 0 ? {
      chargeTurns: Math.min(9, tacticsSafeInt(raw.thunder.chargeTurns, 0)),
      dmg: Math.max(0, Number(raw.thunder.dmg) || 0),
      crit: Math.max(0, Number(raw.thunder.crit) || 0),
      comboRate: Math.max(0, Number(raw.thunder.comboRate) || 0),
      dodge: Math.max(0, Number(raw.thunder.dodge) || 0),
      regenHp: Math.max(0, Number(raw.thunder.regenHp) || 0),
      regenGuts: Math.max(0, Number(raw.thunder.regenGuts) || 0)
    } : null,
    pandoraBox: raw.pandoraBox && typeof raw.pandoraBox === 'object' ? (() => {
      const n = v => Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0);
      const c = raw.pandoraBox.devilCombo;
      return {
        costRate: Math.min(0.9, n(raw.pandoraBox.costRate)),
        selfCardBonus: Math.min(3, tacticsSafeInt(raw.pandoraBox.selfCardBonus, 0)),
        devilDmg: Math.max(1, n(raw.pandoraBox.devilDmg) || 1),
        guaranteeUnique: raw.pandoraBox.guaranteeUnique === true,
        lockTurns: Math.min(1, tacticsSafeInt(raw.pandoraBox.lockTurns, 0)),
        angelRate: n(raw.pandoraBox.angelRate),
        hopeGutsRate: n(raw.pandoraBox.hopeGutsRate),
        devilCombo: c && typeof c === 'object' && tacticsSafeInt(c.count, 0) > 0 && Number(c.rate) > 0 ? {
          count: tacticsSafeInt(c.count, 0),
          rate: Number(c.rate)
        } : null
      };
    })() : null,
    lifeSpring: raw.lifeSpring && typeof raw.lifeSpring === 'object' ? {
      maxUpRate: Math.max(0, Number(raw.lifeSpring.maxUpRate) || 0),
      gutsRate: Math.max(0, Number(raw.lifeSpring.gutsRate) || 0),
      konjo: Math.min(3, tacticsSafeInt(raw.lifeSpring.konjo, 0)),
      dmgUp: Math.max(0, Number(raw.lifeSpring.dmgUp) || 0)
    } : null,
    aqua: raw.aqua && typeof raw.aqua === 'object' && tacticsSafeInt(raw.aqua.needed, 0) > 0 ? (() => {
      const n = v => Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0);
      return {
        needed: Math.min(9, tacticsSafeInt(raw.aqua.needed, 0)),
        dmgPerStack: Math.min(0.3, n(raw.aqua.dmgPerStack)),
        takenPerStack: n(raw.aqua.takenPerStack),
        finaleTaken: n(raw.aqua.finaleTaken),
        finaleTurns: Math.min(5, Math.max(1, tacticsSafeInt(raw.aqua.finaleTurns, 1)))
      };
    })() : null,
    present: raw.present && typeof raw.present === 'object' ? (() => {
      const n = v => Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0);
      const c = raw.present.combo;
      return {
        fixedGuts: n(raw.present.fixedGuts),
        jackpot: Math.min(1, n(raw.present.jackpot)),
        dmg: n(raw.present.dmg),
        taken: Math.min(0.9, n(raw.present.taken)),
        crit: n(raw.present.crit),
        heal: n(raw.present.heal),
        guts: n(raw.present.guts),
        draws: Math.min(6, Math.max(1, tacticsSafeInt(raw.present.draws, 1))),
        grow: raw.present.grow && typeof raw.present.grow === 'object' ? {
          effect: n(raw.present.grow.effect),
          fixedGuts: n(raw.present.grow.fixedGuts),
          jackpot: n(raw.present.grow.jackpot),
          maxLevel: Math.min(30, tacticsSafeInt(raw.present.grow.maxLevel, 0))
        } : null,
        combo: c && typeof c === 'object' && tacticsSafeInt(c.count, 0) > 0 && Number(c.rate) > 0 ? {
          count: tacticsSafeInt(c.count, 0),
          rate: Number(c.rate)
        } : null
      };
    })() : null,
    stackSpend: raw.stackSpend && typeof raw.stackSpend === 'object' && tacticsSafeInt(raw.stackSpend.full, 0) > 0 ? (() => {
      const n = v => Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0);
      const c = raw.stackSpend.fullCombo;
      return {
        full: Math.min(99, tacticsSafeInt(raw.stackSpend.full, 0)),
        heal: Math.min(0.2, n(raw.stackSpend.heal)),
        guts: Math.min(0.2, n(raw.stackSpend.guts)),
        dmg: n(raw.stackSpend.dmg),
        taken: Math.min(0.09, n(raw.stackSpend.taken)),
        crit: n(raw.stackSpend.crit),
        enemyTaken: n(raw.stackSpend.enemyTaken),
        fullTurns: Math.min(9, tacticsSafeInt(raw.stackSpend.fullTurns, 0)),
        fullCombo: c && typeof c === 'object' && tacticsSafeInt(c.count, 0) > 0 && Number(c.rate) > 0 ? {
          count: tacticsSafeInt(c.count, 0),
          rate: Number(c.rate)
        } : null
      };
    })() : null,
    lifeCostRate: Math.min(0.9, Math.max(0, Number.isFinite(Number(raw.lifeCostRate)) ? Number(raw.lifeCostRate) : 0)),
    dmgRate: Math.max(0, Number.isFinite(Number(raw.dmgRate)) ? Number(raw.dmgRate) : 0),
    selfTakenRate: Math.min(0.9, Math.max(0, Number.isFinite(Number(raw.selfTakenRate)) ? Number(raw.selfTakenRate) : 0)),
    critRateRate: Math.max(0, Number.isFinite(Number(raw.critRateRate)) ? Number(raw.critRateRate) : 0),
    critDmgRate: Math.max(0, Number.isFinite(Number(raw.critDmgRate)) ? Number(raw.critDmgRate) : 0),
    extraCombos: raw.extraCombos && typeof raw.extraCombos === 'object' && tacticsSafeInt(raw.extraCombos.count, 0) > 0 && Number(raw.extraCombos.rate) > 0 ? {
      count: tacticsSafeInt(raw.extraCombos.count, 0),
      rate: Number(raw.extraCombos.rate)
    } : null,
    conditions: Array.isArray(raw.conditions) ? raw.conditions.filter(k => typeof TACTICS_EX_CONDITIONS[k] === 'function') : [],
    conditionText: raw.conditionText ? String(raw.conditionText) : null,
    hateDown: Math.min(100, Math.max(0, tacticsSafeInt(raw.hateDown, 0))),
    millefeuille: raw.millefeuille && typeof raw.millefeuille === 'object' ? {
      statBase: Math.min(1, Math.max(0, Number(raw.millefeuille.statBase) || 0)),
      statPer: Math.min(0.5, Math.max(0, Number(raw.millefeuille.statPer) || 0))
    } : null,
    effect: typeof raw.effect === 'string' ? raw.effect : null
  };
};
const tacticsExDurationText = def => !def ? null : def.duration === 'turns' ? `使ったターンから${def.turns}ターンのあいだ（WAVEが変わると切れる）` : TACTICS_EX_DURATION_TEXT[def.duration] || null;
const tacticsExDefOf = (monId, table = TACTICS_EX_SKILLS) => monId && table && Object.prototype.hasOwnProperty.call(table, monId) ? normalizeTacticsExDef(table[monId]) : null;
const tacticsExRoleDefOf = (monId, isHero, table = TACTICS_EX_SKILLS) => {
  const def = tacticsExDefOf(monId, table);
  return def && def.supportKey && !isHero ? tacticsExDefOf(def.supportKey, table) : def;
};
const isTacticsExEffectImplemented = (def, implemented = TACTICS_EX_IMPLEMENTED_EFFECTS) => !!(def && def.effect && implemented.includes(def.effect));
const createTacticsExState = () => ({
  uses: {},
  effects: {},
  lastUse: {},
  turnUsed: null,
  cardLock: {}
});
const normalizeTacticsExState = state => {
  const base = createTacticsExState();
  if (!state || typeof state !== 'object') return base;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const stamp = v => v && typeof v === 'object' && Number.isFinite(Number(v.wave)) && Number.isFinite(Number(v.turn)) ? {
    wave: tacticsSafeInt(v.wave, 0),
    turn: tacticsSafeInt(v.turn, 0)
  } : null;
  return {
    uses: obj(state.uses),
    effects: obj(state.effects),
    lastUse: obj(state.lastUse),
    turnUsed: stamp(state.turnUsed),
    cardLock: obj(state.cardLock)
  };
};
const sameTacticsExTurn = (stamp, now) => !!(stamp && now && tacticsSafeInt(stamp.wave, -1) === tacticsSafeInt(now.wave, -2) && tacticsSafeInt(stamp.turn, -1) === tacticsSafeInt(now.turn, -2));
const tacticsExUsesOf = (state, slot, monId) => {
  const own = normalizeTacticsExState(state).uses[slot];
  return own && own.monId === monId ? Math.max(0, tacticsSafeInt(own.count, 0)) : 0;
};
const tacticsExTotalUsesOf = (state, slot, monId) => {
  const own = normalizeTacticsExState(state).uses[slot];
  return own && own.monId === monId ? Math.max(tacticsSafeInt(own.count, 0), tacticsSafeInt(own.total, 0)) : 0;
};
const tacticsExPresentScaled = (cfg, level) => {
  if (!cfg) return cfg;
  const g = cfg.grow,
    lv = g ? Math.min(tacticsSafeInt(g.maxLevel, 0), Math.max(0, tacticsSafeInt(level, 0))) : 0;
  if (!g || lv <= 0) return {
    ...cfg
  };
  const k = 1 + (Number(g.effect) || 0) * lv;
  return {
    ...cfg,
    fixedGuts: Math.min(0.6, cfg.fixedGuts + (Number(g.fixedGuts) || 0) * lv),
    jackpot: Math.min(0.5, cfg.jackpot + (Number(g.jackpot) || 0) * lv),
    dmg: cfg.dmg * k,
    taken: Math.min(0.9, cfg.taken * k),
    crit: cfg.crit * k,
    heal: cfg.heal * k,
    guts: cfg.guts * k,
    combo: cfg.combo ? {
      count: cfg.combo.count,
      rate: cfg.combo.rate * k
    } : null
  };
};
const tacticsExRemaining = (def, count) => {
  if (!def) return {
    unlimited: false,
    max: 0,
    left: 0,
    used: 0
  };
  const used = Math.max(0, tacticsSafeInt(count, 0));
  if (def.unlimited) return {
    unlimited: true,
    max: Infinity,
    left: Infinity,
    used
  };
  return {
    unlimited: false,
    max: def.maxUses,
    left: Math.max(0, def.maxUses - used),
    used
  };
};
const isTacticsExEffectActive = (state, slot, monId, now) => {
  const effect = normalizeTacticsExState(state).effects[slot];
  if (!effect || effect.monId !== monId) return false;
  if (effect.duration === 'style') return effect.on === true;
  if (effect.effect === 'avoidCharge' && tacticsSafeInt(effect.avoidLeft, 0) <= 0) return false;
  if (effect.duration === 'turns') {
    if (!now || tacticsSafeInt(effect.wave, -1) !== tacticsSafeInt(now.wave, -2)) return false;
    const at = tacticsSafeInt(now.turn, -1),
      from = tacticsSafeInt(effect.turn, -1),
      len = tacticsSafeInt(effect.turns, 0);
    return from >= 0 && at >= from && at < from + len;
  }
  if (effect.duration === 'wave') return !!now && tacticsSafeInt(effect.wave, -1) === tacticsSafeInt(now.wave, -2);
  return sameTacticsExTurn(effect, now);
};
const isTacticsExCardLocked = (state, slot, now) => sameTacticsExTurn(normalizeTacticsExState(state).cardLock[slot], now);
const tacticsExLockedSlots = (state, now) => Object.keys(normalizeTacticsExState(state).cardLock).map(Number).filter(slot => Number.isInteger(slot) && isTacticsExCardLocked(state, slot, now));
const isTacticsExTurnUsed = (state, now) => sameTacticsExTurn(normalizeTacticsExState(state).turnUsed, now);
const tacticsExLifeCost = (def, maxHp) => def && def.lifeCostRate > 0 ? Math.floor(Math.max(0, Number(maxHp) || 0) * def.lifeCostRate) : 0;
const checkTacticsExUse = ({
  def,
  state,
  slot,
  monId,
  alive,
  selectedCount = 0,
  now,
  busy = false,
  hp = null,
  maxHp = null,
  stacks = null,
  stackLabel = null
} = {}) => {
  if (!def) return {
    ok: false,
    reason: 'EXスキルを持っていない'
  };
  if (busy) return {
    ok: false,
    reason: '行動中は使えない'
  };
  if (!alive) return {
    ok: false,
    reason: '倒れているあいだは使えない'
  };
  const safe = normalizeTacticsExState(state);
  const remaining = tacticsExRemaining(def, tacticsExUsesOf(safe, slot, monId));
  if (!remaining.unlimited && remaining.left <= 0) return {
    ok: false,
    reason: 'このランで使える回数が残っていない'
  };
  if (sameTacticsExTurn(safe.lastUse[slot], now)) return {
    ok: false,
    reason: 'このターンはもう使った'
  };
  if (!def.withCards && Math.max(0, tacticsSafeInt(selectedCount, 0)) > 0) {
    return {
      ok: false,
      reason: 'このモンスターにカードを置いていると使えないEX。先にこのモンスターのカードを外す'
    };
  }
  if (def.lifeCostRate > 0 && hp != null && maxHp != null && Number.isFinite(Number(hp)) && Number.isFinite(Number(maxHp)) && Number(hp) <= tacticsExLifeCost(def, maxHp)) {
    return {
      ok: false,
      reason: `ライフが足りない（最大ライフの${Math.round(def.lifeCostRate * 100)}%を払うので、それより多く残っているときだけ使える）`
    };
  }
  const active = isTacticsExEffectActive(safe, slot, monId, now);
  for (const key of def.conditions || []) {
    const why = TACTICS_EX_CONDITIONS[key] ? TACTICS_EX_CONDITIONS[key]({
      active,
      stacks,
      stackLabel
    }) : null;
    if (why) return {
      ok: false,
      reason: why
    };
  }
  return {
    ok: true,
    reason: null
  };
};
const tacticsExSpentOf = snapshot => Math.min(99, Math.max(0, tacticsSafeInt(snapshot && snapshot.spent, 0)));
const tacticsExStackSpendTurns = (def, snapshot) => {
  const cfg = def && def.stackSpend;
  return cfg && cfg.fullTurns > 0 && tacticsExSpentOf(snapshot) >= cfg.full ? cfg.fullTurns : def.turns;
};
const applyTacticsExUse = (state, {
  def,
  slot,
  monId,
  now,
  snapshot = null,
  choice = null,
  target = null,
  presentLevel = null
} = {}) => {
  const safe = normalizeTacticsExState(state);
  if (!def || !Number.isInteger(slot)) return safe;
  if (def.duration === 'style' && checkTacticsExChoice(def, safe, slot, monId, choice)) return safe;
  const stamp = {
    wave: tacticsSafeInt(now && now.wave, 0),
    turn: tacticsSafeInt(now && now.turn, 0)
  };
  const count = tacticsExUsesOf(safe, slot, monId) + 1;
  const style = def.duration === 'style' ? choice : null;
  return {
    uses: {
      ...safe.uses,
      [slot]: {
        monId,
        count,
        total: tacticsExTotalUsesOf(safe, slot, monId) + 1
      }
    },
    effects: {
      ...safe.effects,
      [slot]: {
        monId,
        exId: def.id,
        effect: def.effect,
        duration: def.duration,
        wave: stamp.wave,
        turn: stamp.turn,
        on: def.duration === 'style' ? style !== def.defaultStyle : true,
        style,
        turns: def.duration === 'turns' ? tacticsExStackSpendTurns(def, snapshot) : 0,
        statRate: def.statRate || 0,
        regenRate: def.regenRate || 0,
        rates: def.rates ? {
          ...def.rates
        } : null,
        regenRates: def.regenRates ? {
          ...def.regenRates
        } : null,
        partyTakenRate: def.partyTakenRate || 0,
        partyRegenRate: def.partyRegenRate || 0,
        extraCombos: def.extraCombos ? {
          ...def.extraCombos
        } : null,
        dodgeComboRate: def.dodgeComboRate || 0,
        dodges: 0,
        avoidLeft: def.avoidCharges || 0,
        partyStatRate: def.millefeuille ? def.millefeuille.statBase + def.millefeuille.statPer * Math.max(0, tacticsSafeInt(snapshot && snapshot.kusabi, 0)) : def.partyStatRate || 0,
        shields: def.millefeuille && snapshot && snapshot.shields && typeof snapshot.shields === 'object' ? (() => {
          const prev = safe.effects[slot];
          const keep = prev && prev.effect === 'millefeuille' && prev.monId === monId && prev.shields && isTacticsExEffectActive(safe, slot, monId, now) ? prev.shields : {};
          const keys = new Set([...Object.keys(keep), ...Object.keys(snapshot.shields)]);
          return Object.fromEntries([...keys].map(k => [k, Math.max(0, tacticsSafeInt(keep[k], 0)) + Math.max(0, tacticsSafeInt(snapshot.shields[k], 0))]).filter(([, v]) => v > 0));
        })() : null,
        dmgRate: def.dmgRate || 0,
        selfTakenRate: def.selfTakenRate || 0,
        critRateRate: def.critRateRate || 0,
        critDmgRate: def.critDmgRate || 0,
        distMult: def.distMult || 0,
        guaranteeUnique: def.guaranteeUnique === true,
        uniqueCrit: def.uniqueCrit === true,
        cardBonus: def.cardBonus || 0,
        voltageCfg: def.voltage ? {
          ...def.voltage
        } : null,
        voltage: 0,
        presentCfg: def.present ? tacticsExPresentScaled(def.present, Number.isInteger(presentLevel) ? presentLevel : tacticsExTotalUsesOf(safe, slot, monId)) : null,
        present: null,
        target: Number.isInteger(target) ? target : null,
        lifeSpringCfg: def.lifeSpring ? {
          ...def.lifeSpring
        } : null,
        aquaCfg: def.aqua ? {
          ...def.aqua
        } : null,
        aqua: def.aqua ? {
          route: null,
          stacks: 0,
          finale: null
        } : null,
        springDown: false,
        konjoLeft: 0,
        pandoraBoxCfg: def.pandoraBox ? {
          ...def.pandoraBox
        } : null,
        thunderCfg: def.thunder ? {
          ...def.thunder
        } : null,
        thunder: 0,
        partyBoostCfg: def.partyBoost ? {
          ...def.partyBoost
        } : null,
        damageBackCfg: def.damageBack ? {
          ...def.damageBack
        } : null,
        psychoLockCfg: def.psychoLock ? {
          ...def.psychoLock
        } : null,
        counterCfg: def.counter ? {
          ...def.counter
        } : null,
        counter: def.counter ? def.counter.start : 0,
        stackSpendCfg: def.stackSpend ? {
          ...def.stackSpend
        } : null,
        spent: def.stackSpend ? tacticsExSpentOf(snapshot) : 0,
        snapshot: snapshot && typeof snapshot === 'object' ? {
          ...snapshot
        } : null
      }
    },
    lastUse: {
      ...safe.lastUse,
      [slot]: stamp
    },
    turnUsed: stamp,
    cardLock: def.withCards ? safe.cardLock : {
      ...safe.cardLock,
      [slot]: stamp
    }
  };
};
const tacticsExStyleOf = (def, state, slot, monId) => {
  if (!def || def.duration !== 'style') return null;
  const effect = normalizeTacticsExState(state).effects[slot];
  const style = effect && effect.monId === monId ? effect.style : null;
  return def.styles.some(st => st.id === style) ? style : def.defaultStyle;
};
const tacticsExStyleLabel = (def, state, slot, monId) => {
  const id = tacticsExStyleOf(def, state, slot, monId);
  const st = id && def.styles.find(x => x.id === id);
  return st ? st.label : null;
};
const checkTacticsExChoice = (def, state, slot, monId, choice) => {
  if (!def || def.duration !== 'style') return null;
  if (!def.styles.some(st => st.id === choice)) return 'スタイルを選ぶ';
  if (tacticsExStyleOf(def, state, slot, monId) === choice) return 'いまのスタイルは選べない';
  return null;
};
const setTacticsExInitialStyle = (state, {
  def,
  slot,
  monId,
  style
} = {}) => {
  const base = createTacticsExState();
  if (!def || !def.heroInitialStyle || !Number.isInteger(slot) || !def.styles.some(st => st.id === style)) return base;
  if (style === def.defaultStyle) return base;
  return {
    ...base,
    effects: {
      [slot]: {
        monId,
        exId: def.id,
        effect: def.effect,
        duration: def.duration,
        wave: 0,
        turn: 0,
        on: true,
        style,
        snapshot: null
      }
    }
  };
};
const tacticsExActiveEffect = (state, slot, monId, now) => {
  const effect = normalizeTacticsExState(state).effects[slot];
  if (!effect || !isTacticsExEffectActive(state, slot, monId, now)) return null;
  return typeof effect.effect === 'string' ? effect.effect : null;
};
const tacticsExRegenRateAt = (state, units, slot, now, kind = 'hp') => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit) return 0;
  const kindNow = tacticsExActiveEffect(state, slot, unit.id, now);
  if (kindNow === 'thunder') {
    const t = tacticsExThunderOf(state, units, slot, now),
      cfg = normalizeTacticsExState(state).effects[slot].thunderCfg;
    const per = Number(cfg && (kind === 'guts' ? cfg.regenGuts : cfg.regenHp));
    return t && t.phase === 'wrap' && Number.isFinite(per) && per > 0 ? t.charge * per : 0;
  }
  if (kindNow === 'timeStop') {
    const cp = normalizeTacticsExState(state).effects[slot].snapshot,
      c = cp && cp.copied;
    const v = Number(c && (kind === 'guts' ? c.regenGuts : c.regenHp));
    return Number.isFinite(v) && v > 0 ? v : 0;
  }
  if (kindNow !== 'statBoost') return 0;
  const effect = normalizeTacticsExState(state).effects[slot];
  const own = Number(effect.regenRates && effect.regenRates[kind]);
  const rate = Number.isFinite(own) ? own : Number(effect.regenRate);
  return Number.isFinite(rate) && rate > 0 ? rate : 0;
};
const tacticsExPartyTakenMult = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((mult, key) => {
    const slot = Number(key);
    const unit = Array.isArray(units) ? units[slot] : null;
    if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'partyGuard') return mult;
    const rate = Number(effects[key].partyTakenRate);
    return Number.isFinite(rate) && rate > 0 ? mult * (1 - Math.min(0.9, rate)) : mult;
  }, 1);
};
const tacticsExPartyRegenRate = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((sum, key) => {
    const slot = Number(key);
    const unit = Array.isArray(units) ? units[slot] : null;
    if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'partyGuard') return sum;
    const rate = Number(effects[key].partyRegenRate);
    return Number.isFinite(rate) && rate > 0 ? sum + rate : sum;
  }, 0);
};
const tacticsExExtraCombosAt = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit) return null;
  const kind = tacticsExActiveEffect(state, slot, unit.id, now);
  if (kind === 'dodgeCombo') {
    const mine = normalizeTacticsExState(state).effects[slot];
    const dodges = tacticsSafeInt(mine && mine.dodges, 0),
      rate = Number(mine && mine.dodgeComboRate);
    return dodges > 0 && Number.isFinite(rate) && rate > 0 ? {
      count: dodges,
      rate,
      label: '血踊'
    } : null;
  }
  if (kind === 'thunder') {
    const t = tacticsExThunderOf(state, units, slot, now);
    return t && t.combo ? t.combo : null;
  }
  if (kind === 'nightmareKey') {
    const k = tacticsExNightmareOf(state, units, slot, now);
    return k && k.combo ? k.combo : null;
  }
  if (kind !== 'comboBurst' && kind !== 'multiBuff' && kind !== 'avoidCharge') return null;
  const own = normalizeTacticsExState(state).effects[slot].extraCombos;
  const count = tacticsSafeInt(own && own.count, 0),
    rate = Number(own && own.rate);
  if (!(count > 0 && Number.isFinite(rate) && rate > 0)) return null;
  return kind === 'multiBuff' || kind === 'avoidCharge' ? {
    count,
    rate,
    label: (tacticsExDefOf(unit.id) || {}).name || ''
  } : {
    count,
    rate
  };
};
const tacticsExThunderOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'thunder') return null;
  const mine = normalizeTacticsExState(state).effects[slot],
    cfg = mine.thunderCfg;
  if (!cfg) return null;
  const charge = Math.min(99, Math.max(0, tacticsSafeInt(mine.thunder, 0)));
  const offset = tacticsSafeInt(now && now.turn, 0) - tacticsSafeInt(mine.turn, 0);
  const chargeTurns = tacticsSafeInt(cfg.chargeTurns, 0),
    total = tacticsSafeInt(mine.turns, 0);
  const phase = offset < chargeTurns ? 'charge' : 'wrap';
  const wrap = phase === 'wrap';
  const num = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0;
  return {
    slot,
    phase,
    charge,
    turnsLeft: Math.max(0, (wrap ? total : chargeTurns) - offset),
    dmgMult: wrap ? 1 + charge * num(cfg.dmg) : 1,
    critAdd: wrap ? charge * num(cfg.crit) : 0,
    dodgeRate: wrap ? Math.min(0.9, charge * num(cfg.dodge)) : 0,
    combo: wrap && charge > 0 && num(cfg.comboRate) > 0 ? {
      count: charge,
      rate: num(cfg.comboRate),
      label: '雷纏'
    } : null
  };
};
const addTacticsExThunder = (state, units, now, slot, n) => {
  const safe = normalizeTacticsExState(state);
  const add = Math.max(0, tacticsSafeInt(n, 0));
  const t = tacticsExThunderOf(safe, units, slot, now);
  if (!t || t.phase !== 'charge' || add <= 0) return safe;
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [slot]: {
        ...safe.effects[slot],
        thunder: Math.min(99, t.charge + add)
      }
    }
  };
};
const tacticsExMultiBuffOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit) return null;
  const kind = tacticsExActiveEffect(state, slot, unit.id, now);
  if (kind === 'thunder') {
    const t = tacticsExThunderOf(state, units, slot, now);
    return t && t.phase === 'wrap' && t.charge > 0 ? {
      dmg: t.dmgMult,
      taken: 1,
      critRate: 1,
      critAdd: t.critAdd,
      critDmg: 1,
      distMult: 0
    } : null;
  }
  if (kind === 'timeStop') {
    const cp = normalizeTacticsExState(state).effects[slot].snapshot;
    const c = cp && cp.copied;
    return c ? {
      dmg: c.dmg,
      taken: c.taken,
      critRate: c.critRate,
      critAdd: c.critAdd,
      critDmg: c.critDmg,
      distMult: 0
    } : null;
  }
  if (kind === 'nightmareKey') {
    const k = tacticsExNightmareOf(state, units, slot, now);
    return k ? {
      dmg: k.dmgMult,
      taken: 1,
      critRate: 1,
      critAdd: k.critAdd,
      critDmg: 1,
      distMult: 0
    } : null;
  }
  if (kind !== 'multiBuff') return null;
  const own = normalizeTacticsExState(state).effects[slot];
  const num = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0;
  return {
    dmg: 1 + num(own.dmgRate),
    taken: 1 - Math.min(0.9, num(own.selfTakenRate)),
    critRate: 1 + num(own.critRateRate),
    critAdd: 0,
    critDmg: 1 + num(own.critDmgRate),
    uniqueCrit: own.uniqueCrit === true,
    distMult: num(own.distMult)
  };
};
const tacticsExUniqueGuaranteeSlot = (state, units, now) => {
  const all = tacticsExUniqueGuaranteeSlots(state, units, now);
  return all.length ? all[0] : null;
};
const tacticsExUniqueGuaranteeSlots = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).map(Number).sort((a, b) => a - b).filter(slot => {
    const unit = Array.isArray(units) ? units[slot] : null;
    if (!unit) return false;
    const kind = tacticsExActiveEffect(state, slot, unit.id, now);
    return effects[slot].guaranteeUnique === true && kind === 'multiBuff' || kind === 'pandoraBox' && !!(effects[slot].pandoraBoxCfg && effects[slot].pandoraBoxCfg.guaranteeUnique);
  });
};
const florielEligibleSlots = (units, owner, locked) => tacticsAliveSlots(units).filter(i => i !== owner && !locked.includes(i));
const florielDraw = (pile, allies, locked) => {
  if (!allies.length) return null;
  const wanted = c => c?.type === 'unique' && allies.includes(c.ownerSlotIdx);
  for (const slot of allies) {
    const match = c => wanted(c) && c.ownerSlotIdx === slot;
    pile = ensureTacticsExUniqueInHand(pile, match, 5, (c, i) => locked.includes(i) || wanted(c));
    if (!pile.hand.some((c, i) => match(c) && !locked.includes(i))) return null;
  }
  return pile;
};
const florielFollow = (hits, allies, alreadyUsed = false) => {
  if (alreadyUsed) return 0;
  const direct = hits.filter(h => allies.includes(h.slot));
  return new Set(direct.map(h => h.slot)).size >= 2 ? Math.floor(direct.reduce((sum, h) => sum + h.dmg, 0) / 2) : 0;
};
const florielActive = (state, wave, turn) => Object.values(state?.effects || {}).find(e => e?.effect === 'florielRondo' && e.wave === wave && e.turn === turn)?.snapshot;
const ensureTacticsExUniqueInHand = ({
  hand,
  deck,
  graveyard
}, predicate, handMax = 5, keep = null) => {
  const h = Array.isArray(hand) ? hand.slice() : [],
    d = Array.isArray(deck) ? deck.slice() : [],
    g = Array.isArray(graveyard) ? graveyard.slice() : [];
  if (h.some(predicate)) return {
    hand: h,
    deck: d,
    graveyard: g,
    moved: false
  };
  let card = null;
  let at = d.findIndex(predicate);
  if (at >= 0) card = d.splice(at, 1)[0];else {
    at = g.findIndex(predicate);
    if (at >= 0) card = g.splice(at, 1)[0];
  }
  if (!card) return {
    hand: h,
    deck: d,
    graveyard: g,
    moved: false
  };
  if (h.length >= handMax) {
    let out = h.length - 1;
    while (out >= 0 && typeof keep === 'function' && keep(h[out], out)) out -= 1;
    if (out < 0) return {
      hand: hand.slice(),
      deck: deck.slice(),
      graveyard: graveyard.slice(),
      moved: false
    };
    d.push(h[out]);
    h[out] = card;
    return {
      hand: h,
      deck: d,
      graveyard: g,
      moved: true
    };
  }
  h.push(card);
  return {
    hand: h,
    deck: d,
    graveyard: g,
    moved: true
  };
};
const tacticsExStageEntries = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).map(Number).filter(slot => {
    const unit = Array.isArray(units) ? units[slot] : null;
    return unit && tacticsExActiveEffect(state, slot, unit.id, now) === 'stage';
  }).map(slot => ({
    slot,
    mine: effects[slot]
  }));
};
const tacticsExCardBonusTotal = (state, units, now) => {
  const bloom = florielActive(state, now?.wave, now?.turn);
  return (bloom ? bloom.flowers === 3 ? 2 : 1 : 0) + tacticsExStageEntries(state, units, now).reduce((sum, e) => sum + tacticsSafeInt(e.mine.cardBonus, 0), 0) + Object.keys(normalizeTacticsExState(state).effects).map(Number).reduce((sum, slot) => {
    const box = tacticsExPandoraBoxOf(state, units, slot, now);
    return sum + (box ? tacticsSafeInt(box.selfCardBonus, 0) : 0);
  }, 0);
};
const tacticsExCardBonusAt = (state, units, slot, now) => {
  const hit = tacticsExStageEntries(state, units, now).find(e => e.slot === slot);
  const box = tacticsExPandoraBoxOf(state, units, slot, now);
  return (hit ? tacticsSafeInt(hit.mine.cardBonus, 0) : 0) + (box ? tacticsSafeInt(box.selfCardBonus, 0) : 0);
};
const tacticsExVoltageOf = (state, units, now) => {
  const hit = tacticsExStageEntries(state, units, now).find(e => e.mine.voltageCfg);
  if (!hit) return null;
  const cfg = hit.mine.voltageCfg,
    v = Math.min(tacticsSafeInt(cfg.max, 0), Math.max(0, tacticsSafeInt(hit.mine.voltage, 0)));
  return {
    voltage: v,
    max: tacticsSafeInt(cfg.max, 0),
    dmgMult: 1 + v * (Number(cfg.dmg) || 0),
    healMult: 1 + v * (Number(cfg.heal) || 0),
    gutsAdd: v * (Number(cfg.guts) || 0),
    hpAdd: v * (Number(cfg.hp) || 0)
  };
};
const addTacticsExVoltage = (state, units, now, n) => {
  const safe = normalizeTacticsExState(state);
  const add = Math.max(0, tacticsSafeInt(n, 0));
  const entries = tacticsExStageEntries(safe, units, now).filter(e => e.mine.voltageCfg);
  if (!entries.length || add <= 0) return safe;
  const effects = {
    ...safe.effects
  };
  entries.forEach(e => {
    effects[e.slot] = {
      ...e.mine,
      voltage: Math.min(tacticsSafeInt(e.mine.voltageCfg.max, 0), tacticsSafeInt(e.mine.voltage, 0) + add)
    };
  });
  return {
    ...safe,
    effects
  };
};
const TACTICS_EX_PRESENT_KINDS = Object.freeze(['dmg', 'taken', 'combo', 'heal', 'guts', 'crit']);
const TACTICS_EX_PRESENT_LABELS = Object.freeze({
  dmg: '与ダメージアップ',
  taken: '被ダメージダウン',
  combo: '連撃付与',
  heal: 'ライフ回復',
  guts: 'ガッツ追加回復',
  crit: '会心率アップ'
});
const tacticsExPresentKindText = (kind, cfg, turns = 3) => {
  const c = cfg || {},
    pct = v => Math.round((Number(v) || 0) * 100);
  switch (kind) {
    case 'dmg':
      return `与ダメージ+${pct(c.dmg)}%（${turns}ターン）`;
    case 'taken':
      return `被ダメージ−${pct(c.taken)}%（${turns}ターン）`;
    case 'combo':
      return c.combo ? `連撃 与ダメ${pct(c.combo.rate)}%×${c.combo.count}回（${turns}ターン）` : '連撃付与';
    case 'heal':
      return `全員のライフが上限の${pct(c.heal)}%回復`;
    case 'guts':
      return `全員のガッツがさらに上限の${pct(c.guts)}%回復`;
    case 'crit':
      return `会心率×${(Number(c.crit) || 0) + 1}（${turns}ターン）`;
    default:
      return '';
  }
};
const tacticsExPresentNote = (roll, cfg, turns = 3) => {
  if (!roll || !Array.isArray(roll.kinds)) return '';
  const c = cfg || {};
  const head = `全員のガッツが上限の${Math.round((Number(c.fixedGuts) || 0) * 100)}%回復`;
  const body = roll.kinds.map(k => tacticsExPresentKindText(k, c, turns)).filter(Boolean).join('・');
  return `${head}＋${roll.jackpot ? '大当たり！ ' : ''}${body}`;
};
const rollTacticsExPresent = (rands, jackpot = 0.1, draws = 2) => {
  const list = Array.isArray(rands) ? rands : [];
  const left = TACTICS_EX_PRESENT_KINDS.slice(),
    kinds = [];
  for (let d = 0; d < Math.max(1, tacticsSafeInt(draws, 1)) && left.length; d++) {
    const rJ = Number(list[d * 2]),
      rP = Number(list[d * 2 + 1]);
    if (rJ < jackpot) return {
      jackpot: true,
      kinds: TACTICS_EX_PRESENT_KINDS.slice()
    };
    kinds.push(left.splice(Math.min(left.length - 1, Math.max(0, Math.floor((Number.isFinite(rP) ? rP : 0) * left.length))), 1)[0]);
  }
  return {
    jackpot: false,
    kinds
  };
};
const setTacticsExPresent = (state, slot, roll) => {
  const safe = normalizeTacticsExState(state);
  const mine = safe.effects[slot];
  if (!mine || !roll || !Array.isArray(roll.kinds)) return safe;
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [slot]: {
        ...mine,
        present: {
          jackpot: roll.jackpot === true,
          kinds: roll.kinds.filter(k => TACTICS_EX_PRESENT_KINDS.includes(k))
        }
      }
    }
  };
};
const tacticsExPresentOf = (state, units, now) => {
  const out = {
    dmg: 1,
    taken: 1,
    critRate: 1,
    combo: null,
    kinds: [],
    jackpot: false
  };
  const effects = normalizeTacticsExState(state).effects;
  Object.keys(effects).map(Number).forEach(slot => {
    const unit = Array.isArray(units) ? units[slot] : null;
    const mine = effects[slot];
    if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'present' || !mine.present || !mine.presentCfg) return;
    const cfg = mine.presentCfg,
      kinds = mine.present.kinds || [];
    out.kinds = kinds.slice();
    out.jackpot = mine.present.jackpot === true;
    if (kinds.includes('dmg')) out.dmg *= 1 + (Number(cfg.dmg) || 0);
    if (kinds.includes('taken')) out.taken *= 1 - Math.min(0.9, Number(cfg.taken) || 0);
    if (kinds.includes('crit')) out.critRate *= 1 + (Number(cfg.crit) || 0);
    if (kinds.includes('combo') && cfg.combo && cfg.combo.count > 0 && cfg.combo.rate > 0) out.combo = {
      count: tacticsSafeInt(cfg.combo.count, 0),
      rate: Number(cfg.combo.rate),
      label: 'クリスマスプレゼント'
    };
  });
  return out;
};
const resetTacticsExWaveUses = state => {
  const safe = normalizeTacticsExState(state);
  const uses = {
    ...safe.uses
  };
  let changed = false;
  Object.keys(uses).forEach(key => {
    const rec = uses[key];
    const def = rec && TACTICS_EX_SKILLS[rec.monId];
    if (def && def.usesPerWave && tacticsSafeInt(rec.count, 0) > 0) {
      uses[key] = {
        ...rec,
        count: 0
      };
      changed = true;
    }
  });
  return changed ? {
    ...safe,
    uses
  } : state;
};
const setTacticsExSpringKind = (state, casterSlot, wasDown) => {
  const safe = normalizeTacticsExState(state),
    mine = safe.effects[casterSlot];
  if (!mine || !mine.lifeSpringCfg) return safe;
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [casterSlot]: {
        ...mine,
        springDown: wasDown === true,
        konjoLeft: wasDown === true ? tacticsSafeInt(mine.lifeSpringCfg.konjo, 0) : 0
      }
    }
  };
};
const tacticsExSpringEntries = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).map(Number).filter(from => {
    const caster = Array.isArray(units) ? units[from] : null;
    return caster && effects[from] && effects[from].lifeSpringCfg && tacticsExActiveEffect(state, from, caster.id, now) === 'lifeSpring';
  }).map(from => ({
    from,
    mine: effects[from]
  }));
};
const tacticsExSpringDmgMult = (state, units, slot, now) => tacticsExSpringEntries(state, units, now).filter(e => e.mine.target === slot && !e.mine.springDown).reduce((mult, e) => mult * (1 + Math.max(0, Number(e.mine.lifeSpringCfg.dmgUp) || 0)), 1);
const tacticsExKonjoLeftOf = (state, units, slot, now) => tacticsExSpringEntries(state, units, now).filter(e => e.mine.target === slot).reduce((sum, e) => sum + Math.max(0, tacticsSafeInt(e.mine.konjoLeft, 0)), 0);
const spendTacticsExKonjo = (state, units, slot, now) => {
  const hit = tacticsExSpringEntries(state, units, now).find(e => e.mine.target === slot && tacticsSafeInt(e.mine.konjoLeft, 0) > 0);
  if (!hit) return state;
  const safe = normalizeTacticsExState(state);
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [hit.from]: {
        ...hit.mine,
        konjoLeft: tacticsSafeInt(hit.mine.konjoLeft, 0) - 1
      }
    }
  };
};
const TACTICS_EX_AQUA_SPECIES = Object.freeze(['Undine', 'Yaobikuni', 'Snegurochka']);
const tacticsExAquaOf = (state, units, now) => {
  const out = {
    active: false,
    slot: null,
    route: null,
    stacks: 0,
    needed: 0,
    enemyDmgMult: 1,
    enemyTakenBonus: 0,
    finale: false,
    turnsLeft: 0
  };
  const hit = tacticsExSpringEntries(state, units, now).find(e => e.mine.aquaCfg && e.mine.aqua);
  if (!hit) return out;
  const cfg = hit.mine.aquaCfg,
    a = hit.mine.aqua;
  const stacks = Math.max(0, tacticsSafeInt(a.stacks, 0));
  const fin = a.finale && Number.isFinite(Number(a.finale.wave)) && Number.isFinite(Number(a.finale.turn)) ? a.finale : null;
  const finaleOn = !!fin && tacticsSafeInt(fin.wave, -1) === tacticsSafeInt(now && now.wave, -2) && tacticsSafeInt(now && now.turn, 0) - tacticsSafeInt(fin.turn, 0) >= 0 && tacticsSafeInt(now && now.turn, 0) - tacticsSafeInt(fin.turn, 0) < tacticsSafeInt(cfg.finaleTurns, 1);
  return {
    active: true,
    slot: hit.from,
    route: a.route === 'prison' || a.route === 'freeze' ? a.route : null,
    stacks,
    needed: tacticsSafeInt(cfg.needed, 3),
    enemyDmgMult: a.route === 'prison' ? 1 - Math.min(0.9, stacks * (Number(cfg.dmgPerStack) || 0)) : 1,
    enemyTakenBonus: (a.route === 'freeze' ? stacks * (Number(cfg.takenPerStack) || 0) : 0) + (finaleOn ? Number(cfg.finaleTaken) || 0 : 0),
    finale: finaleOn,
    turnsLeft: tacticsExTurnsLeft(state, hit.from, units[hit.from].id, now)
  };
};
const addTacticsExAquaStack = (state, units, now, slot, kind) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  const none = {
    state,
    event: null
  };
  if (!unit || !TACTICS_EX_AQUA_SPECIES.includes(unit.id) || kind !== 'normal' && kind !== 'unique') return none;
  const hit = tacticsExSpringEntries(state, units, now).find(e => e.mine.aquaCfg && e.mine.aqua);
  if (!hit) return none;
  const route = kind === 'normal' ? 'prison' : 'freeze';
  const cur = hit.mine.aqua.route === 'prison' || hit.mine.aqua.route === 'freeze' ? hit.mine.aqua.route : null;
  if (cur && cur !== route) return none;
  const stacks = Math.max(0, tacticsSafeInt(hit.mine.aqua.stacks, 0)) + 1;
  const done = stacks >= tacticsSafeInt(hit.mine.aquaCfg.needed, 3);
  const aqua = {
    route,
    stacks: done ? 0 : stacks,
    finale: done ? {
      wave: tacticsSafeInt(now && now.wave, 0),
      turn: tacticsSafeInt(now && now.turn, 0)
    } : hit.mine.aqua.finale
  };
  const safe = normalizeTacticsExState(state);
  return {
    state: {
      ...safe,
      effects: {
        ...safe.effects,
        [hit.from]: {
          ...hit.mine,
          aqua
        }
      }
    },
    event: done ? 'finale' : 'stack',
    route,
    stacks: aqua.stacks
  };
};
const tacticsExTargetOptions = (def, units) => def && def.target === 'ally' ? (Array.isArray(units) ? units : []).map((unit, slot) => ({
  unit: normalizeTacticsUnit(unit),
  slot
})).filter(e => e.unit).map(e => ({
  slot: e.slot,
  hp: e.unit.hp,
  maxHp: e.unit.maxHp,
  downed: e.unit.downed === true
})) : null;
const checkTacticsExTarget = (def, units, target) => {
  if (!def || def.target !== 'ally') return null;
  if (!Number.isInteger(target)) return 'どの味方に使うか選ぶ';
  return Array.isArray(units) && units[target] ? null : 'そこには味方がいない';
};
const tacticsExPandoraBoxOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'pandoraBox') return null;
  const cfg = normalizeTacticsExState(state).effects[slot].pandoraBoxCfg;
  return cfg && typeof cfg === 'object' ? cfg : null;
};
const tacticsExPandoraDevil = (state, units, slot, now, halved = false) => {
  const cfg = halved ? null : tacticsExPandoraBoxOf(state, units, slot, now);
  if (!cfg) return null;
  const c = cfg.devilCombo;
  return {
    dmg: Math.max(1, Number(cfg.devilDmg) || 1),
    combo: c && c.count > 0 && c.rate > 0 ? {
      count: tacticsSafeInt(c.count, 0),
      rate: Number(c.rate),
      label: '悪魔の力'
    } : null
  };
};
const tacticsExPandoraTurnEnd = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  const slot = Object.keys(effects).map(Number).find(s => {
    const unit = Array.isArray(units) ? units[s] : null;
    return unit && tacticsExActiveEffect(state, s, unit.id, now) === 'pandoraBox';
  });
  if (slot == null) return null;
  const mine = effects[slot],
    unit = normalizeTacticsUnit(units[slot]);
  if (!unit || !mine.pandoraBoxCfg) return null;
  const last = tacticsSafeInt(mine.turn, 0) + tacticsSafeInt(mine.turns, 0) - 1;
  return {
    slot,
    cfg: mine.pandoraBoxCfg,
    phase: unit.downed ? 'died' : tacticsSafeInt(now && now.turn, 0) >= last ? 'hope' : 'cost'
  };
};
const spendTacticsExPandoraBox = state => {
  const safe = normalizeTacticsExState(state);
  const keys = Object.keys(safe.effects).filter(k => safe.effects[k] && safe.effects[k].effect === 'pandoraBox');
  if (!keys.length) return state;
  const effects = {
    ...safe.effects
  };
  keys.forEach(k => {
    effects[k] = {
      ...effects[k],
      effect: 'pandoraBoxSpent'
    };
  });
  return {
    ...safe,
    effects
  };
};
const tacticsExTimeStopSlot = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  const hit = Object.keys(effects).map(Number).find(slot => {
    const unit = Array.isArray(units) ? units[slot] : null;
    return unit && tacticsExActiveEffect(state, slot, unit.id, now) === 'timeStop';
  });
  return hit == null ? null : hit;
};
const tacticsExCopyableBuffs = (state, units, now, exceptSlot) => {
  const out = {
    dmg: 1,
    taken: 1,
    critRate: 1,
    critAdd: 0,
    critDmg: 1,
    atk: 0,
    def: 0,
    regenHp: 0,
    regenGuts: 0
  };
  const effects = normalizeTacticsExState(state).effects;
  Object.keys(effects).map(Number).forEach(slot => {
    if (slot === exceptSlot || !Array.isArray(units) || !units[slot]) return;
    const kind = tacticsExActiveEffect(state, slot, units[slot].id, now);
    if (!kind) return;
    const mb = tacticsExMultiBuffOf(state, units, slot, now);
    if (mb) {
      out.dmg = Math.max(out.dmg, mb.dmg);
      out.taken = Math.min(out.taken, mb.taken);
      out.critRate = Math.max(out.critRate, mb.critRate);
      out.critAdd = Math.max(out.critAdd, mb.critAdd);
      out.critDmg = Math.max(out.critDmg, mb.critDmg);
    }
    if (kind === 'statBoost' || kind === 'multiBuff') {
      const e = effects[slot];
      const rateOf = key => {
        const own = Number(e.rates && e.rates[key]);
        return Math.max(0, Number.isFinite(own) ? own : Number(e.statRate) || 0);
      };
      out.atk = Math.max(out.atk, rateOf('atk'));
      out.def = Math.max(out.def, rateOf('def'));
    }
    out.regenHp = Math.max(out.regenHp, tacticsExRegenRateAt(state, units, slot, now, 'hp'));
    out.regenGuts = Math.max(out.regenGuts, tacticsExRegenRateAt(state, units, slot, now, 'guts'));
  });
  return out;
};
const spendTacticsExTimeStop = state => {
  const safe = normalizeTacticsExState(state);
  const keys = Object.keys(safe.effects).filter(k => safe.effects[k] && safe.effects[k].effect === 'timeStop');
  if (!keys.length) return state;
  const effects = {
    ...safe.effects
  };
  keys.forEach(k => {
    effects[k] = {
      ...effects[k],
      effect: 'timeStopSpent'
    };
  });
  return {
    ...safe,
    effects
  };
};
const recordTacticsExDodge = (state, units, slot, now) => {
  const safe = normalizeTacticsExState(state);
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(safe, slot, unit.id, now) !== 'dodgeCombo') return safe;
  const mine = safe.effects[slot];
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [slot]: {
        ...mine,
        dodges: tacticsSafeInt(mine.dodges, 0) + 1
      }
    }
  };
};
const tacticsExAvoidLeftOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'avoidCharge') return 0;
  return Math.max(0, tacticsSafeInt(normalizeTacticsExState(state).effects[slot].avoidLeft, 0));
};
const spendTacticsExAvoid = (state, units, slot, now) => {
  const safe = normalizeTacticsExState(state);
  if (tacticsExAvoidLeftOf(safe, units, slot, now) <= 0) return safe;
  const mine = safe.effects[slot];
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [slot]: {
        ...mine,
        avoidLeft: Math.max(0, tacticsSafeInt(mine.avoidLeft, 0) - 1)
      }
    }
  };
};
const tacticsExCritFixedAt = (state, units, slot, now) => tacticsExAvoidLeftOf(state, units, slot, now) > 0;
const tacticsExPartyStatRate = (state, now, slot = null) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((sum, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'partyBoost' && e.effect !== 'trickConfuse' && e.effect !== 'millefeuille' || !isTacticsExEffectActive(state, key, e.monId, now)) return sum;
    if (e.effect === 'millefeuille' && slot != null && !(e.shields && tacticsSafeInt(e.shields[String(slot)], 0) > 0)) return sum;
    const rate = Number(e.effect === 'partyBoost' ? e.partyBoostCfg && e.partyBoostCfg.statRate : e.partyStatRate);
    return Number.isFinite(rate) && rate > 0 ? sum + rate : sum;
  }, 0);
};
const tacticsExShieldAt = (state, slot, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((sum, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'millefeuille' || !e.shields || !isTacticsExEffectActive(state, key, e.monId, now)) return sum;
    return sum + Math.max(0, tacticsSafeInt(e.shields[String(slot)], 0));
  }, 0);
};
const spendTacticsExShield = (state, slot, damage, now) => {
  const safe = normalizeTacticsExState(state);
  let rest = Math.max(0, tacticsSafeInt(damage, 0)),
    absorbed = 0;
  const effects = {
    ...safe.effects
  };
  for (const key of Object.keys(effects).sort()) {
    const e = effects[key];
    if (rest <= 0) break;
    if (!e || e.effect !== 'millefeuille' || !e.shields || !isTacticsExEffectActive(safe, key, e.monId, now)) continue;
    const have = Math.max(0, tacticsSafeInt(e.shields[String(slot)], 0));
    if (have <= 0) continue;
    const use = Math.min(have, rest);
    effects[key] = {
      ...e,
      shields: {
        ...e.shields,
        [String(slot)]: have - use
      }
    };
    rest -= use;
    absorbed += use;
  }
  return {
    state: absorbed > 0 ? {
      ...safe,
      effects
    } : safe,
    absorbed,
    rest
  };
};
const tacticsExKusabiDoubleAt = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  return !!unit && tacticsExActiveEffect(state, slot, unit.id, now) === 'kusabiDouble';
};
const tacticsExCounterOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'counter') return null;
  const mine = normalizeTacticsExState(state).effects[slot],
    cfg = mine.counterCfg;
  if (!cfg) return null;
  const mult = Number(cfg.mult);
  return {
    slot,
    counter: Math.min(tacticsExCounterMax(cfg), Math.max(0, tacticsSafeInt(mine.counter, 0))),
    mult: Number.isFinite(mult) && mult > 0 ? mult : 0
  };
};
const addTacticsExCounter = (state, units, now, slot, n) => {
  const safe = normalizeTacticsExState(state);
  const c = tacticsExCounterOf(safe, units, slot, now);
  const add = Math.max(0, tacticsSafeInt(n, 0));
  if (!c || add <= 0) return safe;
  return {
    ...safe,
    effects: {
      ...safe.effects,
      [slot]: {
        ...safe.effects[slot],
        counter: Math.min(tacticsExCounterMax(safe.effects[slot].counterCfg), c.counter + add)
      }
    }
  };
};
const tacticsExCounterMult = (state, units, slot, now) => {
  const c = tacticsExCounterOf(state, units, slot, now);
  return c && c.counter > 0 && c.mult > 0 ? c.mult * c.counter : 1;
};
const tacticsExCookieBoxOf = (state, units, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((acc, key) => {
    const slot = Number(key),
      unit = Array.isArray(units) ? units[slot] : null,
      e = effects[key];
    if (!unit || !e || !e.stackSpendCfg || tacticsExActiveEffect(state, slot, unit.id, now) !== 'cookieBox') return acc;
    const spent = tacticsSafeInt(e.spent, 0),
      cfg = e.stackSpendCfg;
    return {
      dmgMult: acc.dmgMult * (1 + (Number(cfg.dmg) || 0) * spent),
      takenMult: acc.takenMult * (1 - Math.min(0.9, (Number(cfg.taken) || 0) * spent))
    };
  }, {
    dmgMult: 1,
    takenMult: 1
  });
};
const tacticsExNightmareOf = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  if (!unit || tacticsExActiveEffect(state, slot, unit.id, now) !== 'nightmareKey') return null;
  const e = normalizeTacticsExState(state).effects[slot],
    cfg = e.stackSpendCfg;
  if (!cfg) return null;
  const spent = tacticsSafeInt(e.spent, 0);
  return {
    spent,
    dmgMult: 1 + (Number(cfg.dmg) || 0) * spent,
    critAdd: (Number(cfg.crit) || 0) * spent,
    enemyTaken: (Number(cfg.enemyTaken) || 0) * spent,
    combo: spent >= cfg.full && cfg.fullCombo ? {
      count: cfg.fullCombo.count,
      rate: cfg.fullCombo.rate,
      label: '悪夢全開'
    } : null,
    turnsLeft: Math.max(0, tacticsSafeInt(e.turn, 0) + tacticsSafeInt(e.turns, 0) - tacticsSafeInt(now && now.turn, 0))
  };
};
const tacticsExNightmareEnemyOf = (state, units, now) => (Array.isArray(units) ? units : []).reduce((acc, unit, slot) => {
  const k = unit ? tacticsExNightmareOf(state, units, slot, now) : null;
  return k && k.enemyTaken > acc.enemyTaken ? {
    enemyTaken: k.enemyTaken,
    turnsLeft: k.turnsLeft
  } : acc;
}, {
  enemyTaken: 0,
  turnsLeft: 0
});
const tacticsExStackSpendNote = (def, spent) => {
  const cfg = def && def.stackSpend;
  if (!cfg) return '';
  const pct = v => Math.round(v * 100);
  const full = spent >= cfg.full;
  if (def.effect === 'cookieBox') {
    const turns = full && cfg.fullTurns > 0 ? cfg.fullTurns : def.turns;
    return `クッキー${spent}個を配った・全員ライフ+${pct(cfg.heal * spent)}% ガッツ+${pct(cfg.guts * spent)}%・${turns}ターン与ダメ+${pct(cfg.dmg * spent)}% 被ダメ−${pct(cfg.taken * spent)}%`;
  }
  return `黒音符${spent}個で全開・${def.turns}ターン与ダメ+${pct(cfg.dmg * spent)}% 会心率+${pct(cfg.crit * spent)}% 敵の被ダメ+${pct(cfg.enemyTaken * spent)}%` + (full && cfg.fullCombo ? `・連撃${pct(cfg.fullCombo.rate)}%×${cfg.fullCombo.count}` : '');
};
const tacticsExPsychoLockOf = (state, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((acc, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'psychoLock' || !isTacticsExEffectActive(state, key, e.monId, now)) return acc;
    const down = Number(e.psychoLockCfg && e.psychoLockCfg.enemyDmgDown),
      up = Number(e.psychoLockCfg && e.psychoLockCfg.enemyTakenUp);
    const left = e.duration === 'turns' && now ? Math.max(0, tacticsSafeInt(e.turn, 0) + tacticsSafeInt(e.turns, 0) - tacticsSafeInt(now.turn, 0)) : 0;
    return {
      active: true,
      enemyDmgMult: Math.min(acc.enemyDmgMult, 1 - (Number.isFinite(down) && down > 0 ? Math.min(0.9, down) : 0)),
      enemyTakenBonus: Math.max(acc.enemyTakenBonus, Number.isFinite(up) && up > 0 ? up : 0),
      turnsLeft: Math.max(acc.turnsLeft || 0, left)
    };
  }, {
    active: false,
    enemyDmgMult: 1,
    enemyTakenBonus: 0,
    turnsLeft: 0
  });
};
const tacticsExDamageBackRates = (state, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((acc, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'damageBack' || !isTacticsExEffectActive(state, key, e.monId, now)) return acc;
    const hp = Number(e.damageBackCfg && e.damageBackCfg.hpRate),
      guts = Number(e.damageBackCfg && e.damageBackCfg.gutsRate);
    return {
      hp: acc.hp + (Number.isFinite(hp) && hp > 0 ? hp : 0),
      guts: acc.guts + (Number.isFinite(guts) && guts > 0 ? guts : 0)
    };
  }, {
    hp: 0,
    guts: 0
  });
};
const tacticsExPartyBoostRegenRate = (state, now, kind = 'hp') => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((sum, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'partyBoost' || !isTacticsExEffectActive(state, key, e.monId, now)) return sum;
    const rate = Number(e.partyBoostCfg && (kind === 'guts' ? e.partyBoostCfg.gutsRegen : e.partyBoostCfg.hpRegen));
    return Number.isFinite(rate) && rate > 0 ? sum + rate : sum;
  }, 0);
};
const tacticsExConfusesOnHit = (state, units, slot, now) => {
  const unit = Array.isArray(units) ? units[slot] : null;
  return !!unit && tacticsExActiveEffect(state, slot, unit.id, now) === 'trickConfuse';
};
const ENEMY_CONFUSE_TURNS = 3;
const ENEMY_CONFUSE_CHANCE = 0.5;
const confusedEnemyIntent = intent => ({
  type: 'CONFUSED',
  label: '意味不明',
  icon: '❓',
  value: 0,
  notice: '乱心',
  confusedFrom: intent && typeof intent.label === 'string' ? intent.label : null
});
const rollEnemyConfusion = (intent, turns, rnd = Math.random) => {
  const left = Math.max(0, tacticsSafeInt(turns, 0));
  if (!intent || left <= 0) return {
    intent,
    turns: left
  };
  return {
    intent: rnd() < ENEMY_CONFUSE_CHANCE ? confusedEnemyIntent(intent) : intent,
    turns: left - 1
  };
};
const applyTacticsExStats = (unit, state, slot, now) => {
  const own = applyTacticsExOwnStats(unit, state, slot, now);
  const party = unit && typeof unit === 'object' ? tacticsExPartyStatRate(state, now, slot) : 0;
  return party > 0 ? {
    ...own,
    atk: Math.floor(Math.max(0, tacticsSafeInt(own.atk, 0)) * (1 + party)),
    def: Math.floor(Math.max(0, tacticsSafeInt(own.def, 0)) * (1 + party))
  } : own;
};
const applyTacticsExOwnStats = (unit, state, slot, now) => {
  if (!unit || typeof unit !== 'object') return unit;
  const kind = tacticsExActiveEffect(state, slot, unit.id, now);
  if (kind === 'florielRondo') {
    const flowers = normalizeTacticsExState(state).effects[slot].snapshot?.flowers || 0;
    return {
      ...unit,
      atk: Math.floor(unit.atk * (10 + flowers) / 10)
    };
  }
  if (kind === 'allIn') {
    const snap = normalizeTacticsExState(state).effects[slot].snapshot;
    const usedDef = Math.max(0, tacticsSafeInt(snap && snap.def, tacticsSafeInt(unit.def, 0)));
    return {
      ...unit,
      atk: Math.max(0, tacticsSafeInt(unit.atk, 0)) + Math.floor(usedDef * TACTICS_EX_ALL_IN_ATK_RATE),
      def: 0
    };
  }
  if (kind === 'statBoost' || kind === 'multiBuff') {
    const effect = normalizeTacticsExState(state).effects[slot];
    const rateOf = key => {
      const own = Number(effect.rates && effect.rates[key]);
      return Math.max(0, Number.isFinite(own) ? own : Number(effect.statRate) || 0);
    };
    return {
      ...unit,
      atk: Math.floor(Math.max(0, tacticsSafeInt(unit.atk, 0)) * (1 + rateOf('atk'))),
      def: Math.floor(Math.max(0, tacticsSafeInt(unit.def, 0)) * (1 + rateOf('def')))
    };
  }
  if (kind === 'timeStop') {
    const cp = normalizeTacticsExState(state).effects[slot].snapshot,
      c = cp && cp.copied;
    if (!c) return unit;
    return {
      ...unit,
      atk: Math.floor(Math.max(0, tacticsSafeInt(unit.atk, 0)) * (1 + (Number(c.atk) || 0))),
      def: Math.floor(Math.max(0, tacticsSafeInt(unit.def, 0)) * (1 + (Number(c.def) || 0)))
    };
  }
  if (kind === 'weaponChange') {
    const style = normalizeTacticsExState(state).effects[slot].style;
    const atk = Math.max(0, tacticsSafeInt(unit.atk, 0));
    const def = Math.max(0, tacticsSafeInt(unit.def, 0));
    if (style === 'shield') return {
      ...unit,
      def: def + atk
    };
    if (style === 'dual') return {
      ...unit,
      def: Math.floor(def / 2)
    };
  }
  return unit;
};
const setTacticsExMaxRate = (units, slot, rate, gutsRate = rate) => (Array.isArray(units) ? units : []).map((unit, i) => unit && i === slot ? {
  ...unit,
  exMaxRate: Math.max(0, Number(rate) || 0),
  exMaxGutsRate: Math.max(0, Number(gutsRate) || 0)
} : unit);
const setTacticsExMaxHpRate = (units, slot, rate) => (Array.isArray(units) ? units : []).map((unit, i) => unit && i === slot ? {
  ...unit,
  exMaxGutsRate: tacticsExMaxRateOf(unit, 'guts', false),
  exMaxRate: Math.max(tacticsExMaxRateOf(unit, 'hp', false), Math.max(0, Number(rate) || 0))
} : unit);
const expireTacticsExMaxRates = (units, state, now) => {
  let changed = false;
  const springEffects = normalizeTacticsExState(state).effects;
  const springTargets = new Set(Object.keys(springEffects).map(Number).filter(from => {
    const caster = Array.isArray(units) ? units[from] : null;
    return caster && tacticsExActiveEffect(state, from, caster.id, now) === 'lifeSpring' && Number.isInteger(springEffects[from].target);
  }).map(from => springEffects[from].target));
  const next = (Array.isArray(units) ? units : []).map((unit, slot) => {
    if (!unit || !(tacticsExMaxRateOf(unit, 'hp', false) > 0 || tacticsExMaxRateOf(unit, 'guts', false) > 0)) return unit;
    if (tacticsExActiveEffect(state, slot, unit.id, now) === 'statBoost') return unit;
    if (springTargets.has(slot)) return unit;
    changed = true;
    return {
      ...unit,
      exMaxRate: 0,
      exMaxGutsRate: 0
    };
  });
  return {
    units: next,
    changed
  };
};
const tacticsExShieldMaxRateAt = (state, slot, now) => {
  const effects = normalizeTacticsExState(state).effects;
  return Object.keys(effects).reduce((sum, key) => {
    const e = effects[key];
    if (!e || e.effect !== 'millefeuille' || !e.shields || !(tacticsSafeInt(e.shields[String(slot)], 0) > 0) || !isTacticsExEffectActive(state, key, e.monId, now)) return sum;
    const rate = Number(e.partyStatRate);
    return Number.isFinite(rate) && rate > 0 ? sum + rate : sum;
  }, 0);
};
const syncTacticsExShieldMaxRates = (units, state, now) => {
  let changed = false;
  const next = (Array.isArray(units) ? units : []).map((unit, slot) => {
    if (!unit) return unit;
    const want = unit.downed ? 0 : tacticsExShieldMaxRateAt(state, slot, now);
    const have = Number(unit.exShieldRate) > 0 ? Number(unit.exShieldRate) : 0;
    if (Math.abs(want - have) < 1e-9) return unit;
    changed = true;
    return {
      ...unit,
      exShieldRate: want
    };
  });
  return {
    units: next,
    changed
  };
};
const tacticsExTurnsLeft = (state, slot, monId, now) => {
  const effect = normalizeTacticsExState(state).effects[slot];
  if (!effect || effect.duration !== 'turns' || !isTacticsExEffectActive(state, slot, monId, now)) return 0;
  return tacticsSafeInt(effect.turn, 0) + tacticsSafeInt(effect.turns, 0) - tacticsSafeInt(now.turn, 0);
};
const tacticsExRemainOf = (def, state, slot, monId, now) => {
  if (!def || !isTacticsExEffectActive(state, slot, monId, now)) return null;
  if (def.duration === 'turns') {
    const left = tacticsExTurnsLeft(state, slot, monId, now);
    return {
      kind: 'turns',
      turns: left,
      text: `あと${left}ターン（このターンを含む）`,
      short: `あと${left}ターン`
    };
  }
  if (def.duration === 'wave') return {
    kind: 'wave',
    turns: null,
    text: 'このWAVEが終わるまで',
    short: 'WAVE中'
  };
  if (def.duration === 'style') return {
    kind: 'style',
    turns: null,
    text: '切り替えるまでずっと',
    short: ''
  };
  return {
    kind: 'turn',
    turns: 0,
    text: 'このターンだけ',
    short: 'このターン'
  };
};
const tacticsExActiveStyle = (state, slot, monId, now) => {
  if (!tacticsExActiveEffect(state, slot, monId, now)) return null;
  const style = normalizeTacticsExState(state).effects[slot].style;
  return typeof style === 'string' ? style : null;
};
const tacticsExCoverSlot = (state, units, now) => {
  const safe = normalizeTacticsExState(state);
  const alive = tacticsAliveSlots(units);
  for (const key of Object.keys(safe.effects)) {
    const slot = Number(key);
    const unit = Array.isArray(units) ? units[slot] : null;
    if (!unit || !alive.includes(slot)) continue;
    if (tacticsExActiveEffect(safe, slot, unit.id, now) === 'coverAll') return slot;
  }
  return null;
};
const redirectTacticsSingleTarget = (targets, intent, slot, units) => {
  const list = Array.isArray(targets) ? targets : [];
  if (!Number.isInteger(slot) || !intent || intent.targetsAll || list.length !== 1) return list;
  return tacticsAliveSlots(units).includes(slot) ? [slot] : list;
};
const coverTacticsTargets = (targets, coverSlot) => Number.isInteger(coverSlot) && Array.isArray(targets) && targets.length ? targets.map(() => coverSlot) : Array.isArray(targets) ? targets : [];
