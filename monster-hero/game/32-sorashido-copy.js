const SORASHIDO_CARD_ID = 'sorashido';
const SORASHIDO_COPY_SLOT = 4;
const SORASHIDO_COPY_HAND_DRAW = 3;
const aiCopySafeNum = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const aiCopyRules = level => {
  const tiers = typeof SORASHIDO_TIERS !== 'undefined' && Array.isArray(SORASHIDO_TIERS) ? SORASHIDO_TIERS : [];
  const lv = Math.max(0, Math.min(tiers.length - 1, Math.floor(aiCopySafeNum(level)) || 0));
  const t = tiers[lv] || {
    rates: {
      hp: 0.5,
      atk: 0.6,
      def: 0.5,
      guts: 0.6
    },
    turns: 2,
    pick: 0.5,
    maxCards: 1,
    hateStart: 0.5,
    hateGain: 1
  };
  return {
    ...t,
    maxCards: Math.max(1, Math.floor(aiCopySafeNum(t.maxCards, 1))),
    gutsFor2: aiCopySafeNum(t.gutsFor2, Infinity)
  };
};
const aiCopyTurns = level => aiCopyRules(level).turns;
const aiCopyStats = (src, level, {
  mode = 'tactics',
  effMul = 1,
  permaAtkPct = 0
} = {}) => {
  const m = Math.max(0, aiCopySafeNum(effMul, 1));
  const r = aiCopyRules(level).rates;
  const of = (key, rate, min = 0) => Math.max(min, Math.floor(Math.max(0, aiCopySafeNum(src && src[key])) * rate * m));
  const maxGuts = of('maxGuts', r.guts);
  const out = {
    atk: of('atk', r.atk),
    def: of('def', r.def),
    maxGuts,
    guts: maxGuts,
    permaAtkPct: Math.max(0, aiCopySafeNum(permaAtkPct))
  };
  if (mode === 'tactics') {
    const maxHp = of('maxHp', r.hp, 1);
    out.maxHp = maxHp;
    out.hp = maxHp;
  }
  return out;
};
const aiCopyStartHate = (srcHate, level) => Math.max(0, Math.min(100, Math.floor(aiCopySafeNum(srcHate) * aiCopyRules(level).hateStart)));
const aiCopyHateGainMult = level => aiCopyRules(level).hateGain;
const aiCopySummonPlan = (aiCopy, {
  srcSlot,
  srcMonsterId,
  level
}) => {
  const turnsLeft = aiCopyTurns(level);
  if (!aiCopy) return {
    kind: 'new',
    turnsLeft,
    removeCopy: false,
    rebuildDeck: true
  };
  if (aiCopy.srcSlot === srcSlot && aiCopy.srcMonsterId === srcMonsterId) return {
    kind: 'refresh',
    turnsLeft,
    removeCopy: false,
    rebuildDeck: false
  };
  return {
    kind: 'switch',
    turnsLeft,
    removeCopy: true,
    rebuildDeck: true
  };
};
const aiCopyTurnEnd = aiCopy => {
  if (!aiCopy) return {
    turnsLeft: 0,
    expired: false
  };
  const turnsLeft = Math.max(0, Math.floor(aiCopySafeNum(aiCopy.turnsLeft)) - 1);
  return {
    turnsLeft,
    expired: turnsLeft <= 0
  };
};
const aiCopyUniqueIsOwn = (card, {
  srcSlot = null,
  srcMonsterId = null
} = {}) => {
  if (Number.isInteger(card.ownerSlotIdx) && Number.isInteger(srcSlot)) return card.ownerSlotIdx === srcSlot;
  return card.monId != null && card.monId === srcMonsterId;
};
const aiCopyCanPick = (card, src = null) => !!card && card.type !== 'range_atk' && card.id !== SORASHIDO_CARD_ID && (card.type !== 'unique' || !src || aiCopyUniqueIsOwn(card, src));
const aiCopyBuildDeck = (zones, src) => {
  const all = ['deck', 'hand', 'discard'].flatMap(k => zones && Array.isArray(zones[k]) ? zones[k] : []);
  return {
    deck: all.filter(c => aiCopyCanPick(c, src || {})),
    discard: []
  };
};
const aiCopyDraw = (state, count, rng) => {
  let deck = state && Array.isArray(state.deck) ? state.deck.slice() : [];
  let discard = state && Array.isArray(state.discard) ? state.discard.slice() : [];
  const n = Math.max(0, Math.floor(aiCopySafeNum(count, SORASHIDO_COPY_HAND_DRAW)));
  const hand = [];
  for (let i = 0; i < n; i++) {
    if (deck.length === 0) {
      if (discard.length === 0) break;
      deck = discard;
      discard = [];
    }
    const at = Math.min(deck.length - 1, Math.floor(Math.max(0, Math.min(0.999999, aiCopySafeNum(rng && rng()))) * deck.length));
    hand.push(deck.splice(at, 1)[0]);
  }
  return {
    hand,
    deck,
    discard
  };
};
const aiCopyDiscardHand = (state, hand) => ({
  deck: state && Array.isArray(state.deck) ? state.deck.slice() : [],
  discard: [...(state && Array.isArray(state.discard) ? state.discard : []), ...(Array.isArray(hand) ? hand : [])]
});
const aiCopyPickOne = (cards, score, rng, pick) => {
  if (cards.length === 0) return null;
  const ranked = cards.map((c, i) => ({
    c,
    i,
    s: aiCopySafeNum(typeof score === 'function' ? score(c) : 0)
  })).sort((a, b) => b.s - a.s || a.i - b.i);
  if (ranked.length === 1 || aiCopySafeNum(rng && rng()) < pick) return ranked[0].c;
  const others = ranked.slice(1);
  return others[Math.min(others.length - 1, Math.floor(Math.max(0, aiCopySafeNum(rng && rng())) * others.length))].c;
};
const aiCopyPickCards = (hand, {
  score,
  costOf,
  guts,
  maxGuts,
  rng,
  level
}) => {
  const rules = aiCopyRules(level);
  const cost = c => Math.max(0, aiCopySafeNum(typeof costOf === 'function' ? costOf(c) : c && (c.guts ?? c.cost), 0));
  let left = Math.max(0, aiCopySafeNum(guts));
  const pool = (Array.isArray(hand) ? hand : []).filter(aiCopyCanPick);
  const first = aiCopyPickOne(pool.filter(c => cost(c) <= left), score, rng, rules.pick);
  if (!first) return [];
  const out = [first];
  left -= cost(first);
  if (rules.maxCards >= 2 && aiCopySafeNum(maxGuts) >= rules.gutsFor2) {
    const second = aiCopyPickOne(pool.filter(c => c !== first && cost(c) <= left), score, rng, rules.pick);
    if (second) out.push(second);
  }
  return out;
};
const sorashidoCopyDesc = level => {
  const t = aiCopyRules(level),
    p = v => Math.round(v * 100);
  return `使ったモンスターのAIコピーが、次のターンから5人目の味方として ${t.turns}ターン戦う（ちから${p(t.rates.atk)}%・丈夫さ${p(t.rates.def)}%・ガッツ${p(t.rates.guts)}%。タクティクスはライフ${p(t.rates.hp)}%も）。いちばん良いカードを選ぶ見込み ${p(t.pick)}%・コピーは自分の山札(距離撃とほかのモンスターの固有技を抜いたもの)から引く${t.maxCards >= 2 ? `・ガッツの上限${t.gutsFor2}以上なら1ターンに2枚まで` : ''}`;
};
const isAiCopyOut = (aiCopy, turn) => !!aiCopy && aiCopySafeNum(turn) >= aiCopySafeNum(aiCopy.spawnTurn);
const summonAiCopy = (state, {
  srcSlot,
  srcMonsterId,
  name = '',
  level = 0,
  src = null,
  turn = 0,
  mode = 'tactics',
  effMul = 1,
  permaAtkPct = 0,
  extra = null
} = {}) => {
  const now = state && state.aiCopy || null;
  const zones = state && state.zones || {
    deck: [],
    hand: [],
    discard: []
  };
  const plan = aiCopySummonPlan(now, {
    srcSlot,
    srcMonsterId,
    level
  });
  if (plan.kind === 'refresh') {
    return {
      aiCopy: {
        ...now,
        level,
        turnsLeft: plan.turnsLeft,
        ...(extra || {})
      },
      zones,
      plan
    };
  }
  const pile = aiCopyBuildDeck(zones, {
    srcSlot,
    srcMonsterId
  });
  const stats = aiCopyStats(src, level, {
    mode,
    effMul,
    permaAtkPct
  });
  const aiCopy = {
    srcSlot,
    srcMonsterId,
    name: String(name || ''),
    level,
    spawnTurn: aiCopySafeNum(turn) + 1,
    turnsLeft: plan.turnsLeft,
    ...stats,
    deck: pile.deck,
    discard: pile.discard,
    hand: [],
    nextCard: null,
    picks: [],
    ...(extra || {})
  };
  return {
    aiCopy,
    zones,
    plan
  };
};
const dismissAiCopy = state => ({
  aiCopy: null,
  zones: state && state.zones || {
    deck: [],
    hand: [],
    discard: []
  }
});
const tickAiCopy = (state, turn) => {
  const now = state && state.aiCopy || null;
  if (!isAiCopyOut(now, turn)) return state;
  const end = aiCopyTurnEnd(now);
  if (end.expired) return {
    ...dismissAiCopy(state),
    expired: true
  };
  return {
    ...state,
    aiCopy: {
      ...now,
      turnsLeft: end.turnsLeft
    }
  };
};
const planAiCopyTurn = (aiCopy, {
  count = SORASHIDO_COPY_HAND_DRAW,
  score = null,
  costOf = null,
  usable = null,
  rng = Math.random
} = {}) => {
  if (!aiCopy) return aiCopy;
  const cleared = Array.isArray(aiCopy.hand) && aiCopy.hand.length ? endAiCopyTurn(aiCopy) : aiCopy;
  const drawn = aiCopyDraw({
    deck: cleared.deck,
    discard: cleared.discard
  }, count, rng);
  const choosable = drawn.hand.filter(c => typeof usable !== 'function' || usable(c));
  const picks = aiCopyPickCards(choosable, {
    score,
    costOf,
    guts: cleared.guts,
    maxGuts: cleared.maxGuts,
    rng,
    level: cleared.level
  });
  return {
    ...cleared,
    deck: drawn.deck,
    discard: drawn.discard,
    hand: drawn.hand,
    picks,
    nextCard: picks[0] || null
  };
};
const endAiCopyTurn = aiCopy => {
  if (!aiCopy) return aiCopy;
  const pile = aiCopyDiscardHand({
    deck: aiCopy.deck,
    discard: aiCopy.discard
  }, aiCopy.hand);
  return {
    ...aiCopy,
    deck: pile.deck,
    discard: pile.discard,
    hand: [],
    picks: [],
    nextCard: null
  };
};
const aiCopyAutoScore = (card, {
  strategy = 'random',
  isAttack = null,
  isGuard = null,
  dmgOf = null
} = {}) => {
  if (!card) return -Infinity;
  const attack = typeof isAttack === 'function' ? !!isAttack(card) : card.type === 'atk' || card.type === 'unique';
  const guard = typeof isGuard === 'function' ? !!isGuard(card) : card.type === 'guard' || card.type === 'weak_guard';
  const prio = strategy === 'offense' ? card.type === 'unique' ? 0 : attack ? 1 : guard || card.type === 'heal' ? 3 : 2 : strategy === 'defense' ? card.type === 'heal' ? 0 : card.type === 'guard' ? 1 : attack ? 3 : 2 : 0;
  const dmg = attack && typeof dmgOf === 'function' ? Math.max(0, aiCopySafeNum(dmgOf(card))) : 0;
  return -prio * 1e7 + dmg;
};
const CLASSIC_AI_COPY_ALLY_BASE = 'base';
const classicAiCopyShareOf = (mon, isHero) => {
  if (!mon) return {
    atk: 0,
    def: 0,
    maxGuts: 0
  };
  const plus = mon.plusStats && typeof mon.plusStats === 'object' ? mon.plusStats : {};
  const pick = (heroKey, plusKey) => Math.max(0, aiCopySafeNum(isHero ? mon[heroKey] : plus[plusKey]));
  return {
    atk: pick('baseAtk', 'atk'),
    def: pick('baseDef', 'def'),
    maxGuts: pick('baseGuts', 'guts')
  };
};
const classicAiCopyBaseOf = (mon, isHero) => {
  if (!mon) return {
    atk: 0,
    def: 0,
    maxGuts: 0
  };
  if (isHero || CLASSIC_AI_COPY_ALLY_BASE !== 'base') return classicAiCopyShareOf(mon, isHero);
  return {
    atk: Math.max(0, aiCopySafeNum(mon.baseAtk)),
    def: Math.max(0, aiCopySafeNum(mon.baseDef)),
    maxGuts: Math.max(0, aiCopySafeNum(mon.baseGuts))
  };
};
const classicAiCopySrc = ({
  slots = [],
  srcSlot = 0,
  heroId = null,
  party = {}
} = {}) => {
  const list = Array.isArray(slots) ? slots : [];
  const isHeroAt = m => !!(m && heroId != null && m.id === heroId);
  const shares = list.map(m => classicAiCopyShareOf(m, isHeroAt(m)));
  const mine = shares[srcSlot] || {
    atk: 0,
    def: 0,
    maxGuts: 0
  };
  const base = classicAiCopyBaseOf(list[srcSlot], isHeroAt(list[srcSlot]));
  const part = key => {
    const total = shares.reduce((n, s) => n + s[key], 0);
    const grown = Math.max(0, aiCopySafeNum(party && party[key]) - total);
    const extra = total > 0 ? grown * (mine[key] / total) : 0;
    return Math.floor(base[key] + extra);
  };
  return {
    atk: part('atk'),
    def: part('def'),
    maxGuts: part('maxGuts')
  };
};
const classicAiCopyIsAttack = card => !!card && !['guard', 'draw', 'buff', 'debuff', 'heal', 'weak_guard'].includes(card.type);
const classicAiCopyDamage = (partyDmg, copyAtk, partyAtk) => {
  const d = Math.max(0, aiCopySafeNum(partyDmg));
  const p = Math.max(0, aiCopySafeNum(partyAtk));
  if (!(p > 0) || !(d > 0)) return 0;
  return Math.floor(d * Math.max(0, aiCopySafeNum(copyAtk)) / p);
};
const classicAiCopySpendGuts = (aiCopy, cost) => aiCopy ? {
  ...aiCopy,
  guts: Math.max(0, aiCopySafeNum(aiCopy.guts) - Math.max(0, aiCopySafeNum(cost)))
} : aiCopy;
const classicAiCopyRegenGuts = (aiCopy, rate) => {
  if (!aiCopy) return aiCopy;
  const max = Math.max(0, aiCopySafeNum(aiCopy.maxGuts));
  const add = Math.floor(max * Math.max(0, aiCopySafeNum(rate)));
  return {
    ...aiCopy,
    guts: Math.min(max, Math.max(0, aiCopySafeNum(aiCopy.guts)) + add)
  };
};
const tacticsExPct = v => Number.isFinite(Number(v)) && Number(v) !== 0 ? Math.round(Number(v) * 100) : null;
const TACTICS_EX_EFFECT_VIEW = Object.freeze({
  coverAll: {
    icon: '🛡️',
    to: 'others',
    note: () => '敵の攻撃をモノリスが代わりに受ける'
  },
  statBoost: {
    icon: '💪',
    to: 'self',
    pct: d => tacticsExPct(d.rates ? Math.max(...Object.values(d.rates)) : d.statRate),
    note: d => d.rates ? `力・ガッツ+${tacticsExPct(d.rates.atk)}%・丈夫さ・ライフ+${tacticsExPct(d.rates.def)}%・自動回復アップ` : `全ステータス+${tacticsExPct(d.statRate)}%・自動回復+${tacticsExPct(d.regenRate)}%`
  },
  distMatch: {
    icon: '🌸',
    to: 'self',
    note: () => '距離補正×1.7・同じ距離は完全回避'
  },
  dodgeCombo: {
    icon: '🩸',
    to: 'self',
    note: d => `同じ距離は完全回避・回避するたびに連撃+${tacticsExPct(d.dodgeComboRate)}%`
  },
  multiBuff: {
    icon: '✨',
    to: 'self',
    pct: d => tacticsExPct(d.dmgRate),
    note: d => [d.dmgRate ? `与ダメ+${tacticsExPct(d.dmgRate)}%` : '', d.selfTakenRate ? `被ダメ−${tacticsExPct(d.selfTakenRate)}%` : '', d.rates && d.rates.def ? `丈夫さ+${tacticsExPct(d.rates.def)}%` : '', d.critRateRate ? '会心アップ' : '', d.distMult ? `距離補正×${d.distMult}` : '', d.uniqueCrit ? '固有技は必ず会心' : '', d.extraCombos ? `連撃${tacticsExPct(d.extraCombos.rate)}%×${d.extraCombos.count}` : ''].filter(Boolean).join('・')
  },
  stage: {
    icon: '🎤',
    to: 'all',
    note: () => 'カード+1・ボルテージが上がるほど全員の与ダメ・回復アップ'
  },
  present: {
    icon: '🎁',
    to: 'all',
    note: () => '全員のガッツ回復とランダムな贈り物'
  },
  lifeSpring: {
    icon: '⛲',
    to: 'target',
    note: d => `ライフ上限+${tacticsExPct(d.lifeSpring && d.lifeSpring.maxUpRate)}%・根性・与ダメアップ`
  },
  timeStop: {
    icon: '⏱️',
    to: 'self',
    note: () => 'このターン、敵は動かない・味方の強化を写す'
  },
  pandoraBox: {
    icon: '📦',
    to: 'self',
    note: () => '毎ターン固有技・悪魔の連撃と天使の回復'
  },
  thunder: {
    icon: '⚡',
    to: 'self',
    note: d => `雷をためて雷纏・与ダメ+${tacticsExPct(d.thunder && d.thunder.dmg)}%・回避アップ`
  },
  partyBoost: {
    icon: '🌱',
    to: 'all',
    pct: d => tacticsExPct(d.partyBoost && d.partyBoost.statRate),
    note: d => `力・丈夫さ+${tacticsExPct(d.partyBoost && d.partyBoost.statRate)}%・自動回復+${tacticsExPct(d.partyBoost && d.partyBoost.hpRegen)}%`
  },
  damageBack: {
    icon: '🌫️',
    to: 'all',
    pct: d => tacticsExPct(d.damageBack && d.damageBack.hpRate),
    note: d => `受けたダメージの${tacticsExPct(d.damageBack && d.damageBack.hpRate)}%がライフに戻る`
  },
  psychoLock: {
    icon: '🎯',
    to: 'enemy',
    note: () => '敵の距離を固定・敵の与ダメダウン・被ダメアップ(敵の一覧で出す)'
  },
  counter: {
    icon: '🥊',
    to: 'self',
    note: () => '狙われたターンに攻撃するとカウンター(与ダメ×2×カウンター)'
  },
  allIn: {
    icon: '👊',
    to: 'self',
    note: () => '丈夫さが0になり、その50%が力へ'
  },
  weaponChange: {
    icon: '🗡️',
    to: 'self',
    note: () => '戦い方を切り替えた'
  },
  partyGuard: {
    icon: '🍃',
    to: 'all',
    pct: d => tacticsExPct(d.partyTakenRate),
    note: d => `被ダメ−${tacticsExPct(d.partyTakenRate)}%・毎ターン全員ライフ${tacticsExPct(d.partyRegenRate)}%回復`
  },
  comboBurst: {
    icon: '🍬',
    to: 'self',
    note: d => `連撃${tacticsExPct(d.extraCombos && d.extraCombos.rate)}%×${d.extraCombos && d.extraCombos.count}`
  },
  avoidCharge: {
    icon: '👻',
    to: 'self',
    note: () => '完全回避・残っているあいだ会心確定と連撃'
  },
  kitsunebi: {
    icon: '🦊',
    to: 'self',
    note: () => '狐火1つにつき与ダメ+4%・被ダメ−3%'
  },
  hoshiai: {
    icon: '🌌',
    to: 'self',
    note: () => '相方と続けて攻撃'
  },
  kogare: {
    icon: '🌠',
    to: 'self',
    note: () => '攻撃が当たると25%で敵が「意味不明」'
  },
  trickConfuse: {
    icon: '🌀',
    to: 'all',
    pct: d => tacticsExPct(d.partyStatRate),
    note: d => `全員の力・丈夫さ+${tacticsExPct(d.partyStatRate)}%`
  },
  cookieBox: {
    icon: '🍪',
    to: 'all',
    note: () => '全員の与ダメアップ・被ダメダウン(配ったクッキーの数で決まる)'
  },
  nightmareKey: {
    icon: '🗝️',
    to: 'self',
    note: () => '与ダメ・会心率アップ(使った黒音符の数で決まる)'
  },
  kusabiDouble: {
    icon: '🔻',
    to: 'self',
    note: d => `楔が1回で2つ・上限12・ヘイト−${d.hateDown || 0}`
  },
  millefeuille: {
    icon: '🥞',
    to: 'all',
    pct: d => tacticsExPct(d.millefeuille && d.millefeuille.statBase),
    note: d => `シールドのあるモンスターは全ステータス+${tacticsExPct(d.millefeuille && d.millefeuille.statBase)}%(楔1つごとに+${tacticsExPct(d.millefeuille && d.millefeuille.statPer)}%)`
  }
});
const tacticsExTurnsLeftOf = rm => !rm ? null : rm.kind === 'turns' ? Math.max(1, tacticsSafeInt(rm.turns, 1)) : rm.kind === 'wave' ? 'wave' : rm.kind === 'turn' ? 1 : null;
const listTacticsExEffectsAt = (state, units, slot, now, {
  defOf = null,
  nameOf = null
} = {}) => {
  const list = Array.isArray(units) ? units : [];
  if (!Number.isInteger(slot) || !list[slot]) return [];
  const effects = normalizeTacticsExState(state).effects;
  const out = [];
  list.forEach((u, j) => {
    if (!u) return;
    const eff = tacticsExActiveEffect(state, j, u.id, now);
    const view = eff ? TACTICS_EX_EFFECT_VIEW[eff] : null;
    const def = view && typeof defOf === 'function' ? defOf(u.id, j) : null;
    if (!view || !def) return;
    const hits = view.to === 'self' ? j === slot : view.to === 'all' ? true : view.to === 'others' ? j !== slot : view.to === 'target' ? effects[j] && effects[j].target === slot : false;
    if (!hits) return;
    out.push({
      key: `${eff}@${j}`,
      name: def.name || '',
      icon: view.icon,
      kind: 'buff',
      pct: view.pct ? view.pct(def) : null,
      fromName: typeof nameOf === 'function' ? nameOf(j) || '' : '',
      fromSlot: j,
      turnsLeft: tacticsExTurnsLeftOf(tacticsExRemainOf(def, state, j, u.id, now)),
      allAllies: view.to === 'all',
      note: view.note ? view.note(def) : ''
    });
  });
  return out.sort((a, b) => (a.fromSlot === slot ? -1 : 0) - (b.fromSlot === slot ? -1 : 0) || a.fromSlot - b.fromSlot);
};
const listTacticsExEnemyEffects = (state, units, now, {
  defOf = null,
  nameOf = null
} = {}) => {
  const list = Array.isArray(units) ? units : [];
  const out = [];
  const nameAt = j => typeof nameOf === 'function' && Number.isInteger(j) ? nameOf(j) || '' : '';
  const slotOfEffect = kind => list.findIndex((u, j) => u && tacticsExActiveEffect(state, j, u.id, now) === kind);
  const item = o => out.push({
    kind: 'debuff',
    pct: null,
    fromName: '',
    fromSlot: null,
    turnsLeft: null,
    allAllies: false,
    note: '',
    ...o
  });
  const psycho = tacticsExPsychoLockOf(state, now);
  if (psycho && psycho.active) {
    const j = slotOfEffect('psychoLock');
    item({
      key: `psychoLock@${j}`,
      name: 'サイコロックオン',
      icon: '🎯',
      pct: tacticsExPct(psycho.enemyTakenBonus),
      fromName: nameAt(j),
      fromSlot: j >= 0 ? j : null,
      turnsLeft: psycho.turnsLeft > 0 ? psycho.turnsLeft : null,
      note: `間合いを動けない・与ダメ−${tacticsExPct(1 - psycho.enemyDmgMult) || 0}%・被ダメ+${tacticsExPct(psycho.enemyTakenBonus) || 0}%`
    });
  }
  const aqua = tacticsExAquaOf(state, list, now);
  if (aqua && aqua.active && aqua.stacks > 0 && (aqua.route === 'prison' || aqua.route === 'freeze')) {
    item({
      key: `aqua${aqua.route}@${aqua.slot}`,
      name: aqua.route === 'prison' ? '水牢' : '氷結',
      icon: aqua.route === 'prison' ? '💧' : '❄️',
      fromName: nameAt(aqua.slot),
      fromSlot: Number.isInteger(aqua.slot) ? aqua.slot : null,
      turnsLeft: aqua.turnsLeft > 0 ? aqua.turnsLeft : null,
      note: `${aqua.stacks}つ・${aqua.route === 'prison' ? '敵の与ダメダウン' : '敵の被ダメアップ'}`
    });
  }
  if (aqua && aqua.active && aqua.finale) item({
    key: `aquaFinale@${aqua.slot}`,
    name: 'アクアフィナーレ',
    icon: '🌊',
    fromName: nameAt(aqua.slot),
    fromSlot: Number.isInteger(aqua.slot) ? aqua.slot : null,
    note: '敵の被ダメが大きく上がる'
  });
  const nm = tacticsExNightmareEnemyOf(state, list, now);
  if (nm && nm.enemyTaken > 0) {
    const j = slotOfEffect('nightmareKey');
    item({
      key: `nightmareKey@${j}`,
      name: '悪夢全開',
      icon: '🗝️',
      pct: tacticsExPct(nm.enemyTaken),
      fromName: nameAt(j),
      fromSlot: j >= 0 ? j : null,
      turnsLeft: nm.turnsLeft > 0 ? nm.turnsLeft : null,
      note: `敵の被ダメ+${tacticsExPct(nm.enemyTaken)}%`
    });
  }
  [['kogare', '焦がれ待つ天ノ河', '🌠', '味方の攻撃が当たると25%で「意味不明」(1ターン2回まで)'], ['timeStop', '悠久の刻', '⏱️', 'このターン、敵は動けない']].forEach(([kind, name, icon, note]) => {
    const j = slotOfEffect(kind);
    if (j < 0) return;
    const def = typeof defOf === 'function' ? defOf(list[j].id, j) : null;
    item({
      key: `${kind}@${j}`,
      name,
      icon,
      fromName: nameAt(j),
      fromSlot: j,
      turnsLeft: tacticsExTurnsLeftOf(def ? tacticsExRemainOf(def, state, j, list[j].id, now) : null),
      note
    });
  });
  return out;
};
const TACTICS_STACK_EXTRA = Object.freeze({
  chuuni: {
    mark: '😈',
    label: '中二病の固有技の重ね',
    note: '固有技の威力+10%・消費ガッツ+10%(1つにつき)'
  },
  chuuniCut: {
    mark: '🛡️',
    label: '被ダメ半減の残り',
    note: 'このWAVEのあいだ、被ダメ50%カットをあと何回使えるか'
  },
  counter: {
    mark: '🥊',
    label: 'カウンター',
    note: '狙われたターンに攻撃すると、与ダメ×2×カウンター'
  },
  dodges: {
    mark: '🩸',
    label: '回避した数',
    note: '回避するたびに連撃が増える'
  },
  thunder: {
    mark: '⚡',
    label: '雷',
    note: 'ためたあと雷纏で強化'
  },
  voltage: {
    mark: '🎤',
    label: 'ボルテージ',
    note: '1段階ごとに全員の与ダメ・回復アップ'
  }
});
const tacticsStackMaxOf = kind => {
  const n = name => typeof globalThis !== 'undefined' && Number.isFinite(globalThis[name]) ? globalThis[name] : null;
  const table = {
    cookie: typeof SWEET_STACK_MAX !== 'undefined' ? SWEET_STACK_MAX : n('SWEET_STACK_MAX'),
    note: typeof SWEET_STACK_MAX !== 'undefined' ? SWEET_STACK_MAX : n('SWEET_STACK_MAX'),
    kenshi: typeof KENSHI_COMBO_POWER_MAX !== 'undefined' ? KENSHI_COMBO_POWER_MAX : null,
    rengoku: typeof KYUBI_RENGOKU_MAX !== 'undefined' ? KYUBI_RENGOKU_MAX : null,
    kitsunebi: typeof KITSUNEBI_MAX !== 'undefined' ? KITSUNEBI_MAX : null,
    roar: typeof TACTICS_ROAR_MAX_STACKS !== 'undefined' ? TACTICS_ROAR_MAX_STACKS : null,
    kagero: 1,
    konjo: 1,
    avoid: 2,
    counter: 3,
    thunder: 5,
    voltage: 10,
    chuuniCut: 2
  };
  return Number.isFinite(table[kind]) ? table[kind] : null;
};
const listTacticsStackItems = (counts, {
  keepZero = ['cookie', 'note']
} = {}) => {
  const marks = typeof BATTLE_STACK_MARKS !== 'undefined' ? BATTLE_STACK_MARKS : {};
  return Object.entries(counts && typeof counts === 'object' ? counts : {}).reduce((out, [kind, raw]) => {
    if (kind === 'exTurns') return out;
    const count = Math.max(0, Math.floor(Number(raw) || 0));
    if (count <= 0 && !keepZero.includes(kind)) return out;
    const m = marks[kind] || TACTICS_STACK_EXTRA[kind];
    if (!m) return out;
    const isTurns = m.unit === 'T';
    out.push({
      key: `stack:${kind}`,
      name: m.label || kind,
      icon: m.mark || '',
      kind: 'stack',
      count,
      max: isTurns ? null : tacticsStackMaxOf(kind),
      turnsLeft: isTurns ? count : null,
      pct: null,
      fromName: '',
      fromSlot: null,
      allAllies: false,
      note: TACTICS_STACK_EXTRA[kind] && TACTICS_STACK_EXTRA[kind].note || ''
    });
    return out;
  }, []);
};
const CLASSIC_CHIP_VIEW = Object.freeze({
  atk: {
    icon: '⚔️',
    turns: 'run'
  },
  dmgCut: {
    icon: '🛡️',
    turns: 'run'
  },
  def: {
    icon: '🛡️',
    turns: 'run'
  },
  muaHp: {
    icon: '❤️',
    turns: 'run'
  },
  muaGuts: {
    icon: '⚡',
    turns: 'run'
  },
  critRate: {
    icon: '🎯',
    turns: 'run'
  },
  critDmg: {
    icon: '💥',
    turns: 'run'
  },
  combo: {
    icon: '💫',
    turns: 'run'
  },
  globalCombo: {
    icon: '💫',
    turns: 'run'
  },
  kikiCard: {
    icon: '🃏',
    turns: 'count'
  },
  kyukoCut: {
    icon: '🎼',
    turns: 'count'
  },
  kenshi: {
    icon: '💥',
    turns: 'run',
    stack: 'kenshi'
  },
  autoHp: {
    icon: '💚',
    turns: 'run'
  },
  autoGuts: {
    icon: '⚡',
    turns: 'run'
  },
  poltz: {
    icon: '🌿',
    turns: 'run'
  },
  trick: {
    icon: '🎃',
    turns: 'wave',
    stack: ['trickAtk', 'trickDef', 'trickRegen']
  },
  sweet: {
    icon: '🍪',
    turns: 'run',
    stack: ['cookie', 'note']
  },
  bow: {
    icon: '🎀',
    turns: 'run',
    stack: 'bow'
  },
  fate: {
    icon: '🪙',
    turns: 'run',
    stack: ['fateCombo', 'fateAtk']
  },
  fateCoinGuts: {
    icon: '🪙',
    turns: 'run',
    kind: 'debuff'
  },
  meloso: {
    icon: '💖',
    turns: 'next'
  },
  boost: {
    icon: '✨',
    turns: 'now'
  },
  critFix: {
    icon: '🎯',
    turns: 'now'
  },
  zeroGuts: {
    icon: '⭐',
    turns: 'now'
  },
  reflectNext: {
    icon: '🔁',
    turns: 'next'
  },
  reflectNow: {
    icon: '🔁',
    turns: 'now'
  },
  takenNext: {
    icon: '🛡️',
    turns: 'next'
  },
  takenNow: {
    icon: '🛡️',
    turns: 'now'
  },
  costNext: {
    icon: '⚡',
    turns: 'next',
    kind: 'debuff'
  },
  costNow: {
    icon: '⚡',
    turns: 'now',
    kind: 'debuff'
  },
  erubinIsshen: {
    icon: '🗡️',
    turns: 'now'
  }
});
const CLASSIC_DEBUFF_VIEW = Object.freeze({
  shell: 'wave',
  ice: 'wave',
  confuse: 'count',
  aquaPrison: 'count',
  aquaFreeze: 'count',
  aquaFinale: 'count',
  nightmare: 'count',
  psycho: 'count',
  fateAtkDown: 'count',
  fateTakenUp: 'count',
  stun: 'next',
  atkDown: 'wave',
  taken: 'wave',
  roar: 'wave'
});
const classicChipKindOf = key => {
  const k = String(key || '');
  if (CLASSIC_CHIP_VIEW[k]) return k;
  return ['trick', 'sweet', 'bow', 'fate'].find(p => k.startsWith(p) && !CLASSIC_CHIP_VIEW[k]) || null;
};
const classicPctOf = text => {
  const m = String(text || '').match(/([+\-−]?)(\d+)%/);
  return m ? Number(m[2]) * (m[1] === '-' || m[1] === '−' ? -1 : 1) : null;
};
const classicTurnsLeftOf = (text, turns) => {
  const m = String(text || '').match(/残り(\d+)T/);
  if (m) return Number(m[1]);
  return turns === 'now' || turns === 'next' ? 1 : turns === 'wave' ? 'wave' : null;
};
const classicEffectsFromChips = (chips, slot = null, stackCounts = null) => {
  const out = [],
    covered = new Set();
  (Array.isArray(chips) ? chips : []).forEach(c => {
    if (!c) return;
    const owner = Number.isInteger(c.owner) ? c.owner : null;
    if (owner != null && Number.isInteger(slot) && owner !== slot) return;
    const kind = classicChipKindOf(c.key),
      v = kind ? CLASSIC_CHIP_VIEW[kind] : null;
    if (!v) return;
    [].concat(v.stack || []).forEach(s => covered.add(s));
    const text = [c.value, c.short].filter(Boolean).join(' ');
    out.push({
      key: `chip:${c.key}`,
      name: c.label || '',
      icon: v.icon,
      kind: v.kind || 'buff',
      pct: classicPctOf(c.value),
      fromName: '',
      fromSlot: owner,
      turnsLeft: classicTurnsLeftOf(text, v.turns),
      allAllies: owner == null,
      note: `${c.value || ''}${v.turns === 'next' ? '(次のターン)' : v.turns === 'now' ? '(このターン)' : v.turns === 'run' ? '(このランのあいだ)' : ''}`
    });
  });
  const counts = Object.fromEntries(Object.entries(stackCounts && typeof stackCounts === 'object' ? stackCounts : {}).filter(([k]) => !covered.has(k)));
  return [...out, ...listTacticsStackItems(counts, {
    keepZero: []
  })];
};
const CLASSIC_DEBUFF_FROM_EX = Object.freeze(['psycho', 'aquaPrison', 'aquaFreeze', 'aquaFinale', 'nightmare']);
const classicEnemyEffectsFromDebuffs = (debuffs, stackCounts = null, {
  withoutEx = false
} = {}) => {
  const out = [];
  (Array.isArray(debuffs) ? debuffs : []).forEach(d => {
    if (!d || !CLASSIC_DEBUFF_VIEW[d.key] || withoutEx && CLASSIC_DEBUFF_FROM_EX.includes(d.key)) return;
    const turns = CLASSIC_DEBUFF_VIEW[d.key];
    out.push({
      key: `debuff:${d.key}`,
      name: d.label || '',
      icon: d.mark || '',
      kind: 'debuff',
      pct: classicPctOf(d.value),
      fromName: '',
      fromSlot: null,
      turnsLeft: classicTurnsLeftOf(`${d.value || ''} ${d.short || ''}`, turns),
      allAllies: false,
      note: d.note || d.value || ''
    });
  });
  const covered = new Set(['aquaPrison', 'aquaFreeze', 'roar'].filter(k => out.some(x => x.key === `debuff:${k}`)));
  const counts = Object.fromEntries(Object.entries(stackCounts && typeof stackCounts === 'object' ? stackCounts : {}).filter(([k]) => !covered.has(k)));
  return [...out, ...listTacticsStackItems(counts, {
    keepZero: []
  })];
};
const RHYTHM_BUDDY_KEY = 'mh_rhythm_buddy_v1';
const RHYTHM_BUDDY_TICKET_ITEM_ID = 'session_ticket';
const RHYTHM_BUDDY_SEEN_KEY = 'mh_rhythm_buddy_seen_v1';
const RHYTHM_BUDDY_RANK_SEEN_KEY = 'mh_rhythm_buddy_rank_seen_v1';
const RHYTHM_BUDDY_TALK_SEEN_KEY = 'mh_rhythm_buddy_talk_seen_v1';
const RHYTHM_BUDDY_FREE_PER_DAY = 3;
const RHYTHM_BUDDY_LEVEL_MAX = 100;
const RHYTHM_BUDDY_TRAIT_LEVEL = 30;
const RHYTHM_BUDDY_SONG_KEEP = 80;
const RHYTHM_BUDDY_DIFF_IDS = Object.freeze(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']);
const rhythmBuddyShownDiffIds = () => typeof rhythmHellReleased === 'function' && rhythmHellReleased() ? RHYTHM_BUDDY_DIFF_IDS : RHYTHM_BUDDY_DIFF_IDS.filter(id => id !== 'HELL');
const RHYTHM_BUDDY_RECENT_KEEP = 30;
const RHYTHM_BUDDY_LONG_SONG_MS = 150000;
const RHYTHM_BUDDY_TRAITS = Object.freeze([Object.freeze({
  id: 'jester',
  label: 'ひょうきん',
  note: '当たり外れが大きい。たまに大きく当てるが、たまに大きく外す',
  how: 'EXPERT・MASTERをよく遊ぶ'
}), Object.freeze({
  id: 'brave',
  label: '勇敢',
  note: '難しい譜面に強い(叩けるLv.を超えても落ちにくい)',
  how: '自分より難しい譜面によく挑む'
}), Object.freeze({
  id: 'clingy',
  label: '甘えん坊',
  note: '毎日呼ぶとご機嫌になりやすい。何日もあくと、すねて不機嫌になりやすい',
  how: '毎日続けて呼ぶ'
}), Object.freeze({
  id: 'smart',
  label: 'インテリ',
  note: '曲の得意が早くたまる',
  how: 'いろいろな曲を遊ぶ'
}), Object.freeze({
  id: 'serious',
  label: '真面目',
  note: 'ブレが小さく、調子の影響を受けにくい',
  how: 'EASY〜HARDをよく遊ぶ'
}), Object.freeze({
  id: 'proud',
  label: 'プライドが高い',
  note: '部屋に人が多いほど張り切って上手になる',
  how: '人の多い部屋でよく遊ぶ'
}), Object.freeze({
  id: 'worrier',
  label: '心配性',
  note: '大きなミスが少なく、コンボが切れにくい。最高判定はやや少ない',
  how: '調子の悪い日にもよく遊ぶ'
}), Object.freeze({
  id: 'stubborn',
  label: '頑固',
  note: 'よく遊ぶ難易度ではとても強いが、慣れていない難易度ではかなり落ちる',
  how: '同じ難易度ばかり遊ぶ'
}), Object.freeze({
  id: 'easygoing',
  label: 'のんびり屋',
  note: '長い曲に強いが、ノーツが詰まった譜面は苦手',
  how: '長い曲をよく遊ぶ'
}), Object.freeze({
  id: 'fiery',
  label: '熱血',
  note: 'その日たくさん遊ぶほど燃えて上手くなる(その日の5曲目から)',
  how: '1日にたくさん続けて遊ぶ',
  v2: true
}), Object.freeze({
  id: 'cool',
  label: 'クール',
  note: 'ブレが小さく、ノーツが詰まった譜面に強い',
  how: '高いスコア(満点の9割以上)をよく出す',
  v2: true
}), Object.freeze({
  id: 'fickle',
  label: '気まぐれ',
  note: '日によって得意な難易度と苦手な難易度が入れかわる',
  how: '毎回ちがう難易度を遊ぶ',
  v2: true
}), Object.freeze({
  id: 'mellow',
  label: 'おっとり',
  note: '無理なく叩ける譜面では安定して強いが、難しすぎる譜面は少し苦手',
  how: '自分より易しい譜面をよく遊ぶ',
  v2: true
}), Object.freeze({
  id: 'hasty',
  label: 'せっかち',
  note: '短い曲に強いが、長い曲は少し苦手',
  how: '短い曲(2分未満)をよく遊ぶ',
  v2: true
}), Object.freeze({
  id: 'competitive',
  label: '負けず嫌い',
  note: '前の回(同じ曲・同じ難易度)がいまいちだと、次は燃えて上手くなる',
  how: '同じ曲を続けてもう1度遊ぶ',
  v2: true
}), Object.freeze({
  id: 'showoff',
  label: 'お調子者',
  note: '調子の良い日はさらに上手、悪い日はさらに下手(調子の波が大きい)',
  how: '調子の良い日によく遊ぶ',
  v2: true
}), Object.freeze({
  id: 'shy',
  label: '人見知り',
  note: '人の少ない部屋で強く、人が多いと少し落ちる',
  how: 'ひとり(ほかに人のいない部屋)でよく遊ぶ',
  v2: true
}), Object.freeze({
  id: 'hardworker',
  label: '努力家',
  note: '同じ曲を遊ぶほど、曲の得意がより深くたまる',
  how: '同じ曲をくり返し遊ぶ',
  v2: true
}), Object.freeze({
  id: 'romantic',
  label: 'ロマンチスト',
  note: '夜(22:00〜朝5:00)に強いが、昼は少し落ちる',
  how: '夜によく遊ぶ',
  v2: true
})]);
const RHYTHM_BUDDY_TRAIT_IDS = Object.freeze(RHYTHM_BUDDY_TRAITS.map(t => t.id));
const RHYTHM_BUDDY_TRAIT_IDS_V1 = Object.freeze(RHYTHM_BUDDY_TRAITS.filter(t => !t.v2).map(t => t.id));
const RHYTHM_BUDDY_SPROUT_LEVEL = 10;
const RHYTHM_BUDDY_SHORT_SONG_MS = 120000;
const RHYTHM_BUDDY_TRAIT_SEED_ITEM_ID = 'buddy_trait_seed';
const RHYTHM_BUDDY_OLD_TRAITS = Object.freeze({
  steady: 'serious',
  burst: 'jester',
  stamina: 'easygoing',
  artisan: 'smart'
});
const RHYTHM_BUDDY_MOODS = Object.freeze([Object.freeze({
  id: 'great',
  label: '超ご機嫌',
  icon: '😆',
  weight: 10,
  acc: 0.06,
  spread: 0.7,
  exp: 1.3
}), Object.freeze({
  id: 'good',
  label: 'ご機嫌',
  icon: '😊',
  weight: 25,
  acc: 0.03,
  spread: 0.9,
  exp: 1.15
}), Object.freeze({
  id: 'normal',
  label: '普通',
  icon: '🙂',
  weight: 35,
  acc: 0,
  spread: 1,
  exp: 1
}), Object.freeze({
  id: 'bad',
  label: '不機嫌',
  icon: '😒',
  weight: 20,
  acc: -0.03,
  spread: 1.1,
  exp: 0.85
}), Object.freeze({
  id: 'awful',
  label: '超不機嫌',
  icon: '😠',
  weight: 10,
  acc: -0.06,
  spread: 1.35,
  exp: 0.7
})]);
const RHYTHM_BUDDY_MOOD_KEPT_WEIGHTS = Object.freeze({
  great: 10,
  good: 25,
  normal: 47,
  bad: 13,
  awful: 5
});
const RHYTHM_BUDDY_MOOD_CLINGY_KEPT_WEIGHTS = Object.freeze({
  great: 22,
  good: 35,
  normal: 33,
  bad: 7,
  awful: 3
});
const RHYTHM_BUDDY_MOOD_CLINGY_SULK_WEIGHTS = Object.freeze({
  great: 5,
  good: 15,
  normal: 30,
  bad: 30,
  awful: 20
});
const rhythmBuddyInt = (v, max = 1e9) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
const rhythmBuddyStr = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').slice(0, max);
const rhythmBuddyDayKey = nowMs => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  return new Date(now + 9 * 3600 * 1000 - 4 * 3600 * 1000).toISOString().slice(0, 10);
};
const rhythmBuddyPrevDayKey = dayKey => {
  const t = Date.parse(`${dayKey}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t - 86400000).toISOString().slice(0, 10) : '';
};
const rhythmBuddyNormalizeMon = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const songs = {};
  if (o.songs && typeof o.songs === 'object' && !Array.isArray(o.songs)) {
    Object.keys(o.songs).slice(0, RHYTHM_BUDDY_SONG_KEEP * 2).forEach(id => {
      const key = rhythmBuddyStr(id, 60);
      const n = rhythmBuddyInt(o.songs[id], 100000);
      if (key && n > 0) songs[key] = n;
    });
  }
  const diffs = {};
  RHYTHM_BUDDY_DIFF_IDS.forEach(id => {
    diffs[id] = rhythmBuddyInt(o.diffs && o.diffs[id], 1e6);
  });
  const recent = (Array.isArray(o.recent) ? o.recent : []).filter(x => x && typeof x === 'object').slice(0, RHYTHM_BUDDY_RECENT_KEEP).map(x => ({
    at: rhythmBuddyInt(x.at, 9e15),
    songId: rhythmBuddyStr(x.songId, 60),
    diffId: RHYTHM_BUDDY_DIFF_IDS.includes(x.diffId) ? x.diffId : '',
    score: rhythmBuddyInt(x.score, 1e7),
    max: Math.max(1, rhythmBuddyInt(x.max, 1e7))
  })).filter(x => x.score <= x.max);
  const best = {};
  const takeBest = (diffId, score, songId) => {
    if (!RHYTHM_BUDDY_DIFF_IDS.includes(diffId) || !(score > 0)) return;
    if (!best[diffId] || score > best[diffId].score) best[diffId] = {
      score,
      songId: rhythmBuddyStr(songId, 60)
    };
  };
  if (o.best && typeof o.best === 'object' && !Array.isArray(o.best)) {
    RHYTHM_BUDDY_DIFF_IDS.forEach(id => {
      const b = o.best[id];
      if (b && typeof b === 'object') takeBest(id, rhythmBuddyInt(b.score, 1e7), b.songId);
    });
  }
  recent.forEach(x => takeBest(x.diffId, x.score, x.songId));
  return {
    exp: rhythmBuddyInt(o.exp),
    lives: rhythmBuddyInt(o.lives),
    songs,
    diffs,
    best,
    longLives: rhythmBuddyInt(o.longLives),
    trait: RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait) ? o.trait : RHYTHM_BUDDY_OLD_TRAITS[o.trait] || '',
    hardLives: rhythmBuddyInt(o.hardLives),
    crowdLives: rhythmBuddyInt(o.crowdLives),
    badMoodLives: rhythmBuddyInt(o.badMoodLives),
    streakDays: rhythmBuddyInt(o.streakDays, 9999),
    bestStreakDays: rhythmBuddyInt(o.bestStreakDays, 9999),
    traitAt: rhythmBuddyInt(o.traitAt),
    pool: o.pool === 'v2' ? 'v2' : o.pool === 'v1' ? 'v1' : RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait) || RHYTHM_BUDDY_OLD_TRAITS[o.trait] ? 'v1' : 'v2',
    traitLock: o.traitLock === true && RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait),
    born: RHYTHM_BUDDY_TRAIT_IDS.includes(o.born) ? o.born : '',
    dayLives: rhythmBuddyInt(o.dayLives, 9999),
    marathonLives: rhythmBuddyInt(o.marathonLives),
    highLives: rhythmBuddyInt(o.highLives),
    switchLives: rhythmBuddyInt(o.switchLives),
    easyLives: rhythmBuddyInt(o.easyLives),
    shortLives: rhythmBuddyInt(o.shortLives),
    retryLives: rhythmBuddyInt(o.retryLives),
    goodMoodLives: rhythmBuddyInt(o.goodMoodLives),
    soloLives: rhythmBuddyInt(o.soloLives),
    nightLives: rhythmBuddyInt(o.nightLives),
    lastSong: rhythmBuddyStr(o.lastSong, 60),
    lastDiff: RHYTHM_BUDDY_DIFF_IDS.includes(o.lastDiff) ? o.lastDiff : '',
    lastRound: rhythmBuddyStr(o.lastRound, 40),
    lastDay: rhythmBuddyStr(o.lastDay, 10),
    firstAt: rhythmBuddyInt(o.firstAt, 9e15),
    recent
  };
};
const RHYTHM_BUDDY_CALLS_KEEP = 40;
const rhythmBuddyNormalizeCalls = raw => (Array.isArray(raw) ? raw : []).filter(x => x && typeof x === 'object' && !Array.isArray(x)).slice(-RHYTHM_BUDDY_CALLS_KEEP).map(x => ({
  id: rhythmBuddyStr(x.id, 40),
  masuId: rhythmBuddyStr(x.masuId, 80),
  paid: x.paid === 'ticket' ? 'ticket' : x.paid === 'free' ? 'free' : '',
  day: rhythmBuddyStr(x.day, 10),
  at: rhythmBuddyInt(x.at, 9e15),
  load: rhythmBuddyStr(x.load, 40),
  started: x.started === true,
  kind: x.kind === 'assistant' ? 'assistant' : 'masu',
  assistantId: x.kind === 'assistant' ? rhythmBuddyStr(x.assistantId, 20) : ''
})).filter(x => x.id && x.paid);
const rhythmBuddyNormalize = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const mons = {};
  if (o.mons && typeof o.mons === 'object' && !Array.isArray(o.mons)) {
    Object.keys(o.mons).slice(0, 2000).forEach(id => {
      const key = rhythmBuddyStr(id, 80);
      if (key) mons[key] = rhythmBuddyNormalizeMon(o.mons[id]);
    });
  }
  return {
    day: rhythmBuddyStr(o.day, 10),
    used: rhythmBuddyInt(o.used, 99),
    mons,
    calls: rhythmBuddyNormalizeCalls(o.calls)
  };
};
const rhythmBuddyFreeLeft = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  const used = st.day === dayKey ? st.used : 0;
  return Math.max(0, RHYTHM_BUDDY_FREE_PER_DAY - used);
};
const rhythmBuddyUseFree = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  if (rhythmBuddyFreeLeft(st, dayKey) <= 0) return null;
  const used = st.day === dayKey ? st.used : 0;
  return {
    ...st,
    day: dayKey,
    used: used + 1
  };
};
const rhythmBuddyRefundFree = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  if (st.day !== dayKey || st.used <= 0) return null;
  return {
    ...st,
    used: st.used - 1
  };
};
const rhythmBuddyAddCall = (state, call) => {
  const st = rhythmBuddyNormalize(state);
  const [c] = rhythmBuddyNormalizeCalls([{
    ...call,
    started: false
  }]);
  if (!c || st.calls.some(x => x.id === c.id)) return null;
  return {
    ...st,
    calls: [...st.calls, c]
  };
};
const rhythmBuddyUseFreeWithCall = (state, dayKey, call) => {
  const used = rhythmBuddyUseFree(state, dayKey);
  return used ? rhythmBuddyAddCall(used, {
    ...call,
    paid: 'free',
    day: dayKey
  }) : null;
};
const rhythmBuddyMarkStarted = (state, callId) => {
  const st = rhythmBuddyNormalize(state);
  if (!st.calls.some(x => x.id === callId && !x.started)) return null;
  return {
    ...st,
    calls: st.calls.map(x => x.id === callId ? {
      ...x,
      started: true
    } : x)
  };
};
const rhythmBuddySettleCall = (state, callId, how, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  const call = st.calls.find(x => x.id === callId);
  if (!call) return null;
  const give = how === 'bump' || !call.started;
  const calls = st.calls.filter(x => x.id !== callId);
  if (!give) return {
    next: {
      ...st,
      calls
    },
    refund: ''
  };
  if (call.paid === 'ticket') return {
    next: {
      ...st,
      calls
    },
    refund: 'ticket'
  };
  if (st.day === call.day && call.day === dayKey && st.used > 0) return {
    next: {
      ...st,
      calls,
      used: st.used - 1
    },
    refund: 'free'
  };
  return {
    next: {
      ...st,
      calls
    },
    refund: ''
  };
};
const rhythmBuddySettleLeftovers = (state, load, dayKey) => {
  let st = rhythmBuddyNormalize(state);
  const left = st.calls.filter(x => x.load !== load);
  if (!left.length) return null;
  let free = 0,
    tickets = 0;
  left.forEach(call => {
    const r = rhythmBuddySettleCall(st, call.id, 'end', dayKey);
    if (!r) return;
    st = rhythmBuddyNormalize(r.next);
    if (r.refund === 'free') free += 1;else if (r.refund === 'ticket') tickets += 1;
  });
  return {
    next: st,
    free,
    tickets
  };
};
const rhythmBuddyRefundText = (free, tickets) => {
  const parts = [];
  if (free > 0) parts.push(`無料${free}回`);
  if (tickets > 0) parts.push(`セッション券${tickets}枚`);
  return parts.length ? `演奏しなかったので、${parts.join('と')}を返しました` : '';
};
const rhythmBuddyNeedExp = level => Math.round(6 + 1.2 * Math.max(1, level));
const rhythmBuddyLevelInfo = exp => {
  let rest = rhythmBuddyInt(exp);
  let level = 1;
  while (level < RHYTHM_BUDDY_LEVEL_MAX && rest >= rhythmBuddyNeedExp(level)) {
    rest -= rhythmBuddyNeedExp(level);
    level += 1;
  }
  const need = level >= RHYTHM_BUDDY_LEVEL_MAX ? 0 : rhythmBuddyNeedExp(level);
  return {
    level,
    into: level >= RHYTHM_BUDDY_LEVEL_MAX ? 0 : rest,
    need
  };
};
const RHYTHM_BUDDY_RANK_EXP = Object.freeze({
  MF: 50,
  M: 30,
  SS: 26,
  S: 22,
  A: 18,
  B: 14,
  C: 10,
  D: 7,
  E: 5,
  F: 3,
  G: 0
});
const rhythmBuddyMoodExpScale = (moodId, trait = '') => {
  const mood = RHYTHM_BUDDY_MOODS.find(x => x.id === moodId);
  const scale = mood ? mood.exp : 1;
  return Math.round((trait === 'serious' ? 1 + (scale - 1) / 2 : scale) * 1000) / 1000;
};
const rhythmBuddyExpGain = (diffId, teamRank, moodId = '', trait = '') => {
  const d = Math.max(0, RHYTHM_BUDDY_DIFF_IDS.indexOf(diffId));
  const base = 20 + d * 6 + (RHYTHM_BUDDY_RANK_EXP[teamRank] || 0);
  return Math.max(1, Math.round(base * rhythmBuddyMoodExpScale(moodId, trait)));
};
const RHYTHM_BUDDY_FAMILIAR_STEPS = Object.freeze([1, 3, 6, 10, 15]);
const rhythmBuddyFamiliarStars = (plays, trait) => {
  const n = rhythmBuddyInt(plays) * (trait === 'smart' ? 1.5 : 1);
  return RHYTHM_BUDDY_FAMILIAR_STEPS.filter(step => n >= step).length;
};
const RHYTHM_BUDDY_PICK_WHY = Object.freeze({
  fav: 'この曲が得意!',
  hard: 'ちょっと難しい曲に挑戦!',
  safe: '今日は慣れた曲で安心したい',
  long: '長い曲をのんびり楽しみたい',
  fun: '気分で選んだよ',
  new: 'はじめての曲にワクワク!',
  short: '短い曲でサクッといきたい!',
  revenge: 'さっきの曲でリベンジ!',
  practice: '得意な曲をもっと練習!',
  easy: 'ゆっくり楽しめる曲がいいな',
  romance: 'この曲の世界にひたりたい',
  love: 'この曲が大好き!'
});
const rhythmBuddyNewSongChance = (trait, moodId) => {
  const base = {
    jester: 0.25,
    brave: 0.2,
    stubborn: 0.04,
    serious: 0.08,
    fickle: 0.2,
    fiery: 0.15,
    hardworker: 0.06,
    shy: 0.08
  }[trait];
  const mood = {
    great: 0.08,
    good: 0.04,
    bad: -0.04,
    awful: -0.08
  }[moodId] || 0;
  return Math.round(Math.min(0.4, Math.max(0, (base == null ? 0.12 : base) + mood)) * 100) / 100;
};
const rhythmBuddyChooseSong = (mon, catalog, {
  mood = null,
  info = null,
  rand = Math.random
} = {}) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const list = Array.isArray(catalog) ? catalog.filter(id => typeof id === 'string' && id) : [];
  if (!list.length) return {
    songId: '',
    why: ''
  };
  const pickOne = arr => arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))];
  const played = rhythmBuddyTopSongs(m, RHYTHM_BUDDY_SONG_KEEP).map(x => x.songId).filter(id => list.includes(id));
  if (!played.length) return {
    songId: pickOne(list),
    why: 'new'
  };
  const fresh = list.filter(id => !played.includes(id));
  const moodId = mood && mood.id;
  if (fresh.length && rand() < rhythmBuddyNewSongChance(m.trait, moodId)) return {
    songId: pickOne(fresh),
    why: 'new'
  };
  const top = played.slice(0, 5);
  const stat = (id, key) => {
    try {
      return Number(info && info(id) && info(id)[key]) || 0;
    } catch (_) {
      return 0;
    }
  };
  const most = (arr, key) => arr.reduce((a, b) => stat(b, key) > stat(a, key) ? b : a, arr[0]);
  if (m.trait === 'easygoing' && info) return {
    songId: most(top, 'durationMs'),
    why: 'long'
  };
  if (m.trait === 'competitive' && m.recent[0] && top.includes(m.recent[0].songId)) return {
    songId: m.recent[0].songId,
    why: 'revenge'
  };
  if (m.trait === 'hasty' && info) return {
    songId: top.reduce((a, b) => stat(b, 'durationMs') > 0 && (stat(a, 'durationMs') <= 0 || stat(b, 'durationMs') < stat(a, 'durationMs')) ? b : a, top[0]),
    why: 'short'
  };
  if (m.trait === 'hardworker') return {
    songId: top[0],
    why: 'practice'
  };
  if (m.trait === 'mellow' && info) return {
    songId: top.reduce((a, b) => stat(b, 'level') > 0 && stat(b, 'level') < stat(a, 'level') ? b : a, top[0]),
    why: 'easy'
  };
  if (m.trait === 'fiery' && info) return {
    songId: most(top, 'level'),
    why: 'hard'
  };
  if (m.trait === 'fickle') return {
    songId: pickOne(top),
    why: 'fun'
  };
  if (m.trait === 'romantic') return {
    songId: pickOne(top.slice(0, 3)),
    why: 'romance'
  };
  if (moodId === 'bad' || moodId === 'awful' || m.trait === 'worrier') return {
    songId: top[0],
    why: 'safe'
  };
  if ((moodId === 'great' || moodId === 'good' || m.trait === 'brave') && info) return {
    songId: most(top, 'level'),
    why: 'hard'
  };
  if (m.trait === 'jester') return {
    songId: pickOne(top),
    why: 'fun'
  };
  return {
    songId: pickOne(top.slice(0, 3)),
    why: 'fav'
  };
};
const rhythmBuddyTopSongs = (mon, count = 5) => {
  const m = rhythmBuddyNormalizeMon(mon);
  return Object.keys(m.songs).map(songId => ({
    songId,
    plays: m.songs[songId],
    stars: rhythmBuddyFamiliarStars(m.songs[songId], m.trait)
  })).sort((a, b) => b.plays - a.plays || (a.songId < b.songId ? -1 : 1)).slice(0, count);
};
const rhythmBuddyMastery = plays => 1 - Math.exp(-rhythmBuddyInt(plays) / 15);
const rhythmBuddySpeciesLean = (base, allBases) => {
  const list = Array.isArray(allBases) ? allBases.filter(b => b && typeof b === 'object') : [];
  if (!base || !list.length) return 'serious';
  const keys = [['baseDef', 'serious'], ['baseAtk', 'brave'], ['baseHp', 'easygoing'], ['baseGuts', 'jester']];
  let best = 'serious';
  let bestZ = -Infinity;
  keys.forEach(([k, trait]) => {
    const vals = list.map(b => Number(b[k]) || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const z = max > min ? ((Number(base[k]) || 0) - min) / (max - min) : 0;
    if (z > bestZ) {
      bestZ = z;
      best = trait;
    }
  });
  return best;
};
const RHYTHM_BUDDY_BORN_BY_STAT = Object.freeze({
  baseDef: ['serious', 'cool'],
  baseAtk: ['brave', 'fiery'],
  baseHp: ['easygoing', 'mellow'],
  baseGuts: ['jester', 'showoff']
});
const rhythmBuddyBornTrait = (masuId, base, allBases) => {
  const list = Array.isArray(allBases) ? allBases.filter(b => b && typeof b === 'object') : [];
  const r1 = rhythmBuddyHash(`${masuId}|born`);
  const r2 = rhythmBuddyHash(`${masuId}|born2`);
  if (!base || !list.length || r1 < 0.25) return RHYTHM_BUDDY_TRAIT_IDS[Math.floor(r2 * RHYTHM_BUDDY_TRAIT_IDS.length) % RHYTHM_BUDDY_TRAIT_IDS.length];
  const zs = Object.keys(RHYTHM_BUDDY_BORN_BY_STAT).map(k => {
    const vals = list.map(b => Number(b[k]) || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return [k, max > min ? ((Number(base[k]) || 0) - min) / (max - min) : 0];
  }).sort((a, b) => b[1] - a[1]);
  const pool = [...RHYTHM_BUDDY_BORN_BY_STAT[zs[0][0]], ...RHYTHM_BUDDY_BORN_BY_STAT[zs[0][0]], ...RHYTHM_BUDDY_BORN_BY_STAT[zs[1][0]]];
  return pool[Math.floor(r2 * pool.length) % pool.length];
};
const rhythmBuddyTraitScores = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const total = Math.max(1, m.lives);
  const share = n => Math.min(1, n / total);
  const low = share(m.diffs.EASY + m.diffs.NORMAL + m.diffs.HARD);
  const high = share(m.diffs.EXPERT + m.diffs.MASTER + m.diffs.HELL);
  const topDiff = share(Math.max(...RHYTHM_BUDDY_DIFF_IDS.map(id => m.diffs[id])));
  const variety = Math.min(1, Object.keys(m.songs).length / total * 1.5);
  const scores = {
    jester: high * 0.9,
    brave: share(m.hardLives) * 1.2,
    clingy: Math.min(1, m.bestStreakDays / 10) * 0.9,
    smart: variety * 0.8,
    serious: low * 0.8,
    proud: share(m.crowdLives) * 1.1,
    worrier: share(m.badMoodLives) * 2,
    stubborn: Math.max(0, (topDiff - 0.6) / 0.4) * 0.9,
    easygoing: share(m.longLives) * 1.4,
    fiery: share(m.marathonLives) * 1.4,
    cool: share(m.highLives) * 1.3,
    fickle: share(m.switchLives) * 0.7,
    mellow: share(m.easyLives) * 1.0,
    hasty: share(m.shortLives) * 1.0,
    competitive: share(m.retryLives) * 1.1,
    showoff: share(m.goodMoodLives) * 1.4,
    shy: Math.max(0, share(m.soloLives) - 0.5) * 1.6,
    hardworker: Math.max(0, (share(Math.max(0, ...Object.values(m.songs))) - 0.2) / 0.8) * 1.3,
    romantic: share(m.nightLives) * 1.1
  };
  const born = m.born || lean;
  if (RHYTHM_BUDDY_TRAIT_IDS.includes(born)) scores[born] += 0.25;
  return scores;
};
const rhythmBuddyTraitPool = m => m.pool === 'v1' ? RHYTHM_BUDDY_TRAIT_IDS_V1 : RHYTHM_BUDDY_TRAIT_IDS;
const rhythmBuddyBestTrait = (scores, ids) => ids.slice().sort((a, b) => scores[b] - scores[a])[0];
const rhythmBuddyTraitSprout = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  if (m.trait) return '';
  const level = rhythmBuddyLevelInfo(m.exp).level;
  if (level < RHYTHM_BUDDY_SPROUT_LEVEL || level >= RHYTHM_BUDDY_TRAIT_LEVEL) return '';
  return rhythmBuddyBestTrait(rhythmBuddyTraitScores(m, lean), rhythmBuddyTraitPool(m));
};
const rhythmBuddyNextTrait = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  if (m.traitLock && m.trait) return m.trait;
  if (rhythmBuddyLevelInfo(m.exp).level < RHYTHM_BUDDY_TRAIT_LEVEL) return m.trait || '';
  const scores = rhythmBuddyTraitScores(m, lean);
  const best = rhythmBuddyBestTrait(scores, rhythmBuddyTraitPool(m));
  if (!m.trait) return best;
  if (m.lives - m.traitAt < 10) return m.trait;
  return scores[best] >= scores[m.trait] + 0.3 ? best : m.trait;
};
const rhythmBuddyTraitOf = id => RHYTHM_BUDDY_TRAITS.find(t => t.id === id) || null;
const rhythmBuddyUseTraitSeed = (state, masuId, traitId) => {
  const st = rhythmBuddyNormalize(state);
  const key = rhythmBuddyStr(masuId, 80);
  if (!key || !RHYTHM_BUDDY_TRAIT_IDS.includes(traitId)) return null;
  const before = rhythmBuddyNormalizeMon(st.mons[key]);
  if (before.trait === traitId && before.traitLock) return null;
  return {
    ...st,
    mons: {
      ...st.mons,
      [key]: {
        ...before,
        trait: traitId,
        traitAt: before.lives,
        traitLock: true,
        pool: 'v2'
      }
    }
  };
};
const rhythmBuddyHash = text => {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
};
const rhythmBuddyMood = (masuId, dayKey, mon) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const kept = !!m.lastDay && m.lastDay === rhythmBuddyPrevDayKey(dayKey);
  const lastT = Date.parse(`${m.lastDay}T00:00:00Z`);
  const nowT = Date.parse(`${dayKey}T00:00:00Z`);
  const gapDays = Number.isFinite(lastT) && Number.isFinite(nowT) ? Math.round((nowT - lastT) / 86400000) : 0;
  const table = m.trait === 'clingy' && kept ? RHYTHM_BUDDY_MOOD_CLINGY_KEPT_WEIGHTS : m.trait === 'clingy' && gapDays >= 3 ? RHYTHM_BUDDY_MOOD_CLINGY_SULK_WEIGHTS : kept ? RHYTHM_BUDDY_MOOD_KEPT_WEIGHTS : null;
  const weights = RHYTHM_BUDDY_MOODS.map(mood => table ? table[mood.id] : mood.weight);
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rhythmBuddyHash(`${masuId}|${dayKey}`) * sum;
  for (let i = 0; i < RHYTHM_BUDDY_MOODS.length; i += 1) {
    r -= weights[i];
    if (r < 0) return RHYTHM_BUDDY_MOODS[i];
  }
  return RHYTHM_BUDDY_MOODS[2];
};
const rhythmBuddyComfortLevelOf = mon => {
  const m = rhythmBuddyNormalizeMon(mon);
  return Math.floor(rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(m.exp).level, 0, m.trait));
};
const rhythmBuddyComfortLevel = (level, songPlays, trait) => 14 + 40 * rhythmBuddyGrowthRate(level) + 50 * rhythmBuddySongSkill(songPlays, trait);
const rhythmBuddyAccuracy = ({
  mon,
  songId,
  diffId,
  durationMs,
  mood,
  chartLevel,
  density,
  humans = 1,
  nowMs = 0
}) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const {
    level
  } = rhythmBuddyLevelInfo(m.exp);
  const d = Math.max(0, RHYTHM_BUDDY_DIFF_IDS.indexOf(diffId));
  const mastery = rhythmBuddyMastery(m.diffs[RHYTHM_BUDDY_DIFF_IDS[d]]);
  const chartLv = Number(chartLevel) > 0 ? Number(chartLevel) : [7, 9, 14, 19, 26, 32][d];
  let acc = 0.68 + 0.27 * rhythmBuddyGrowthRate(level);
  acc += 0.6 * rhythmBuddySongSkill(m.songs[songId], m.trait);
  const masteryRate = m.trait === 'stubborn' ? 2 : 1;
  acc += (0.03 * mastery - d * 0.012 * (1 - mastery)) * masteryRate;
  const over = chartLv - rhythmBuddyComfortLevel(level, m.songs[songId], m.trait);
  acc -= over > 0 ? Math.min(0.35, over * 0.015) * (m.trait === 'brave' ? 0.7 : m.trait === 'mellow' ? 1.15 : 1) : -Math.min(0.02, -over * 0.002);
  if (m.trait === 'mellow' && over <= 0) acc += 0.025;
  const dens = Number(density);
  if (Number.isFinite(dens) && dens > 0) {
    const extra = dens - (1 + chartLv / 10);
    if (extra > 0) acc -= extra * 0.04 * (m.trait === 'easygoing' ? 1.5 : m.trait === 'cool' ? 0.5 : 1);
  }
  if (m.trait === 'easygoing') acc += Number(durationMs) >= RHYTHM_BUDDY_LONG_SONG_MS ? 0.025 : -0.01;
  if (m.trait === 'proud') acc += Math.max(-0.01, Math.min(0.04, 0.012 * (Math.floor(Number(humans) || 1) - 1) - (Number(humans) <= 1 ? 0.01 : 0)));
  const dur = Number(durationMs);
  if (m.trait === 'hasty' && dur > 0) acc += dur < RHYTHM_BUDDY_SHORT_SONG_MS ? 0.025 : dur >= RHYTHM_BUDDY_LONG_SONG_MS ? -0.015 : 0;
  if (m.trait === 'shy') {
    const h = Math.floor(Number(humans) || 1);
    acc += h <= 1 ? 0.025 : h >= 3 ? -0.02 : 0;
  }
  const t = Number(nowMs) > 0 ? Number(nowMs) : 0;
  const today = t ? rhythmBuddyDayKey(t) : '';
  if (m.trait === 'fiery' && today && m.lastDay === today) acc += Math.min(0.03, Math.max(0, m.dayLives - 3) * 0.008);
  if (m.trait === 'fickle' && today) {
    const ids = rhythmBuddyShownDiffIds();
    const hit = ids[Math.floor(rhythmBuddyHash(`${m.firstAt}|${today}|hit`) * ids.length) % ids.length];
    const miss = ids[Math.floor(rhythmBuddyHash(`${m.firstAt}|${today}|miss`) * ids.length) % ids.length];
    acc += diffId === hit ? 0.035 : diffId === miss ? -0.025 : 0;
  }
  if (m.trait === 'competitive' && m.recent[0] && m.recent[0].songId === songId && m.recent[0].diffId === diffId) {
    const bestScore = m.best[diffId] ? m.best[diffId].score : 0;
    if (bestScore > 0 && m.recent[0].score < bestScore * 0.97) acc += 0.03;
  }
  if (m.trait === 'romantic' && t) {
    const hour = new Date(t + 9 * 3600 * 1000).getUTCHours();
    acc += hour >= 22 || hour < 5 ? 0.025 : hour >= 10 && hour < 17 ? -0.01 : 0;
  }
  const moodAcc = mood ? mood.acc : 0;
  acc += m.trait === 'serious' ? moodAcc * 0.5 : m.trait === 'showoff' ? moodAcc * 1.6 : moodAcc;
  return Math.max(0.1, Math.min(1, acc));
};
const rhythmBuddyGrowthRate = level => Math.pow((Math.max(1, level) - 1) / (RHYTHM_BUDDY_LEVEL_MAX - 1), 0.7);
const rhythmBuddySongSkill = (plays, trait) => (trait === 'hardworker' ? 0.14 : 0.1) * (1 - Math.exp(-rhythmBuddyInt(plays) * (trait === 'smart' ? 1.5 : 1) / 12));
const rhythmBuddySpread = (trait, mood, level = 1) => {
  const base = trait === 'serious' ? 0.02 : trait === 'jester' ? 0.055 : trait === 'cool' ? 0.026 : 0.035;
  return base * (1.6 - 1.1 * rhythmBuddyGrowthRate(level)) * (mood ? mood.spread : 1);
};
const rhythmBuddyNormal = rand => {
  const u = Math.max(1e-9, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const rhythmBuddyPlay = ({
  mon,
  songId,
  diffId,
  totalNotes,
  maxScore,
  durationMs,
  mood,
  rand,
  chartLevel = 0,
  humans = 1,
  nowMs = 0
}) => {
  const r = typeof rand === 'function' ? rand : Math.random;
  const m = rhythmBuddyNormalizeMon(mon);
  const total = Math.max(1, rhythmBuddyInt(totalNotes, 100000));
  const max = Number(maxScore) > 0 ? Number(maxScore) : 1000000;
  const level = rhythmBuddyLevelInfo(m.exp).level;
  const density = Number(durationMs) > 0 ? total / (Number(durationMs) / 1000) : 0;
  let acc = rhythmBuddyAccuracy({
    mon: m,
    songId,
    diffId,
    durationMs,
    mood,
    chartLevel,
    density,
    humans,
    nowMs
  }) + rhythmBuddyNormal(r) * rhythmBuddySpread(m.trait, mood, level);
  if (m.trait === 'jester') {
    const roll = r();
    if (roll < 0.08) acc += 0.06;else if (roll < 0.16) acc -= 0.06;
  }
  acc = Math.max(0.1, Math.min(1, acc));
  const miss = 1 - acc;
  const share = m.trait === 'worrier' ? {
    MISS: miss * 0.25,
    BAD: miss * 0.1,
    GOOD: miss * 0.35,
    GREAT: miss * 0.3
  } : {
    MISS: miss * 0.45,
    BAD: miss * 0.15,
    GOOD: miss * 0.2,
    GREAT: miss * 0.2
  };
  const counts = {
    MARVELOUS: 0,
    EXCELLENT: 0,
    GREAT: 0,
    GOOD: 0,
    BAD: 0,
    MISS: 0
  };
  ['MISS', 'BAD', 'GOOD', 'GREAT'].forEach(id => {
    counts[id] = Math.round(total * share[id]);
  });
  const rest = Math.max(0, total - counts.MISS - counts.BAD - counts.GOOD - counts.GREAT);
  counts.MARVELOUS = Math.round(rest * acc * (m.trait === 'worrier' ? 0.92 : 1));
  counts.EXCELLENT = rest - counts.MARVELOUS;
  const breaks = counts.MISS + counts.BAD;
  const maxCombo = breaks === 0 ? total : Math.min(total - breaks, Math.round((total - breaks) / (breaks + 1) * (1.6 + r() * 1.4)));
  const rates = {
    MARVELOUS: 1,
    EXCELLENT: 0.98,
    GREAT: 0.9,
    GOOD: 0.7,
    BAD: 0.3,
    MISS: 0
  };
  const judged = Object.keys(counts).reduce((sum, id) => sum + counts[id] * rates[id], 0);
  const score = Math.min(max, Math.round((judged / total * 0.9 + maxCombo / total * 0.1) * max));
  const offBeat = counts.EXCELLENT + counts.GREAT + counts.GOOD + counts.BAD;
  const fast = Math.round(offBeat * (0.35 + r() * 0.3));
  return {
    score,
    maxCombo,
    cleared: true,
    judgments: counts,
    fast,
    slow: offBeat - fast,
    fullCombo: breaks === 0,
    allExcellent: breaks === 0 && counts.GREAT + counts.GOOD === 0,
    allMarvelous: false
  };
};
const rhythmBuddyApplyLive = (mon, {
  round,
  songId,
  diffId,
  durationMs,
  teamRank,
  dayKey,
  lean,
  nowMs,
  score,
  maxScore,
  chartLevel = 0,
  humans = 1,
  moodId = ''
}) => {
  const before = rhythmBuddyNormalizeMon(mon);
  if (!round || before.lastRound === round) return {
    mon: before,
    gain: 0,
    levelUp: 0,
    familiarUp: false,
    traitNew: '',
    sproutNew: ''
  };
  const gain = rhythmBuddyExpGain(diffId, teamRank, moodId, before.trait);
  const songs = {
    ...before.songs
  };
  const sid = rhythmBuddyStr(songId, 60);
  if (sid) songs[sid] = (songs[sid] || 0) + 1;
  const ids = Object.keys(songs);
  if (ids.length > RHYTHM_BUDDY_SONG_KEEP) {
    ids.filter(id => id !== sid).sort((a, b) => songs[a] - songs[b]).slice(0, ids.length - RHYTHM_BUDDY_SONG_KEEP).forEach(id => {
      delete songs[id];
    });
  }
  const diffs = {
    ...before.diffs
  };
  if (RHYTHM_BUDDY_DIFF_IDS.includes(diffId)) diffs[diffId] += 1;
  const after = {
    ...before,
    exp: before.exp + gain,
    lives: before.lives + 1,
    songs,
    diffs,
    longLives: before.longLives + (Number(durationMs) >= RHYTHM_BUDDY_LONG_SONG_MS ? 1 : 0),
    hardLives: before.hardLives + (Number(chartLevel) > rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(before.exp).level, before.songs[sid] || 0, before.trait) ? 1 : 0),
    crowdLives: before.crowdLives + (Number(humans) >= 3 ? 1 : 0),
    badMoodLives: before.badMoodLives + (moodId === 'bad' || moodId === 'awful' ? 1 : 0),
    streakDays: before.lastDay === dayKey ? Math.max(1, before.streakDays) : before.lastDay && before.lastDay === rhythmBuddyPrevDayKey(dayKey) ? before.streakDays + 1 : 1,
    lastRound: rhythmBuddyStr(round, 40),
    lastDay: rhythmBuddyStr(dayKey, 10),
    firstAt: before.firstAt || rhythmBuddyInt(nowMs, 9e15),
    recent: Number.isFinite(Number(score)) && Number(maxScore) > 0 ? [{
      at: rhythmBuddyInt(nowMs, 9e15),
      songId: sid,
      diffId: RHYTHM_BUDDY_DIFF_IDS.includes(diffId) ? diffId : '',
      score: Math.min(rhythmBuddyInt(score, 1e7), rhythmBuddyInt(maxScore, 1e7)),
      max: rhythmBuddyInt(maxScore, 1e7)
    }, ...before.recent].slice(0, RHYTHM_BUDDY_RECENT_KEEP) : before.recent
  };
  after.bestStreakDays = Math.max(before.bestStreakDays, after.streakDays);
  {
    const dur = Number(durationMs);
    const prevSong = before.lastSong || (before.recent[0] ? before.recent[0].songId : '');
    const prevDiff = before.lastDiff || (before.recent[0] ? before.recent[0].diffId : '');
    const comfort = rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(before.exp).level, before.songs[sid] || 0, before.trait);
    const ratio = Number(maxScore) > 0 && Number.isFinite(Number(score)) ? Number(score) / Number(maxScore) : 0;
    const t = rhythmBuddyInt(nowMs, 9e15);
    const hour = t ? new Date(t + 9 * 3600 * 1000).getUTCHours() : 12;
    after.dayLives = (before.lastDay === dayKey ? before.dayLives : 0) + 1;
    after.marathonLives = before.marathonLives + (after.dayLives >= 5 ? 1 : 0);
    after.highLives = before.highLives + (ratio >= 0.9 ? 1 : 0);
    after.switchLives = before.switchLives + (prevDiff && RHYTHM_BUDDY_DIFF_IDS.includes(diffId) && prevDiff !== diffId ? 1 : 0);
    after.easyLives = before.easyLives + (Number(chartLevel) > 0 && Number(chartLevel) <= comfort - 5 ? 1 : 0);
    after.shortLives = before.shortLives + (dur > 0 && dur < RHYTHM_BUDDY_SHORT_SONG_MS ? 1 : 0);
    after.retryLives = before.retryLives + (prevSong && sid && prevSong === sid ? 1 : 0);
    after.lastSong = sid;
    after.lastDiff = RHYTHM_BUDDY_DIFF_IDS.includes(diffId) ? diffId : '';
    after.goodMoodLives = before.goodMoodLives + (moodId === 'great' || moodId === 'good' ? 1 : 0);
    after.soloLives = before.soloLives + (Math.floor(Number(humans) || 1) <= 1 ? 1 : 0);
    after.nightLives = before.nightLives + (t && (hour >= 22 || hour < 5) ? 1 : 0);
    if (!before.born && RHYTHM_BUDDY_TRAIT_IDS.includes(lean)) after.born = lean;
  }
  if (RHYTHM_BUDDY_DIFF_IDS.includes(diffId) && Number(maxScore) > 0 && Number.isFinite(Number(score))) {
    const got = Math.min(rhythmBuddyInt(score, 1e7), rhythmBuddyInt(maxScore, 1e7));
    if (got > (before.best[diffId] && before.best[diffId].score || 0)) after.best = {
      ...before.best,
      [diffId]: {
        score: got,
        songId: sid
      }
    };
  }
  const trait = rhythmBuddyNextTrait(after, lean);
  const traitNew = trait && trait !== before.trait ? trait : '';
  if (traitNew) {
    after.trait = traitNew;
    after.traitAt = after.lives;
    if (!before.trait) after.pool = 'v2';
  }
  const levelUp = rhythmBuddyLevelInfo(after.exp).level - rhythmBuddyLevelInfo(before.exp).level;
  const familiarUp = !!sid && rhythmBuddyFamiliarStars(songs[sid], after.trait) > rhythmBuddyFamiliarStars(before.songs[sid] || 0, before.trait);
  const sproutNew = levelUp > 0 && rhythmBuddyLevelInfo(before.exp).level < RHYTHM_BUDDY_SPROUT_LEVEL && rhythmBuddyLevelInfo(after.exp).level >= RHYTHM_BUDDY_SPROUT_LEVEL ? rhythmBuddyTraitSprout(after, after.born || lean) : '';
  return {
    mon: after,
    gain,
    levelUp,
    familiarUp,
    traitNew,
    sproutNew
  };
};
const RHYTHM_ASSIST_SESSION_KEY = 'mh_rhythm_assistant_session_v1';
const RHYTHM_ASSIST_SESSION_PREFIX = 'as:';
const RHYTHM_ASSIST_SESSION_IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const rhythmAssistSessionEnabled = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmAssistantSession === true;
const rhythmAssistSessionKey = assistantId => `${RHYTHM_ASSIST_SESSION_PREFIX}${assistantId}`;
const rhythmAssistSessionIdOf = masuId => {
  const s = typeof masuId === 'string' ? masuId : '';
  if (!s.startsWith(RHYTHM_ASSIST_SESSION_PREFIX)) return '';
  const id = s.slice(RHYTHM_ASSIST_SESSION_PREFIX.length);
  return RHYTHM_ASSIST_SESSION_IDS.includes(id) ? id : '';
};
const RHYTHM_ASSIST_SESSION_TASTE = Object.freeze({
  mua: {
    like: [['toriko'], ['haruka'], ['crazy_party_night', 'crazy_party_night_full']],
    dislike: ['grievous_lady']
  },
  kiki: {
    like: [['kiki_issen', 'kiki_issen_short'], ['tsuki_ga_michiru_mae_ni', 'tsuki_ga_michiru_mae_ni_short'], ['kaze_ga_soyogu']],
    dislike: ['black_shout']
  },
  momosuke: {
    like: [['crossing_field'], ['only_my_railgun'], ['rose', 'rose_short']],
    dislike: ['dullahan_clockwork']
  },
  dra: {
    like: [['mou_hitotsu_no_sekai_e'], ['big_bridge_no_shitou'], ['senjou_no_shippuu']],
    dislike: ['stay_with_me', 'stay_with_me_short']
  },
  atsu: {
    like: [['against_my_own_shadow'], ['sad_song', 'sad_song_short'], ['rebellion', 'rebellion_short']],
    dislike: ['mf_ichika_mix']
  },
  kyuko: {
    like: [['toward_the_stars_short'], ['six_eternel_beat', 'six_eternel_remix'], ['evans']],
    dislike: ['toriko']
  },
  sorashido: {
    like: [['monster_hero'], ['freedom_dive'], ['humanoid']],
    dislike: ['kaze_ga_soyogu']
  },
  erubin: {
    like: [['wrath_of_the_thorn_king'], ['altar_world_tree', 'altar_world_tree_short'], ['dullahan']],
    dislike: ['crazy_party_night', 'crazy_party_night_full']
  }
});
const RHYTHM_ASSIST_SESSION_LIKE_MIN = -2;
const RHYTHM_ASSIST_SESSION_LIKE_MAX = 3;
const RHYTHM_ASSIST_SESSION_LIKE_STEP = 3;
const rhythmAssistSessionBaseLike = (assistantId, songId) => {
  const t = RHYTHM_ASSIST_SESSION_TASTE[assistantId];
  if (!t || !songId) return 0;
  if (t.like.some(ids => ids.includes(songId))) return RHYTHM_ASSIST_SESSION_LIKE_MAX;
  if (t.dislike.includes(songId)) return RHYTHM_ASSIST_SESSION_LIKE_MIN;
  return 0;
};
const rhythmAssistSessionTaste = (assistantId, songId) => {
  const b = rhythmAssistSessionBaseLike(assistantId, songId);
  return b > 0 ? 'like' : b < 0 ? 'dislike' : '';
};
const rhythmAssistSessionNormalize = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const src = o.mons && typeof o.mons === 'object' && !Array.isArray(o.mons) ? o.mons : {};
  const mons = {};
  RHYTHM_ASSIST_SESSION_IDS.forEach(id => {
    if (!src[id] || typeof src[id] !== 'object') return;
    const mon = rhythmBuddyNormalizeMon(src[id]);
    mon.trait = '';
    mon.born = '';
    mon.traitAt = 0;
    mon.traitLock = false;
    const likes = {};
    const l = src[id].likes;
    if (l && typeof l === 'object' && !Array.isArray(l)) {
      Object.keys(l).slice(0, 200).forEach(sid => {
        const key = rhythmBuddyStr(sid, 60);
        const n = rhythmBuddyInt(l[sid], 100000);
        if (key && n > 0) likes[key] = n;
      });
    }
    const rewarded = (Array.isArray(src[id].rewarded) ? src[id].rewarded : []).map(n => rhythmBuddyInt(n, 100)).filter((n, i, arr) => n > 0 && arr.indexOf(n) === i);
    mons[id] = {
      ...mon,
      likes,
      rewarded
    };
  });
  const talk = ['all', 'few', 'off'].includes(o.talk) ? o.talk : 'all';
  return {
    mons,
    talk
  };
};
const rhythmAssistSessionMon = (state, assistantId) => {
  const st = rhythmAssistSessionNormalize(state);
  return st.mons[assistantId] || {
    ...rhythmBuddyNormalizeMon(null),
    likes: {},
    rewarded: []
  };
};
const rhythmAssistSessionLevel = (state, assistantId) => rhythmBuddyLevelInfo(rhythmAssistSessionMon(state, assistantId).exp).level;
const rhythmAssistSessionLike = (mon, assistantId, songId) => {
  const base = rhythmAssistSessionBaseLike(assistantId, songId);
  const plays = mon && mon.likes ? rhythmBuddyInt(mon.likes[songId], 100000) : 0;
  return Math.max(RHYTHM_ASSIST_SESSION_LIKE_MIN, Math.min(RHYTHM_ASSIST_SESSION_LIKE_MAX, base + Math.floor(plays / RHYTHM_ASSIST_SESSION_LIKE_STEP)));
};
const rhythmAssistSessionMood = like => {
  const id = like >= RHYTHM_ASSIST_SESSION_LIKE_MAX ? 'good' : like < 0 ? 'bad' : 'normal';
  return RHYTHM_BUDDY_MOODS.find(m => m.id === id) || RHYTHM_BUDDY_MOODS.find(m => m.id === 'normal');
};
const rhythmAssistSessionExpScale = like => like >= RHYTHM_ASSIST_SESSION_LIKE_MAX ? 1.3 : like < 0 ? 1.5 : 1;
const rhythmAssistSessionPlay = ({
  state,
  assistantId,
  songId,
  diffId,
  totalNotes,
  maxScore,
  durationMs,
  rand,
  chartLevel = 0,
  humans = 1,
  nowMs = 0
}) => {
  const mon = rhythmAssistSessionMon(state, assistantId);
  const mood = rhythmAssistSessionMood(rhythmAssistSessionLike(mon, assistantId, songId));
  return rhythmBuddyPlay({
    mon,
    songId,
    diffId,
    totalNotes,
    maxScore,
    durationMs,
    mood,
    rand,
    chartLevel,
    humans,
    nowMs
  });
};
const rhythmAssistSessionApplyLive = (state, assistantId, {
  round,
  songId,
  diffId,
  durationMs,
  teamRank,
  dayKey,
  nowMs,
  score,
  maxScore,
  chartLevel = 0,
  humans = 1,
  expBonus = 0
}) => {
  const st = rhythmAssistSessionNormalize(state);
  if (!RHYTHM_ASSIST_SESSION_IDS.includes(assistantId)) return {
    next: null,
    gain: 0,
    levelUp: 0,
    likeUp: 0,
    like: 0,
    familiarUp: false,
    tickets: 0
  };
  const before = rhythmAssistSessionMon(st, assistantId);
  const likeBefore = rhythmAssistSessionLike(before, assistantId, songId);
  const r = rhythmBuddyApplyLive(before, {
    round,
    songId,
    diffId,
    durationMs,
    teamRank,
    dayKey,
    lean: '',
    nowMs,
    score,
    maxScore,
    chartLevel,
    humans,
    moodId: ''
  });
  if (!r.gain) return {
    next: null,
    gain: 0,
    levelUp: 0,
    likeUp: 0,
    like: likeBefore,
    familiarUp: false,
    tickets: 0
  };
  const gain = Math.max(1, Math.round(r.gain * (rhythmAssistSessionExpScale(likeBefore) + Math.max(0, Math.min(0.2, Number(expBonus) || 0)))));
  const sid = rhythmBuddyStr(songId, 60);
  const likes = {
    ...before.likes
  };
  if (sid) likes[sid] = (likes[sid] || 0) + 1;
  const after = {
    ...r.mon,
    exp: before.exp + gain,
    trait: '',
    born: '',
    traitAt: 0,
    traitLock: false,
    likes,
    rewarded: before.rewarded.slice()
  };
  const likeAfter = rhythmAssistSessionLike(after, assistantId, songId);
  const levelAfter = rhythmBuddyLevelInfo(after.exp).level;
  const levelUp = levelAfter - rhythmBuddyLevelInfo(before.exp).level;
  let tickets = 0;
  RHYTHM_ASSIST_SESSION_TICKET_REWARDS.forEach(([lv, n]) => {
    if (levelAfter >= lv && !after.rewarded.includes(lv)) {
      after.rewarded.push(lv);
      tickets += n;
    }
  });
  return {
    next: {
      ...st,
      mons: {
        ...st.mons,
        [assistantId]: after
      }
    },
    gain,
    levelUp,
    likeUp: likeAfter - likeBefore,
    like: likeAfter,
    familiarUp: r.familiarUp,
    tickets
  };
};
const rhythmAssistSessionChooseSong = (state, assistantId, catalog, rand = Math.random) => {
  const list = Array.isArray(catalog) ? catalog.filter(x => typeof x === 'string' && x) : [];
  if (!list.length) return {
    songId: '',
    why: ''
  };
  const mon = rhythmAssistSessionMon(state, assistantId);
  const liked = list.filter(id => rhythmAssistSessionLike(mon, assistantId, id) >= RHYTHM_ASSIST_SESSION_LIKE_MAX);
  if (liked.length && rand() < 0.6) return {
    songId: liked[Math.floor(rand() * liked.length)],
    why: 'love'
  };
  const ok = list.filter(id => rhythmAssistSessionLike(mon, assistantId, id) >= 0);
  const pool = ok.length ? ok : list;
  return {
    songId: pool[Math.floor(rand() * pool.length)],
    why: ''
  };
};
const RHYTHM_ASSIST_SESSION_FRAME_LEVEL = 45;
const RHYTHM_ASSIST_SESSION_BACK_LEVEL = 90;
const RHYTHM_ASSIST_SESSION_TASTE_LEVEL = 10;
const RHYTHM_ASSIST_SESSION_GLOW_LEVEL = 15;
const RHYTHM_ASSIST_SESSION_TICKET_REWARDS = Object.freeze([[35, 1], [65, 2], [100, 3]]);
const RHYTHM_ASSIST_SESSION_P_BONUS = Object.freeze([[80, 0.08], [60, 0.06], [40, 0.04], [20, 0.02]]);
const rhythmAssistSessionPBonusOf = level => {
  const hit = RHYTHM_ASSIST_SESSION_P_BONUS.find(([lv]) => level >= lv);
  return hit ? hit[1] : 0;
};
const rhythmAssistSessionRewardBonus = (state, assistantIds) => (Array.isArray(assistantIds) ? assistantIds : []).filter((id, i, arr) => RHYTHM_ASSIST_SESSION_IDS.includes(id) && arr.indexOf(id) === i).reduce((sum, id) => sum + rhythmAssistSessionPBonusOf(rhythmAssistSessionLevel(state, id)), 0);
const rhythmAssistSessionInClimax = (songId, timeMs) => {
  const table = typeof RHYTHM_SONG_CLIMAX !== 'undefined' ? RHYTHM_SONG_CLIMAX : null;
  const spans = table && Array.isArray(table[songId]) ? table[songId] : [];
  const t = Number(timeMs);
  return Number.isFinite(t) && spans.some(x => Array.isArray(x) && Number(x[2]) >= 0.9 && t >= Number(x[0]) && t < Number(x[1]));
};
const RHYTHM_ASSIST_SESSION_DUO_LEVEL = 3;
const RHYTHM_ASSIST_SESSION_DUO_RESULT_LEVEL = 4;
const RHYTHM_ASSIST_SESSION_GATTAI_LEVEL = 5;
const RHYTHM_ASSIST_SESSION_DUO_P_BONUS = 0.05;
const RHYTHM_ASSIST_SESSION_DUO_TALK_MAX = 3;
const rhythmAssistSessionPairKey = (a, b) => [String(a), String(b)].sort().join('-');
const rhythmAssistSessionDuos = (ids, levelOf, seenOf) => {
  const list = (Array.isArray(ids) ? ids : []).filter((id, i, arr) => RHYTHM_ASSIST_SESSION_IDS.includes(id) && arr.indexOf(id) === i);
  const pairs = [];
  for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) {
    const lv = Number(typeof levelOf === 'function' ? levelOf(list[i], list[j]) : 0) || 0;
    if (lv >= RHYTHM_ASSIST_SESSION_DUO_LEVEL) pairs.push({
      a: list[i],
      b: list[j],
      lv,
      order: i * 10 + j
    });
  }
  pairs.sort((x, y) => y.lv - x.lv || x.order - y.order);
  const used = new Set();
  return pairs.filter(p => {
    if (used.has(p.a) || used.has(p.b)) return false;
    used.add(p.a);
    used.add(p.b);
    return true;
  }).map(({
    a,
    b,
    lv
  }) => ({
    a,
    b,
    lv,
    key: rhythmAssistSessionPairKey(a, b),
    result: lv >= RHYTHM_ASSIST_SESSION_DUO_RESULT_LEVEL,
    gattai: lv >= RHYTHM_ASSIST_SESSION_GATTAI_LEVEL && !!(typeof seenOf === 'function' && seenOf(a, b))
  }));
};
const rhythmAssistSessionDuoBonus = duos => (Array.isArray(duos) ? duos : []).filter(d => d && d.result).length * RHYTHM_ASSIST_SESSION_DUO_P_BONUS;
const RHYTHM_ASSIST_SESSION_CHEER_LEVEL = 25;
const rhythmAssistSessionCheer = (assistantId, {
  level = 1,
  fc = false,
  marvRate = 0,
  ratio = 0,
  cleared = true,
  firstSong = false,
  diffId = ''
} = {}) => {
  if (level < RHYTHM_ASSIST_SESSION_CHEER_LEVEL || !cleared) return null;
  const hard = RHYTHM_BUDDY_DIFF_IDS.indexOf(diffId) >= RHYTHM_BUDDY_DIFF_IDS.indexOf('HARD');
  switch (assistantId) {
    case 'mua':
      return fc ? {
        exp: 0,
        points: 3,
        label: 'フルコンの応援 ビートP+3'
      } : null;
    case 'kiki':
      return marvRate >= 0.9 ? {
        exp: 0.1,
        points: 0,
        label: '正確さの応援 経験値+10%'
      } : null;
    case 'momosuke':
      return ratio >= 0.9 ? {
        exp: 0,
        points: 3,
        label: 'ライブの応援 ビートP+3'
      } : null;
    case 'dra':
      return {
        exp: 0.1,
        points: 0,
        label: 'ねばりの応援 経験値+10%'
      };
    case 'atsu':
      return ratio >= 0.95 ? {
        exp: 0,
        points: 3,
        label: '締めの応援 ビートP+3'
      } : null;
    case 'kyuko':
      return firstSong ? {
        exp: 0.2,
        points: 0,
        label: 'はじめての曲の応援 経験値+20%'
      } : null;
    case 'sorashido':
      return hard ? {
        exp: 0.1,
        points: 0,
        label: '計算の応援 経験値+10%'
      } : null;
    case 'erubin':
      return ratio < 0.7 ? {
        exp: 0,
        points: 3,
        label: '気づかいの応援 ビートP+3'
      } : null;
    default:
      return null;
  }
};
const RHYTHM_ASSIST_SESSION_LISTEN_LEVEL = 75;
const rhythmAssistSessionListenBase = (songId, songs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : []) => {
  const id = String(songId || '');
  const base = id.replace(/_(short|full)$/, '');
  return base !== id && Array.isArray(songs) && songs.some(s => s && s.songId === base) ? base : id;
};
const RHYTHM_ASSIST_SESSION_BADGE_LEVEL = 50;
const RHYTHM_ASSIST_SESSION_MASTER_LEVEL = 100;
const rhythmAssistSessionBadges = state => RHYTHM_ASSIST_SESSION_IDS.map(id => ({
  assistantId: id,
  level: rhythmAssistSessionLevel(state, id)
})).filter(x => x.level >= RHYTHM_ASSIST_SESSION_BADGE_LEVEL).map(x => ({
  ...x,
  master: x.level >= RHYTHM_ASSIST_SESSION_MASTER_LEVEL
})).sort((a, b) => b.level - a.level);
