const CARD_BATTLE_HAND_MAX = 5;
const CARD_BATTLE_DECK_SIZE = 50;
const CARD_BATTLE_SETUP_GUTS_MAX = 2;
const CARD_BATTLE_LOG_MAX = 80;
const cardRngNext = s => {
  let t = s + 0x6D2B79F5 >>> 0;
  let r = Math.imul(t ^ t >>> 15, 1 | t);
  r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
  return {
    s: t,
    v: ((r ^ r >>> 14) >>> 0) / 4294967296
  };
};
const cardShuffle = (arr, seed) => {
  const a = arr.slice();
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    const n = cardRngNext(s);
    s = n.s;
    const j = Math.floor(n.v * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return {
    list: a,
    seed: s
  };
};
const cardEff = (card, t) => card && Array.isArray(card.effects) ? card.effects.find(e => e && e.t === t) : null;
const cardHasEff = (card, t) => !!cardEff(card, t);
const cardOf = (db, no) => db && db.cards && db.cards[no] || null;
const cardMonsterOf = (db, no) => db && db.monsters && db.monsters[no] || null;
const cardIsAttackKind = k => k === 'pow' || k === 'int' || k === 'spe';
const cardIsGuardKind = k => k === 'dge' || k === 'blk';
const cardFieldEff = (st, t) => st && st.field && Array.isArray(st.field.effects) ? st.field.effects.find(e => e.t === t) || null : null;
const cardFieldCostOf = (st, n) => {
  const e = cardFieldEff(st, 'fieldCost');
  return e ? Math.max(0, n + e.n) : n;
};
const cardGuardCost = (st, c) => cardFieldCostOf(st, c && c.guts || 0);
const cardFieldDmgAdd = (st, main) => (st && st.field && Array.isArray(st.field.effects) ? st.field.effects : []).filter(e => e.t === 'fieldDmg' && main && e.kinds.includes(main.kind)).reduce((a, e) => a + e.n, 0);
const cardClone = st => JSON.parse(JSON.stringify(st));
const cardOther = p => 1 - p;
const cardIsHybridMon = mon => !!(mon && mon.main && mon.sub && mon.sub !== 'unknown');
const cardIsPureMon = mon => !!mon && !mon.main;
const cardUsableBy = (card, mon) => {
  if (!card || !mon || mon.ko) return false;
  if (card.user === 'any') return true;
  if (card.user === 'breeder') return false;
  if (card.user === mon.species) return true;
  if (!mon.main) return false;
  if (!cardIsHybridMon(mon)) return card.user === mon.main;
  return card.user === (cardIsGuardKind(card.kind) ? mon.sub : mon.main);
};
const cardDeckDeadCount = (db, deck) => {
  const mons = (deck && deck.monsters || []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  if (!mons.length) return 0;
  return (deck && deck.cards || []).filter(no => {
    const c = cardOf(db, no);
    return c && c.user !== 'breeder' && c.user !== 'any' && c.kind !== 'fld' && !mons.some(m => cardUsableBy(c, {
      ...m,
      ko: false
    }));
  }).length;
};
const cardMonType = (mon, turn) => mon.fieldType ? mon.fieldType : mon.waterUntil >= turn ? 'water' : mon.airUntil >= turn ? 'air' : mon.type;
const cardLog = (st, text, extra) => {
  st.log.push({
    turn: st.turn,
    text,
    ...(extra || {})
  });
  if (st.log.length > CARD_BATTLE_LOG_MAX) st.log.splice(0, st.log.length - CARD_BATTLE_LOG_MAX);
};
const cardEvent = (st, ev) => {
  st.events.push(ev);
};
const cardCreateGame = (db, {
  decks,
  names = ['あなた', 'あいて'],
  seed = 1,
  first = 0
}) => {
  let s = seed >>> 0;
  const players = decks.map((d, i) => {
    const sh = cardShuffle(d.cards, s);
    s = sh.seed;
    const mons = d.monsters.map(no => {
      const m = cardMonsterOf(db, no);
      return {
        no,
        species: m.species,
        name: m.name,
        main: m.main || null,
        sub: m.sub || null,
        type: m.type,
        life: m.life,
        max: m.life,
        ko: false,
        attacks: 0,
        lastCard: null,
        stunTurn: -1,
        airUntil: -1,
        mult: null,
        charge: null
      };
    });
    const deck = sh.list;
    const hand = deck.splice(deck.length - CARD_BATTLE_HAND_MAX, CARD_BATTLE_HAND_MAX).reverse();
    return {
      name: names[i] || `P${i + 1}`,
      mons,
      deck,
      hand,
      guts: [],
      discard: [],
      breederUsed: false,
      gutsGuardUntil: -1,
      prayTurn: -1,
      rng: (sh.seed ^ 0x9E3779B9) >>> 0
    };
  });
  const st = {
    v: 1,
    seed: s,
    turn: 0,
    first,
    active: cardOther(first),
    phase: 'setup',
    players,
    pending: null,
    field: null,
    forbid: {},
    winner: null,
    reason: null,
    log: [],
    events: []
  };
  cardLog(st, `${players[first].name}が先攻、${players[cardOther(first)].name}が後攻`);
  return st;
};
const cardGameOver = (st, winner, reason) => {
  if (st.winner !== null) return;
  st.winner = winner;
  st.reason = reason;
  st.phase = 'over';
  st.pending = null;
  cardLog(st, `${st.players[winner].name}の勝ち(${reason})`, {
    kind: 'over'
  });
  cardEvent(st, {
    t: 'over',
    winner,
    reason
  });
};
const cardBeginTurn = st => {
  st.turn += 1;
  const p = st.active;
  const me = st.players[p];
  me.breederUsed = false;
  st.forbid = {};
  me.mons.forEach(m => {
    m.attacks = 0;
    m.lastCard = null;
  });
  st.phase = 'main';
  cardLog(st, `ターン${st.turn}: ${me.name}のターン`, {
    kind: 'turn'
  });
  cardEvent(st, {
    t: 'turn',
    p,
    turn: st.turn
  });
  if (st.turn === 1) return;
  const mill = cardFieldEff(st, 'fieldMill');
  if (mill) {
    const k = Math.min(mill.n, me.deck.length);
    for (let i = 0; i < k; i++) me.discard.push(me.deck.pop());
    if (k) cardLog(st, `大混乱: ${me.name}は山札の上から${k}枚を捨てた`);
  }
  if (me.hand.length >= CARD_BATTLE_HAND_MAX) {
    if (!me.deck.length) {
      cardGameOver(st, cardOther(p), '山札切れ');
      return;
    }
    me.guts.push(me.deck.pop());
    cardLog(st, `${me.name}の手札は5枚なので、山札の上をガッツにした`);
    return;
  }
  while (me.hand.length < CARD_BATTLE_HAND_MAX) {
    if (!me.deck.length) {
      cardGameOver(st, cardOther(p), '山札切れ');
      return;
    }
    me.hand.push(me.deck.pop());
  }
};
const cardDiscardToGuts = (st, p, n) => {
  const me = st.players[p];
  const side = p === st.first ? 'f' : 's';
  let k = 0;
  for (; k < n && me.discard.length; k++) {
    const rnd = cardAiSeededRand(`dg|${st.turn}|${side}|${me.discard.length}|${me.guts.length}|${st.players[1 - p].discard.length}|${k}`);
    const i = Math.min(me.discard.length - 1, Math.floor(rnd() * me.discard.length));
    me.guts.push(me.discard.splice(i, 1)[0]);
  }
  return k;
};
const cardPayGuts = (st, p, n) => {
  const me = st.players[p];
  for (let i = 0; i < n; i++) me.discard.push(me.guts.pop());
};
const cardReshuffle = (st, p) => {
  const me = st.players[p];
  const sh = cardShuffle(me.deck, Number.isFinite(me.rng) ? me.rng : st.seed);
  me.deck = sh.list;
  me.rng = sh.seed;
};
const cardDrawN = (st, p, n) => {
  const me = st.players[p];
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (!me.deck.length) break;
    me.hand.push(me.deck.pop());
    k += 1;
  }
  return k;
};
const cardChoiceCands = (db, st, p, mi, e, discardLen) => {
  const me = st.players[p];
  const list = e.src === 'hand' ? me.hand : me.discard.slice(0, discardLen === undefined ? me.discard.length : discardLen);
  const mon = mi >= 0 ? me.mons[mi] : null;
  const f = e.filter || {};
  const any = !f.kind && !f.attack && !f.usable;
  return list.map((no, i) => ({
    i,
    c: cardOf(db, no)
  })).filter(({
    c
  }) => c ? (!f.kind || c.kind === f.kind) && (!f.attack || cardIsAttackKind(c.kind)) && (!f.usable || mon && cardUsableBy(c, mon)) : any).map(x => x.i);
};
const cardLoseGuts = (st, p, n) => {
  const me = st.players[p];
  if (me.gutsGuardUntil >= st.turn) {
    cardLog(st, `${me.name}のガッツは減らされなかった(精神集中)`);
    return 0;
  }
  const k = n === 'all' ? me.guts.length : Math.min(n, me.guts.length);
  for (let i = 0; i < k; i++) me.discard.push(me.guts.pop());
  return k;
};
const cardHandIdxsOk = (hand, idxs) => Array.isArray(idxs) && idxs.every(i => Number.isInteger(i) && i >= 0 && i < hand.length) && new Set(idxs).size === idxs.length;
const cardTakeFromHand = (st, p, idxs) => {
  const me = st.players[p];
  const sorted = [...new Set(idxs)].sort((a, b) => b - a);
  const taken = sorted.map(i => me.hand[i]);
  sorted.forEach(i => me.hand.splice(i, 1));
  return taken;
};
const cardCostUpOf = (st, p, mi, turn) => {
  const me = st && st.players && st.players[p];
  const mon = me && Number.isInteger(mi) && mi >= 0 ? me.mons[mi] : null;
  if (!mon || mon.ko) return 0;
  const T = Number.isFinite(turn) ? turn : st.turn;
  const one = mon.costUp && mon.costUp.turn === T ? Number(mon.costUp.n) || 0 : 0;
  const all = me.costUpAll && me.costUpAll.turn === T && cardMonType(mon, T) !== 'water' ? Number(me.costUpAll.n) || 0 : 0;
  return one + all;
};
const cardActionCost = (db, st, p, hand, idxs, mi = null) => {
  const cards = idxs.map(i => cardOf(db, hand[i])).filter(Boolean);
  const att = cards.filter(c => cardHasEff(c, 'attach'));
  const core = cards.filter(c => !cardHasEff(c, 'attach'));
  let main = core.reduce((s, c) => s + (c.guts || 0), 0);
  const cd = Number.isInteger(mi) && mi >= 0 && st && st.players[p] && st.players[p].mons[mi] ? st.players[p].mons[mi].costDown : null;
  if (cd && core[0] && Array.isArray(cd.kinds) && cd.kinds.includes(core[0].kind)) main = Math.max(0, main - cd.n);
  if (core[0] && cardHasEff(core[0], 'requires')) main = core[0].guts || 0;
  const fs = st && st.freeSpe;
  if (core[0] && core[0].kind === 'spe' && core[0].user !== 'breeder' && fs && fs.p === p && fs.turn === st.turn) main = 0;
  if (att.some(c => cardHasEff(c, 'attachCostHalf'))) main = Math.ceil(main / 2);
  att.forEach(c => {
    const e = cardEff(c, 'attachCost');
    if (e) main -= e.n;
  });
  if (att.some(c => cardHasEff(c, 'attachFree'))) main = 0;
  const up = core[0] && (core[0].kind === 'pow' || core[0].kind === 'int') && core[0].user !== 'breeder' && st ? cardCostUpOf(st, p, mi) : 0;
  return cardFieldCostOf(st, Math.max(0, main) + up + att.reduce((s, c) => s + (c.guts || 0), 0));
};
const CARD_ATTACH_FLAGS = ['attachNoEvade', 'attachNoGuard', 'attachNoBlockReduce', 'attachNoZeroGuard', 'attachNoGuardIfGuarded', 'attachNoEvadeHybrid'];
const cardAttachMods = cards => {
  const m = {
    add: 0,
    mult: 1,
    flags: {}
  };
  cards.forEach(c => {
    if (!cardHasEff(c, 'attach')) return;
    (c.effects || []).forEach(e => {
      if (e.t === 'attachAdd') m.add += e.n;
      if (e.t === 'attachMult') m.mult *= e.n;
      if (e.t === 'attachSelfIfHit') m.flags.selfIfHit = (m.flags.selfIfHit || 0) + e.n;
      if (CARD_ATTACH_FLAGS.includes(e.t)) m.flags[e.t] = true;
    });
  });
  return m;
};
const cardFieldBanned = (db, st, p, mi, card, idxs, extra = 0, target = null) => {
  if (!st.field || !card) return false;
  const kinds = cardFieldEff(st, 'fieldBanKind');
  if (kinds && mi >= 0 && kinds.kinds.includes(card.kind)) return true;
  const ban = cardFieldEff(st, 'fieldBanDmg');
  if (!ban || !ban.kinds.includes(card.kind)) return false;
  const me = st.players[p];
  const cards = idxs.map(i => cardOf(db, me.hand[i])).filter(Boolean);
  const mods = cardAttachMods(cards);
  const mon = mi >= 0 ? me.mons[mi] : null;
  let mult = mods.mult;
  if (mon && mon.mult && mon.mult.turn === st.turn && mon.mult.kinds.includes(card.kind)) mult *= mon.mult.n;
  if (mon && mon.charge && mon.charge.kinds.includes(card.kind)) mult *= mon.charge.n;
  const mv = cardEff(card, 'multVs');
  if (mv && target && cardMonType(target, st.turn) === mv.type) mult *= mv.n;
  const dmg = Math.max(0, (cardBaseDamage(db, st, p, mi, card, cards) + mods.add + extra) * mult + cardFieldDmgAdd(st, card));
  return ban.max !== undefined && dmg <= ban.max || ban.min !== undefined && dmg >= ban.min;
};
const cardFieldClear = st => {
  if (!st.field) return;
  const f = st.field;
  st.players[f.p].discard.push(f.no);
  st.field = null;
  st.players.forEach(pl => pl.mons.forEach(m => {
    m.fieldType = null;
  }));
};
const cardFieldPlace = (db, st, p, no) => {
  const c = cardOf(db, no);
  const old = st.field ? cardOf(db, st.field.no) : null;
  if (old) cardLog(st, `全体カード「${old.name}」は場から無くなった`);
  cardFieldClear(st);
  st.field = {
    no,
    p,
    effects: (c.effects || []).map(e => ({
      ...e
    }))
  };
  cardLog(st, `全体カード「${c.name}」が場に出た`, {
    kind: 'field'
  });
  cardEvent(st, {
    t: 'field',
    p,
    no
  });
  const ty = cardFieldEff(st, 'fieldType');
  if (ty) st.players.forEach(pl => pl.mons.forEach(m => {
    m.fieldType = ty.type;
  }));
  const dr = cardFieldEff(st, 'fieldDrawOnPlay');
  if (dr) {
    const k = cardDrawN(st, p, dr.n);
    if (k) cardLog(st, `${st.players[p].name}は${k}枚引いた`);
  }
};
const cardPrayWindowOpen = (st, q) => {
  const me = st.players[q];
  return me.hand.length > 0 && me.prayTurn !== st.turn && me.guts.length >= cardFieldCostOf(st, 0);
};
const cardPrayOptions = (db, st) => {
  const pr = st.pendingPray;
  if (!pr) return [];
  const me = st.players[pr.p];
  const out = [];
  const i = me.hand.findIndex(no => {
    const c = cardOf(db, no);
    return c && c.ready && cardHasEff(c, 'pray');
  });
  if (i >= 0 && me.guts.length >= cardGuardCost(st, cardOf(db, me.hand[i]))) out.push({
    type: 'pray',
    hand: [i]
  });
  out.push({
    type: 'pray'
  });
  return out;
};
const cardAttachOk = (db, st, p, mon, main, c) => {
  const w = (cardEff(c, 'attach') || {}).when || {};
  const me = st.players[p];
  if (w.breederMaxGuts !== undefined) return main.user === 'breeder' && !cardHasEff(main, 'attach') && (main.guts || 0) <= w.breederMaxGuts;
  if (!mon || main.user === 'breeder') return false;
  if (!(w.kinds || ['pow', 'int']).includes(main.kind)) return false;
  if (w.area && !cardHasEff(main, 'area')) return false;
  if (w.lifeMax !== undefined && mon.life > w.lifeMax) return false;
  if (w.deckEmpty && me.deck.length) return false;
  if (w.pure && !cardIsPureMon(mon)) return false;
  if (w.subSpe && !(cardIsHybridMon(mon) && main.user === mon.sub)) return false;
  return c.user === 'breeder' ? !me.breederUsed || cardBreederFree(st, p) : cardUsableBy(c, mon);
};
const cardAttachSets = (db, st, p, mon, main, exclude) => {
  const me = st.players[p];
  const idx = me.hand.map((no, j) => ({
    j,
    c: cardOf(db, no)
  })).filter(({
    j,
    c
  }) => !exclude.includes(j) && c && c.ready && cardHasEff(c, 'attach') && cardAttachOk(db, st, p, mon, main, c));
  const out = [[]];
  idx.forEach(a => out.push([a.j]));
  idx.forEach((a, k) => idx.slice(k + 1).forEach(b => {
    if (a.c.name !== b.c.name && !(a.c.user === 'breeder' && b.c.user === 'breeder')) out.push([a.j, b.j]);
  }));
  return out;
};
const cardBindNames = db => [...new Set(Object.values(db.cards).filter(c => c.ready && cardIsGuardKind(c.kind)).map(c => c.name))].sort();
const cardMonCanAttack = (db, st, p, mi, card) => {
  const mon = st.players[p].mons[mi];
  if (!mon || mon.ko) return false;
  if (mon.stunTurn === st.turn) return false;
  if (mon.attacks === 0) return true;
  if (mon.unlimited === st.turn) return true;
  if (mon.bonus && mon.bonus.turn === st.turn && mon.attacks < 1 + mon.bonus.n) return true;
  const prev = cardOf(db, mon.lastCard);
  const chainNow = cardEff(card, 'chain');
  const chainPrev = cardEff(prev, 'chain');
  if (chainNow && chainPrev && chainNow.names.includes(prev.name) && chainPrev.names.includes(card.name)) return true;
  return false;
};
const cardCanTarget = (card, target, turn) => {
  if (!target || target.ko) return false;
  const ty = cardMonType(target, turn);
  const ch = cardEff(card, 'cannotHit');
  if (ch && ch.type === ty) return false;
  const oh = cardEff(card, 'onlyHit');
  if (oh && oh.type !== ty) return false;
  return true;
};
const cardAreaTargets = (st, p, mi, card) => {
  const ar = cardEff(card, 'area');
  const out = [];
  const pushIf = (q, j) => {
    const t = st.players[q].mons[j];
    if (t.ko) return;
    if (ar.only && cardMonType(t, st.turn) !== ar.only) return;
    out.push({
      p: q,
      m: j
    });
  };
  st.players[cardOther(p)].mons.forEach((_, j) => pushIf(cardOther(p), j));
  if (ar.who === 'others') st.players[p].mons.forEach((_, j) => {
    if (j !== mi) pushIf(p, j);
  });
  return out;
};
const cardBreederFree = (st, p) => !!(st.breederFree && st.breederFree.p === p && st.breederFree.turn === st.turn);
const cardTauntsOn = (st, p) => (st.taunts || []).filter(t => t.turn === st.turn && t.by === cardOther(p) && !st.players[t.by].mons[t.m].ko);
const cardTauntOk = (st, p, targets, area) => cardTauntsOn(st, p).every(t => {
  const hits = targets.filter(x => x.p === t.by);
  if (t.mode === 'not') return !hits.some(x => x.m === t.m);
  if (area) return hits.some(x => x.m === t.m) && (!t.noArea || !hits.some(x => x.m !== t.m));
  return hits.every(x => x.m === t.m);
});
const cardFuseOptions = (db, st, p) => {
  const mons = st.players[p].mons;
  const out = [];
  mons.forEach((a, ai) => mons.forEach((b, bi) => {
    if (ai === bi || a.ko || b.ko || a.main || b.main) return;
    Object.values(db.monsters).filter(m => m.main === a.species && m.sub === b.species && m.ready !== false).sort((x, y) => x.no < y.no ? -1 : 1).slice(0, 1).forEach(m => out.push({
      a: ai,
      b: bi,
      no: m.no
    }));
  }));
  return out;
};
const cardEmergeOptions = (db, card) => {
  const sub = card && card.user;
  const out = sub ? Object.values(db.monsters).filter(m => m.sub === sub && m.ready !== false).sort((x, y) => x.no < y.no ? -1 : 1).map(m => m.no) : [];
  if (out.length) return out;
  const e = cardEff(card, 'emerge');
  return e && e.to ? [e.to] : [];
};
const cardSwapMon = (db, mon, no) => {
  const m = cardMonsterOf(db, no);
  Object.assign(mon, {
    no: m.no,
    species: m.species,
    name: m.name,
    main: m.main || null,
    sub: m.sub || null,
    type: m.type,
    life: m.life,
    max: m.life,
    ko: false,
    cocoon: false,
    charge: null,
    mult: null,
    airUntil: -1,
    waterUntil: -1,
    safeUntil: -1,
    noGuardUntil: -1
  });
};
const cardSpeTargets = (db, st, p, mi, card) => {
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  const ua = cardEff(card, 'useWhenAllies');
  if (ua && me.mons.filter(m => !m.ko).length !== ua.n) return [];
  if (cardHasEff(card, 'heal')) return me.mons.map((m, j) => !m.ko && m.life < m.max ? {
    p,
    m: j
  } : null).filter(Boolean);
  if (cardHasEff(card, 'extraAttackTarget')) return me.mons.map((m, j) => !m.ko && m.attacks > 0 && m.stunTurn !== st.turn ? {
    p,
    m: j
  } : null).filter(Boolean);
  if (cardHasEff(card, 'unstunTarget')) return me.mons.map((m, j) => !m.ko && m.stunTurn === st.turn ? {
    p,
    m: j
  } : null).filter(Boolean);
  if (cardHasEff(card, 'stunTarget') || cardHasEff(card, 'liftTarget')) return opp.mons.map((m, j) => !m.ko ? {
    p: cardOther(p),
    m: j
  } : null).filter(Boolean);
  if (cardHasEff(card, 'selfHurt')) return me.mons.map((m, j) => !m.ko ? {
    p,
    m: j
  } : null).filter(Boolean);
  const rv = cardEff(card, 'revive');
  if (rv) return me.mons.map((m, j) => m.ko && m.species === rv.species ? {
    p,
    m: j
  } : null).filter(Boolean);
  if (cardHasEff(card, 'possess')) return me.mons.map((m, j) => m.ko && j !== mi ? {
    p,
    m: j
  } : null).filter(Boolean);
  const self0 = mi >= 0 ? me.mons[mi] : null;
  if (cardHasEff(card, 'emerge') && !(self0 && self0.cocoon)) return [];
  if (cardHasEff(card, 'cocoon') && self0 && self0.cocoon) return [];
  if (cardHasEff(card, 'fuse') && !cardFuseOptions(db, st, p).length) return [];
  const ch = cardEff(card, 'choose');
  if (ch) {
    const n = cardChoiceCands(db, st, p, mi, ch).length - (ch.src === 'hand' ? 1 : 0);
    if (n <= 0) return [];
  }
  if (cardHasEff(card, 'peekPick') && !opp.hand.length) return [];
  return [null];
};
const cardAttackOptions = (db, st) => {
  if (st.phase !== 'main' || st.pending || st.pendingChoice || st.pendingReveal || st.pendingPray || st.winner !== null) return [];
  const p = st.active;
  if (st.lock && st.lock.p === p && st.lock.turn === st.turn) return [];
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  const guts = me.guts.length;
  const out = [];
  me.hand.forEach((no, hi) => {
    const card = cardOf(db, no);
    if (!card || !card.ready || !(cardIsAttackKind(card.kind) || card.kind === 'fld')) return;
    if (cardHasEff(card, 'attach')) return;
    if (card.user === 'breeder') {
      if (me.breederUsed && !cardBreederFree(st, p)) return;
      if (cardHasEff(card, 'rush') && me.playedTurn === st.turn) return;
      cardAttachSets(db, st, p, null, card, [hi]).forEach(att => {
        const hand = [hi, ...att];
        if (cardActionCost(db, st, p, me.hand, hand) > guts) return;
        if (card.kind === 'fld') {
          if (!att.length) out.push({
            type: 'breeder',
            hand,
            target: null
          });
          return;
        }
        if (cardFieldBanned(db, st, p, -1, card, hand)) return;
        if (card.kind === 'spe') {
          if (cardHasEff(card, 'fuse')) {
            cardFuseOptions(db, st, p).forEach(fuse => out.push({
              type: 'breeder',
              hand,
              target: null,
              fuse
            }));
            return;
          }
          cardSpeTargets(db, st, p, -1, card).forEach(target => out.push({
            type: 'breeder',
            hand,
            target
          }));
        } else {
          me.mons.forEach((m, mi) => {
            if (m.ko) return;
            opp.mons.forEach((t, j) => {
              if (cardCanTarget(card, t, st.turn)) out.push({
                type: 'breeder',
                hand,
                mon: mi,
                target: {
                  p: cardOther(p),
                  m: j
                }
              });
            });
          });
        }
      });
      return;
    }
    me.mons.forEach((mon, mi) => {
      const enabler = card.kind === 'pow' ? 'mimic' : card.kind === 'spe' && cardIsHybridMon(mon) && card.user === mon.sub ? 'ancient' : null;
      const mimicIdx = enabler ? me.hand.map((n2, j) => ({
        j,
        c: cardOf(db, n2)
      })).filter(({
        j,
        c
      }) => j !== hi && c && c.ready && cardHasEff(c, enabler) && cardUsableBy(c, mon)).map(x => x.j) : [];
      const byMimic = !cardUsableBy(card, mon) && card.user !== 'breeder' && mimicIdx.length > 0 && !mon.ko;
      if (!cardUsableBy(card, mon) && !byMimic || !cardMonCanAttack(db, st, p, mi, card)) return;
      if (mon.cocoon && !cardHasEff(card, 'emerge')) return;
      const uw = cardEff(card, 'useWhen');
      if (uw && uw.lifeMax !== undefined && mon.life > uw.lifeMax) return;
      const combo = cardEff(card, 'combo');
      const sets = [[hi]];
      if (combo) {
        const others = me.hand.map((n2, j) => ({
          j,
          c: cardOf(db, n2)
        })).filter(({
          j,
          c
        }) => j !== hi && c && combo.names.includes(c.name) && c.name !== card.name && cardUsableBy(c, mon));
        const byName = {};
        others.forEach(o => {
          if (!(o.c.name in byName)) byName[o.c.name] = o.j;
        });
        const names = Object.keys(byName);
        if (names.length >= 1) {
          names.forEach(n => sets.push([hi, byName[n]]));
        }
        if (names.length >= 2) sets.push([hi, byName[names[0]], byName[names[1]]]);
        for (let k = sets.length - 1; k >= 0; k--) if (Math.min(...sets[k]) !== hi) sets.splice(k, 1);
      }
      if (cardHasEff(card, 'pair')) {
        const j = me.hand.findIndex((n2, k) => k > hi && cardOf(db, n2) && cardOf(db, n2).name === card.name);
        if (j >= 0) sets.push([hi, j]);
      }
      const req = cardEff(card, 'requires');
      if (req) {
        const pick = req.names.map(nm => me.hand.findIndex((n2, k) => k !== hi && cardOf(db, n2) && cardOf(db, n2).name === nm && cardUsableBy(cardOf(db, n2), mon)));
        sets.splice(0, sets.length);
        if (pick.every(k => k >= 0)) sets.push([hi, ...pick]);
      }
      const withAttach = [];
      sets.forEach(s => {
        cardAttachSets(db, st, p, mon, card, s).forEach(att => {
          if (mon.cocoon && att.length) return;
          if (!byMimic || att.some(a => mimicIdx.includes(a))) withAttach.push([...s, ...att]);
        });
      });
      const tossSets = idxs => {
        if (!cardHasEff(card, 'tossBonus')) return [undefined];
        const rest = me.hand.map((_, j) => j).filter(j => !idxs.includes(j)).slice(0, 6);
        const out2 = [];
        for (let bits = 0; bits < 1 << rest.length; bits++) out2.push(rest.filter((_, k) => bits & 1 << k));
        return out2;
      };
      withAttach.forEach(idxs => {
        const cost = cardActionCost(db, st, p, me.hand, idxs, mi);
        if (cost > guts) return;
        if (cardHasEff(card, 'tossBonus')) {
          tossSets(idxs).forEach(toss => {
            if (cardFieldBanned(db, st, p, mi, card, idxs, toss.length)) return;
            opp.mons.forEach((t, j) => {
              if (cardCanTarget(card, t, st.turn) && cardTauntOk(st, p, [{
                p: cardOther(p),
                m: j
              }], false)) out.push({
                type: 'attack',
                mon: mi,
                hand: idxs,
                target: {
                  p: cardOther(p),
                  m: j
                },
                toss
              });
            });
          });
          return;
        }
        const byTarget = cardHasEff(card, 'multVs') && !cardHasEff(card, 'area') && !cardHasEff(card, 'split');
        if (!byTarget && cardFieldBanned(db, st, p, mi, card, idxs)) return;
        if (card.kind === 'spe') {
          const forms = cardHasEff(card, 'form') ? ['air', 'ground'] : [undefined];
          const emerges = cardHasEff(card, 'emerge') ? cardEmergeOptions(db, card) : [null];
          cardSpeTargets(db, st, p, mi, card).forEach(target => forms.forEach(form => emerges.forEach(emerge => {
            const o = form ? {
              type: 'attack',
              mon: mi,
              hand: idxs,
              target,
              form
            } : {
              type: 'attack',
              mon: mi,
              hand: idxs,
              target
            };
            if (emerge) o.emerge = emerge;
            out.push(o);
          })));
          return;
        }
        if (cardHasEff(card, 'area')) {
          const at = cardAreaTargets(st, p, mi, card);
          if (at.some(t => t.p !== p) && cardTauntOk(st, p, at, true)) out.push({
            type: 'attack',
            mon: mi,
            hand: idxs,
            target: null
          });
          return;
        }
        if (cardHasEff(card, 'split')) {
          const alive = opp.mons.map(t => cardCanTarget(card, t, st.turn));
          cardSplits(card.damage || 0, alive).forEach(sp => {
            const ts = sp.map((x, j) => x > 0 ? {
              p: cardOther(p),
              m: j
            } : null).filter(Boolean);
            if (cardTauntOk(st, p, ts, false)) out.push({
              type: 'attack',
              mon: mi,
              hand: idxs,
              target: null,
              split: sp
            });
          });
          return;
        }
        opp.mons.forEach((t, j) => {
          if (cardCanTarget(card, t, st.turn) && cardTauntOk(st, p, [{
            p: cardOther(p),
            m: j
          }], false) && !(byTarget && cardFieldBanned(db, st, p, mi, card, idxs, 0, t))) out.push({
            type: 'attack',
            mon: mi,
            hand: idxs,
            target: {
              p: cardOther(p),
              m: j
            }
          });
        });
      });
    });
  });
  return out;
};
const cardGuardOptions = (db, st) => {
  const pd = st.pending;
  if (!pd || st.winner !== null) return [];
  const q = pd.defender;
  const me = st.players[q];
  const tgt = pd.targets[pd.ti];
  if (!tgt) return [];
  const target = st.players[tgt.p].mons[tgt.m];
  const atkCard = cardOf(db, pd.main);
  const forbid = st.forbid[q] || [];
  const fl = pd.flags || {};
  if (fl.attachNoGuard) return [];
  if (pd.redirected) return [];
  const isArea = cardHasEff(atkCard, 'area');
  const atkMon0 = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const pride = !!cardFieldEff(st, 'fieldPurePride') && atkMon0 && cardIsPureMon(atkMon0) && !cardIsPureMon(target);
  const evadeBlocked = cardHasEff(atkCard, 'noEvade') || pd.noEvade || fl.attachNoEvade;
  const guts = me.guts.length;
  const out = [];
  const guardedNow = m => fl.attachNoGuardIfGuarded && m.guardTurn === st.turn || m.noGuardUntil >= st.turn || !!m.cocoon;
  me.hand.forEach((no, hi) => {
    const c = cardOf(db, no);
    if (!c || !c.ready || !cardIsGuardKind(c.kind)) return;
    if (forbid.includes(c.kind)) return;
    if (cardGuardCost(st, c) > guts) return;
    if (pride && c.kind === 'dge') return;
    if (fl.attachNoZeroGuard && cardGuardCost(st, c) === 0) return;
    if (fl.bind && c.name === fl.bind) return;
    if (cardHasEff(c, 'liftAllies') || cardHasEff(c, 'waterAll')) {
      if (tgt.p === q) me.mons.forEach((m, mi) => {
        if (cardUsableBy(c, m) && !guardedNow(m)) out.push({
          type: 'guard',
          hand: hi,
          mon: mi
        });
      });
      return;
    }
    if (cardHasEff(c, 'shield')) {
      if (pd.shield !== null && pd.shield !== undefined) return;
      me.mons.forEach((m, mi) => {
        if (mi !== tgt.m && tgt.p === q && cardUsableBy(c, m) && !guardedNow(m)) out.push({
          type: 'guard',
          hand: hi,
          mon: mi
        });
      });
      return;
    }
    if (cardHasEff(c, 'redirect')) {
      if (tgt.p !== q || isArea || !['pow', 'int'].includes(atkCard.kind) || !cardUsableBy(c, target) || guardedNow(target)) return;
      me.mons.forEach((m, j) => {
        if (j !== tgt.m && !m.ko) out.push({
          type: 'guard',
          hand: hi,
          mon: tgt.m,
          to: j
        });
      });
      return;
    }
    if (cardHasEff(c, 'evadeAll')) {
      if (tgt.p === q && isArea && !pd.evadeAll && !evadeBlocked && !(fl.attachNoEvadeHybrid && !cardIsPureMon(target)) && cardUsableBy(c, target) && !guardedNow(target)) out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
    const en = cardEff(c, 'endure') || cardEff(c, 'takeMult');
    if (en) {
      if (tgt.p === q && en.kinds.includes(atkCard.kind) && cardUsableBy(c, target) && !guardedNow(target)) out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
    if (cardHasEff(c, 'noGutsLoss')) {
      if (tgt.p === q && cardHasEff(atkCard, 'gutsLossOnHit') && !pd.noGutsLoss && cardUsableBy(c, target) && !guardedNow(target)) out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
    if (cardHasEff(c, 'cover')) {
      if (pd.cover !== null && pd.cover !== undefined) return;
      me.mons.forEach((m, mi) => {
        if (mi !== tgt.m && tgt.p === q && cardUsableBy(c, m) && !guardedNow(m)) out.push({
          type: 'guard',
          hand: hi,
          mon: mi
        });
      });
      return;
    }
    if (tgt.p !== q || !cardUsableBy(c, target) || guardedNow(target)) return;
    const ev = cardEff(c, 'evade');
    if (ev) {
      if (pd.evaded) return;
      if (cardHasEff(atkCard, 'noEvade') || pd.noEvade || fl.attachNoEvade) return;
      if (fl.attachNoEvadeHybrid && !cardIsPureMon(target)) return;
      if (!ev.kinds.includes(atkCard.kind)) return;
      if (ev.minGuts && pd.cost < ev.minGuts) return;
      out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
    const re = cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll');
    if (re) {
      if (re.kinds.includes(atkCard.kind) && !cardHasEff(atkCard, 'noBlockReduce') && !fl.attachNoBlockReduce) out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
    const rf = cardEff(c, 'reflect');
    if (rf) {
      if (rf.kinds.includes(atkCard.kind) && !pd.reflect) out.push({
        type: 'guard',
        hand: hi,
        mon: tgt.m
      });
      return;
    }
  });
  return out;
};
const cardLegalActions = (db, st) => {
  if (st.winner !== null) return [];
  if (st.phase === 'setup') return [{
    type: 'setupGuts',
    hand: []
  }];
  if (st.pendingPray) return cardPrayOptions(db, st);
  if (st.pendingReveal) return [{
    type: 'reveal'
  }];
  if (st.pendingChoice) return st.pendingChoice.cands.map(i => ({
    type: 'choose',
    pick: i
  }));
  if (st.pending) return [...cardGuardOptions(db, st), {
    type: 'pass'
  }];
  if (st.phase === 'main') return [...cardAttackOptions(db, st), {
    type: 'endAttacks'
  }];
  if (st.phase === 'guts') return [{
    type: 'guts',
    hand: []
  }];
  return [];
};
const cardCanBackToAttack = st => !!st && st.winner === null && st.phase === 'guts' && !st.pending && !st.pendingDiscard && !st.pendingChoice && !st.pendingPray && !st.pendingReveal && st.noBackTurn !== st.turn;
const cardDecider = st => st.pendingPray ? st.pendingPray.p : st.pendingReveal ? st.pendingReveal.p : st.pendingChoice ? st.pendingChoice.p : st.pending ? st.pending.defender : st.active;
const cardUseWho = (db, st, p, mi, cardNo) => {
  const c = cardOf(db, cardNo);
  const pl = st.players[p];
  const mon = mi >= 0 ? pl.mons[mi] : null;
  if (c && c.user === 'breeder') return {
    who: pl.name,
    by: mon ? mon.name : ''
  };
  return {
    who: mon ? mon.name : pl.name,
    by: ''
  };
};
const cardUseText = (db, st, p, mi, cards) => {
  const l = cardUseWho(db, st, p, mi, cards[0]);
  return `${l.who}の「${cards.map(n => (cardOf(db, n) || {}).name || '').join('＋')}」${l.by ? `(${l.by}で)` : ''}`;
};
const cardBaseDamage = (db, st, p, mi, main, cards, discard = st.players[p].discard) => {
  let dmg = main.damage || 0;
  const combo = cardEff(main, 'combo');
  if (combo) {
    const kinds = new Set(cards.filter(c => combo.names.includes(c.name)).map(c => c.name)).size;
    if (combo.table[kinds]) dmg = combo.table[kinds];
  }
  const pair = cardEff(main, 'pair');
  if (pair && cards.filter(c => c.name === main.name).length >= 2) dmg = pair.dmg;
  const me = st.players[p];
  const bd = cardEff(main, 'bonusDiscard');
  if (bd) dmg += discard.map(no => cardOf(db, no)).filter(c => c && c.user === bd.user && cardIsAttackKind(c.kind)).length;
  const mon = mi >= 0 ? me.mons[mi] : null;
  if (cardHasEff(main, 'bonusLost') && mon) dmg += mon.max - mon.life;
  return dmg;
};
const cardSplits = (total, alive) => {
  const out = [];
  const rec = (i, left, cur) => {
    if (i === 3) {
      if (left === 0) out.push(cur.slice());
      return;
    }
    if (!alive[i]) {
      cur.push(0);
      rec(i + 1, left, cur);
      cur.pop();
      return;
    }
    for (let k = left; k >= 0; k--) {
      cur.push(k);
      rec(i + 1, left - k, cur);
      cur.pop();
    }
  };
  rec(0, total, []);
  return out.filter(sp => sp.some(x => x > 0));
};
const cardStartAttack = (db, st, act) => {
  const p = st.active;
  const me = st.players[p];
  const isBreeder = act.type === 'breeder';
  const mainNo = me.hand[act.hand[0]];
  const main = cardOf(db, mainNo);
  const cost = cardActionCost(db, st, p, me.hand, act.hand, isBreeder ? null : act.mon);
  const tossIdx = cardHasEff(main, 'tossBonus') && Array.isArray(act.toss) ? [...new Set(act.toss)].filter(i => Number.isInteger(i) && i >= 0 && i < me.hand.length && !act.hand.includes(i)) : [];
  const used = cardTakeFromHand(st, p, act.hand);
  const tossed = cardTakeFromHand(st, p, tossIdx.map(i => i - act.hand.filter(h => h < i).length));
  const discardBefore = me.discard.slice();
  cardPayGuts(st, p, cost);
  me.playedTurn = st.turn;
  const mi = isBreeder ? act.mon !== undefined ? act.mon : -1 : act.mon;
  const mon = mi >= 0 ? me.mons[mi] : null;
  if (isBreeder || used.some(n => {
    const c = cardOf(db, n);
    return c && c.user === 'breeder';
  })) me.breederUsed = true;
  if (!isBreeder) {
    mon.attacks += 1;
    mon.lastCard = mainNo;
  }
  if (mon && mon.costDown && Array.isArray(mon.costDown.kinds) && mon.costDown.kinds.includes(main.kind)) mon.costDown = null;
  cardLog(st, cardUseText(db, st, p, mi, used), {
    kind: 'use',
    p,
    cards: used
  });
  cardEvent(st, {
    t: 'use',
    p,
    mon: mi,
    cards: used,
    target: act.target || null
  });
  if (tossed.length) {
    me.discard.push(...tossed);
    cardLog(st, `${me.name}は手札を${tossed.length}枚捨てた`);
  }
  if (main.kind === 'fld') {
    const q = cardOther(p);
    if (cardPrayWindowOpen(st, q)) {
      st.pendingPray = {
        p: q,
        by: p,
        no: mainNo
      };
      return;
    }
    cardFieldPlace(db, st, p, mainNo);
    return;
  }
  if (main.kind === 'spe') {
    cardApplySpecial(db, st, p, mi, main, act.target, act);
    me.discard.push(...used);
    return;
  }
  let dmg = cardBaseDamage(db, st, p, mi, main, used.map(n => cardOf(db, n)).filter(Boolean), discardBefore);
  const mods = cardAttachMods(used.map(n => cardOf(db, n)).filter(Boolean));
  dmg += mods.add + tossed.length;
  let mult = mods.mult;
  if (mon && mon.mult && mon.mult.turn === st.turn && mon.mult.kinds.includes(main.kind)) {
    mult *= mon.mult.n;
    mon.mult = null;
  }
  if (mon && mon.charge && mon.charge.kinds.includes(main.kind)) {
    mult *= mon.charge.n;
    mon.charge = null;
  }
  const split = cardHasEff(main, 'split') && Array.isArray(act.split) ? act.split.slice() : null;
  if (split && mods.add) {
    const k = split.findIndex(x => x > 0);
    split[k] += mods.add;
  }
  const targets = split ? split.map((x, j) => x > 0 ? {
    p: cardOther(p),
    m: j
  } : null).filter(Boolean) : cardHasEff(main, 'area') ? cardAreaTargets(st, p, mi, main) : [act.target];
  st.pending = {
    attacker: p,
    defender: cardOther(p),
    mon: mi,
    main: mainNo,
    used,
    cost,
    base: dmg,
    mult,
    targets,
    ti: 0,
    shares: split,
    evaded: false,
    reduce: 0,
    reduceHalf: false,
    reduceAll: false,
    reflect: null,
    cover: null,
    hitAny: false,
    evadedAny: false,
    results: [],
    flags: {
      ...mods.flags,
      bind: act.bind || null
    }
  };
  cardAdvancePending(db, st);
};
const cardAdvancePending = (db, st) => {
  const pd = st.pending;
  while (pd && pd.ti < pd.targets.length) {
    const t = pd.targets[pd.ti];
    pd.defender = t.p;
    if (t.p === pd.attacker) {
      cardResolveTarget(db, st);
      continue;
    }
    return;
  }
  if (pd) cardFinishAttack(db, st);
};
const cardResolveTarget = (db, st) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  let t = pd.targets[pd.ti];
  if (pd.cover !== null && pd.cover !== undefined) t = {
    p: t.p,
    m: pd.cover
  };
  if (pd.shield !== null && pd.shield !== undefined && t.p === pd.defender && !st.players[t.p].mons[pd.shield].ko) t = {
    p: t.p,
    m: pd.shield
  };
  const target = st.players[t.p].mons[t.m];
  let dmg = (pd.shares ? pd.shares[pd.targets[pd.ti].m] : pd.base) * pd.mult;
  const mv = cardEff(main, 'multVs');
  if (mv && cardMonType(target, st.turn) === mv.type) dmg *= mv.n;
  const baseDmg = dmg > 0 ? Math.max(0, dmg + cardFieldDmgAdd(st, main)) : dmg;
  if (pd.takeMult) dmg *= pd.takeMult;
  const ar = cardEff(main, 'area');
  const missed = t.p !== pd.attacker && (!cardCanTarget(main, target, st.turn) || ar && ar.only && cardMonType(target, st.turn) !== ar.only);
  if (missed) dmg = 0;
  const atkMon1 = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const noEvadeHere = !cardIsPureMon(target) && (!!cardFieldEff(st, 'fieldPurePride') && atkMon1 && cardIsPureMon(atkMon1) || !!(pd.flags || {}).attachNoEvadeHybrid);
  const evaded = pd.evaded || pd.evadeAll && t.p !== pd.attacker && !noEvadeHere;
  if (evaded) dmg = cardHasEff(main, 'halfOnEvade') ? Math.ceil(dmg / 2) : 0;
  if (!cardHasEff(main, 'noBlockReduce') && !(pd.flags || {}).attachNoBlockReduce) {
    if (pd.reduceAll) dmg = 0;
    if (pd.reduceHalf) dmg -= Math.floor(dmg / 2);
    dmg = Math.max(0, dmg - pd.reduce);
  }
  if (dmg > 0) dmg = Math.max(0, dmg + cardFieldDmgAdd(st, main));
  let reflected = 0;
  if (pd.reflect) {
    if (pd.reflect.keep) {
      reflected = Math.floor(dmg * pd.reflect.frac);
      dmg -= reflected;
    } else {
      reflected = dmg;
      dmg = 0;
    }
  }
  if (cardHasEff(main, 'nonLethal')) dmg = Math.max(0, Math.min(dmg, target.life - 1));
  if (pd.endure && dmg >= target.life && target.life > 0) dmg = target.life - 1;
  if (target.safeUntil >= st.turn) dmg = 0;
  const lifeBefore = target.life;
  target.life = Math.max(0, target.life - dmg);
  if (dmg > 0) target.charge = null;
  const guarded = pd.reduce > 0 || pd.reduceHalf || pd.reduceAll || !!pd.reflect || pd.cover !== null;
  const res = {
    p: t.p,
    m: t.m,
    dmg,
    evaded,
    reflected
  };
  pd.results.push(res);
  cardEvent(st, {
    t: 'hit',
    p: t.p,
    m: t.m,
    dmg,
    base: baseDmg,
    evaded,
    guarded,
    card: pd.main
  });
  cardLog(st, missed ? `${target.name}には当たらなかった` : evaded && dmg === 0 ? `${target.name}は回避した` : `${target.name}に${dmg}ダメージ${evaded ? '(回避されても半分)' : ''}`, {
    kind: 'hit',
    ...(!missed && (evaded || guarded) && baseDmg !== dmg ? {
      from: baseDmg,
      to: dmg
    } : {})
  });
  const atkMon = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  if (dmg > 0) {
    pd.hitAny = true;
    const gl = cardEff(main, 'gutsLossOnHit');
    if (gl && t.p !== pd.attacker && !pd.noGutsLoss) {
      const k = cardLoseGuts(st, t.p, gl.n);
      if (k) cardLog(st, `${st.players[t.p].name}はガッツを${k}失った`);
    }
    if (cardHasEff(main, 'stunOnHit')) {
      target.stunTurn = st.turn + 1;
      cardLog(st, `${target.name}は次のターン攻撃できない`);
    }
    const cu = cardEff(main, 'costUpOnHit');
    if (cu && t.p !== pd.attacker && !target.ko && target.life > 0) {
      const prev = target.costUp && target.costUp.turn === st.turn + 1 ? target.costUp.n : 0;
      target.costUp = {
        turn: st.turn + 1,
        n: Math.max(prev, cu.n)
      };
      cardLog(st, `${target.name}は次のターン、ちから技・かしこさ技のガッツ+${target.costUp.n}`);
    }
    const gd = cardEff(main, 'gutsFromDiscard');
    if (gd && t.p !== pd.attacker && !pd.gutsFromDiscardDone) {
      pd.gutsFromDiscardDone = true;
      const k = cardDiscardToGuts(st, pd.attacker, gd.n);
      if (k) cardLog(st, `${st.players[pd.attacker].name}は捨て札から${k}枚をガッツにした`);
    }
    if (cardHasEff(main, 'safeOnHit') && t.p !== pd.attacker && atkMon && !atkMon.ko && !(atkMon.safeUntil >= st.turn + 1)) {
      atkMon.safeUntil = st.turn + 1;
      cardLog(st, `${atkMon.name}は次の自分のターンまでダメージを受けない`);
    }
    const nc = cardEff(main, 'nextOwnCost');
    if (nc && t.p !== pd.attacker && atkMon && !atkMon.ko && !(atkMon.costDown && atkMon.costDown.n >= nc.n)) {
      atkMon.costDown = {
        kinds: nc.kinds || ['int'],
        n: nc.n
      };
      cardLog(st, `${atkMon.name}が次に使う${(nc.kinds || ['int']).includes('pow') ? 'ちから' : 'かしこさ'}技のガッツが${nc.n}少なくなる`);
    }
    if (cardHasEff(main, 'drain') && atkMon && !atkMon.ko) {
      const h = Math.min(lifeBefore - target.life, atkMon.max - atkMon.life);
      atkMon.life += h;
      if (h) cardLog(st, `${atkMon.name}はライフを${h}回復`);
    }
  }
  if (!evaded || cardHasEff(main, 'halfOnEvade')) {
    if (!evaded) pd.hitAnyNotEvaded = true;
  }
  if (evaded) pd.evadedAny = true;
  if (atkMon && atkMon.safeUntil >= st.turn) reflected = 0;
  if (reflected > 0 && atkMon && !atkMon.ko) {
    atkMon.life = Math.max(0, atkMon.life - reflected);
    atkMon.charge = null;
    cardEvent(st, {
      t: 'hit',
      p: pd.attacker,
      m: pd.mon,
      dmg: reflected,
      reflect: true
    });
    cardLog(st, `${reflected}ダメージをはね返した`);
    if (atkMon.life <= 0) cardKo(st, pd.attacker, pd.mon);
  }
  if (target.life <= 0 && !target.ko) cardKo(st, t.p, t.m);
  pd.ti += 1;
  pd.evaded = false;
  pd.reduce = 0;
  pd.reduceHalf = false;
  pd.reduceAll = false;
  pd.reflect = null;
  pd.cover = null;
  pd.noEvade = false;
  pd.redirected = false;
  pd.endure = false;
  pd.takeMult = 0;
  pd.guardCards = [];
};
const cardKo = (st, p, m) => {
  const mon = st.players[p].mons[m];
  mon.ko = true;
  mon.life = 0;
  mon.costDown = null;
  cardLog(st, `${mon.name}はKOされた`, {
    kind: 'ko'
  });
  cardEvent(st, {
    t: 'ko',
    p,
    m
  });
};
const cardFinishAttack = (db, st) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  const me = st.players[pd.attacker];
  const atkMon = pd.mon >= 0 ? me.mons[pd.mon] : null;
  let self = 0;
  const sh = cardEff(main, 'selfDamageIfHit');
  if (sh && pd.results.some(r => !r.evaded)) self += sh.n;
  const se = cardEff(main, 'selfDamageIfEvaded');
  if (se && pd.results.some(r => r.evaded)) self += se.n;
  const sa = cardEff(main, 'selfDamage');
  if (sa) self += sa.n;
  if (pd.flags && pd.flags.selfIfHit && pd.results.some(r => !r.evaded)) self += pd.flags.selfIfHit;
  if (atkMon && atkMon.safeUntil >= st.turn) self = 0;
  if (self > 0 && atkMon && !atkMon.ko) {
    atkMon.life = Math.max(0, atkMon.life - self);
    atkMon.charge = null;
    cardEvent(st, {
      t: 'hit',
      p: pd.attacker,
      m: pd.mon,
      dmg: self,
      self: true
    });
    cardLog(st, `${atkMon.name}も${self}ダメージを受けた`);
    if (atkMon.life <= 0) cardKo(st, pd.attacker, pd.mon);
  }
  if (cardHasEff(main, 'toGutsOnHit') && pd.results.some(r => r.dmg > 0 && r.p !== pd.attacker)) {
    const k = pd.used.indexOf(pd.main);
    me.discard.push(...pd.used.filter((_, i) => i !== k));
    me.guts.push(pd.main);
    cardLog(st, `「${main.name}」はガッツになった`);
  } else if (cardHasEff(main, 'returnOnHit') && pd.results.some(r => r.dmg > 0 && r.p !== pd.attacker)) {
    const k = pd.used.indexOf(pd.main);
    me.discard.push(...pd.used.filter((_, i) => i !== k));
    me.hand.push(pd.main);
    cardLog(st, `「${main.name}」は手札に戻った`);
  } else me.discard.push(...pd.used);
  st.pending = null;
  cardCheckWin(st, pd.attacker);
};
const cardCheckWin = (st, attacker) => {
  const dead = st.players.map(pl => pl.mons.every(m => m.ko));
  if (dead[0] && dead[1]) cardGameOver(st, attacker, '同時にKO(攻撃した側の勝ち)');else if (dead[0]) cardGameOver(st, 1, '全員KO');else if (dead[1]) cardGameOver(st, 0, '全員KO');
};
const cardApplySpecial = (db, st, p, mi, card, target, act = {}) => {
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  (card.effects || []).forEach(e => {
    if (e.t === 'draw') {
      const k = cardDrawN(st, p, e.n);
      cardLog(st, `${me.name}は${k}枚引いた`);
    }
    if (e.t === 'gutsFromDiscardNow') {
      const k = cardDiscardToGuts(st, p, e.n);
      cardLog(st, `${me.name}は捨て札から${k}枚をガッツにした`);
    }
    if (e.t === 'peekHand') {
      cardEvent(st, {
        t: 'peek',
        p,
        hand: opp.hand.slice()
      });
      cardLog(st, `${me.name}は相手の手札を見た`);
    }
    if (e.t === 'discardOpp') {
      st.pendingDiscard = {
        p: cardOther(p),
        n: Math.min(e.n, opp.hand.length)
      };
      if (!st.pendingDiscard.n) st.pendingDiscard = null;
    }
    if (e.t === 'heal' && target) {
      const m = me.mons[target.m];
      const h = Math.min(e.n, m.max - m.life);
      m.life += h;
      cardEvent(st, {
        t: 'heal',
        p,
        m: target.m,
        n: h
      });
      cardLog(st, `${m.name}のライフが${h}回復`);
    }
    if (e.t === 'gutsGuard') {
      me.gutsGuardUntil = st.turn + 1;
      cardLog(st, `${me.name}は次のターンまでガッツを減らされない`);
    }
    if (e.t === 'charge' && mi >= 0) {
      me.mons[mi].charge = {
        kinds: e.kinds,
        n: e.n
      };
      cardLog(st, `${me.mons[mi].name}は次の${e.kinds.includes('pow') ? 'ちから' : 'かしこさ'}技のダメージが${e.n}倍`);
    }
    const self = mi >= 0 ? me.mons[mi] : null;
    const tm = target ? st.players[target.p].mons[target.m] : null;
    const addBonus = (m, n) => {
      m.bonus = {
        turn: st.turn,
        n: (m.bonus && m.bonus.turn === st.turn ? m.bonus.n : 0) + n
      };
    };
    if (e.t === 'extraAttack' && self) {
      addBonus(self, e.n);
      cardLog(st, `${self.name}はこのターン、もう${e.n}回攻撃できる`);
    }
    if (e.t === 'extraAttackTarget' && tm) {
      addBonus(tm, e.n);
      cardLog(st, `${tm.name}はもう${e.n}回攻撃できる`);
    }
    if (e.t === 'unstunTarget' && tm) {
      tm.stunTurn = -1;
      cardLog(st, `${tm.name}は攻撃できるようになった`);
    }
    if (e.t === 'liftTarget' && tm) {
      tm.airUntil = Math.max(tm.airUntil, st.turn);
      cardLog(st, `${tm.name}はこのターン空中になった`);
    }
    if (e.t === 'unlimitedAttacks' && self) {
      self.unlimited = st.turn;
      cardLog(st, `${self.name}はこのターン、技を何枚でも出せる`);
    }
    if (e.t === 'breederUnlimited') {
      st.breederFree = {
        p,
        turn: st.turn
      };
      cardLog(st, `このターン、${me.name}はブリーダーのカードを何枚でも出せる`);
    }
    if (e.t === 'taunt' && self) {
      st.taunts = [...(st.taunts || []).filter(t => t.turn >= st.turn), {
        by: p,
        m: mi,
        mode: e.mode,
        noArea: !!e.noArea,
        turn: st.turn + 1
      }];
      cardLog(st, e.mode === 'not' ? `相手は次のターン、${self.name}に当たる技を出せない` : `相手は次のターン、${self.name}を狙う技しか出せない`);
    }
    if (e.t === 'costUpAll') {
      const prev = opp.costUpAll && opp.costUpAll.turn === st.turn + 1 ? opp.costUpAll.n : 0;
      opp.costUpAll = {
        turn: st.turn + 1,
        n: Math.max(prev, e.n)
      };
      cardLog(st, `次のターン、${opp.name}の水中にいないモンスターは、ちから技・かしこさ技のガッツ+${opp.costUpAll.n}`);
    }
    if (e.t === 'stunAllEnemies') {
      opp.mons.forEach(m => {
        if (!m.ko) m.stunTurn = st.turn + 1;
      });
      cardLog(st, '相手のモンスターは全員、次のターン攻撃できない');
    }
    if (e.t === 'stunTarget' && tm) {
      tm.stunTurn = st.turn + 1;
      cardLog(st, `${tm.name}は次のターン攻撃できない`);
    }
    if (e.t === 'skipTurn') {
      st.skip = cardOther(p);
      cardLog(st, `${opp.name}の次のターンを飛ばす`);
    }
    if (e.t === 'rage' && self) {
      self.noGuardUntil = st.turn + 1;
      self.mult = {
        turn: st.turn + 2,
        kinds: ['pow', 'int'],
        n: 2
      };
      cardLog(st, `${self.name}は次のターンまで守れない。次のターンの技は2倍`);
    }
    if (e.t === 'revive' && tm && tm.ko) {
      tm.ko = false;
      tm.life = Math.min(e.life, tm.max);
      tm.stunTurn = st.turn;
      tm.attacks = 0;
      cardLog(st, `${tm.name}がライフ${tm.life}で戻った(このターンは攻撃できない)`);
    }
    if (e.t === 'possess' && self && !self.ko && tm && tm.ko && tm !== self) {
      const n = self.life;
      tm.ko = false;
      tm.life = Math.max(1, Math.min(n, tm.max));
      tm.stunTurn = st.turn;
      tm.attacks = 0;
      cardLog(st, `${self.name}が${tm.name}にのりうつった(${tm.name}はライフ${tm.life}で戻った。このターンは攻撃できない)`);
      cardKo(st, p, mi);
    }
    if (e.t === 'cocoon' && self) {
      self.cocoon = true;
      cardLog(st, `${self.name}はまゆになった(羽化のほかは出せない)`);
    }
    if (e.t === 'emerge' && self && self.cocoon) {
      const from = self.name;
      cardSwapMon(db, self, typeof act.emerge === 'string' ? act.emerge : e.to);
      cardLog(st, `${from}は${self.name}になった(ライフ${self.life})`);
    }
    if (e.t === 'fuse' && act.fuse) {
      const f = act.fuse;
      const a = me.mons[f.a],
        b = me.mons[f.b];
      cardKo(st, p, f.a);
      cardKo(st, p, f.b);
      cardSwapMon(db, a, f.no);
      a.stunTurn = st.turn;
      a.attacks = 0;
      cardLog(st, `${b.name}と合体して、${a.name}が出た(このターンは攻撃できない)`);
    }
    if (e.t === 'safe' && self) {
      self.safeUntil = st.turn + 1;
      cardLog(st, `${self.name}は次のターンまでダメージを受けない`);
    }
    if (e.t === 'form' && self && (act.form === 'air' || act.form === 'ground')) {
      self.type = act.form;
      cardLog(st, `${self.name}は${act.form === 'air' ? '空中' : '地上'}になった`);
    }
    if (e.t === 'choose') {
      const cands = cardChoiceCands(db, st, p, mi, e);
      if (cands.length) st.pendingChoice = {
        p,
        src: e.src,
        then: e.then,
        cands,
        card: card.no
      };else cardLog(st, '選べるカードが無かった');
    }
    if (e.t === 'peekPick') {
      if (opp.hand.length) {
        st.pendingReveal = {
          p: cardOther(p),
          next: {
            p,
            src: 'oppHand',
            then: 'oppDiscard',
            card: card.no
          }
        };
        cardLog(st, `${opp.name}は手札を見せる`);
      }
    }
    if (e.t === 'rush') {
      let k = 0;
      for (let i = 0; i < e.n && me.deck.length; i++) {
        me.guts.push(me.deck.pop());
        k += 1;
      }
      st.lock = {
        p,
        turn: st.turn
      };
      cardLog(st, `${me.name}は山札の上から${k}枚をガッツにした。このターンはもう出せない`);
    }
    if (e.t === 'lastWish' && self) {
      const n = self.life;
      cardKo(st, p, mi);
      const k = Math.min(n, me.discard.length);
      me.guts.push(...me.discard.splice(me.discard.length - k, k));
      cardLog(st, `捨て札から${k}枚をガッツにした`);
      cardCheckWin(st, p);
    }
    if (e.t === 'gutsZeroBoth') {
      me.discard.push(...me.guts.splice(0));
      const k = cardLoseGuts(st, cardOther(p), 'all');
      cardLog(st, `お互いのガッツが0になった${k === 0 && opp.guts.length ? '(相手は精神集中で減らない)' : ''}`);
    }
    if (e.t === 'deckToGuts') {
      const k = me.deck.length;
      me.guts.push(...me.deck.splice(0));
      cardLog(st, `山札の${k}枚を全部ガッツにした`);
    }
    if (e.t === 'oppHandToDeckBottom') {
      const k = opp.hand.length;
      opp.deck.unshift(...opp.hand.splice(0));
      cardLog(st, `${opp.name}の手札${k}枚を山札の1番下へ`);
    }
    if (e.t === 'oppDraw') {
      const k = cardDrawN(st, cardOther(p), e.n);
      cardLog(st, `${opp.name}は${k}枚引いた`);
    }
    if (e.t === 'gutsToDeckShuffle') {
      const k = me.guts.length;
      me.deck.push(...me.guts.splice(0));
      cardReshuffle(st, p);
      cardLog(st, `${me.name}はガッツ${k}枚を山札に戻して切った`);
    }
    if (e.t === 'selfHurt' && tm && tm.safeUntil >= st.turn) cardLog(st, `${tm.name}はダメージを受けない(ぬいぐるみ)`);else if (e.t === 'selfHurt' && tm) {
      tm.life = Math.max(0, tm.life - e.n);
      tm.charge = null;
      cardEvent(st, {
        t: 'hit',
        p: target.p,
        m: target.m,
        dmg: e.n,
        self: true
      });
      cardLog(st, `${tm.name}のライフが${e.n}減った`);
      if (tm.life <= 0) {
        cardKo(st, target.p, target.m);
        cardCheckWin(st, p);
      }
    }
    if (e.t === 'oppGutsLoss') {
      const k = cardLoseGuts(st, cardOther(p), e.n);
      cardLog(st, `${opp.name}はガッツを${k}失った`);
    }
    if (e.t === 'refresh') {
      const k = me.hand.length;
      me.discard.push(...me.hand.splice(0));
      cardDrawN(st, p, k);
      cardLog(st, `${me.name}は手札を${k}枚捨てて、引き直した`);
    }
    if (e.t === 'millOpp') {
      let k = 0;
      for (let i = 0; i < e.n && opp.deck.length; i++) {
        opp.discard.push(opp.deck.pop());
        k += 1;
      }
      cardLog(st, `${opp.name}の山札を${k}枚捨て札にした`);
    }
    if (e.t === 'discardBothHands') {
      me.discard.push(...me.hand.splice(0));
      opp.discard.push(...opp.hand.splice(0));
      cardLog(st, 'お互いの手札を全部捨てた');
    }
    if (e.t === 'freeSpeThisTurn') {
      st.freeSpe = {
        p,
        turn: st.turn
      };
      cardLog(st, `このターン、${me.name}の味方の特殊技は0ガッツ`);
    }
    if (e.t === 'forbidThisTurn') {
      st.forbid[cardOther(p)] = [...(st.forbid[cardOther(p)] || []), ...e.kinds];
      cardLog(st, `このターン、相手は${e.kinds.includes('dge') ? '回避' : '防御'}を使えない`);
    }
  });
};
const cardApplyGuard = (db, st, act) => {
  const pd = st.pending;
  const q = pd.defender;
  const me = st.players[q];
  const no = me.hand[act.hand];
  const c = cardOf(db, no);
  cardTakeFromHand(st, q, [act.hand]);
  cardPayGuts(st, q, cardGuardCost(st, c));
  if (cardHasEff(c, 'toGutsAfterUse')) {
    me.guts.push(no);
    cardLog(st, `「${c.name}」はガッツになった`);
  } else me.discard.push(no);
  const user = me.mons[act.mon];
  user.guardTurn = st.turn;
  cardLog(st, `${user.name}の「${c.name}」`, {
    kind: 'guard',
    p: q,
    cards: [no]
  });
  cardEvent(st, {
    t: 'guard',
    p: q,
    mon: act.mon,
    card: no
  });
  (pd.guardCards || (pd.guardCards = [])).push(no);
  (c.effects || []).forEach(e => {
    if (e.t === 'evade') pd.evaded = true;
    if (e.t === 'reduce') pd.reduce += e.n;
    if (e.t === 'reduceHalf') pd.reduceHalf = true;
    if (e.t === 'reduceAll') pd.reduceAll = true;
    if (e.t === 'reflect') pd.reflect = {
      frac: e.frac,
      keep: !!e.keep
    };
    if (e.t === 'cover') pd.cover = act.mon;
    if (e.t === 'redirect') {
      pd.targets[pd.ti] = {
        p: q,
        m: act.to
      };
      pd.redirected = true;
      cardLog(st, `目標が${me.mons[act.to].name}に変わった`);
    }
    if (e.t === 'endure') pd.endure = true;
    if (e.t === 'evadeAll') {
      pd.evadeAll = true;
      pd.evaded = true;
    }
    if (e.t === 'shield') pd.shield = act.mon;
    if (e.t === 'noGutsLoss') pd.noGutsLoss = true;
    if (e.t === 'takeMult') pd.takeMult = e.n;
    if (e.t === 'liftAllies') {
      me.mons.forEach((m, j) => {
        if (j !== act.mon && !m.ko) m.airUntil = Math.max(m.airUntil, st.turn + 1);
      });
      cardLog(st, `${user.name}以外の味方が空中になった`);
    }
    if (e.t === 'waterAll') {
      me.mons.forEach(m => {
        if (!m.ko) m.waterUntil = st.turn;
      });
      cardLog(st, '味方が全員水中になった');
    }
    if (e.t === 'nextTurnMult') user.mult = {
      turn: st.turn + 1,
      kinds: e.kinds,
      n: e.n
    };
    if (e.t === 'becomeAir') user.airUntil = st.turn + 1;
    if (e.t === 'selfGutsAll' && me.guts.length) {
      const k = me.guts.length;
      me.discard.push(...me.guts.splice(0));
      cardLog(st, `${me.name}はガッツを${k}失った`);
    }
  });
};
const cardApplyAction = (db, st0, act) => {
  if (!act || st0.winner !== null) return null;
  const st = cardClone(st0);
  st.events = [];
  const p = st.active;
  if (st.pendingPray) {
    if (act.type !== 'pray') return null;
    const pr = st.pendingPray;
    const key = o => JSON.stringify(o.hand || null);
    if (!cardPrayOptions(db, st0).some(o => key(o) === key(act))) return null;
    st.pendingPray = null;
    const fc = cardOf(db, pr.no);
    if (act.hand) {
      const me = st.players[pr.p];
      const no = me.hand[act.hand[0]];
      const c = cardOf(db, no);
      cardTakeFromHand(st, pr.p, act.hand);
      cardPayGuts(st, pr.p, cardGuardCost(st, c));
      me.discard.push(no);
      me.prayTurn = st.turn;
      st.players[pr.by].discard.push(pr.no);
      cardLog(st, `${me.name}の「${c.name}」で、全体カード「${fc.name}」は場から無くなった`, {
        kind: 'use',
        p: pr.p,
        cards: [no]
      });
      cardEvent(st, {
        t: 'use',
        p: pr.p,
        mon: -1,
        cards: [no],
        target: null
      });
      cardEvent(st, {
        t: 'pray',
        p: pr.p,
        no: pr.no
      });
    } else cardFieldPlace(db, st, pr.by, pr.no);
    return st;
  }
  if (st.pendingReveal) {
    if (act.type !== 'reveal') return null;
    const nx = st.pendingReveal.next;
    const q = st.pendingReveal.p;
    st.pendingReveal = null;
    cardEvent(st, {
      t: 'peek',
      p: nx.p,
      hand: st.players[q].hand.slice()
    });
    const cands = st.players[q].hand.map((_, i) => i);
    if (cands.length) st.pendingChoice = {
      ...nx,
      cands
    };
    return st;
  }
  if (st.pendingChoice) {
    const ch = st.pendingChoice;
    if (act.type !== 'choose' || !ch.cands.includes(act.pick)) return null;
    const me = st.players[ch.p];
    const opp = st.players[cardOther(ch.p)];
    const take = list => list.splice(act.pick, 1)[0];
    st.pendingChoice = null;
    if (ch.then === 'toHand') {
      const no = take(me.discard);
      me.hand.push(no);
      cardLog(st, `${me.name}は捨て札から「${(cardOf(db, no) || {}).name || ''}」を手札に加えた`);
    }
    if (ch.then === 'toDeckBottom') {
      const no = take(me.discard);
      me.deck.unshift(no);
      cardLog(st, `${me.name}は捨て札から「${(cardOf(db, no) || {}).name || ''}」を山札の1番下へ戻した`);
    }
    if (ch.then === 'toDeckShuffleDraw') {
      me.deck.push(take(me.hand));
      cardReshuffle(st, ch.p);
      cardDrawN(st, ch.p, 1);
      cardLog(st, `${me.name}は手札を1枚山札に戻して切り、1枚引いた`);
    }
    if (ch.then === 'discardDraw2') {
      me.discard.push(take(me.hand));
      const k = cardDrawN(st, ch.p, 2);
      cardLog(st, `${me.name}は手札を1枚捨てて、${k}枚引いた`);
    }
    if (ch.then === 'oppDiscard') {
      const no = take(opp.hand);
      opp.discard.push(no);
      cardLog(st, `${opp.name}は「${(cardOf(db, no) || {}).name || ''}」を捨てた`);
    }
    return st;
  }
  if (st.pendingDiscard) {
    if (act.type !== 'discard') return null;
    const q = st.pendingDiscard.p;
    const idxs = (act.hand || []).slice(0, st.pendingDiscard.n);
    if (idxs.length !== st.pendingDiscard.n || !cardHandIdxsOk(st.players[q].hand, idxs)) return null;
    const taken = cardTakeFromHand(st, q, idxs);
    st.players[q].discard.push(...taken);
    cardLog(st, `${st.players[q].name}は手札を${taken.length}枚捨てた`);
    st.pendingDiscard = null;
    return st;
  }
  if (st.phase === 'setup') {
    if (act.type !== 'setupGuts') return null;
    const idxs = (act.hand || []).slice(0, CARD_BATTLE_SETUP_GUTS_MAX);
    const q = cardOther(st.first);
    if (!cardHandIdxsOk(st.players[q].hand, idxs)) return null;
    const taken = cardTakeFromHand(st, q, idxs);
    st.players[q].guts.push(...taken);
    if (taken.length) cardLog(st, `${st.players[q].name}は始める前に${taken.length}枚をガッツにした`);
    cardLog(st, 'モンスターを表にした');
    st.active = st.first;
    cardBeginTurn(st);
    return st;
  }
  if (st.pending) {
    if (act.type === 'pass') {
      cardResolveTarget(db, st);
      cardAdvancePending(db, st);
      return st;
    }
    if (act.type !== 'guard') return null;
    const ok = cardGuardOptions(db, st0).some(o => o.hand === act.hand && o.mon === act.mon && o.to === act.to);
    if (!ok) return null;
    cardApplyGuard(db, st, act);
    return st;
  }
  if (st.phase === 'main') {
    if (act.type === 'endAttacks') {
      const burn = cardFieldEff(st, 'fieldBurn');
      if (burn) {
        st.players[p].mons.forEach((m, mi) => {
          if (m.ko) return;
          const d = m.safeUntil >= st.turn ? 0 : burn.n;
          m.life = Math.max(0, m.life - d);
          if (d > 0) m.charge = null;
          cardEvent(st, {
            t: 'hit',
            p,
            m: mi,
            dmg: d,
            self: true
          });
          cardLog(st, `灼熱の地: ${m.name}に${d}ダメージ`, {
            kind: 'hit'
          });
          if (m.life <= 0) cardKo(st, p, mi);
        });
        if (st.players[p].mons.every(m => m.ko)) {
          cardGameOver(st, cardOther(p), '全員KO');
          return st;
        }
        st.noBackTurn = st.turn;
      }
      st.phase = 'guts';
      return st;
    }
    if (act.type !== 'attack' && act.type !== 'breeder') return null;
    const ok = cardAttackOptions(db, st0).some(o => o.type === act.type && o.mon === act.mon && JSON.stringify(o.hand) === JSON.stringify(act.hand) && JSON.stringify(o.target) === JSON.stringify(act.target || null) && o.form === act.form && JSON.stringify(o.split) === JSON.stringify(act.split) && JSON.stringify(o.fuse) === JSON.stringify(act.fuse) && (act.emerge === undefined || o.emerge === act.emerge) && JSON.stringify(o.toss) === JSON.stringify(Array.isArray(act.toss) ? act.toss.slice().sort((x, y) => x - y) : act.toss));
    if (!ok) return null;
    const needBind = act.hand.some(i => cardHasEff(cardOf(db, st0.players[p].hand[i]), 'attachBind'));
    if (needBind ? !(typeof act.bind === 'string' && cardBindNames(db).includes(act.bind)) : act.bind !== undefined && act.bind !== null) return null;
    cardStartAttack(db, st, act);
    return st;
  }
  if (st.phase === 'guts') {
    if (act.type === 'backToAttack') {
      if (!cardCanBackToAttack(st0)) return null;
      st.phase = 'main';
      cardLog(st, `${st.players[p].name}は攻撃に戻った`);
      return st;
    }
    if (act.type !== 'guts') return null;
    const gm = cardFieldEff(st, 'fieldGutsMax');
    if (gm && (act.hand || []).length > gm.n) return null;
    if (!cardHandIdxsOk(st.players[p].hand, act.hand || [])) return null;
    const taken = cardTakeFromHand(st, p, act.hand || []);
    st.players[p].guts.push(...taken);
    if (taken.length) cardLog(st, `${st.players[p].name}は${taken.length}枚をガッツにした`);
    st.active = cardOther(p);
    if (st.skip === st.active) {
      st.skip = null;
      st.turn += 1;
      st.players[st.active].mons.forEach(m => {
        if (m.stunTurn === st.turn) m.stunTurn = st.turn + 2;
      });
      cardLog(st, `ターン${st.turn}: ${st.players[st.active].name}のターンは飛ばされた`, {
        kind: 'turn'
      });
      st.active = p;
    }
    cardBeginTurn(st);
    return st;
  }
  return null;
};
const CARD_AI_LEVELS = Object.freeze({
  easy: {
    depth: 0,
    whim: 0.30,
    sloppy: 0.55,
    point: 80,
    loops: 14
  },
  normal: {
    depth: 1,
    whim: 0.15,
    sloppy: 0.30,
    point: 110,
    loops: 16
  },
  hard: {
    depth: 2,
    whim: 0.08,
    sloppy: 0.15,
    point: 140,
    loops: 18
  },
  expert: {
    depth: 3,
    whim: 0.04,
    sloppy: 0.06,
    point: 170,
    loops: 20
  },
  master: {
    depth: 3,
    whim: 0.01,
    sloppy: 0,
    point: 200,
    loops: 22,
    readHand: true
  }
});
const CARD_AI_HABITS = Object.freeze({
  mua: {
    attack: 1.5,
    keepGuard: 0.2,
    saveGuts: 0.2,
    big: 0.8,
    disrupt: 0.5,
    area: 0.8,
    finish: 0.5
  },
  momosuke: {
    attack: 1.0,
    keepGuard: 0.6,
    saveGuts: 0.8,
    big: 0.6,
    disrupt: 1.8,
    area: 0.8,
    finish: 0.8
  },
  kiki: {
    attack: 0.9,
    keepGuard: 0.7,
    saveGuts: 1.6,
    big: 1.8,
    disrupt: 0.5,
    area: 1.0,
    finish: 1.0
  },
  kyuko: {
    attack: 1.0,
    keepGuard: 1.0,
    saveGuts: 1.0,
    big: 1.0,
    disrupt: 1.0,
    area: 1.0,
    finish: 1.2
  },
  dra: {
    attack: 0.7,
    keepGuard: 1.5,
    saveGuts: 1.0,
    big: 0.6,
    disrupt: 0.8,
    area: 0.8,
    finish: 0.8
  },
  atsu: {
    attack: 1.0,
    keepGuard: 1.0,
    saveGuts: 1.0,
    big: 1.0,
    disrupt: 1.0,
    area: 1.0,
    finish: 1.0,
    flex: true
  },
  sorashido: {
    attack: 1.1,
    keepGuard: 0.9,
    saveGuts: 1.0,
    big: 0.9,
    disrupt: 1.5,
    area: 1.0,
    finish: 1.3,
    mill: 1
  },
  erubin: {
    attack: 1.0,
    keepGuard: 1.2,
    saveGuts: 1.1,
    big: 1.2,
    disrupt: 0.8,
    area: 0.9,
    finish: 1.2
  }
});
const cardFoeReleased = who => typeof assistantReleased !== 'function' || assistantReleased(who);
const CARD_AI_DECK_HABIT = Object.freeze({
  dra: {
    master: {
      big: 1.0
    }
  }
});
const cardAiDeckHabit = (who, levelId) => {
  const h = CARD_AI_HABITS[who] || CARD_AI_HABITS.kyuko;
  const o = (CARD_AI_DECK_HABIT[who] || {})[levelId] || null;
  return o ? {
    ...h,
    ...o
  } : h;
};
const CARD_AI_TUNE = Object.freeze({
  mua: 0.6,
  momosuke: 0.5,
  kiki: 1.3,
  kyuko: 1,
  dra: 1.15,
  atsu: 1,
  sorashido: 1
});
const CARD_AI_HABIT_BLEND = Object.freeze({
  expert: {
    mua: 0.6
  },
  master: {
    mua: 0.6,
    momosuke: 0.5
  }
});
const CARD_AI_PLAY_TUNE = Object.freeze({
  mua: {
    easy: 0.1,
    normal: -0.04,
    hard: -0.11,
    expert: 0.03,
    master: 0
  },
  momosuke: {
    easy: 0.12,
    normal: 0.06,
    hard: 0,
    expert: 0.04,
    master: 0
  },
  kiki: {
    easy: -0.045,
    normal: 0.06,
    hard: 0.15,
    expert: -0.08,
    master: 0
  },
  dra: {
    easy: -0.075,
    normal: -0.075,
    hard: 0.03,
    expert: -0.06,
    master: 0
  },
  sorashido: {
    master: 0
  },
  atsu: {
    easy: 0.05,
    normal: 0,
    hard: 0.02,
    expert: 0.06,
    master: 0
  }
});
const CARD_AI_SAME_BLOOD_PLAY = Object.freeze({
  mua: {
    hard: 0.25,
    expert: 0.1
  },
  atsu: {
    hard: -0.1,
    expert: -0.1
  },
  dra: {
    expert: -0.06
  }
});
const cardAiPolicy = (habitId, levelId, opts = {}) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  const tune = CARD_AI_TUNE[habitId] === undefined ? 1 : CARD_AI_TUNE[habitId];
  const base = CARD_AI_HABITS[habitId] || CARD_AI_HABITS.kyuko;
  const blend = (CARD_AI_HABIT_BLEND[levelId] || {})[habitId];
  const habit = blend === undefined ? base : Object.fromEntries(Object.entries(base).map(([k, v]) => [k, typeof v === 'number' ? 1 + (v - 1) * blend : v]));
  const add = ((CARD_AI_PLAY_TUNE[habitId] || {})[levelId] || 0) + (opts && opts.sameBlood ? (CARD_AI_SAME_BLOOD_PLAY[habitId] || {})[levelId] || 0 : 0);
  const out = {
    habit,
    level: {
      ...level,
      sloppy: Math.max(0, Math.min(0.9, (level.sloppy || 0) * tune + add))
    },
    playerRole: !!(opts && opts.playerRole)
  };
  if (!out.playerRole && CARD_AI_DECKS[habitId] && CARD_AI_DECKS[habitId].field) out.fields = CARD_AI_DECKS[habitId].field;
  const gambit = !out.playerRole && !(opts && opts.noTactics) && typeof cardAiTacticGambit === 'function' ? cardAiTacticGambit(habitId, levelId) : null;
  const when = gambit && typeof CARD_AI_TACTIC_WHEN !== 'undefined' ? CARD_AI_TACTIC_WHEN[habitId] || null : null;
  return gambit ? {
    ...out,
    gambit,
    gambitKeepMain: true,
    gambitWhen: when
  } : out;
};
const CARD_AI_FLEX_HIGH = 1.6;
const cardAiFlexMode = (db, st, p) => {
  const me = st.players[p],
    opp = st.players[cardOther(p)];
  const mine = me.mons.filter(m => !m.ko),
    foes = opp.mons.filter(m => !m.ko);
  const ready = me.hand.map(n => cardOf(db, n)).filter(c => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardFieldCostOf(st, c.guts || 0) <= me.guts.length && mine.some(m => cardUsableBy(c, m)));
  if (ready.some(c => foes.some(t => (c.damage || 0) >= t.life))) return 'finish';
  if (foes.length >= 2 && ready.some(c => cardHasEff(c, 'area'))) return 'area';
  const lost = me.mons.filter(m => m.ko).length,
    took = opp.mons.filter(m => m.ko).length;
  const top = mine.slice().sort((a, b) => b.max - a.max)[0];
  if (lost > took || top && top.life * 2 <= top.max) return 'guard';
  return 'attack';
};
const cardAiHabitNow = (db, st, p, policy) => {
  const habit = policy.habit;
  if (!habit || !habit.flex) return habit;
  const mode = cardAiFlexMode(db, st, p);
  if (mode === 'guard') return {
    ...habit,
    keepGuard: CARD_AI_FLEX_HIGH,
    saveGuts: CARD_AI_FLEX_HIGH
  };
  return {
    ...habit,
    [mode]: CARD_AI_FLEX_HIGH
  };
};
const cardAiAceHit = (policy, hand, idxs) => {
  const aces = policy && Array.isArray(policy.aces) ? policy.aces : null;
  if (!aces || !aces.length || !Array.isArray(hand)) return false;
  const list = Array.isArray(idxs) ? idxs : Number.isInteger(idxs) ? [idxs] : [];
  return list.some(i => aces.includes(hand[i]));
};
const cardAiEvadeChance = (db, st, p, card, target, level, flags = {}, atkMon = null) => {
  if (cardHasEff(card, 'noEvade') || card.kind === 'spe') return 0;
  if (flags.attachNoEvade || flags.attachNoGuard) return 0;
  const q = cardOther(p);
  const opp = st.players[q];
  const tmon = opp.mons[target.m];
  if (flags.attachNoEvadeHybrid && !cardIsPureMon(tmon)) return 0;
  if (cardFieldEff(st, 'fieldPurePride') && atkMon && cardIsPureMon(atkMon) && !cardIsPureMon(tmon)) return 0;
  const me = st.players[p];
  const ami = atkMon ? me.mons.indexOf(atkMon) : -1;
  const ups = ami >= 0 ? [cardCostUpOf(st, p, ami)] : me.mons.map((m, mi) => !m.ko && cardUsableBy(card, m) ? cardCostUpOf(st, p, mi) : null).filter(x => x !== null);
  const atkGuts = (card.guts || 0) + (ups.length ? Math.min(...ups) : 0);
  const fits = no => {
    const c = cardOf(db, no);
    const ev = cardEff(c, 'evade');
    const cost = c ? cardGuardCost(st, c) : 99;
    return c && ev && ev.kinds.includes(card.kind) && cardUsableBy(c, tmon) && cost <= opp.guts.length && !(flags.attachNoZeroGuard && cost === 0) && (!ev.minGuts || atkGuts >= ev.minGuts);
  };
  if ((st.forbid[q] || []).includes('dge')) return 0;
  if (level.readHand) return opp.hand.some(fits) ? 0.85 : 0;
  const unseen = [...opp.hand, ...opp.deck];
  if (!unseen.length) return 0;
  const frac = unseen.filter(fits).length / unseen.length;
  return Math.min(0.8, 1 - Math.pow(1 - frac, opp.hand.length));
};
const cardAiScoreField = (db, st, p, card, cost, habit = null) => {
  const me = st.players[p],
    op = st.players[cardOther(p)];
  const mine = [...me.hand, ...me.deck, ...me.discard].map(n => cardOf(db, n)).filter(Boolean);
  const theirs = op.discard.map(n => cardOf(db, n)).filter(Boolean);
  const share = (list, f, d) => list.length ? list.filter(f).length / list.length : d;
  const alive = pl => pl.mons.filter(m => !m.ko);
  let v = -cost * 0.25;
  if (st.field) v += st.field.p === p ? -3 : 0.8;
  (card.effects || []).forEach(e => {
    if (e.t === 'fieldDrawOnPlay') v += 0.9 * e.n;
    if (e.t === 'fieldDmg') v += e.n * (share(mine, c => e.kinds.includes(c.kind), 0.5) - share(theirs, c => e.kinds.includes(c.kind), 0.5)) * 4;
    if (e.t === 'fieldCost') v += e.n < 0 ? 0.6 : (op.guts.length - me.guts.length) * 0.2;
    if (e.t === 'fieldBanDmg') {
      const hit = c => ['pow', 'int'].includes(c.kind) && Number.isFinite(c.damage) && (e.max !== undefined ? c.damage <= e.max : c.damage >= e.min);
      v += (share(theirs, hit, 0.3) - share(mine, hit, 0.3)) * 4;
    }
    if (e.t === 'fieldMill') v += (me.deck.length > op.deck.length + 5 ? 1 : -1.5) + (habit && habit.mill ? (me.deck.length >= op.deck.length ? 2 : 0.5) * habit.mill : 0);
    if (e.t === 'fieldPurePride') v += (alive(op).filter(m => !cardIsPureMon(m)).length - alive(me).filter(m => !cardIsPureMon(m)).length) * 0.6;
    if (e.t === 'fieldBanKind') v += (share(theirs, c => e.kinds.includes(c.kind), 0.2) - share(mine, c => e.kinds.includes(c.kind), 0.2)) * 4;
    if (e.t === 'fieldType') v += (alive(me).filter(m => m.type === e.type).length - alive(op).filter(m => m.type === e.type).length) * 0.2;
    if (e.t === 'fieldBurn') v += (alive(me).length - alive(op).length) * 0.5 - 0.4;
    if (e.t === 'fieldGutsMax') v += (me.guts.length - op.guts.length) * 0.15;
  });
  return v;
};
const cardAiScoreAttack = (db, st, opt, policy) => {
  const p = st.active;
  const me = st.players[p];
  const {
    level
  } = policy;
  const habit = cardAiHabitNow(db, st, p, policy);
  const main = cardOf(db, me.hand[opt.hand[0]]);
  const cost = cardActionCost(db, st, p, me.hand, opt.hand, opt.type === 'attack' ? opt.mon : null);
  let score = 0;
  let hurts = true;
  if (main.kind === 'fld') return cardAiScoreField(db, st, p, main, cost, habit) + (policy.fields && policy.fields.includes(main.name) && !(st.field && st.field.p === p) ? CARD_AI_FIELD_LIKE : 0);
  if (main.kind === 'spe') {
    (main.effects || []).forEach(e => {
      if (e.t === 'heal' && opt.target) {
        const m = me.mons[opt.target.m];
        score += Math.min(e.n, m.max - m.life) * 1.1;
      }
      if (e.t === 'draw') score += e.n * 0.9;
      if (e.t === 'peekHand') score += 0.4 * habit.disrupt;
      if (e.t === 'discardOpp' && st.players[cardOther(p)].hand.length > 0) score += 1.4 * habit.disrupt;
      if (e.t === 'gutsGuard') score += st.players[cardOther(p)].hand.length >= 3 ? 0.4 : 0.1;
      if (e.t === 'revive') score += 4;
      if (e.t === 'possess' && opt.target && opt.mon >= 0) {
        const self0 = me.mons[opt.mon],
          back = me.mons[opt.target.m];
        const usable = m => me.hand.filter((_, i) => !opt.hand.includes(i)).map(n => cardOf(db, n)).filter(c => c && cardIsAttackKind(c.kind) && cardUsableBy(c, {
          ...m,
          ko: false
        })).length;
        score += (Math.min(self0.life, back.max) - self0.life) * 0.4 + (usable(back) - usable(self0)) * 0.7 + (back.max - self0.max) * 0.15 - 0.3;
      }
      if (e.t === 'cocoon') score += me.hand.some(n => cardHasEff(cardOf(db, n), 'emerge')) ? 1 : -3;
      if (e.t === 'emerge') {
        const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null;
        const to = cardMonsterOf(db, opt.emerge || e.to);
        score += 2 + (m0 && to ? (to.life - m0.life) * 0.3 : 0);
      }
      if (e.t === 'fuse' && opt.fuse) {
        const to = cardMonsterOf(db, opt.fuse.no);
        score += to.life - (me.mons[opt.fuse.a].life + me.mons[opt.fuse.b].life) * 0.8 - 1;
      }
      if (e.t === 'gutsFromDiscardNow') score += Math.min(e.n, me.discard.length) * (me.guts.length < 4 ? 0.6 : 0.3);
      if (e.t === 'safe') {
        const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null;
        score += m0 && m0.life <= Math.ceil(m0.max / 2) ? 1.4 : 0.4;
      }
      if (e.t === 'form') score += 0.2;
      const oppP = st.players[cardOther(p)];
      if (e.t === 'choose') score += e.then === 'toHand' ? 1.3 : e.then === 'discardDraw2' ? 0.9 : 0.3;
      if (e.t === 'peekPick') score += 1.4 * habit.disrupt;
      if (e.t === 'rush') score += me.guts.length < 4 ? 1.6 : 0.2;
      if (e.t === 'lastWish') {
        const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null;
        score += m0 ? Math.min(m0.life, me.discard.length) * 0.6 - 2.5 - (me.mons.filter(m => !m.ko).length <= 1 ? 99 : 0) : -9;
      }
      if (e.t === 'gutsZeroBoth') score += (oppP.guts.length - me.guts.length) * 0.6;
      if (e.t === 'deckToGuts') score += me.deck.length <= 3 ? 1 : -3;
      if (e.t === 'oppHandToDeckBottom') score += 0.5 * habit.disrupt;
      if (e.t === 'gutsToDeckShuffle') score += me.deck.length < 6 ? me.guts.length * 0.5 : -1;
      if (e.t === 'selfHurt') {
        const t0 = opt.target ? me.mons[opt.target.m] : null;
        score += t0 && t0.life >= 3 ? 0.3 : -5;
      }
      if (e.t === 'oppGutsLoss') score += Math.min(e.n, oppP.guts.length) * 0.8 * habit.disrupt;
      if (e.t === 'refresh') score += me.hand.filter((_, i) => !opt.hand.includes(i)).map(n => cardOf(db, n)).filter(c => c && c.user !== 'breeder' && c.user !== 'any' && !me.mons.some(m => !m.ko && cardUsableBy(c, m))).length * 0.6 - 0.4;
      if (e.t === 'millOpp') score += oppP.deck.length <= e.n ? 3 : 0.5;
      if (habit.mill) {
        const ahead = me.deck.length >= oppP.deck.length;
        const near = 1 + Math.max(0, 20 - oppP.deck.length) / 10;
        if (e.t === 'millOpp' && ahead) score += Math.min(e.n, oppP.deck.length) * 0.6 * near * habit.mill;
        if (e.t === 'oppDraw' && ahead) score += Math.min(e.n, oppP.deck.length) * 0.4 * near * habit.mill;
        if (e.t === 'gutsToDeckShuffle' && me.deck.length < oppP.deck.length + 3) score += me.guts.length * 0.3 * habit.mill;
      }
      if (e.t === 'discardBothHands') score += (oppP.hand.length - (me.hand.length - opt.hand.length)) * 0.6;
      const mine = opt.mon >= 0 ? me.mons[opt.mon] : null;
      const tmon = opt.target ? st.players[opt.target.p].mons[opt.target.m] : null;
      const attacksFor = m => m ? me.hand.filter((_, i) => !opt.hand.includes(i)).map(n => cardOf(db, n)).filter(c => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardUsableBy(c, m) && c.guts <= me.guts.length - cost).length : 0;
      if (e.t === 'extraAttack') score += Math.min(1, attacksFor(mine)) * 1.6;
      if (e.t === 'extraAttackTarget' || e.t === 'unstunTarget') score += Math.min(1, attacksFor(tmon)) * 1.6;
      if (e.t === 'unlimitedAttacks') score += Math.min(3, attacksFor(mine)) * 0.9 - 0.4;
      if (e.t === 'breederUnlimited') score += me.hand.filter(n => (cardOf(db, n) || {}).user === 'breeder').length * 0.7 - 0.3;
      if (e.t === 'liftTarget') score += 0.3;
      if (e.t === 'taunt') score += 0.9 * habit.disrupt;
      if (e.t === 'stunAllEnemies') score += st.players[cardOther(p)].mons.filter(m => !m.ko).length * 1.0;
      if (e.t === 'costUpAll') {
        const op = st.players[cardOther(p)];
        const g = op.guts.length;
        const nw = op.mons.filter(m => !m.ko && cardMonType(m, st.turn + 1) !== 'water').length;
        score += g >= 2 && g <= 4 ? nw * 0.9 * habit.disrupt : -1.5;
      }
      if (e.t === 'stunTarget' && tmon) score += tmon.stunTurn > st.turn ? -3 : 0.8 + tmon.life / Math.max(1, tmon.max) * 0.6;
      if (e.t === 'skipTurn') score += 3;
      if (e.t === 'rage' && mine) score += Math.max(0, ...me.hand.map(n => cardOf(db, n)).filter(c => c && (c.kind === 'pow' || c.kind === 'int') && cardUsableBy(c, mine)).map(c => c.damage || 0)) * 0.35 - 0.6;
      if (e.t === 'freeSpeThisTurn') score += me.hand.filter((_, i) => !opt.hand.includes(i)).map(n => cardOf(db, n)).filter(c => c && c.kind === 'spe' && c.user !== 'breeder' && !cardHasEff(c, 'attach')).reduce((s2, c) => s2 + (c.guts || 0) * 0.4, 0);
      if (e.t === 'charge') {
        const m = opt.mon >= 0 ? me.mons[opt.mon] : null;
        const big = m && !m.charge ? Math.max(0, ...me.hand.map(n => cardOf(db, n)).filter(c => c && e.kinds.includes(c.kind) && cardUsableBy(c, m)).map(c => c.damage || 0)) : 0;
        score += big * 0.5;
      }
      if (e.t === 'forbidThisTurn') {
        const followUp = cardAttackOptions(db, st).filter(o => o.type === 'attack' && cardOf(db, me.hand[o.hand[0]]).kind !== 'spe').length;
        score += followUp ? 1.5 * habit.disrupt : 0;
      }
    });
  } else {
    let dmg = cardBaseDamage(db, st, p, opt.mon, main, opt.hand.map(i => cardOf(db, me.hand[i])).filter(Boolean));
    const mods = cardAttachMods(opt.hand.map(i => cardOf(db, me.hand[i])).filter(Boolean));
    const toss = Array.isArray(opt.toss) ? opt.toss : [];
    if (toss.length) {
      const live = me.mons.filter(m => !m.ko);
      score -= toss.map(i => cardOf(db, me.hand[i])).reduce((a, c) => a + (!c ? 0.3 : c.user === 'breeder' ? 0.6 : !live.some(m => cardUsableBy(c, m)) ? 0.15 : cardIsGuardKind(c.kind) ? 1.3 * habit.keepGuard : 1.0), 0);
    }
    dmg = (dmg + mods.add + toss.length) * mods.mult;
    const mon = opt.mon >= 0 ? me.mons[opt.mon] : null;
    if (mon && mon.mult && mon.mult.turn === st.turn && mon.mult.kinds.includes(main.kind)) dmg *= mon.mult.n;
    if (mon && mon.charge && mon.charge.kinds.includes(main.kind)) dmg *= mon.charge.n;
    const targets = opt.split ? opt.split.map((x, j) => x > 0 ? {
      p: cardOther(p),
      m: j
    } : null).filter(Boolean) : cardHasEff(main, 'area') ? cardAreaTargets(st, p, opt.mon, main) : [opt.target];
    let drained = 0;
    hurts = false;
    let kills = 0;
    const per = dmg / Math.max(1, main.damage || 1);
    targets.forEach(t => {
      const tm = st.players[t.p].mons[t.m];
      let d = opt.split ? Math.round(opt.split[t.m] * per) : dmg;
      const mv = cardEff(main, 'multVs');
      if (mv && cardMonType(tm, st.turn) === mv.type) d *= mv.n;
      if (d > 0) d = Math.max(0, d + cardFieldDmgAdd(st, main));
      if (cardHasEff(main, 'nonLethal')) d = Math.min(d, tm.life - 1);
      if (t.p !== p && d <= 0 && cardHasEff(main, 'nonLethal')) {
        score -= 2;
        return;
      }
      if (t.p !== p && d >= tm.life) kills += 1;
      if (t.p !== p && d > 0) hurts = true;
      const ev = cardAiEvadeChance(db, st, p, main, t, level, mods.flags, mon) * (opt.hand.some(i => cardHasEff(cardOf(db, me.hand[i]), 'attachBind')) ? 0.5 : 1);
      const half = cardHasEff(main, 'halfOnEvade') ? Math.ceil(d / 2) : 0;
      const exp = d * (1 - ev) + half * ev;
      const sign = t.p === p ? -1.3 : 1;
      score += sign * Math.min(exp, tm.life) * habit.attack;
      if (cardHasEff(main, 'drain') && mon && t.p !== p) {
        const heal = Math.min(Math.min(exp, tm.life), Math.max(0, mon.max - mon.life - drained));
        drained += heal;
        score += heal * 0.5;
      }
      if (t.p !== p && d >= tm.life) score += (1 - ev) * 4 * habit.finish;
      const gl = cardEff(main, 'gutsLossOnHit');
      if (gl && t.p !== p && d > 0) score += (1 - ev) * (gl.n === 'all' ? st.players[t.p].guts.length : Math.min(gl.n, st.players[t.p].guts.length)) * 0.8 * habit.disrupt;
      if (cardHasEff(main, 'stunOnHit') && t.p !== p && d > 0) score += (1 - ev) * 1.2;
      if (t.p !== p && d > 0) {
        if (cardHasEff(main, 'toGutsOnHit')) score += (1 - ev) * (main.guts || 0) * 0.35 * habit.saveGuts;
        if (cardHasEff(main, 'safeOnHit') && mon) score += (1 - ev) * (mon.life * 2 <= mon.max ? 1.4 : 0.6);
        const gfd = cardEff(main, 'gutsFromDiscard');
        if (gfd) score += (1 - ev) * Math.min(gfd.n, me.discard.length) * 0.35 * habit.saveGuts;
        if (cardHasEff(main, 'costUpOnHit')) score += (1 - ev) * (tm.costUp && tm.costUp.turn === st.turn + 1 ? 0 : 0.5) * habit.disrupt;
        if (cardHasEff(main, 'nextOwnCost') && mon) score += (1 - ev) * (me.hand.some((n2, j) => !opt.hand.includes(j) && (cardOf(db, n2) || {}).kind === 'int' && cardUsableBy(cardOf(db, n2), mon)) ? 0.8 : 0.3);
      }
    });
    if (targets.length > 1) score *= 1 + 0.15 * (habit.area - 1);
    if (cost >= 5) score *= 1 + 0.12 * (habit.big - 1);
    const winsNow = kills > 0 && kills >= st.players[cardOther(p)].mons.filter(m => !m.ko).length;
    if (winsNow) score += CARD_AI_WIN_STRIKE_ADD;
    const sh = cardEff(main, 'selfDamageIfHit');
    if (sh && mon && !winsNow) score -= sh.n * (mon.life <= sh.n ? 3 : 0.6);
    const si = mods.flags.selfIfHit;
    if (si && mon && !winsNow) score -= si * (mon.life <= si ? 3 : 0.6);
    const sa = cardEff(main, 'selfDamage');
    if (sa && mon && !winsNow) score -= sa.n * (mon.life <= sa.n ? 3 : 0.6);
  }
  const left = me.guts.length - cost;
  const cheapGuard = Math.min(9, ...me.hand.filter((_, i) => !opt.hand.includes(i)).map(n => cardOf(db, n)).filter(c => c && cardIsGuardKind(c.kind)).map(c => c.guts));
  if (level.depth >= 1 && cheapGuard < 9 && left < cheapGuard) score -= 1.2 * habit.keepGuard;
  score -= cost * 0.12 * habit.saveGuts * (level.depth >= 2 ? 1.2 : 1);
  if (level.depth >= 2 && opt.target && opt.target.p !== p && hurts) {
    const tm = st.players[opt.target.p].mons[opt.target.m];
    score += (tm.max - tm.life) * 0.15 + (tm.life <= 3 ? 0.8 : 0);
  }
  return score;
};
const cardAiFinalDamage = (db, st, add = {}) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const target = st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m];
  let dmg = (pd.shares ? pd.shares[tgt.m] : pd.base) * pd.mult;
  const mv = cardEff(main, 'multVs');
  if (mv && cardMonType(target, st.turn) === mv.type) dmg *= mv.n;
  if (pd.takeMult) dmg *= pd.takeMult;
  if (pd.evaded || add.evaded) dmg = cardHasEff(main, 'halfOnEvade') ? Math.ceil(dmg / 2) : 0;
  if (!cardHasEff(main, 'noBlockReduce') && !(pd.flags || {}).attachNoBlockReduce) {
    if (pd.reduceAll || add.reduceAll) dmg = 0;
    if (pd.reduceHalf || add.reduceHalf) dmg -= Math.floor(dmg / 2);
    dmg = Math.max(0, dmg - pd.reduce - (add.reduce || 0));
  }
  if (dmg > 0) dmg = Math.max(0, dmg + cardFieldDmgAdd(st, main));
  let back = 0;
  const rf = add.reflect || pd.reflect;
  if (rf) {
    if (rf.keep) {
      back = Math.floor(dmg * rf.frac);
      dmg -= back;
    } else {
      back = dmg;
      dmg = 0;
    }
  }
  if (cardHasEff(main, 'nonLethal')) dmg = Math.max(0, Math.min(dmg, target.life - 1));
  if ((pd.endure || add.endure) && dmg >= target.life && target.life > 0) dmg = target.life - 1;
  if (target.safeUntil >= st.turn) dmg = 0;
  return {
    dmg,
    back
  };
};
const cardAiIncomingDamage = (db, st) => cardAiFinalDamage(db, st).dmg;
const cardGuardPreview = (db, st) => {
  const pd = st && st.pending;
  if (!pd || !Array.isArray(pd.targets) || !pd.targets[pd.ti]) return null;
  const cards = Array.isArray(pd.guardCards) ? pd.guardCards.slice() : [];
  const clean = {
    ...pd,
    evaded: false,
    evadeAll: false,
    reduce: 0,
    reduceHalf: false,
    reduceAll: false,
    reflect: null,
    endure: false,
    cover: null,
    takeMult: 0
  };
  const before = cardAiFinalDamage(db, {
    ...st,
    pending: clean
  }).dmg;
  if (!cards.length) return {
    before,
    after: before,
    cards
  };
  const moved = pd.cover !== null && pd.cover !== undefined || pd.shield !== null && pd.shield !== undefined;
  const after = moved ? null : pd.evadeAll ? cardAiFinalDamage(db, st, {
    evaded: true
  }).dmg : cardAiFinalDamage(db, st).dmg;
  return {
    before,
    after,
    cards
  };
};
const cardAiGuardEstimate = (db, st, o, dmg) => {
  const pd = st.pending;
  const me = st.players[pd.defender];
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const target = st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m];
  const c = cardOf(db, me.hand[o.hand]);
  let after = dmg;
  const re = cardEff(c, 'reduce');
  const rf = cardEff(c, 'reflect');
  const add = {
    evaded: cardHasEff(c, 'evade') || cardHasEff(c, 'evadeAll'),
    reduce: re ? re.n : 0,
    reduceHalf: cardHasEff(c, 'reduceHalf'),
    reduceAll: cardHasEff(c, 'reduceAll'),
    reflect: rf ? {
      frac: rf.frac,
      keep: !!rf.keep
    } : null,
    endure: cardHasEff(c, 'endure')
  };
  const fin = add.evaded || add.reduce || add.reduceHalf || add.reduceAll || add.reflect || add.endure ? cardAiFinalDamage(db, st, add) : null;
  if (fin) after = fin.dmg;
  if (cardHasEff(c, 'cover') || cardHasEff(c, 'shield')) {
    const cm = me.mons[o.mon];
    after = target.life <= dmg && cm.life > dmg ? 0 : dmg;
  }
  let extra = 0;
  if (cardHasEff(c, 'redirect')) {
    const am = me.mons[o.to];
    after = 0;
    extra -= Math.min(dmg, am.life) * 0.9 + (am.life <= dmg ? 5 : 0);
  }
  if (cardHasEff(c, 'evadeAll')) {
    extra += cardAiEvadeAllCovers(st, pd) * Math.min(3, dmg) * 0.6;
  }
  if (cardHasEff(c, 'noGutsLoss')) {
    const gl = cardEff(main, 'gutsLossOnHit');
    extra += (gl ? gl.n === 'all' ? me.guts.length : Math.min(gl.n, me.guts.length) : 0) * 0.6;
  }
  if (cardHasEff(c, 'takeMult')) {
    after = dmg * 2;
    extra += 1.2;
  }
  if (cardHasEff(c, 'liftAllies') || cardHasEff(c, 'waterAll')) {
    const tmp = JSON.parse(JSON.stringify(target));
    if (cardHasEff(c, 'waterAll')) tmp.waterUntil = st.turn;else if (o.mon !== tgt.m) tmp.airUntil = st.turn + 1;
    const ar = cardEff(main, 'area');
    after = !cardCanTarget(main, tmp, st.turn) || ar && ar.only && cardMonType(tmp, st.turn) !== ar.only ? 0 : dmg;
  }
  const back = fin ? fin.back : 0;
  return {
    after,
    extra,
    back,
    cost: cardGuardCost(st, c),
    c
  };
};
const cardAiEvadeAllCovers = (st, pd) => {
  const atk = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const noHybrid = !!cardFieldEff(st, 'fieldPurePride') && atk && cardIsPureMon(atk) || !!(pd.flags || {}).attachNoEvadeHybrid;
  return pd.targets.slice(pd.ti + 1).filter(t => t.p !== pd.attacker && !(noHybrid && !cardIsPureMon(st.players[t.p].mons[t.m]))).length;
};
const cardAiChooseGuard = (db, st, policy, rand, gopt = null) => {
  const pd = st.pending;
  const q = pd.defender;
  const me = st.players[q];
  const habit = cardAiHabitNow(db, st, q, policy);
  const loseAfter = a => {
    try {
      const s = cardAiSettle(db, cardApplyAction(db, st, a));
      return !!s && s.winner !== null && s.winner !== undefined && s.winner !== q;
    } catch (_) {
      return false;
    }
  };
  const few = me.mons.filter(m => !m.ko).length <= 2;
  const passLoses = few && loseAfter({
    type: 'pass'
  });
  const opts = cardGuardOptions(db, st).filter(o => (!few || passLoses || !loseAfter(o)) && (!gopt || !gopt.only || gopt.only(o)));
  if (!opts.length) return {
    type: 'pass'
  };
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const target = st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m];
  const dmg = cardAiIncomingDamage(db, st);
  if (dmg <= 0) return {
    type: 'pass'
  };
  const dies = target.life <= dmg;
  const guardsInHand = me.hand.filter(n => cardIsGuardKind((cardOf(db, n) || {}).kind)).length;
  const opp = st.players[cardOther(q)];
  const finisher = me.hand.map(n => cardOf(db, n)).filter(c => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && me.mons.some(m => !m.ko && cardUsableBy(c, m)) && opp.mons.some(t => !t.ko && (c.damage || 0) >= t.life));
  const finishCost = finisher.length ? Math.min(...finisher.map(c => cardFieldCostOf(st, c.guts || 0))) : null;
  let best = null;
  opts.forEach(o => {
    const {
      after,
      extra,
      back,
      cost,
      c
    } = cardAiGuardEstimate(db, st, o, dmg);
    if (target.life <= after && back <= 0 && extra - (cardHasEff(c, 'takeMult') ? 1.2 : 0) <= 0) return;
    const saved = Math.min(dmg, target.life) - Math.min(after, target.life);
    const ko = target.life <= dmg && target.life > after ? 5 : 0;
    const lostAll = cardHasEff(c, 'selfGutsAll') ? me.guts.length - cost : 0;
    let v = extra + saved * (0.6 + 0.4 * habit.keepGuard) + ko - (cost + lostAll) * 0.35 * habit.saveGuts + back * 0.6 + (cardAiAceHit(policy, me.hand, o.hand) ? 1.5 : 0);
    if (cardHasEff(c, 'toGutsAfterUse')) v += 0.35 * habit.saveGuts;
    if (!dies && habit.saveGuts >= 1.3 && Math.min(dmg, target.life) * 2 >= target.life && saved > 0) v += (cost + lostAll) * 0.35 * habit.saveGuts + 1;
    if (!dies && finishCost !== null && habit.finish >= 1.3 && me.guts.length - cost - lostAll < finishCost && me.guts.length >= finishCost) v -= 2;
    if (!dies && guardsInHand <= 1 && habit.keepGuard >= 0.55 && habit.keepGuard < 1.3 && Math.min(dmg, target.life) * 2 < target.life) v -= 0.8;
    if (!best || v > best.v) best = {
      v,
      o
    };
  });
  if (!best || !(gopt && gopt.force) && best.v < 0.8 + rand() * 0.3) return {
    type: 'pass'
  };
  return best.o;
};
const cardAiChooseGuts = (db, st, policy, gopt = null) => {
  const p = st.active;
  const me = st.players[p];
  const habit = cardAiHabitNow(db, st, p, policy);
  const target = Math.round(3 + 1.6 * habit.saveGuts);
  const need = Math.max(0, target - me.guts.length);
  const keep = no => {
    const c = cardOf(db, no);
    if (!c) return -9;
    const usable = c.user === 'breeder' || me.mons.some(m => !m.ko && cardUsableBy(c, m));
    if (!usable) return -10;
    if (cardIsGuardKind(c.kind)) return 2 * habit.keepGuard - c.guts * 0.2 + CARD_AI_GUARD_KEEP_ADD;
    const noHost = cardHasEff(c, 'attach') && !me.hand.some(n2 => n2 !== no && (() => {
      const h = cardOf(db, n2);
      return !!h && cardIsAttackKind(h.kind) && h.kind !== 'spe' && me.mons.some(m => !m.ko && cardUsableBy(h, m));
    })());
    const value = (c.damage || 1) * 0.5 - Math.max(0, cardFieldCostOf(st, c.guts || 0) - (me.guts.length + 2)) * 0.8 - (noHost ? 2 : 0);
    if (cardAiFieldBlocked(db, st, p, no)) return CARD_AI_BLOCKED_KEEP + (me.hand.some(n2 => n2 !== no && (cardOf(db, n2) || {}).kind === 'fld') ? value * CARD_AI_BLOCKED_HOPE : 0);
    return value;
  };
  const aceKeep = no => policy && Array.isArray(policy.aces) && policy.aces.includes(no) ? 10 : 0;
  const ks = me.hand.map((no, i) => ({
    i,
    k: keep(no) + (keep(no) > -9 ? aceKeep(no) : 0),
    g: cardIsGuardKind((cardOf(db, no) || {}).kind)
  }));
  const guardKeep = ks.filter(x => x.g && x.k > -9).sort((a, b) => b.k - a.k)[0];
  if (guardKeep) guardKeep.k += 3 + habit.keepGuard;
  const order = ks.sort((a, b) => a.k - b.k);
  const pick = [];
  order.forEach(o => {
    if (o.k <= -9) pick.push(o.i);
  });
  for (const o of order) {
    if (pick.length >= Math.max(need, pick.length) || me.hand.length - pick.length <= 1) break;
    if (!pick.includes(o.i)) pick.push(o.i);
  }
  if (gopt && Number.isInteger(gopt.count)) {
    pick.splice(0, pick.length, ...order.map(o => o.i).slice(0, gopt.count));
  }
  if (gopt && gopt.keepGuards) {
    const keepSet = new Set(order.filter(o => o.g && o.k > -9).sort((a, b) => b.k - a.k).slice(0, CARD_TACTIC_KEEP_GUARD_MAX).map(o => o.i));
    for (let k = pick.length - 1; k >= 0; k--) if (keepSet.has(pick[k])) pick.splice(k, 1);
  }
  const live = me.mons.filter(m => !m.ko);
  const idle = !me.breederUsed && me.mons.every(m => !m.attacks);
  if (live.length && me.hand.length >= CARD_BATTLE_HAND_MAX && idle && pick.length === 0) {
    const keepN = gopt && gopt.keepGuards ? CARD_TACTIC_KEEP_GUARD_MAX : CARD_AI_STUCK_KEEP;
    const keepG = new Set(order.filter(o => o.g && o.k > -9).sort((a, b) => b.k - a.k).slice(0, keepN).map(o => o.i));
    const isAce = i => policy && Array.isArray(policy.aces) && policy.aces.includes(me.hand[i]);
    const tossG = order.filter(o => o.g && !keepG.has(o.i) && !isAce(o.i)).map(o => o.i);
    const tossO = order.filter(o => !o.g && !isAce(o.i)).map(o => o.i);
    pick.push(...tossG, ...tossO.slice(0, Math.max(tossG.length ? 0 : 1, tossO.length - 1)));
  }
  const gm = cardFieldEff(st, 'fieldGutsMax');
  return {
    type: 'guts',
    hand: (gm ? pick.slice(0, gm.n) : pick).slice(0, policy.playerRole ? 99 : cardAiGutsCap(me))
  };
};
const cardAiFieldBlocked = (db, st, p, no) => {
  const c = cardOf(db, no);
  if (!st.field || !c || !cardIsAttackKind(c.kind)) return false;
  const me = st.players[p];
  const at = me.hand.indexOf(no);
  const idxs = at >= 0 ? [at] : [];
  if (c.user === 'breeder') return cardFieldBanned(db, st, p, -1, c, idxs);
  const users = me.mons.map((m, mi) => ({
    m,
    mi
  })).filter(({
    m
  }) => !m.ko && cardUsableBy(c, m));
  return users.length > 0 && users.every(({
    mi
  }) => cardFieldBanned(db, st, p, mi, c, idxs));
};
const CARD_AI_BLOCKED_KEEP = -1.5;
const CARD_AI_BLOCKED_HOPE = 0.3;
const CARD_AI_GUARD_KEEP_ADD = 1.5;
const CARD_AI_STUCK_KEEP = 2;
const CARD_TACTIC_KEEP_GUARD_MAX = 3;
const cardAiGutsCap = me => me.deck.length >= CARD_BATTLE_HAND_MAX ? 99 : Math.max(0, me.hand.length - (CARD_BATTLE_HAND_MAX - me.deck.length));
const CARD_AI_WIN_STRIKE_ADD = 3;
const cardAiWinsBy = (db, st, opt, p = st.active) => {
  if (!opt || opt.type !== 'attack') return false;
  try {
    const s = cardAiSettle(db, cardApplyAction(db, st, opt));
    return !!s && s.winner === p;
  } catch (_) {
    return false;
  }
};
const CARD_AI_RISKY_EFFS = ['selfDamage', 'selfDamageIfHit', 'selfDamageIfEvaded', 'attachSelfIfHit', 'lastWish', 'selfHurt', 'fuse', 'draw', 'deckToGuts', 'rush', 'refresh', 'choose', 'fieldMill', 'fieldDrawOnPlay', 'fieldBurn'];
const cardAiDrawNeed = pl => pl.hand.length >= CARD_BATTLE_HAND_MAX ? 1 : CARD_BATTLE_HAND_MAX - pl.hand.length;
const cardAiSettle = (db, st) => {
  let s = st;
  for (let i = 0; i < 40 && s && s.winner === null; i++) {
    let a = null;
    if (s.pendingPray) a = {
      type: 'pray'
    };else if (s.pendingReveal) a = {
      type: 'reveal'
    };else if (s.pendingChoice) a = {
      type: 'choose',
      pick: s.pendingChoice.cands[0]
    };else if (s.pendingDiscard) a = {
      type: 'discard',
      hand: s.players[s.pendingDiscard.p].hand.map((_, k) => k).slice(0, s.pendingDiscard.n)
    };else if (s.pending) a = {
      type: 'pass'
    };
    if (!a) break;
    s = cardApplyAction(db, s, a) || null;
  }
  return s;
};
const cardAiLosesBy = (db, st, opt, p = st.active, policy = null) => {
  if (!opt || !Array.isArray(opt.hand) || opt.type !== 'attack' && opt.type !== 'breeder') return false;
  const me = st.players[p];
  const risky = opt.hand.some(i => {
    const c = cardOf(db, me.hand[i]);
    return c && (c.effects || []).some(e => CARD_AI_RISKY_EFFS.includes(e.t));
  });
  if (!risky) return false;
  let s;
  try {
    s = cardAiSettle(db, cardApplyAction(db, st, opt));
  } catch (_) {
    return false;
  }
  if (!s) return false;
  if (s.winner !== null && s.winner !== undefined) return s.winner !== p;
  const after = s.players[p];
  if (!(policy && policy.playerRole) && after.deck.length < me.deck.length && after.deck.length < cardAiDrawNeed(after) && me.deck.length >= cardAiDrawNeed(me)) return true;
  return false;
};
const cardAiFillBind = (db, st, o, policy) => {
  if (!o || !Array.isArray(o.hand)) return o;
  const me = st.players[st.active];
  if (!o.hand.some(i => cardHasEff(cardOf(db, me.hand[i]), 'attachBind'))) return o;
  const opp = st.players[cardOther(st.active)];
  const tmon = o.target && o.target.p !== st.active ? opp.mons[o.target.m] : opp.mons.find(m => !m.ko);
  const guardName = no => {
    const c = cardOf(db, no);
    return c && c.ready && cardIsGuardKind(c.kind) && (!tmon || c.user === 'any' || cardUsableBy(c, tmon)) ? c.name : null;
  };
  const seen = (policy.level.readHand ? opp.hand : opp.discard).map(guardName).filter(Boolean);
  const count = {};
  seen.forEach(n => {
    count[n] = (count[n] || 0) + 1;
  });
  let name = Object.keys(count).sort((a, b) => count[b] - count[a] || (a < b ? -1 : 1))[0];
  if (!name) name = Object.values(db.cards).filter(c => c.ready && cardHasEff(c, 'evade') && (!tmon || cardUsableBy(c, tmon))).map(c => c.name).sort()[0] || cardBindNames(db)[0];
  return {
    ...o,
    bind: name
  };
};
const CARD_COST_ONLY_EFFS = ['attach', 'attachFree', 'attachCost', 'attachCostHalf'];
const cardAttachUseless = (db, st, o) => {
  const p = st.active;
  const me = st.players[p];
  if (!o || o.type !== 'attack' && o.type !== 'breeder' || !Array.isArray(o.hand) || o.hand.length < 2) return false;
  const main = cardOf(db, me.hand[o.hand[0]]);
  if (!main) return false;
  const targets = (cardHasEff(main, 'area') ? cardAreaTargets(st, p, o.mon, main) : o.target ? [o.target] : []).filter(t => t.p !== p);
  const cost = cardActionCost(db, st, p, me.hand, o.hand, o.type === 'attack' ? o.mon : null);
  return o.hand.slice(1).some(i => {
    const c = cardOf(db, me.hand[i]);
    if (!c) return false;
    const effs = (c.effects || []).map(e => e.t);
    if (effs.length && effs.every(t => CARD_COST_ONLY_EFFS.includes(t))) return cardActionCost(db, st, p, me.hand, o.hand.filter(x => x !== i), o.type === 'attack' ? o.mon : null) <= cost;
    if (cardHasEff(c, 'attachNoEvadeHybrid') && targets.length && !targets.some(t => !cardIsPureMon(st.players[t.p].mons[t.m]))) return true;
    return false;
  });
};
const cardAiAttackChoices = (db, st, policy) => {
  const opts0 = cardAttackOptions(db, st).filter(o => !cardAiLosesBy(db, st, o, st.active, policy));
  const useful = opts0.filter(o => !cardAttachUseless(db, st, o));
  return useful.length ? useful : opts0;
};
const cardAiAttackScored = (db, st, opts, policy) => opts.map(o => ({
  o,
  s: cardAiScoreAttack(db, st, o, policy) + (cardAiAceHit(policy, st.players[st.active].hand, o.hand) ? 2 : 0)
})).sort((a, b) => b.s - a.s);
const CARD_AI_SEARCH_STEP_MAX = 1500;
const CARD_AI_SEARCH_PRIOR = 2;
const CARD_AI_SEARCH_MILL_W = 0.5;
const CARD_AI_SEARCH_HINT_ADD = 1;
const cardAiSearchLife = (st, p) => {
  let a = 0,
    b = 0;
  st.players[p].mons.forEach(m => {
    if (!m.ko) a += Math.max(0, m.life);
    b += m.max;
  });
  return b ? a / b : 0;
};
const cardAiSearchEval = (st, me, kind, mill = 0) => {
  if (st.winner === me) return 100;
  if (st.winner !== null) return -100;
  const op = cardOther(me),
    P = st.players[me],
    O = st.players[op];
  const deck = mill ? CARD_AI_SEARCH_MILL_W * mill * (P.deck.length - O.deck.length) : 0;
  if (kind === 'alive') {
    const alive = x => x.mons.filter(m => !m.ko).length;
    return deck + 12 * (alive(P) - alive(O)) + 8 * (cardAiSearchLife(st, me) - cardAiSearchLife(st, op)) + 0.4 * (P.hand.length - O.hand.length) + 0.4 * (P.guts.length - O.guts.length);
  }
  return deck + 10 * (cardKoCount(st, me) - cardKoCount(st, op)) + 4 * (cardAiSearchLife(st, me) - cardAiSearchLife(st, op)) + 0.3 * (P.hand.length - O.hand.length);
};
const cardAiSearchShuffle = (list, rand) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
};
const cardAiSearchRollout = (db, st0, act, me, pols, rand, cfg, budget) => {
  const s1 = cardClone({
    ...st0,
    log: [],
    events: []
  });
  s1.players.forEach(pl => cardAiSearchShuffle(pl.deck, rand));
  let st = cardApplyAction(db, s1, act);
  if (!st) return -999;
  const t0 = st.turn;
  while (st.winner === null && st.turn < t0 + cfg.h && budget.left > 0) {
    budget.left -= 1;
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    let a = cardAiChooseAction(db, st, pols[who], rand);
    let n = a && cardApplyAction(db, st, a);
    if (!n) {
      a = st.pending ? {
        type: 'pass'
      } : st.phase === 'main' ? {
        type: 'endAttacks'
      } : st.phase === 'guts' ? {
        type: 'guts',
        hand: []
      } : null;
      n = a && cardApplyAction(db, st, a);
      if (!n) break;
    }
    st = n;
    st.log = [];
  }
  return cardAiSearchEval(st, me, cfg.eval, cfg.mill || 0);
};
let _cardAiSearchFoe = null;
const cardAiSearchPick = (db, st, scored, policy, rand) => {
  const cfg = policy.search;
  const me = st.active;
  const me0 = st.players[st.active];
  const skip = new Set(policy.searchSkip || []);
  const ok = o => !(o.type === 'attack' && skip.has(o.mon)) && !(policy.searchNoBreeder && (o.type === 'breeder' || o.hand.some(i => (cardOf(db, me0.hand[i]) || {}).user === 'breeder')));
  scored = scored.filter(x => ok(x.o));
  const winNow = scored.find(x => cardAiWinsBy(db, st, x.o));
  if (winNow) return cardAiFillBind(db, st, winNow.o, policy);
  const top = scored.slice(0, cfg.k).filter(x => x.s > 0.3);
  const hint = policy.searchHint || null;
  const same = (a, o) => a && o && a.type === o.type && a.mon === o.mon && JSON.stringify(a.hand) === JSON.stringify(o.hand) && JSON.stringify(a.target || null) === JSON.stringify(o.target || null);
  const hintAt = hint && hint.type !== 'endAttacks' ? scored.find(x => same(hint, x.o)) : null;
  if (hintAt && !top.includes(hintAt)) top.push(hintAt);
  const cands = top.map(x => cardAiFillBind(db, st, x.o, policy));
  cands.push({
    type: 'endAttacks'
  });
  const prior = top.map(x => x.s + (x === hintAt ? CARD_AI_SEARCH_HINT_ADD : 0)).concat([0.3 + (hint && hint.type === 'endAttacks' ? CARD_AI_SEARCH_HINT_ADD : 0)]);
  if (!_cardAiSearchFoe) _cardAiSearchFoe = cardAiPolicy('kyuko', 'master', {
    noTactics: true
  });
  const self = {
    ...policy,
    search: null,
    gambit: null
  };
  const pols = [null, null];
  pols[me] = self;
  pols[cardOther(me)] = _cardAiSearchFoe;
  const budget = {
    left: CARD_AI_SEARCH_STEP_MAX
  };
  const ecfg = {
    ...cfg,
    mill: policy.habit && policy.habit.mill || 0
  };
  let best = cands[0],
    bestV = -Infinity;
  for (let i = 0; i < cands.length && budget.left > 0; i++) {
    let v = 0,
      n = 0;
    for (let r = 0; r < cfg.r && budget.left > 0; r++) {
      v += cardAiSearchRollout(db, st, cands[i], me, pols, rand, ecfg, budget);
      n += 1;
    }
    if (!n) break;
    v = v / n + CARD_AI_SEARCH_PRIOR * prior[i] + (i === 0 ? 0.5 : 0);
    if (v > bestV) {
      bestV = v;
      best = cands[i];
    }
  }
  if (hintAt && best === cands[top.indexOf(hintAt)] && typeof cardTacticLastWhy !== 'undefined') cardTacticLastWhy = policy.searchHintWhy || null;
  return best;
};
const cardAiChooseAction = (db, st, policy, rand = Math.random) => {
  if (st.pendingPray) {
    const use = cardPrayOptions(db, st).find(o => o.hand);
    return use && rand() >= (policy.level.sloppy || 0) ? use : {
      type: 'pray'
    };
  }
  if (st.pendingReveal) return {
    type: 'reveal'
  };
  if (st.pendingChoice) {
    const ch = st.pendingChoice;
    const me = st.players[ch.p];
    const list = ch.then === 'oppDiscard' ? st.players[cardOther(ch.p)].hand : ch.src === 'hand' ? me.hand : me.discard;
    const worth = no => {
      const c = cardOf(db, no);
      if (!c) return -9;
      const usable = c.user === 'breeder' || c.user === 'any' || me.mons.some(m => !m.ko && cardUsableBy(c, m));
      return (usable ? 1 : -3) + (c.damage || 0) * 0.5 + (cardIsGuardKind(c.kind) ? 1.5 : 0) - Math.max(0, c.guts - me.guts.length) * 0.3;
    };
    const best = ch.cands.slice().sort((a, b) => (ch.then === 'toDeckShuffleDraw' || ch.then === 'discardDraw2' ? worth(list[a]) - worth(list[b]) : worth(list[b]) - worth(list[a])) || a - b)[0];
    return {
      type: 'choose',
      pick: best
    };
  }
  if (st.pendingDiscard) {
    const q = st.pendingDiscard.p;
    const hand = st.players[q].hand;
    const order = hand.map((no, i) => ({
      i,
      g: (cardOf(db, no) || {}).guts || 0
    })).sort((a, b) => b.g - a.g).map(o => o.i);
    return {
      type: 'discard',
      hand: order.slice(0, st.pendingDiscard.n)
    };
  }
  if (st.phase === 'setup') {
    const q = cardOther(st.first);
    const hand = st.players[q].hand;
    const order = hand.map((no, i) => ({
      i,
      g: (cardOf(db, no) || {}).guts || 0
    })).sort((a, b) => b.g - a.g).map(o => o.i);
    return {
      type: 'setupGuts',
      hand: order.slice(0, CARD_BATTLE_SETUP_GUTS_MAX)
    };
  }
  const sloppy = rand() < (policy.level.sloppy || 0);
  if (st.phase === 'main' && !st.pending && st.players[cardOther(st.active)].mons.filter(m => !m.ko).length <= 2) {
    const win = cardAiAttackChoices(db, st, policy).find(o => cardAiWinsBy(db, st, o));
    if (win) return cardAiFillBind(db, st, win, policy);
  }
  if (!sloppy && policy.gambit && typeof cardTacticDecide === 'function') {
    const tac = cardTacticDecide(db, st, policy);
    if (tac && tac.act) return tac.act;
    if (tac && tac.policy) policy = tac.policy;
  }
  if (st.pending) return sloppy ? {
    type: 'pass'
  } : cardAiChooseGuard(db, st, policy, rand);
  if (st.phase === 'guts') {
    if (!sloppy) return cardAiChooseGuts(db, st, policy);
    const me = st.players[st.active],
      hand = me.hand;
    const gm = cardFieldEff(st, 'fieldGutsMax');
    const dead = i => {
      const c = cardOf(db, hand[i]);
      return !c || c.user !== 'breeder' && !me.mons.some(m => !m.ko && cardUsableBy(c, m));
    };
    const isGuard = i => cardIsGuardKind((cardOf(db, hand[i]) || {}).kind);
    const idx = hand.map((_, i) => i);
    const pickS = [...idx.filter(dead), ...idx.filter(i => !dead(i) && !isGuard(i) && rand() < 0.4)];
    return {
      type: 'guts',
      hand: pickS.slice(0, Math.min(gm ? gm.n : 99, policy.playerRole ? 99 : cardAiGutsCap(me)))
    };
  }
  const opts = cardAiAttackChoices(db, st, policy);
  if (!opts.length) return {
    type: 'endAttacks'
  };
  if (sloppy) {
    const win = opts.find(o => cardAiWinsBy(db, st, o));
    if (win) return cardAiFillBind(db, st, win, policy);
    return rand() < 0.25 ? {
      type: 'endAttacks'
    } : cardAiFillBind(db, st, opts[Math.floor(rand() * opts.length)], policy);
  }
  const scored = cardAiAttackScored(db, st, opts, policy);
  if (policy.search) return cardAiSearchPick(db, st, scored, policy, rand);
  if (scored[0].s <= 0.3) return {
    type: 'endAttacks'
  };
  if (rand() < policy.level.whim) {
    const pool = scored.filter(x => x.s > 0.3).slice(0, 3);
    return cardAiFillBind(db, st, pool[Math.floor(rand() * pool.length)].o, policy);
  }
  return cardAiFillBind(db, st, scored[0].o, policy);
};
const CARD_AI_STYLE_IDS = Object.freeze(['attack', 'guard', 'normal']);
const CARD_AI_STYLE_TUNE = Object.freeze({
  attack: {
    mul: {
      attack: 1.3,
      keepGuard: 0.75,
      big: 1.1
    }
  },
  guard: {
    add: {
      keepGuard: 0.3
    },
    mul: {
      attack: 0.95
    }
  }
});
const CARD_AI_STYLE_NAMES = Object.freeze({
  mua: 'キラキラ速攻',
  kiki: 'ずっしり火力',
  momosuke: 'ステージ・オン',
  dra: 'のんびり長期戦',
  atsu: '真っ向勝負',
  kyuko: '夜の読み筋',
  sorashido: '計算ずく',
  erubin: 'みんなで守る'
});
const CARD_AI_STYLE_SUFFIX = Object.freeze({
  attack: '・攻め',
  guard: '・守り',
  normal: ''
});
const cardAiStyleDefaultName = (who, styleId) => {
  const n = CARD_AI_STYLE_NAMES[who];
  const s = cardAiStyleOf(styleId) || 'normal';
  return n ? `${n}${CARD_AI_STYLE_SUFFIX[s]}` : null;
};
const CARD_AI_STYLE_VARIANT = Object.freeze({
  attack: 'blade',
  guard: 'shield',
  normal: 'mind'
});
const CARD_AI_PLAN_RANGE = Object.freeze({
  habitMul: Object.freeze({
    big: [0.8, 1.25],
    saveGuts: [0.8, 1.25],
    keepGuard: [0.8, 1.1]
  }),
  prefer: [5, 8],
  preferTop: 24,
  field: [1, 2]
});
const cardAiPlanHabitRangeOf = base => Object.fromEntries(Object.entries(CARD_AI_PLAN_RANGE.habitMul).map(([k, [lo, hi]]) => {
  const b = Number.isFinite(base && base[k]) ? base[k] : 1;
  return [k, [Math.round(b * lo * 100) / 100, Math.round(b * hi * 100) / 100]];
}));
const cardAiPlanHabitClamp = (base, habit) => {
  const r = cardAiPlanHabitRangeOf(base);
  return Object.fromEntries(Object.entries(habit || {}).filter(([k, v]) => r[k] && Number.isFinite(v)).map(([k, v]) => [k, Math.min(r[k][1], Math.max(r[k][0], v))]));
};
const cardAiPlanHabitRange = (who, levelId = 'normal', styleId = null) => {
  const style = cardAiStyleOf(styleId);
  const recipeAll = CARD_AI_DECKS[who] || CARD_AI_DECKS.mua;
  const variant = style && Array.isArray(recipeAll.variants) ? recipeAll.variants.find(v => v.id === CARD_AI_STYLE_VARIANT[style]) : null;
  const h0 = variant && variant.deckHabit ? {
    ...cardAiDeckHabit(who, levelId),
    ...variant.deckHabit
  } : cardAiDeckHabit(who, levelId);
  const tune = style && !variant && !Array.isArray(recipeAll.variants) ? CARD_AI_STYLE_TUNE[style] : null;
  const h = tune ? Object.fromEntries(Object.entries(h0).map(([k, v]) => [k, typeof v === 'number' ? v * ((tune.mul || {})[k] || 1) + ((tune.add || {})[k] || 0) : v])) : h0;
  return cardAiPlanHabitRangeOf(h);
};
const cardAiPlanClean = (db, plan) => {
  if (!plan || typeof plan !== 'object' || !db || !db.cards) return null;
  const R = CARD_AI_PLAN_RANGE;
  const seen = new Set();
  const prefer = (Array.isArray(plan.prefer) ? plan.prefer : []).map(no => typeof no === 'string' ? db.cards[no] : null).filter(c => c && c.ready && c.kind !== 'fld' && !seen.has(c.name) && seen.add(c.name)).slice(0, R.prefer[1]).map(c => c.name);
  const fields = new Set(Object.values(db.cards).filter(c => c.ready && c.kind === 'fld').map(c => c.name));
  const field = [...new Set((Array.isArray(plan.field) ? plan.field : []).map(f => f && typeof f === 'object' ? f.name : f).filter(n => typeof n === 'string' && fields.has(n)))].slice(0, R.field[1]);
  const habit = {};
  const h = plan.habit && typeof plan.habit === 'object' ? plan.habit : {};
  for (const k of Object.keys(R.habitMul)) if (Number.isFinite(h[k])) habit[k] = Math.min(5, Math.max(0, h[k]));
  if (!prefer.length && !field.length && !Object.keys(habit).length) return null;
  return {
    prefer,
    field,
    habit
  };
};
const cardAiStyleOf = s => typeof s === 'string' && CARD_AI_STYLE_IDS.includes(s) ? s : null;
const CARD_AI_DECKS = Object.freeze({
  mua: {
    kit: 'speed',
    field: ['ホリィの声援', '飛び散る火花']
  },
  momosuke: {
    kit: 'miracle',
    field: ['冷静な判断', 'がんじがらめ']
  },
  kiki: {
    kit: 'powerful',
    field: ['必殺技の応酬', '長期戦の予感']
  },
  dra: {
    kit: 'powerful',
    field: ['興奮のるつぼ', '必殺技の封印']
  },
  kyuko: {
    field: ['必殺技の応酬']
  },
  atsu: {
    prefer: ['竜巻アタック', '地震', '炎のカベ', 'ブリザード'],
    field: ['必殺技の応酬', '灼熱の地']
  },
  sorashido: {
    prefer: ['大混乱', '時間稼ぎ', '大声', 'ハテナマーク', 'ニャーにゃー']
  },
  erubin: {
    variants: [{
      id: 'blade',
      prefer: ['冥王剣', '最終奥義', 'Vの字斬り'],
      deckHabit: {
        big: 1.4
      }
    }, {
      id: 'mind',
      prefer: ['精神集中', '風神剣', '雷神剣'],
      deckHabit: {
        saveGuts: 1.4
      }
    }, {
      id: 'shield',
      prefer: ['盾で受ける', '剣で受ける', '静の構え'],
      deckHabit: {
        keepGuard: 1.5
      }
    }]
  }
});
const CARD_AI_FAVORITE = Object.freeze({
  mua: 'mocchi',
  momosuke: 'metalner',
  kiki: 'golem',
  kyuko: 'mew',
  dra: 'zilla',
  atsu: 'dragon',
  sorashido: 'hare',
  erubin: 'durahan'
});
const CARD_AI_SAME_BLOOD = Object.freeze({
  easy: 0.3,
  normal: 0.28
});
const CARD_AI_SAME_BLOOD_HI = Object.freeze({
  hard: 0.2,
  expert: 0.12,
  master: 0.1
});
const CARD_AI_TEAM = Object.freeze({
  atk: 0.04,
  guard: 0.06,
  type: 0.8,
  blood: 0.5
});
const cardAiSameBloodScale = familySize => Math.max(0, Math.min(1, (familySize - 1) / 4));
const cardAiBloodOf = m => String(m.wave) === 'hybrid' ? m.main : m.species;
const cardAiTeamValue = (db, who, team, m, maxWave, levelId = null) => {
  const habit = cardAiDeckHabit(who, levelId);
  const mine = Object.values(db.cards).filter(c => c.ready && c.user !== 'any' && c.user !== 'breeder' && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)) && cardUsableBy(c, {
    ...m,
    ko: false
  }));
  const sharedBy = c => team.some(t => cardUsableBy(c, {
    ...t,
    ko: false
  }));
  const fresh = mine.filter(c => !sharedBy(c)).map(c => cardAiCardValue(c, habit)).sort((x, y) => y - x).slice(0, 10).reduce((x, v) => x + v, 0);
  const atk = mine.filter(c => !cardIsGuardKind(c.kind) && sharedBy(c)).length;
  const guard = mine.filter(c => cardIsGuardKind(c.kind) && sharedBy(c)).length;
  const sameType = team.length >= 2 && team.every(t => t.type === m.type) ? 1 : 0;
  const sameBlood = team.filter(t => cardAiBloodOf(t) === cardAiBloodOf(m)).length;
  return fresh + (m.life || 0) * 0.3 + cardAiMillMonBonus(habit, m) + CARD_AI_TEAM.atk * atk + CARD_AI_TEAM.guard * guard - CARD_AI_TEAM.type * sameType - CARD_AI_TEAM.blood * sameBlood;
};
const CARD_AI_BUILD = Object.freeze({
  easy: {
    maxWave: 1,
    noise: 1.6,
    temp: 3.0,
    stray: 0.3
  },
  normal: {
    maxWave: 1,
    noise: 0.8,
    temp: 1.5,
    stray: 0
  },
  hard: {
    maxWave: 1,
    noise: 0.3,
    temp: 0.8,
    stray: 0
  },
  expert: {
    maxWave: 99,
    noise: 0.15,
    temp: 0.5,
    stray: 0
  },
  master: {
    maxWave: 99,
    noise: 0.05,
    temp: 0.2,
    stray: 0,
    best: true,
    lastTop: 2
  }
});
const CARD_AI_SECOND_TOP = Object.freeze({
  kyuko: {
    master: 2
  }
});
const CARD_AI_DECK_TUNE = Object.freeze({
  mua: {
    easy: -0.7,
    normal: -2.1,
    hard: -2.2
  },
  momosuke: {},
  kiki: {
    easy: -0.9
  },
  kyuko: {
    easy: -1.5,
    normal: -1.5,
    hard: -1.5,
    expert: 0,
    master: -0.05
  },
  dra: {
    easy: -1.5,
    normal: -1.5,
    expert: 0.5,
    master: 0.5
  },
  atsu: {
    easy: -1.5,
    normal: -3,
    hard: -2.1
  },
  sorashido: {
    easy: -1.5,
    normal: -1.5,
    hard: -1.5,
    master: 0.5
  }
});
const CARD_AI_LANE_MIN_DEFAULT = 0.8;
const CARD_AI_LANE_MIN = Object.freeze({
  momosuke: 2.0,
  dra: 0.8,
  kyuko: 2.0,
  atsu: 1.5,
  sorashido: 1.5
});
const CARD_DECK_COPY_MAX = 3;
const CARD_AI_ATTACH_MAX = 6;
const CARD_AI_FIELD_LIKE = 1;
const CARD_AI_FIELD_COPIES = 2;
const cardAiCardValue = (card, habit) => {
  const eff = t => cardHasEff(card, t);
  if (eff('attach')) {
    let v = 0.3;
    (card.effects || []).forEach(e => {
      if (e.t === 'attachAdd') v += e.n * 0.35;
      if (e.t === 'attachMult') v += (e.n - 1) * 0.7;
      if (e.t === 'attachCost') v += e.n * 0.3;
      if (e.t === 'attachCostHalf' || e.t === 'attachFree') v += 0.6;
      if (e.t === 'attachNoEvade' || e.t === 'attachNoGuard') v += 0.7;
      if (e.t === 'mimic') v += 0.4;
      if (e.t === 'attachBind' || e.t === 'attachNoEvadeHybrid' || e.t === 'attachNoBlockReduce' || e.t === 'attachNoZeroGuard' || e.t === 'attachNoGuardIfGuarded') v += 0.35;
      if (e.t === 'attachSelfIfHit') v -= e.n * 0.3;
    });
    const w = cardEff(card, 'attach').when || {};
    if (w.deckEmpty) v *= 0.2;
    if (w.lifeMax !== undefined) v *= 0.5;
    if (w.area) v *= 0.6 * habit.area;
    return v - card.guts * 0.3;
  }
  if (cardIsGuardKind(card.kind)) {
    let v = eff('evade') ? 2.2 : eff('reduceAll') ? 2.4 : eff('reflect') ? 2.3 : eff('cover') ? 1.4 : eff('endure') ? 1.1 : eff('redirect') ? 1.0 : eff('shield') ? 1.0 : eff('evadeAll') ? 1.2 : eff('noGutsLoss') ? 0.8 : eff('takeMult') ? 0.5 : eff('liftAllies') || eff('waterAll') ? 0.6 : 1.6;
    const re = cardEff(card, 'reduce');
    if (re) v = 1 + re.n * 0.4;
    if (eff('toGutsAfterUse')) v += 0.35;
    if (eff('selfGutsAll')) v -= 1.4;
    return (v - card.guts * 0.35) * habit.keepGuard;
  }
  if (card.kind === 'spe') {
    let v = 0.6;
    (card.effects || []).forEach(e => {
      if (e.t === 'draw') v += e.n * 0.5;
      if (e.t === 'heal') v += e.n * 0.35;
      if (e.t === 'discardOpp') v += e.n * 0.8 * habit.disrupt;
      if (e.t === 'peekHand') v += 0.2 * habit.disrupt;
      if (e.t === 'forbidThisTurn') v += 0.8 * habit.disrupt;
      if (e.t === 'gutsGuard') v += 0.3;
      if (e.t === 'charge') v += 1.2;
      if (e.t === 'extraAttack') v += 0.8;
      if (e.t === 'extraAttackTarget') v += 0.6;
      if (e.t === 'unstunTarget') v += 0.2;
      if (e.t === 'liftTarget') v += 0.2;
      if (e.t === 'unlimitedAttacks') v += 1.0;
      if (e.t === 'breederUnlimited') v += 0.4;
      if (e.t === 'taunt') v += 0.6 * habit.disrupt;
      if (e.t === 'stunAllEnemies') v += 1.2;
      if (e.t === 'costUpAll') v += 0.6;
      if (e.t === 'stunTarget') v += 0.8;
      if (e.t === 'skipTurn') v += 1.5;
      if (e.t === 'rage') v += 0.6;
      if (e.t === 'choose') v += e.then === 'toHand' ? 0.8 : 0.3;
      if (e.t === 'safe') v += 0.8;
      if (e.t === 'gutsFromDiscardNow') v += 0.4 * e.n;
      if (e.t === 'revive') v += 0.3;
      if (e.t === 'possess') v += 0.2;
      if (e.t === 'cocoon') v -= 1;
      if (e.t === 'emerge') v += 0.3;
      if (e.t === 'fuse') v -= 0.3;
      if (e.t === 'form') v += 0.1;
      if (e.t === 'peekPick') v += 0.8 * habit.disrupt;
      if (e.t === 'rush' || e.t === 'gutsZeroBoth' || e.t === 'oppHandToDeckBottom' || e.t === 'oppGutsLoss' || e.t === 'millOpp' || e.t === 'discardBothHands' || e.t === 'refresh') v += 0.3;
      if (habit.mill) {
        if (e.t === 'millOpp') v += e.n * 0.6 * habit.mill;
        if (e.t === 'oppDraw') v += e.n * 0.4 * habit.mill;
        if (e.t === 'oppGutsLoss') v += e.n * 0.6 * habit.mill;
        if (e.t === 'gutsToDeckShuffle') v += 1.6 * habit.mill;
      }
      if (e.t === 'lastWish' || e.t === 'deckToGuts' || e.t === 'gutsToDeckShuffle' || e.t === 'selfHurt') v -= 0.3;
    });
    if (cardHasEff(card, 'useWhenAllies')) v *= 0.4;
    return v - card.guts * 0.3;
  }
  let dmg = card.damage || 0;
  if (eff('combo')) dmg = 3;
  const pr = cardEff(card, 'pair');
  if (pr) dmg = pr.dmg * 0.45;
  if (eff('requires')) dmg *= 0.3;
  if (eff('bonusDiscard') || eff('bonusLost')) dmg += 3;
  if (eff('tossBonus')) dmg += 1.5;
  if (eff('returnOnHit')) dmg += 0.8;
  if (eff('toGutsOnHit')) dmg += 0.6;
  if (eff('safeOnHit')) dmg += 0.8;
  const gfd = cardEff(card, 'gutsFromDiscard');
  if (gfd) dmg += 0.4 * gfd.n;
  if (eff('nextOwnCost')) dmg += 0.6;
  if (eff('costUpOnHit')) dmg += 0.5;
  if (eff('halfOnEvade') || eff('noEvade')) dmg *= 1.3;
  if (eff('area')) dmg *= 1.6 * habit.area;
  const gl = cardEff(card, 'gutsLossOnHit');
  if (gl) dmg += (gl.n === 'all' ? 2 : gl.n) * 0.7 * habit.disrupt * (1 + (habit.mill || 0));
  if (eff('stunOnHit')) dmg += 1;
  const sh = cardEff(card, 'selfDamageIfHit') || cardEff(card, 'selfDamage');
  if (sh) dmg -= sh.n * 0.8;
  const cost = card.guts + 1.5;
  const big = card.guts >= 4 ? habit.big : 1;
  return dmg / cost * 2 * habit.attack * big;
};
const cardAiSeededRand = key => {
  let h = 2166136261;
  for (const ch of String(key)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  let t = h >>> 0;
  return () => {
    t = t + 0x6D2B79F5 | 0;
    let r = Math.imul(t ^ t >>> 15, 1 | t);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    return ((r ^ r >>> 14) >>> 0) / 4294967296;
  };
};
const cardAiPickIndex = (weights, rand) => {
  const total = weights.reduce((x, w) => x + Math.max(0, w), 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= Math.max(0, weights[i]);
    if (r < 0) return i;
  }
  return weights.length - 1;
};
const CARD_AI_FAVORITE_EXTRA = Object.freeze({
  sorashido: ['kyubi']
});
const cardAiFavoriteCandidates = (db, who, lead = null) => {
  const favs = typeof lead === 'string' && lead ? [lead] : [CARD_AI_FAVORITE[who] || CARD_AI_FAVORITE.mua, ...(CARD_AI_FAVORITE_EXTRA[who] || [])];
  return Object.values(db.monsters).filter(m => m.ready !== false && !m.dexOnly && favs.some(fav => String(m.wave) === 'hybrid' ? m.main === fav : m.species === fav)).map(m => m.no).sort();
};
const cardAiMonWave = (db, m, card) => {
  if (String(m.wave) !== 'hybrid') return Number(m.wave) || 1;
  const sp = card && cardIsGuardKind(card.kind) && m.sub && m.sub !== 'unknown' ? m.sub : m.main;
  const t = cardAiBaseWaveTable(db);
  return t.has(sp) ? t.get(sp) : 4;
};
const CARD_AI_BASE_WAVE = new WeakMap();
const cardAiBaseWaveTable = db => {
  const mons = db.monsters;
  const hit = CARD_AI_BASE_WAVE.get(mons);
  if (hit) return hit;
  const t = new Map();
  for (const x of Object.values(mons)) if (!x.variant && String(x.wave) !== 'hybrid' && !t.has(x.species)) t.set(x.species, Number(x.wave) || 1);
  CARD_AI_BASE_WAVE.set(mons, t);
  return t;
};
const cardAiMonScore = (db, who, m, maxWave, levelId = null) => {
  const habit = cardAiDeckHabit(who, levelId);
  const vals = Object.values(db.cards).filter(c => c.ready && c.user !== 'any' && c.user !== 'breeder' && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)) && cardUsableBy(c, {
    ...m,
    ko: false
  })).map(c => cardAiCardValue(c, habit));
  return vals.sort((x, y) => y - x).slice(0, 10).reduce((x, v) => x + v, 0) + (m.life || 0) * 0.3 + cardAiMillMonBonus(habit, m);
};
const CARD_AI_MILL_BLOODS = Object.freeze(['joker', 'jell', 'mew']);
const CARD_AI_MILL_MON_BONUS = 6;
const cardAiMillMonBonus = (habit, m) => habit && habit.mill && m && CARD_AI_MILL_BLOODS.includes(cardAiBloodOf(m)) ? CARD_AI_MILL_MON_BONUS * habit.mill : 0;
const cardAiPickTrio = (db, who, levelId, rand, playerDeck, face = null) => {
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const lead = face && typeof face.lead === 'string' ? face.lead : null;
  const avoid = new Set(face && Array.isArray(face.avoid) ? face.avoid.filter(x => typeof x === 'string' && x !== lead) : []);
  const keep = new Set(face && Array.isArray(face.keep) ? face.keep.filter(x => typeof x === 'string' && x !== lead) : [...avoid]);
  const free = face && Number.isInteger(face.free) && face.free > 0 ? face.free : 0;
  const avoidAt = (k, m) => {
    const set = k < free ? keep : avoid;
    return set.has(m.species) || String(m.wave) === 'hybrid' && set.has(m.main);
  };
  const favs0 = cardAiFavoriteCandidates(db, who, lead).map(no => cardMonsterOf(db, no));
  const favs = lead && !favs0.length ? cardAiFavoriteCandidates(db, who).map(no => cardMonsterOf(db, no)) : favs0;
  if (!favs.length) return [];
  const favScore = favs.map(m => cardAiMonScore(db, who, m, cfg.maxWave, levelId) * (cardIsHybridMon(m) ? 0.9 : 1));
  const favW = favs.map(m => String(m.wave) === 'hybrid' ? 1.5 : !m.variant ? 3 : /別絵/.test(m.variant) ? 1 : 2);
  const fav = cfg.best ? favs[favScore.indexOf(Math.max(...favScore))] : favs[cardAiPickIndex(favW, rand)];
  const favSp = lead && favs0.length ? lead : CARD_AI_FAVORITE[who];
  const cands = Object.values(db.monsters).filter(m => m.ready !== false && !m.dexOnly && !m.variant && m.species !== fav.species && m.species !== favSp && !keep.has(m.species) && !(String(m.wave) === 'hybrid' && keep.has(m.main)) && (String(m.wave) === 'hybrid' ? cfg.maxWave >= 99 && m.main !== favSp : Number(m.wave) <= cfg.maxWave));
  let counter = () => 0;
  if (cfg.best && playerDeck && Array.isArray(playerDeck.cards) && playerDeck.cards.length) {
    const pc = playerDeck.cards.map(no => cardOf(db, no)).filter(Boolean);
    const areaRate = pc.filter(c => cardHasEff(c, 'area')).length / pc.length;
    const evadeRate = pc.filter(c => cardHasEff(c, 'evade')).length / pc.length;
    counter = m => areaRate * (m.life || 0) * 1.5 + evadeRate * Object.values(db.cards).filter(c => c.ready && cardHasEff(c, 'noEvade') && cardUsableBy(c, {
      ...m,
      ko: false
    })).length * 1.2;
  }
  const family = favs.filter(m => m.species !== fav.species && !keep.has(m.species));
  const familySize = new Set(favs.map(m => m.species)).size;
  const byScore = !CARD_AI_SAME_BLOOD[levelId];
  const sameRate = byScore ? 0 : (CARD_AI_SAME_BLOOD[levelId] || 0) * cardAiSameBloodScale(familySize);
  const isFamily = new Set(family.map(m => m.no));
  const pool = byScore ? [...cands, ...family.filter(m => !m.variant)] : cands;
  const scored = pool.map(m => ({
    m,
    v: cardAiMonScore(db, who, m, cfg.maxWave, levelId) + counter(m)
  }));
  const out = [fav.no];
  const usedSpecies = new Set([fav.species, String(fav.wave) === 'hybrid' ? fav.main : fav.species]);
  const usedNos = new Set([fav.species]);
  const hiRate = byScore ? (CARD_AI_SAME_BLOOD_HI[levelId] || 0) * cardAiSameBloodScale(familySize) : 0;
  const sameGame = hiRate > 0 && family.length > 0 && rand() < hiRate;
  const sameThree = sameGame && rand() < 0.5;
  for (let k = 0; k < 2; k++) {
    if (sameGame && (k === 0 || sameThree)) {
      const team = out.map(no => cardMonsterOf(db, no));
      const famLeft = family.filter(m => !m.variant && !usedNos.has(m.species));
      if (famLeft.length) {
        const m = famLeft.map(x => ({
          x,
          v: cardAiTeamValue(db, who, team, x, cfg.maxWave, levelId) + counter(x)
        })).reduce((a2, b2) => b2.v > a2.v ? b2 : a2).x;
        out.push(m.no);
        usedNos.add(m.species);
        continue;
      }
    }
    const famLeft = family.filter(m => !usedNos.has(m.species));
    if (sameRate > 0 && famLeft.length && rand() < sameRate) {
      const w = famLeft.map(m => String(m.wave) === 'hybrid' ? 1.5 : !m.variant ? 3 : /別絵/.test(m.variant) ? 1 : 2);
      const m = famLeft[cardAiPickIndex(w, rand)];
      out.push(m.no);
      usedNos.add(m.species);
      continue;
    }
    const team = out.map(no => cardMonsterOf(db, no));
    const left = scored.filter(x => !usedNos.has(x.m.species) && !avoidAt(k, x.m) && (isFamily.has(x.m.no) || !usedSpecies.has(x.m.species) && !(String(x.m.wave) === 'hybrid' && usedSpecies.has(x.m.main)))).map(x => isFamily.has(x.m.no) ? {
      ...x,
      v: cardAiTeamValue(db, who, team, x.m, cfg.maxWave, levelId) + counter(x.m)
    } : x);
    if (!left.length) break;
    let pick;
    if (cfg.stray > 0 && rand() < cfg.stray) pick = left[Math.floor(rand() * left.length) % left.length];else if (cfg.best && k === 0 && ((CARD_AI_SECOND_TOP[who] || {})[levelId] || 0) > 1) {
      const top = left.slice().sort((x, y) => y.v - x.v || (x.m.no < y.m.no ? -1 : 1)).slice(0, CARD_AI_SECOND_TOP[who][levelId]);
      pick = top[cardAiPickIndex(top.map((_, i) => i === 0 ? 2 : 1), rand)];
    } else if (cfg.best && k === 1 && cfg.lastTop > 1) {
      const top = left.slice().sort((x, y) => y.v - x.v || (x.m.no < y.m.no ? -1 : 1)).slice(0, cfg.lastTop);
      pick = top[cardAiPickIndex(top.map((_, i) => i === 0 ? 2 : 1), rand)];
    } else if (cfg.best) pick = left.reduce((x, y) => y.v > x.v ? y : x);else {
      const top = Math.max(...left.map(x => x.v));
      pick = left[cardAiPickIndex(left.map(x => Math.exp((x.v - top) / cfg.temp)), rand)];
    }
    out.push(pick.m.no);
    usedSpecies.add(pick.m.species);
    usedNos.add(pick.m.species);
  }
  return out;
};
const cardAiBuildDeck = (db, who, levelId = 'normal', rand = null, opts = {}) => {
  if (db.starters[who]) return {
    monsters: db.starters[who].monsters.slice(),
    cards: db.starters[who].cards.slice()
  };
  const recipeAll = CARD_AI_DECKS[who] || CARD_AI_DECKS.mua;
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const rnd = typeof rand === 'function' ? rand : cardAiSeededRand(`${who}:${levelId}`);
  const monsters = cardAiPickTrio(db, who, levelId, rnd, opts && opts.playerDeck, opts && opts.face);
  const style = cardAiStyleOf(opts && opts.style);
  const drawn = Array.isArray(recipeAll.variants) && recipeAll.variants.length ? recipeAll.variants[Math.min(recipeAll.variants.length - 1, Math.floor(rnd() * recipeAll.variants.length))] : null;
  const variant = drawn && style ? recipeAll.variants.find(v => v.id === CARD_AI_STYLE_VARIANT[style]) || drawn : drawn;
  const plan = cardAiPlanClean(db, opts && opts.plan);
  const recipe0 = variant ? {
    ...recipeAll,
    ...variant
  } : recipeAll;
  const recipe = plan ? {
    ...recipe0,
    ...(plan.field.length ? {
      field: plan.field
    } : {})
  } : recipe0;
  const maxWave = cfg.maxWave;
  const habit0 = variant && variant.deckHabit ? {
    ...cardAiDeckHabit(who, levelId),
    ...variant.deckHabit
  } : cardAiDeckHabit(who, levelId);
  const tune = style && !variant ? CARD_AI_STYLE_TUNE[style] : null;
  const habit1 = tune ? Object.fromEntries(Object.entries(habit0).map(([k, v]) => [k, typeof v === 'number' ? v * ((tune.mul || {})[k] || 1) + ((tune.add || {})[k] || 0) : v])) : habit0;
  const habit = plan ? {
    ...habit1,
    ...cardAiPlanHabitClamp(habit1, plan.habit)
  } : habit1;
  const mons = monsters.map(no => cardMonsterOf(db, no));
  const pool = Object.values(db.cards).filter(c => c.ready && (c.user === 'any' || c.user === 'breeder' ? c.wave <= maxWave : mons.some(m => cardUsableBy(c, {
    ...m,
    ko: false
  }) && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)))));
  const byName = {};
  const faceNoise = opts && opts.face && Number.isFinite(opts.face.noise) ? Math.max(-0.3, Math.min(0.6, opts.face.noise)) : 0;
  const noise = Math.max(0, cfg.noise + ((CARD_AI_DECK_TUNE[who] || {})[levelId] || 0) + faceNoise);
  pool.forEach(c => {
    const v = cardAiCardValue(c, habit) + noise * (rnd() * 2 - 1);
    if (!byName[c.name] || byName[c.name].v < v) byName[c.name] = {
      c,
      v
    };
  });
  const ranked = Object.values(byName).sort((a, b) => b.v - a.v || (a.c.no < b.c.no ? -1 : 1));
  const preferOn = levelId === 'hard' || levelId === 'expert' || levelId === 'master';
  const planTop = new Set(ranked.slice(0, CARD_AI_PLAN_RANGE.preferTop).map(x => x.c.name));
  const preferNames = [...(recipe.prefer || []), ...(plan ? plan.prefer.filter(n => planTop.has(n) && !(recipe.prefer || []).includes(n)) : [])];
  const guardTarget = Math.round(12 + 6 * Math.min(1.5, habit.keepGuard));
  const cards = [];
  const heavyMax = Math.round(8 * habit.big);
  let heavy = 0;
  let attached = 0;
  const add = (c, n) => {
    for (let i = 0; i < n && cards.length < CARD_BATTLE_DECK_SIZE; i++) {
      const isHeavy = !cardIsGuardKind(c.kind) && c.guts >= 5;
      if (isHeavy && heavy >= heavyMax) return;
      if (cardHasEff(c, 'attach') && attached >= CARD_AI_ATTACH_MAX) return;
      if (cardHasEff(c, 'attach')) attached += 1;
      if (isHeavy) heavy += 1;
      cards.push(c.no);
    }
  };
  const guards = ranked.filter(x => cardIsGuardKind(x.c.kind));
  const guardLanes = mons.map(m => guards.filter(x => x.c.user === 'any' || cardUsableBy(x.c, {
    ...m,
    ko: false
  })));
  const guardUsed = new Set();
  let g = 0;
  for (let gi = 0, miss = 0; g < guardTarget && miss < guardLanes.length; gi = (gi + 1) % guardLanes.length) {
    const x = guardLanes[gi].find(y => !guardUsed.has(y.c.name));
    if (!x) {
      miss += 1;
      continue;
    }
    miss = 0;
    guardUsed.add(x.c.name);
    const n = Math.min(CARD_DECK_COPY_MAX, guardTarget - g);
    add(x.c, n);
    g += n;
  }
  const attacks = ranked.filter(x => !cardIsGuardKind(x.c.kind));
  const lanes = mons.map(m => attacks.filter(x => x.c.user !== 'any' && x.c.user !== 'breeder' && cardUsableBy(x.c, {
    ...m,
    ko: false
  })));
  const shared = attacks.filter(x => x.c.user === 'any' || x.c.user === 'breeder');
  const used = new Set();
  (preferOn ? preferNames : []).forEach(name => {
    const x = byName[name];
    if (x && !used.has(name)) {
      used.add(name);
      add(x.c, CARD_DECK_COPY_MAX - cards.filter(n => n === x.c.no).length);
    }
  });
  (preferOn ? recipe.field || [] : []).forEach(name => {
    const x = byName[name];
    if (x && !used.has(name)) {
      used.add(name);
      add(x.c, CARD_AI_FIELD_COPIES);
    }
  });
  let li = 0,
    guard = 0;
  while (cards.length < CARD_BATTLE_DECK_SIZE && guard++ < 400) {
    const lane = li < lanes.length ? lanes[li] : shared;
    li = (li + 1) % (lanes.length + 1);
    const x = lane.find(y => !used.has(y.c.name) && y.v >= (CARD_AI_LANE_MIN[who] ?? CARD_AI_LANE_MIN_DEFAULT));
    if (!x) continue;
    used.add(x.c.name);
    add(x.c, CARD_DECK_COPY_MAX);
  }
  for (const x of ranked) {
    if (cards.length >= CARD_BATTLE_DECK_SIZE) break;
    const have = cards.filter(n => n === x.c.no).length;
    add(x.c, CARD_DECK_COPY_MAX - have);
  }
  heavy = -99;
  for (const x of ranked) {
    if (cards.length >= CARD_BATTLE_DECK_SIZE) break;
    const have = cards.filter(n => n === x.c.no).length;
    add(x.c, CARD_DECK_COPY_MAX - have);
  }
  const sameBlood = mons.filter(m => cardAiBloodOf(m) === cardAiBloodOf(mons[0])).length >= 2;
  return {
    monsters: monsters.slice(),
    cards,
    sameBlood
  };
};
const cardAiPlanCandidates = (db, who, levelId = 'normal', monsters = []) => {
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const mons = (Array.isArray(monsters) ? monsters : []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  if (!mons.length) return [];
  const habit = cardAiDeckHabit(who, levelId);
  const byName = {};
  Object.values(db.cards).filter(c => c.ready && c.kind !== 'fld' && (c.user === 'any' || c.user === 'breeder' ? c.wave <= cfg.maxWave : mons.some(m => cardUsableBy(c, {
    ...m,
    ko: false
  }) && c.wave <= Math.max(cfg.maxWave, cardAiMonWave(db, m, c))))).forEach(c => {
    const v = cardAiCardValue(c, habit);
    if (!byName[c.name] || byName[c.name].v < v) byName[c.name] = {
      c,
      v
    };
  });
  return Object.values(byName).sort((a, b) => b.v - a.v || (a.c.no < b.c.no ? -1 : 1)).slice(0, CARD_AI_PLAN_RANGE.preferTop).map(x => x.c);
};
const cardAssistantDeckPreview = (who, styleId = 'normal', level = 'normal') => {
  if (typeof CARD_BATTLE_DATA === 'undefined' || !CARD_AI_DECKS[who]) return null;
  const sid = cardAiStyleOf(styleId) || 'normal';
  const lv = CARD_AI_BUILD[level] ? level : 'normal';
  const db = CARD_BATTLE_DATA;
  let saved = null;
  try {
    saved = typeof cardAiRecipeOf === 'function' ? cardAiRecipeOf(who, sid) : null;
  } catch (_) {
    saved = null;
  }
  const deck = cardAiBuildDeck(db, who, lv, cardAiSeededRand(`preview:${who}:${sid}:${lv}`), {
    style: sid,
    ...(saved && saved.plan ? {
      plan: saved.plan
    } : {})
  });
  return {
    monsters: deck.monsters.slice(),
    cards: deck.cards.slice(),
    styleId: sid,
    name: saved && saved.name || cardAiStyleDefaultName(who, sid),
    line: saved && saved.line || null,
    at: saved && saved.at || 0
  };
};
const cardDeckProblems = (db, deck) => {
  const out = [];
  if (!deck || !Array.isArray(deck.monsters) || !Array.isArray(deck.cards)) return ['デッキがありません'];
  if (deck.monsters.length !== 3) out.push(`モンスターが${deck.monsters.length}体です(3体にしてください)`);
  const ms = deck.monsters.map(no => cardMonsterOf(db, no));
  if (ms.some(m => !m)) out.push('知らないモンスターカードが入っています');
  const species = ms.filter(Boolean).map(m => m.species);
  if (new Set(species).size !== species.length) out.push('同じモンスターが2体入っています');
  if (deck.cards.length !== CARD_BATTLE_DECK_SIZE) out.push(`カードが${deck.cards.length}枚です(あと${CARD_BATTLE_DECK_SIZE - deck.cards.length}枚)`);
  const nos = {};
  deck.cards.forEach(no => {
    const c = cardOf(db, no);
    if (!c) {
      out.push(`知らないカード(${no})が入っています`);
      return;
    }
    nos[no] = (nos[no] || 0) + 1;
  });
  Object.entries(nos).forEach(([no, k]) => {
    if (k > CARD_DECK_COPY_MAX) out.push(`「${cardOf(db, no).name}」が${k}枚です(3枚まで)`);
  });
  return [...new Set(out)];
};
const cardDeckOwnProblems = (db, deck, collection) => {
  const out = [];
  if (!deck) return out;
  const col = collection || {};
  const n = {};
  [...(deck.monsters || []), ...(deck.cards || [])].forEach(no => {
    n[no] = (n[no] || 0) + 1;
  });
  Object.entries(n).forEach(([no, k]) => {
    const c = cardOf(db, no);
    const m = cardMonsterOf(db, no);
    const name = c ? c.name : m ? m.name : no;
    if ((col[no] || 0) < k) out.push(`「${name}」が足りません(持っているのは${col[no] || 0}枚)`);
    if (c && !c.ready) out.push(`「${name}」は準備中です`);
  });
  return out;
};
const cardDeckReady = (db, deck, collection) => cardDeckProblems(db, deck).length === 0 && cardDeckOwnProblems(db, deck, collection).length === 0;
const cardDeckAddReason = (db, deck, no, collection) => {
  const col = collection || {};
  const m = cardMonsterOf(db, no);
  if (m) {
    if (deck.monsters.includes(no)) return 'もう入っています';
    if (deck.monsters.length >= 3) return 'モンスターは3体までです';
    if (deck.monsters.some(x => (cardMonsterOf(db, x) || {}).species === m.species)) return '同じモンスターは1体までです(キラも同じモンスター)';
    if ((col[no] || 0) < 1) return '持っていません';
    return '';
  }
  const c = cardOf(db, no);
  if (!c) return '知らないカードです';
  if (!c.ready) return '準備中のカードです';
  if (deck.cards.length >= CARD_BATTLE_DECK_SIZE) return `カードは${CARD_BATTLE_DECK_SIZE}枚までです`;
  const same = deck.cards.filter(x => x === no).length;
  if (same >= CARD_DECK_COPY_MAX) return `同じカードは${CARD_DECK_COPY_MAX}枚までです`;
  const mine = deck.cards.filter(x => x === no).length;
  if (mine >= (col[no] || 0)) return `持っているのは${col[no] || 0}枚です`;
  return '';
};
const cardNewDeckId = (decks, now) => {
  let id = `deck_${Math.floor(Number(now) || 0).toString(36)}`;
  let k = 1;
  while (decks.some(d => d.id === id)) {
    id = `deck_${Math.floor(Number(now) || 0).toString(36)}_${k}`;
    k += 1;
  }
  return id;
};
const cardDecksPut = (decks, deck) => {
  const list = decks.decks.some(d => d.id === deck.id) ? decks.decks.map(d => d.id === deck.id ? deck : d) : [...decks.decks, deck].slice(0, CARD_DECK_MAX);
  return {
    active: list.some(d => d.id === decks.active) ? decks.active : list[0] ? list[0].id : null,
    decks: list
  };
};
const cardDecksRemove = (decks, id) => {
  const list = decks.decks.filter(d => d.id !== id);
  return {
    active: list.some(d => d.id === decks.active) ? decks.active : list[0] ? list[0].id : null,
    decks: list
  };
};
const CARD_KIND_ORDER = Object.freeze({
  pow: 0,
  int: 1,
  spe: 2,
  dge: 3,
  blk: 4,
  fld: 5
});
const cardSortKey = (db, no) => {
  const c = cardOf(db, no);
  if (!c) return `0-${no}`;
  return `1-${c.user === 'any' ? 'y' : c.user === 'breeder' ? 'z' : 'a'}-${CARD_KIND_ORDER[c.kind] ?? 9}-${no}`;
};
const CARD_SAVE_KEYS = Object.freeze({
  collection: 'mh_card_collection_v1',
  decks: 'mh_card_decks_v1',
  point: 'mh_card_point_v1',
  starter: 'mh_card_starter_v1',
  daily: 'mh_card_daily_v1',
  record: 'mh_card_record_v1',
  cpuUnlocked: 'mh_card_cpu_unlocked_v1',
  tutorial: 'mh_card_tutorial_v1',
  pity: 'mh_card_pack_pity_v1',
  pitySplit: 'mh_card_pack_pity_split_v1',
  shop: 'mh_card_shop_v1',
  topAssist: 'mh_card_top_assist_v1',
  rankSync: 'mh_card_rank_sync_v1',
  bgm: 'mh_card_bgm_v1',
  cpuPlaylist: 'mh_card_cpu_playlist_v1',
  settings: 'mh_card_settings_v1',
  gacha: 'mh_card_gacha_points_v1',
  catalogs: 'mh_card_catalogs_v1',
  weeklyReward: 'mh_card_weekly_reward_v1',
  aiTalk: 'mh_card_ai_talk_v1',
  aiRecipe: 'mh_card_ai_recipe_v1',
  aiDeckHistory: 'mh_card_ai_deck_history_v1',
  aiRecipe2: 'mh_card_ai_recipe_v2',
  aiDeck: 'mh_card_ai_deck_v1'
});
const CARD_POINT_STORE_KEY = typeof RHYTHM_EVENT_POINTS_KEY !== 'undefined' ? RHYTHM_EVENT_POINTS_KEY : 'mh_rhythm_event_points_v1';
const CARD_POINT_MIGRATED_KEY = 'mh_card_points_to_beatp_migrated_v1';
const cardPointMigrationAmount = (legacyRaw, migrated) => {
  if (migrated === true) return 0;
  if (typeof legacyRaw !== 'number' && typeof legacyRaw !== 'string') return 0;
  const n = Number(legacyRaw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
const cardMigratePointsOnce = async (getValue, setValue, saveAll) => {
  const migrated = await getValue(CARD_POINT_MIGRATED_KEY, null, false);
  if (migrated === true) return {
    added: 0,
    saved: false
  };
  const legacy = await getValue(CARD_SAVE_KEYS.point, null, false);
  const add = cardPointMigrationAmount(legacy, migrated);
  const entries = [{
    key: CARD_POINT_MIGRATED_KEY,
    before: migrated,
    next: true
  }];
  if (add > 0) {
    const beatBefore = await getValue(CARD_POINT_STORE_KEY, null, false);
    entries.push({
      key: CARD_POINT_STORE_KEY,
      before: beatBefore,
      next: Math.min(Number.MAX_SAFE_INTEGER, cardNormalizePoint(beatBefore) + add)
    });
  }
  const saved = await saveAll(entries, getValue, setValue);
  return {
    added: saved ? add : 0,
    saved
  };
};
const cardIsPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const cardNormalizeCollection = v => {
  const out = {};
  if (!cardIsPlainObject(v)) return out;
  Object.entries(v).forEach(([k, n]) => {
    const x = Number(n);
    if (Number.isFinite(x) && x > 0) out[k] = Math.min(99, Math.floor(x));
  });
  return out;
};
const cardNormalizePoint = v => {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
};
const cardNormalizeStarter = v => cardIsPlainObject(v) && typeof v.kit === 'string' && v.kit ? {
  kit: v.kit,
  at: Number.isFinite(Number(v.at)) ? Number(v.at) : 0
} : null;
const CARD_DECK_MAX = 20;
const cardNormalizeDecks = v => {
  const decks = (cardIsPlainObject(v) && Array.isArray(v.decks) ? v.decks : []).filter(cardIsPlainObject).slice(0, CARD_DECK_MAX).map((d, i) => ({
    id: typeof d.id === 'string' && d.id ? d.id : `deck${i + 1}`,
    name: typeof d.name === 'string' && d.name ? d.name.slice(0, 20) : `デッキ${i + 1}`,
    monsters: Array.isArray(d.monsters) ? d.monsters.filter(x => typeof x === 'string').slice(0, 3) : [],
    cards: Array.isArray(d.cards) ? d.cards.filter(x => typeof x === 'string').slice(0, CARD_BATTLE_DECK_SIZE) : []
  }));
  const active = cardIsPlainObject(v) && decks.some(d => d.id === v.active) ? v.active : decks[0] ? decks[0].id : null;
  return {
    active,
    decks
  };
};
const cardDayCarry = (saved, today) => {
  if (typeof saved !== 'string' || typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved)) return today;
  const t = Date.parse(`${today}T00:00:00Z`);
  return Number.isFinite(t) && saved === new Date(t + 86400000).toISOString().slice(0, 10) ? saved : today;
};
const cardNormalizeDaily = (v, today0) => {
  const today = cardDayCarry(cardIsPlainObject(v) ? v.day : null, today0);
  const base = {
    day: today,
    cpuPoint: 0,
    pvpPoint: 0,
    firstWin: false,
    foes: {},
    quickLoops: 0
  };
  if (!cardIsPlainObject(v) || v.day !== today) return base;
  return {
    day: today,
    cpuPoint: cardNormalizePoint(v.cpuPoint),
    pvpPoint: cardNormalizePoint(v.pvpPoint),
    firstWin: v.firstWin === true,
    foes: cardIsPlainObject(v.foes) ? {
      ...v.foes
    } : {},
    quickLoops: cardNormalizePoint(v.quickLoops)
  };
};
const CARD_LEVEL_ORDER = Object.freeze(['easy', 'normal', 'hard', 'expert', 'master']);
const CARD_BGM_DEFAULT = Object.freeze({
  top: 'atsu_cup_theme',
  cpu: 'auto',
  pvp: 'ichika_battle'
});
const CARD_BGM_RANDOM = 'random';
const normalizeCardBgm = (v, isTrack = () => true) => {
  const r = cardIsPlainObject(v) ? v : {};
  const pick = (x, def) => x === CARD_BGM_RANDOM || typeof x === 'string' && isTrack(x) ? x : def;
  return {
    top: pick(r.top, CARD_BGM_DEFAULT.top),
    cpu: r.cpu === 'auto' || typeof r.cpu === 'string' && isTrack(r.cpu) ? r.cpu : CARD_BGM_DEFAULT.cpu,
    pvp: pick(r.pvp, CARD_BGM_DEFAULT.pvp),
    watch: pick(r.watch, pick(r.pvp, CARD_BGM_DEFAULT.pvp))
  };
};
const CARD_PLAYLIST_MAX = 5;
const CARD_CPU_PLAYLIST_DEFAULT = Object.freeze({
  mua: Object.freeze(['melo_toriko']),
  kiki: Object.freeze(['eiki_boss']),
  momosuke: Object.freeze(['melo_crossing_field']),
  kyuko: Object.freeze(['melo_toward_the_stars_short']),
  dra: Object.freeze(['melo_mou_hitotsu_no_sekai_e']),
  atsu: Object.freeze(['melo_against_my_own_shadow']),
  sorashido: Object.freeze(['monster_hero_theme']),
  erubin: Object.freeze(['melo_wrath_of_the_thorn_king'])
});
const cardNormalizePlaylistList = (v, isTrack = () => true) => {
  if (Array.isArray(v) && v.includes(CARD_BGM_RANDOM)) return [CARD_BGM_RANDOM];
  const out = [];
  for (const id of Array.isArray(v) ? v : []) {
    if (out.length >= CARD_PLAYLIST_MAX) break;
    if (typeof id === 'string' && isTrack(id) && !out.includes(id)) out.push(id);
  }
  return out;
};
const cardNormalizeCpuPlaylist = (v, isTrack = () => true) => {
  const src = cardIsPlainObject(v) && cardIsPlainObject(v.assistants) ? v.assistants : {};
  const assistants = {};
  for (const who of Object.keys(CARD_CPU_PLAYLIST_DEFAULT)) {
    const list = cardNormalizePlaylistList(src[who], isTrack);
    if (!cardFoeReleased(who)) {
      if (list.length) assistants[who] = list;
      continue;
    }
    assistants[who] = list.length ? list : [...CARD_CPU_PLAYLIST_DEFAULT[who]];
  }
  return {
    v: 1,
    assistants
  };
};
const cardShufflePlaylist = (list, avoid = null, rnd = Math.random) => {
  const order = [...list];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.length >= 2 && avoid != null && order[0] === avoid) {
    const j = 1 + Math.floor(rnd() * (order.length - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  return order;
};
const cardPlaylistPlayer = (io, rnd = Math.random) => {
  let run = null;
  const stop = () => {
    if (run) {
      run = null;
      io.setOnce(null);
    }
  };
  const start = (list, playing = null) => {
    const ids = (Array.isArray(list) ? list : []).filter((id, i, a) => typeof id === 'string' && id && a.indexOf(id) === i);
    stop();
    if (ids.length < 2) {
      if (ids[0]) io.play(ids[0]);
      return;
    }
    const me = {
      list: ids,
      order: cardShufflePlaylist(ids, playing, rnd),
      at: 0,
      fails: 0
    };
    run = me;
    const next = () => {
      const last = me.order[me.at];
      me.at += 1;
      if (me.at >= me.order.length) {
        me.order = cardShufflePlaylist(me.list, last, rnd);
        me.at = 0;
      }
      playAt();
    };
    const playAt = () => {
      if (run !== me) return;
      const key = me.order[me.at];
      io.setOnce(key, {
        onEnd: () => {
          if (run !== me) return;
          me.fails = 0;
          next();
        },
        onFail: () => {
          if (run !== me) return;
          me.fails += 1;
          if (me.fails >= me.list.length) {
            stop();
            io.silence();
            return;
          }
          next();
        }
      });
      io.play(key);
      const after = me.order[me.at + 1];
      if (after && io.preload) io.preload(after);
    };
    playAt();
  };
  return {
    start,
    stop,
    active: () => !!run
  };
};
const CARD_SETTINGS_DEFAULT = Object.freeze({
  speed: 'normal',
  autoPass: true
});
const normalizeCardSettings = v => {
  const r = cardIsPlainObject(v) ? v : {};
  const pick = (val, list, def) => list.includes(val) ? val : def;
  const onOff = (val, def) => val === 'ON' || val === 'OFF' ? val : def;
  const oldFast = r.speed === 'fast';
  const think = pick(r.think, CARD_THINK_IDS, oldFast ? 'FAST' : 'NORMAL');
  return {
    speed: think === 'FAST' || think === 'FAST2' ? 'fast' : 'normal',
    autoPass: r.autoPass !== false,
    quickAutoStart: r.quickAutoStart === true,
    think,
    resultWait: pick(r.resultWait, ['NORMAL', 'SHORT', 'QUICK'], oldFast ? 'SHORT' : 'NORMAL'),
    motion: pick(r.motion, ['FULL', 'SHORT', 'OFF'], 'FULL'),
    shake: onOff(r.shake, 'ON'),
    damageNum: onOff(r.damageNum, 'ON'),
    cutin: onOff(r.cutin, 'ON'),
    bubble: pick(r.bubble, ['MANY', 'NORMAL', 'FEW', 'OFF'], 'NORMAL'),
    confirmUse: onOff(r.confirmUse, 'OFF'),
    confirmEnd: onOff(r.confirmEnd, 'OFF'),
    press: pick(r.press, ['SHORT', 'NORMAL', 'LONG'], 'NORMAL'),
    drag: onOff(r.drag, 'ON'),
    gutsPick: onOff(r.gutsPick, 'OFF'),
    handText: pick(r.handText, ['NORMAL', 'LARGE'], 'NORMAL'),
    handSort: pick(r.handSort, ['DRAW', 'KIND'], 'DRAW')
  };
};
const CARD_THINK_IDS = ['SLOW2', 'SLOW', 'NORMAL', 'FAST', 'FAST2'];
const CARD_THINK_PACE = Object.freeze({
  SLOW2: 2,
  SLOW: 1.5,
  NORMAL: 1,
  FAST: 0.5,
  FAST2: 0.25
});
const CARD_RESULT_WAIT_MS = Object.freeze({
  NORMAL: 2200,
  SHORT: 1200,
  QUICK: 500
});
const CARD_PRESS_MS = Object.freeze({
  SHORT: 300,
  NORMAL: 450,
  LONG: 700
});
const CARD_BUBBLE_PER_TURN = Object.freeze({
  MANY: 3,
  NORMAL: 2,
  FEW: 1,
  OFF: 0
});
const CARD_SETTING_GROUPS = Object.freeze([{
  title: '演出',
  items: [{
    key: 'motion',
    title: '技の動き',
    desc: '技を出したときに、モンスターが相手へ向かって動く演出です。「短め」は攻める側の動きを省き、受けた・よけた・防いだ動きだけ出します。',
    options: [{
      id: 'FULL',
      label: 'ふつう',
      note: '全部の動き'
    }, {
      id: 'SHORT',
      label: '短め',
      note: '受ける側だけ'
    }, {
      id: 'OFF',
      label: '出さない',
      note: 'すぐ次へ'
    }]
  }, {
    key: 'cutin',
    title: '大技のカットイン',
    desc: 'ダメージ6以上の大技を出したときに、カードの絵と技の名前が大きく横切る演出です。技の動きが「ふつう」のときだけ出ます。',
    options: [{
      id: 'ON',
      label: '出す',
      note: '大きく横切る'
    }, {
      id: 'OFF',
      label: '出さない',
      note: 'すぐ動く'
    }]
  }, {
    key: 'shake',
    title: '画面の揺れ',
    desc: '攻撃を受けたモンスターが揺れる演出です。止めても光や数字は出ます。',
    options: [{
      id: 'ON',
      label: '揺らす',
      note: 'いつもの見た目'
    }, {
      id: 'OFF',
      label: '揺らさない',
      note: '酔いやすい人向け'
    }]
  }, {
    key: 'damageNum',
    title: 'ダメージの数字',
    desc: '攻撃を受けたモンスターの上に出る「−3」などの大きな数字です。出さなくても、ライフの数字とバーは減ります。',
    options: [{
      id: 'ON',
      label: '出す',
      note: '大きな数字'
    }, {
      id: 'OFF',
      label: '出さない',
      note: 'ライフだけ'
    }]
  }]
}, {
  title: '速さ',
  items: [{
    key: 'think',
    title: '相手が考える時間',
    only: 'cpu',
    desc: 'フリー対戦で、相手の助手が技や守りを決めるまでの間です。マルチ対戦では相手が人なので変わりません。',
    options: [{
      id: 'SLOW2',
      label: 'とても\nゆっくり',
      note: '×2'
    }, {
      id: 'SLOW',
      label: 'ゆっくり',
      note: '×1.5'
    }, {
      id: 'NORMAL',
      label: 'ふつう',
      note: '×1'
    }, {
      id: 'FAST',
      label: 'はやい',
      note: '×0.5'
    }, {
      id: 'FAST2',
      label: 'とても\nはやい',
      note: '×0.25'
    }]
  }, {
    key: 'resultWait',
    title: '結果までの間',
    only: 'cpu',
    desc: 'フリー対戦で、勝ち負けが決まってから結果の画面に移るまでの間です。',
    options: [{
      id: 'NORMAL',
      label: 'ふつう',
      note: '約2秒'
    }, {
      id: 'SHORT',
      label: '短め',
      note: '約1秒'
    }, {
      id: 'QUICK',
      label: 'すぐ',
      note: '約0.5秒'
    }]
  }]
}, {
  title: '助手',
  items: [{
    key: 'bubble',
    title: '対戦中のひとこと',
    only: 'cpu',
    desc: 'フリー対戦で、相手の助手がしゃべる吹き出しの多さです。「出さない」は、勝ち負けのときも出しません。',
    options: [{
      id: 'MANY',
      label: '多め',
      note: '1ターン3回まで'
    }, {
      id: 'NORMAL',
      label: 'ふつう',
      note: '1ターン2回まで'
    }, {
      id: 'FEW',
      label: '少なめ',
      note: '1ターン1回まで'
    }, {
      id: 'OFF',
      label: '出さない',
      note: 'しゃべらない'
    }]
  }]
}, {
  title: '操作',
  items: [{
    key: 'confirmUse',
    title: '技を使う前の確認',
    desc: '技を選んで相手をタップ(か運んで置く)したときに、「使いますか？」と1回確かめます。押しまちがいを防げます。',
    options: [{
      id: 'OFF',
      label: '確かめない',
      note: 'すぐ使う'
    }, {
      id: 'ON',
      label: '確かめる',
      note: '「使う」で決める'
    }]
  }, {
    key: 'confirmEnd',
    title: 'ターン終了の確認',
    desc: 'ガッツを置いて「ターン終了」を押したときに、1回確かめます。',
    options: [{
      id: 'OFF',
      label: '確かめない',
      note: 'すぐ終わる'
    }, {
      id: 'ON',
      label: '確かめる',
      note: '「終わる」で決める'
    }]
  }, {
    key: 'press',
    title: '長押しで詳しく出るまで',
    desc: 'カードを長押ししたときに、大きな絵と文の画面が出るまでの時間です。',
    options: [{
      id: 'SHORT',
      label: '短め',
      note: '約0.3秒'
    }, {
      id: 'NORMAL',
      label: 'ふつう',
      note: '約0.45秒'
    }, {
      id: 'LONG',
      label: '長め',
      note: '約0.7秒'
    }]
  }, {
    key: 'drag',
    title: '手札を運ぶ操作',
    desc: '手札を指で持って、狙うモンスターやガッツの置き場へ運ぶ操作です。使わないときは、タップだけで遊びます。',
    options: [{
      id: 'ON',
      label: '使う',
      note: '運んでもタップでも'
    }, {
      id: 'OFF',
      label: '使わない',
      note: 'タップだけ'
    }]
  }]
}, {
  title: '自動',
  items: [{
    key: 'autoPass',
    bool: true,
    title: '守れないときは自動で「守らない」',
    desc: '攻撃されたときに、使える回避・防御のカードが1枚も無ければ、理由を少し見せてから自動で「守らない」にします。',
    options: [{
      id: 'ON',
      label: 'する',
      note: '自動で進む'
    }, {
      id: 'OFF',
      label: 'しない',
      note: '自分で押す'
    }]
  }, {
    key: 'gutsPick',
    title: 'ガッツにするカードのおすすめ',
    desc: 'ガッツを置く場面になったら、おすすめのカードを先に選んでおきます。選び直してから「ターン終了」を押せます。',
    options: [{
      id: 'OFF',
      label: '選ばない',
      note: '自分で選ぶ'
    }, {
      id: 'ON',
      label: '選んでおく',
      note: '直してもOK'
    }]
  }]
}, {
  title: '表示',
  items: [{
    key: 'handText',
    title: '手札の下の字',
    desc: '手札の下に出す名前・ガッツ・ダメージの字の大きさです。狭い画面では、ふつうのままになります。',
    options: [{
      id: 'NORMAL',
      label: 'ふつう',
      note: 'いつもの大きさ'
    }, {
      id: 'LARGE',
      label: '大きめ',
      note: '読みやすく'
    }]
  }, {
    key: 'handSort',
    title: '手札の並べ方',
    desc: '手札を並べる順番です。並べ方を変えても、出すカードは変わりません。',
    options: [{
      id: 'DRAW',
      label: '引いた順',
      note: 'いつもの並び'
    }, {
      id: 'KIND',
      label: '種類順',
      note: 'ちから→かしこさ→特殊→回避→防御'
    }]
  }]
}]);
const cardNormalizeLevelCounts = v => {
  const r = cardIsPlainObject(v) ? v : {};
  return Object.fromEntries(CARD_LEVEL_ORDER.map(lv => [lv, cardNormalizePoint(r[lv])]));
};
const CARD_WEEK_START_HOUR_JST = 4;
const CARD_WEEK_START_HOUR_JST_OLD = 5;
const CARD_WEEK_SWITCH_MS = Date.UTC(2026, 10, 8, 19, 0, 0);
const cardWeekStartHourAt = now => Number(now) >= CARD_WEEK_SWITCH_MS ? CARD_WEEK_START_HOUR_JST : CARD_WEEK_START_HOUR_JST_OLD;
const cardWeekKeyJst = now => {
  const d = new Date(Number(now) + (9 - cardWeekStartHourAt(now)) * 3600 * 1000);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
};
const cardNormalizeRank = v => {
  const r = cardIsPlainObject(v) ? v : {};
  const week = cardIsPlainObject(r.week) ? r.week : {};
  const streak = cardIsPlainObject(r.streak) ? r.streak : {};
  const now = cardNormalizePoint(streak.now);
  return {
    total: cardNormalizeLevelCounts(r.total),
    week: {
      key: typeof week.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week.key) ? week.key : '',
      wins: cardNormalizeLevelCounts(week.wins)
    },
    streak: {
      now,
      best: Math.max(now, cardNormalizePoint(streak.best))
    }
  };
};
const cardNormalizeRecord = v => {
  const r = cardIsPlainObject(v) ? v : {};
  const cpu = cardIsPlainObject(r.cpu) ? r.cpu : {};
  const pvp = cardIsPlainObject(r.pvp) ? r.pvp : {};
  const beaten = cardIsPlainObject(r.beaten) ? r.beaten : {};
  const byLevel = cardIsPlainObject(r.byLevel) ? r.byLevel : {};
  return {
    cpu: {
      win: cardNormalizePoint(cpu.win),
      lose: cardNormalizePoint(cpu.lose),
      surrender: cardNormalizePoint(cpu.surrender)
    },
    pvp: {
      win: cardNormalizePoint(pvp.win),
      lose: cardNormalizePoint(pvp.lose)
    },
    beaten: Object.fromEntries(Object.entries(beaten).filter(([, x]) => x === true)),
    recent: Array.isArray(r.recent) ? r.recent.filter(cardIsPlainObject).slice(0, 30) : [],
    byLevel: {
      win: cardNormalizeLevelCounts(byLevel.win),
      lose: cardNormalizeLevelCounts(byLevel.lose)
    },
    rank: cardNormalizeRank(r.rank)
  };
};
const cardRecordAfter = (record, {
  who,
  level,
  outcome,
  at,
  rankable
}) => {
  const rec = cardNormalizeRecord(record);
  const win = outcome === 'win';
  const lv = CARD_LEVEL_ORDER.includes(level) ? level : null;
  const side = win ? 'win' : 'lose';
  const next = {
    ...rec,
    cpu: {
      ...rec.cpu,
      [outcome]: (rec.cpu[outcome] || 0) + 1
    },
    beaten: win ? {
      ...rec.beaten,
      [who]: true
    } : rec.beaten,
    recent: [{
      at,
      who,
      level,
      outcome
    }, ...rec.recent].slice(0, 30),
    byLevel: lv ? {
      ...rec.byLevel,
      [side]: {
        ...rec.byLevel[side],
        [lv]: rec.byLevel[side][lv] + 1
      }
    } : rec.byLevel
  };
  if (!rankable || !lv) return next;
  const key = cardWeekKeyJst(at);
  const weekWins = rec.rank.week.key === key ? rec.rank.week.wins : cardNormalizeLevelCounts(null);
  const streakNow = win ? rec.rank.streak.now + 1 : 0;
  next.rank = {
    total: win ? {
      ...rec.rank.total,
      [lv]: rec.rank.total[lv] + 1
    } : rec.rank.total,
    week: {
      key,
      wins: win ? {
        ...weekWins,
        [lv]: weekWins[lv] + 1
      } : weekWins
    },
    streak: {
      now: streakNow,
      best: Math.max(rec.rank.streak.best, streakNow)
    }
  };
  return next;
};
const cardRankRow = (record, {
  dexCount,
  dexTotal,
  userName,
  icon,
  profileFrame,
  breederId,
  now
}) => {
  const rank = cardNormalizeRecord(record).rank;
  const key = cardWeekKeyJst(now);
  const weekWins = rank.week.key === key ? rank.week.wins : cardNormalizeLevelCounts(null);
  const row = {
    user_name: String(userName || '名無しのブリーダー').slice(0, 40),
    ...(typeof breederId === 'string' && breederId ? {
      breeder_id: breederId
    } : {}),
    icon: icon ?? null,
    ...(profileFrame ? {
      profile_frame: profileFrame
    } : {}),
    week_key: key,
    best_streak: rank.streak.best,
    current_streak: rank.streak.now,
    dex_count: cardNormalizePoint(dexCount),
    dex_total: cardNormalizePoint(dexTotal)
  };
  CARD_LEVEL_ORDER.forEach(lv => {
    row[`wins_${lv}`] = rank.total[lv];
    row[`week_wins_${lv}`] = weekWins[lv];
  });
  return row;
};
const cardNormalizeCpuUnlocked = v => {
  const r = cardIsPlainObject(v) ? v : {};
  return {
    hard: r.hard === true,
    expert: r.expert === true,
    master: r.master === true
  };
};
const cardUnlockedWithRecord = (unlocked, record) => {
  const u = cardNormalizeCpuUnlocked(unlocked);
  const rec = cardNormalizeRecord(record);
  const wonAt = lv => rec.byLevel.win[lv] > 0 || rec.recent.some(x => x.level === lv && x.outcome === 'win');
  const out = {
    ...u
  };
  for (let i = 1; i < CARD_LEVEL_ORDER.length - 1; i++) {
    const next = CARD_LEVEL_ORDER[i + 1];
    if (!out[next] && wonAt(CARD_LEVEL_ORDER[i])) out[next] = true;
  }
  return out;
};
const cardLevelOpen = (unlocked, levelId) => levelId === 'easy' || levelId === 'normal' || unlocked && unlocked[levelId] === true;
const CARD_STARTER_POINT = 300;
const cardGrantStarter = (db, {
  collection,
  decks,
  point,
  starter
}, kitId, now) => {
  if (starter) return null;
  const kit = db.starters[kitId];
  if (!kit) return null;
  const nextCol = {
    ...collection
  };
  [...kit.monsters, ...kit.cards].forEach(no => {
    nextCol[no] = Math.min(99, (nextCol[no] || 0) + 1);
  });
  const deck = {
    id: `starter_${kitId}`,
    name: kit.name,
    monsters: kit.monsters.slice(),
    cards: kit.cards.slice()
  };
  const nextDecks = {
    active: deck.id,
    decks: [deck, ...decks.decks.filter(d => d.id !== deck.id)].slice(0, CARD_DECK_MAX)
  };
  return {
    collection: nextCol,
    decks: nextDecks,
    point: point + CARD_STARTER_POINT,
    starter: {
      kit: kitId,
      at: now
    }
  };
};
const CARD_LOSE_SHARE = 3 / 4;
const cardLosePoint = level => Math.floor(level.point * CARD_LOSE_SHARE);
const cardLoseLoops = level => Math.floor(level.loops * CARD_LOSE_SHARE);
const cardLoseScaled = (n, ownTurns) => Math.floor(n * Math.min(1, Math.max(0, Number(ownTurns) || 0) / CARD_LOSE_FULL_TURNS));
const CARD_SURRENDER_POINT_PER_KO = 10;
const CARD_FIRST_WIN_BONUS = 50;
const CARD_MIN_OWN_TURNS = 3;
const CARD_LOSE_FULL_TURNS = 10;
const CARD_PVP_REWARD = Object.freeze({
  x: 2,
  win: {
    point: CARD_AI_LEVELS.master.point * 2,
    loops: CARD_AI_LEVELS.master.loops * 2
  },
  lose: {
    point: cardLosePoint(CARD_AI_LEVELS.master),
    loops: cardLoseLoops(CARD_AI_LEVELS.master)
  },
  left: {
    point: 0,
    loops: 0
  }
});
const cardOwnTurns = (st, p) => {
  const t = Math.max(0, Number(st && st.turn) || 0);
  return st && st.first === p ? Math.ceil(t / 2) : Math.floor(t / 2);
};
const cardKoCount = (st, p) => st && st.players && st.players[cardOther(p)] ? st.players[cardOther(p)].mons.filter(m => m.ko).length : 0;
const cardResultFacts = (st, p = CARD_ME) => st ? {
  ownTurns: cardOwnTurns(st, p),
  kos: cardKoCount(st, p)
} : {
  ownTurns: CARD_LOSE_FULL_TURNS,
  kos: 0
};
const cardCpuBasePoint = (levelId, outcome, facts) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  if (facts.ownTurns < CARD_MIN_OWN_TURNS) return 0;
  if (outcome === 'win') return level.point;
  if (outcome === 'lose') return cardLoseScaled(cardLosePoint(level), facts.ownTurns);
  if (outcome === 'surrender') return Math.min(cardLoseScaled(cardLosePoint(level), facts.ownTurns), facts.kos * CARD_SURRENDER_POINT_PER_KO);
  return 0;
};
const cardCpuLoops = (levelId, outcome, facts = cardResultFacts(null), mult = 1) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  if (facts.ownTurns < CARD_MIN_OWN_TURNS) return 0;
  const loseFull = cardLoseLoops(level);
  let n = 0;
  if (outcome === 'win') n = level.loops;else if (outcome === 'lose') n = Math.floor(loseFull * Math.min(1, facts.ownTurns / CARD_LOSE_FULL_TURNS));else if (outcome === 'surrender') n = Math.min(loseFull, Math.round(facts.kos * loseFull / 3));
  return cardLifeUpApply(n, mult);
};
const CARD_LIFE_UP_MULT = 1.375;
const CARD_LIFE_UP_LABEL = '1.375倍';
const cardLifeUpApply = (n, mult = 1) => {
  const v = Number.isFinite(n) ? n : 0;
  return Number.isFinite(mult) && mult > 1 && v > 0 ? Math.round(v * mult) : v;
};
const cardCpuReward = (daily, levelId, outcome, facts = cardResultFacts(null), mult = 1) => {
  const base = cardCpuBasePoint(levelId, outcome, facts);
  const got = cardLifeUpApply(base, mult);
  const bonus = outcome === 'win' && base > 0 && !daily.firstWin ? CARD_FIRST_WIN_BONUS : 0;
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  const full = outcome === 'win' ? level.point : cardLosePoint(level);
  return {
    base,
    got,
    lifeUp: got > base,
    capped: false,
    bonus,
    total: got + bonus,
    short: facts.ownTurns < CARD_MIN_OWN_TURNS,
    full,
    ownTurns: facts.ownTurns,
    kos: facts.kos,
    daily: {
      ...daily,
      cpuPoint: daily.cpuPoint + got,
      firstWin: daily.firstWin || bonus > 0
    }
  };
};
const cardUnlockAfterWin = (unlocked, levelId) => {
  const i = CARD_LEVEL_ORDER.indexOf(levelId);
  const next = CARD_LEVEL_ORDER[i + 1];
  if (i < 1 || !next || unlocked[next]) return unlocked;
  return {
    ...unlocked,
    [next]: true
  };
};
const cardSimulate = (db, {
  decks,
  policies,
  seed = 1,
  first = 0,
  maxSteps = 4000
}) => {
  let st = cardCreateGame(db, {
    decks,
    seed,
    first
  });
  let s = seed * 7919 >>> 0;
  const rand = () => {
    const n = cardRngNext(s);
    s = n.s;
    return n.v;
  };
  for (let i = 0; i < maxSteps && st.winner === null; i++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    const act = cardAiChooseAction(db, st, policies[who], rand);
    const next = cardApplyAction(db, st, act);
    if (!next) {
      const fb = st.pending ? {
        type: 'pass'
      } : st.phase === 'main' ? {
        type: 'endAttacks'
      } : st.phase === 'guts' ? {
        type: 'guts',
        hand: []
      } : null;
      st = cardApplyAction(db, st, fb) || st;
      if (!fb) break;
    } else st = next;
  }
  return st;
};
