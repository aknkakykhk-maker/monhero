const cardPvpOpen = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardBattle === true;
const CARD_PVP_ICON_MAX = 64;
const CARD_PVP_HIDDEN = -1;
const CARD_PVP_ROOM_TOPIC = 'realtime:mhc-room-';
const CARD_PVP_HEARTBEAT_MS = 2000;
const CARD_PVP_RESEND_MS = 1500;
const CARD_PVP_ALIVE_MS = 120000;
const CARD_PVP_NAME_MAX = 16;
const CARD_PVP_TURN_MS = 60000;
const CARD_PVP_GUARD_MS = 15000;
const CARD_PVP_TIMEOUT_LOSE = 3;
const CARD_PVP_STALL_GRACE_MS = 20000;
const CARD_PVP_QUIET_MS = 6000;
const CARD_PVP_RECONNECT_MS = 3000;
const CARD_PVP_VERIFY_WAIT_MS = 15000;
const CARD_PVP_SLEEP_MS = 10000;
const CARD_PVP_PENALTY_KEY = 'mh_card_pvp_penalty_v1';
const CARD_PVP_PENALTY_MS = 3 * 60 * 1000;
const cardPvpNormalizePenalty = v => Number.isFinite(v) && v > 0 ? v : 0;
const CARD_PVP_STAMPS = Object.freeze(['よろしく！', 'ナイス！', 'うまい！', '考え中…', 'ありがとう！', 'もう1回やろ！']);
const CARD_PVP_CHAT_GAP_MS = 1500;
const CARD_PVP_LOBBY_TOPIC = 'realtime:mhc-lobby-free';
const CARD_PVP_LOBBY_FRESH_MS = 6000;
const CARD_PVP_LOBBY_JOIN_MS = 8000;
const CARD_PVP_RATING_TABLE = 'card_battle_pvp_ratings';
const CARD_PVP_RATING_START = 1500;
const CARD_PVP_RERATE_AT = Date.parse('2026-10-28T11:06:19+09:00');
const cardPvpFlip = act => {
  if (!act || typeof act !== 'object') return act;
  const out = JSON.parse(JSON.stringify(act));
  if (out.target && (out.target.p === 0 || out.target.p === 1)) out.target.p = 1 - out.target.p;
  return out;
};
const cardPvpRevealOf = (st, act, p = 0) => {
  if (!st || !act) return {};
  const hand = st.players[p].hand;
  const idxs = act.type === 'reveal' ? hand.map((_, i) => i) : act.type === 'guard' ? [act.hand] : act.type === 'attack' || act.type === 'breeder' || act.type === 'discard' || act.type === 'pray' ? act.hand || [] : [];
  const out = {};
  idxs.forEach(i => {
    if (Number.isInteger(i) && i >= 0 && i < hand.length) out[i] = hand[i];
  });
  return out;
};
const cardPvpNewGame = (db, {
  myDeck,
  mySeed,
  foeMonsters,
  foeCount = CARD_BATTLE_DECK_SIZE,
  first,
  names
}) => cardCreateGame(db, {
  decks: [{
    monsters: myDeck.monsters,
    cards: myDeck.cards
  }, {
    monsters: foeMonsters,
    cards: Array.from({
      length: foeCount
    }, () => CARD_PVP_HIDDEN)
  }],
  names,
  seed: mySeed >>> 0,
  first
});
const cardPvpDecider = st => st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? 1 - st.first : cardDecider(st);
const cardPvpApplyRemote = (db, st, msg) => {
  if (!st || !msg || !msg.act || st.winner !== null || cardPvpDecider(st) !== 1) return null;
  const s = cardClone(st);
  const foe = s.players[1];
  if (!(s.pendingChoice && s.pendingChoice.src === 'oppHand')) foe.hand = foe.hand.map(() => CARD_PVP_HIDDEN);
  if (Array.isArray(msg.discard)) foe.discard.forEach((no, i) => {
    if (no === CARD_PVP_HIDDEN && cardOf(db, msg.discard[i])) foe.discard[i] = msg.discard[i];
  });
  const reveal = msg.reveal && typeof msg.reveal === 'object' ? msg.reveal : {};
  for (const [k, no] of Object.entries(reveal)) {
    const i = Number(k);
    if (!Number.isInteger(i) || i < 0 || i >= foe.hand.length || foe.hand[i] !== CARD_PVP_HIDDEN || !cardOf(db, no)) return null;
    foe.hand[i] = no;
  }
  const next = cardApplyAction(db, s, cardPvpFlip(msg.act));
  if (!next) return null;
  if (Array.isArray(msg.discard)) {
    if (msg.discard.length !== next.players[1].discard.length) return null;
    for (let i = 0; i < msg.discard.length; i++) {
      const have = next.players[1].discard[i];
      if (!cardOf(db, msg.discard[i]) || have !== CARD_PVP_HIDDEN && have !== msg.discard[i]) return null;
    }
    next.players[1].discard = msg.discard.slice();
    const ch = next.pendingChoice;
    if (ch && ch.p === 1 && ch.src === 'discard' && !st.pendingChoice) {
      const fa = cardPvpFlip(msg.act);
      const e = cardEff(cardOf(db, ch.card), 'choose');
      const used = Array.isArray(fa.hand) ? fa.hand.length : 0;
      if (e) ch.cands = cardChoiceCands(db, next, 1, fa.mon !== undefined ? fa.mon : -1, e, next.players[1].discard.length - used);
    }
  }
  next.players[1].deck = next.players[1].deck.map(() => CARD_PVP_HIDDEN);
  return next;
};
const cardPvpPatchDiscard = (db, st, list) => {
  if (!st || !Array.isArray(list) || list.length !== st.players[1].discard.length) return st;
  if (list.some((no, i) => !cardOf(db, no) || st.players[1].discard[i] !== CARD_PVP_HIDDEN && st.players[1].discard[i] !== no)) return st;
  const s = cardClone(st);
  s.players[1].discard = list.slice();
  return s;
};
const cardPvpLimitMs = st => st.pending || st.pendingDiscard || st.pendingReveal || st.pendingPray ? CARD_PVP_GUARD_MS : CARD_PVP_TURN_MS;
const cardPvpClockKey = st => `${cardPvpDecider(st)}-${st.turn}-${st.pendingPray ? `p${st.log.length}` : st.pending ? `g${st.log.length}` : st.pendingDiscard ? `d${st.log.length}` : st.pendingReveal ? `r${st.log.length}` : st.pendingChoice ? `c${st.log.length}` : st.phase === 'setup' ? 's' : 'm'}`;
const cardPvpTimeoutAct = st => st.pendingPray ? {
  type: 'pray'
} : st.pendingReveal ? {
  type: 'reveal'
} : st.pendingChoice ? {
  type: 'choose',
  pick: st.pendingChoice.cands[0]
} : st.pendingDiscard ? {
  type: 'discard',
  hand: Array.from({
    length: st.pendingDiscard.n
  }, (_, i) => i)
} : st.phase === 'setup' ? {
  type: 'setupGuts',
  hand: []
} : st.pending ? {
  type: 'pass'
} : st.phase === 'main' ? {
  type: 'endAttacks'
} : {
  type: 'guts',
  hand: []
};
const cardPvpReward = (outcome, facts) => {
  const r = cardPvpRewardBase(outcome, facts);
  const x = Number.isInteger(CARD_PVP_REWARD.x) && CARD_PVP_REWARD.x > 0 ? CARD_PVP_REWARD.x : 1;
  return {
    ...r,
    point: r.point * x,
    loops: r.loops * x
  };
};
const cardPvpRewardBase = (outcome, facts) => {
  const f = facts || {
    ownTurns: 0,
    kos: 0
  };
  if (f.ownTurns < CARD_MIN_OWN_TURNS || outcome === 'left') return {
    point: 0,
    loops: 0,
    short: f.ownTurns < CARD_MIN_OWN_TURNS
  };
  const W = CARD_PVP_REWARD.win,
    L = CARD_PVP_REWARD.lose;
  if (outcome === 'win') return {
    point: W.point,
    loops: W.loops,
    short: false
  };
  if (outcome === 'surrender') return {
    point: Math.min(cardLoseScaled(L.point, f.ownTurns), f.kos * CARD_SURRENDER_POINT_PER_KO),
    loops: Math.min(L.loops, Math.round(f.kos * L.loops / 3)),
    short: false
  };
  return {
    point: cardLoseScaled(L.point, f.ownTurns),
    loops: Math.floor(L.loops * Math.min(1, f.ownTurns / CARD_LOSE_FULL_TURNS)),
    short: false
  };
};
const cardPvpSealText = ({
  seed,
  salt,
  deck
}) => JSON.stringify({
  s: seed >>> 0,
  k: String(salt),
  m: deck.monsters,
  c: deck.cards
});
const cardPvpSha256 = async text => {
  const c = typeof crypto !== 'undefined' && crypto.subtle ? crypto : null;
  if (!c) return '';
  const buf = await c.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
};
const cardPvpTruthGame = (db, {
  myDeck,
  mySeed,
  foeDeck,
  foeSeed,
  first,
  names
}) => {
  const st = cardCreateGame(db, {
    decks: [myDeck, foeDeck],
    names,
    seed: mySeed >>> 0,
    first
  });
  const theirs = cardCreateGame(db, {
    decks: [foeDeck, myDeck],
    seed: foeSeed >>> 0,
    first: 1 - first
  });
  st.players[1] = {
    ...theirs.players[0],
    name: st.players[1].name
  };
  return st;
};
const cardPvpVerify = (db, {
  myDeck,
  mySeed,
  foeDeck,
  foeSeed,
  first,
  names,
  history,
  winner
}) => {
  if (!foeDeck || !Array.isArray(foeDeck.cards) || !Array.isArray(foeDeck.monsters)) return {
    ok: false,
    why: '相手のデッキが読めない'
  };
  const problems = cardDeckProblems(db, foeDeck);
  if (problems.length) return {
    ok: false,
    why: `相手のデッキが決まりに合わない(${problems[0]})`
  };
  let st = cardPvpTruthGame(db, {
    myDeck,
    mySeed,
    foeDeck,
    foeSeed,
    first,
    names
  });
  for (let n = 0; n < history.length; n++) {
    const e = history[n];
    if (cardPvpDecider(st) !== e.by) return {
      ok: false,
      why: `${n + 1}手目: ターンでない人の手`
    };
    if (e.by === 1) {
      for (const [k, no] of Object.entries(e.reveal || {})) {
        if (st.players[1].hand[Number(k)] !== no) return {
          ok: false,
          why: `${n + 1}手目: 相手の手札に無いカードを使った`
        };
      }
    }
    const next = cardApplyAction(db, st, e.act);
    if (!next) return {
      ok: false,
      why: `${n + 1}手目: ルールに合わない手`
    };
    st = next;
  }
  if (winner !== undefined && winner !== null && st.winner !== winner) return {
    ok: false,
    why: '勝ち負けが合わない'
  };
  return {
    ok: true,
    why: '',
    winner: st.winner
  };
};
const cardPvpInt = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : null;
const cardPvpCleanAct = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const types = ['setupGuts', 'guts', 'attack', 'breeder', 'guard', 'pass', 'endAttacks', 'discard', 'reveal', 'choose', 'pray', 'backToAttack'];
  if (!types.includes(raw.type)) return null;
  const act = {
    type: raw.type
  };
  if (raw.type === 'guard') {
    act.hand = cardPvpInt(raw.hand, 20);
    act.mon = cardPvpInt(raw.mon, 2);
    if (act.hand === null || act.mon === null) return null;
    if (raw.to !== undefined) {
      act.to = cardPvpInt(raw.to, 2);
      if (act.to === null) return null;
    }
    return act;
  }
  if (raw.type === 'reveal' || raw.type === 'backToAttack') return act;
  if (raw.type === 'choose') {
    act.pick = cardPvpInt(raw.pick, 60);
    return act.pick === null ? null : act;
  }
  if (Array.isArray(raw.hand)) {
    act.hand = raw.hand.slice(0, 20).map(i => cardPvpInt(i, 20));
    if (act.hand.some(i => i === null)) return null;
  }
  if (raw.mon !== undefined) {
    act.mon = cardPvpInt(raw.mon, 2);
    if (act.mon === null) return null;
  }
  if (raw.target !== undefined) {
    if (raw.target === null) act.target = null;else {
      const p = cardPvpInt(raw.target && raw.target.p, 1);
      const m = cardPvpInt(raw.target && raw.target.m, 2);
      if (p === null || m === null) return null;
      act.target = {
        p,
        m
      };
    }
  }
  if (raw.split !== undefined) {
    if (!Array.isArray(raw.split) || raw.split.length !== 3) return null;
    act.split = raw.split.map(x => cardPvpInt(x, 30));
    if (act.split.some(x => x === null)) return null;
  }
  if (raw.fuse !== undefined) {
    const f = raw.fuse || {};
    const a = cardPvpInt(f.a, 2),
      b = cardPvpInt(f.b, 2);
    if (a === null || b === null || typeof f.no !== 'string' || !/^C-[0-9A-Z-]{1,8}$/.test(f.no)) return null;
    act.fuse = {
      a,
      b,
      no: f.no
    };
  }
  if (raw.emerge !== undefined) {
    if (typeof raw.emerge !== 'string' || !/^C-[0-9A-Z-]{1,8}$/.test(raw.emerge)) return null;
    act.emerge = raw.emerge;
  }
  if (raw.toss !== undefined) {
    if (!Array.isArray(raw.toss)) return null;
    act.toss = raw.toss.slice(0, 20).map(i => cardPvpInt(i, 20));
    if (act.toss.some(i => i === null)) return null;
  }
  if (raw.form !== undefined) {
    if (raw.form !== 'air' && raw.form !== 'ground') return null;
    act.form = raw.form;
  }
  if (raw.bind !== undefined && raw.bind !== null) {
    if (typeof raw.bind !== 'string' || !raw.bind || raw.bind.length > 16) return null;
    act.bind = raw.bind;
  }
  return act;
};
const cardPvpCardId = v => typeof v === 'string' && /^[0-9A-Z-]{1,10}$/.test(v) ? v : null;
const cardPvpCleanCards = (list, max) => Array.isArray(list) ? list.slice(0, max).map(cardPvpCardId) : null;
const cardPvpCleanMessage = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.t !== 'string' || typeof raw.from !== 'string') return null;
  const from = raw.from.slice(0, 40);
  if (raw.t === 'hb') {
    const mons = cardPvpCleanCards(raw.mons, 3);
    return {
      t: 'hb',
      from,
      name: rhythmMultiText(raw.name, CARD_PVP_NAME_MAX),
      icon: rhythmMultiText(raw.icon, CARD_PVP_ICON_MAX),
      fr: typeof raw.fr === 'string' ? raw.fr.slice(0, 40) : null,
      at: Number.isFinite(raw.at) ? raw.at : 0,
      mons: mons && mons.length === 3 && !mons.includes(null) ? mons : null,
      count: cardPvpInt(raw.count, 60),
      seal: typeof raw.seal === 'string' && /^[0-9a-f]{64}$/.test(raw.seal) ? raw.seal : null,
      match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : null,
      bid: typeof raw.bid === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.bid) ? raw.bid : null,
      dn: typeof raw.dn === 'string' ? rhythmMultiText(raw.dn, 30) || null : null,
      rd: cardPvpInt(raw.rd, 1000) || 0,
      w: cardPvpInt(raw.w, 999) || 0,
      ov: typeof raw.ov === 'string' ? raw.ov.slice(0, 40) : null,
      rv: cardPvpRv(raw.rv),
      aw: raw.aw === 1 ? 1 : 0
    };
  }
  if (raw.t === 'start') return {
    t: 'start',
    from,
    match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : '',
    hostFirst: raw.hostFirst === true,
    guest: typeof raw.guest === 'string' ? raw.guest.slice(0, 40) : ''
  };
  if (raw.t === 'act') {
    const act = cardPvpCleanAct(raw.act);
    const seq = cardPvpInt(raw.seq, 100000);
    const discard = cardPvpCleanCards(raw.discard, 60);
    if (!act || !seq || discard && discard.includes(null)) return null;
    const reveal = {};
    if (raw.reveal && typeof raw.reveal === 'object') for (const [k, v] of Object.entries(raw.reveal).slice(0, 5)) {
      const i = Number(k);
      if (Number.isInteger(i) && i >= 0 && i < 20 && cardPvpCardId(v)) reveal[i] = v;
    }
    return {
      t: 'act',
      from,
      match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : '',
      seq,
      act,
      reveal,
      discard
    };
  }
  if (raw.t === 'ack') {
    const discard = cardPvpCleanCards(raw.discard, 60);
    return {
      t: 'ack',
      from,
      seq: cardPvpInt(raw.seq, 100000) || 0,
      discard: discard && !discard.includes(null) ? discard : null
    };
  }
  if (raw.t === 'open') {
    const cards = cardPvpCleanCards(raw.cards, 60);
    const mons = cardPvpCleanCards(raw.mons, 3);
    if (!cards || cards.includes(null) || !mons || mons.includes(null)) return null;
    return {
      t: 'open',
      from,
      seed: Number.isInteger(raw.seed) ? raw.seed >>> 0 : 0,
      salt: typeof raw.salt === 'string' ? raw.salt.slice(0, 40) : '',
      deck: {
        monsters: mons,
        cards
      },
      match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : ''
    };
  }
  if (raw.t === 'seek') {
    const code = rhythmMultiNormalizeCode(raw.code);
    if (!code || !Number.isFinite(raw.at)) return null;
    return {
      t: 'seek',
      from,
      code,
      at: raw.at,
      name: typeof raw.name === 'string' ? rhythmMultiText(raw.name, CARD_PVP_NAME_MAX) || null : null,
      icon: typeof raw.icon === 'string' ? rhythmMultiText(raw.icon, CARD_PVP_ICON_MAX) || null : null,
      fr: typeof raw.fr === 'string' && raw.fr ? raw.fr.slice(0, 40) : null,
      rt: Number.isInteger(raw.rt) && raw.rt >= 0 && raw.rt <= 10000 ? raw.rt : null,
      rv: cardPvpRv(raw.rv)
    };
  }
  if (raw.t === 'chat') {
    const sf = typeof multiStampCleanFace === 'function' ? multiStampCleanFace(raw.sf) : null;
    const sw = typeof multiStampCleanWord === 'function' ? multiStampCleanWord(raw.sw) : null;
    const st = sf && sw ? {
      sf,
      sw
    } : {};
    if (typeof raw.x === 'string') {
      const x0 = cardChatClean(raw.x);
      const x = st.sw === 'x' && typeof multiStampCleanText === 'function' ? multiStampCleanText(x0) : x0;
      return x ? {
        t: 'chat',
        from,
        x,
        ...st
      } : null;
    }
    const i = cardPvpInt(raw.i, CARD_PVP_STAMPS.length - 1);
    return i === null ? null : {
      t: 'chat',
      from,
      i,
      ...st
    };
  }
  if (raw.t === 'wsay') {
    const x = cardChatClean(raw.x);
    return x ? {
      t: 'wsay',
      from,
      v: typeof raw.v === 'string' ? raw.v.slice(0, 40) : '',
      n: rhythmMultiText(raw.n, CARD_PVP_NAME_MAX) || 'ブリーダー',
      x,
      sp: raw.sp === true
    } : null;
  }
  if (raw.t === 'again') {
    const rd = cardPvpInt(raw.rd, 1000);
    const seal = typeof raw.seal === 'string' && /^[0-9a-f]{64}$/.test(raw.seal) ? raw.seal : null;
    return rd && seal ? {
      t: 'again',
      from,
      rd,
      seal
    } : null;
  }
  if (raw.t === 'surrender' || raw.t === 'bye' || raw.t === 'timeout') return {
    t: raw.t,
    from
  };
  if (raw.t === 'void') return typeof raw.match === 'string' && raw.match ? {
    t: 'void',
    from,
    match: raw.match.slice(0, 40)
  } : null;
  return null;
};
const CARD_PVP_RESULT_LINES = Object.freeze({
  mua: {
    win: [['やったー！ 勝っちゃったね♪ あたしまでﾄﾞｷﾄﾞｷしたｗ', 'happy'], ['まぢすごいぢゃん！ 最後の一手、かっこよすぎたよ！', 'excited'], ['勝ち！ この調子で、どんどん強くなっちゃお٩(`･ω･´)و', 'wink']],
    lose: [['くやしー！ でも、いい勝負だったよ！ 次いこ！', 'troubled'], ['ドンマイ！ あたし、ちゃんと見てたよ(｡ ˘-˘)ｳﾝｳﾝ', 'happy'], ['負けちゃったかー…でも、もう1回やったら勝てるって！', 'crying']],
    left: [['えっ、相手いなくなっちゃった？ 勝ちは勝ちだね♪', 'surprise'], ['また会えたら、ちゃんと決着つけよ！', 'normal'], ['あれれ、行っちゃった…次の相手、さがしにいこ！', 'wink']]
  },
  kiki: {
    win: [['お見事でつ。最後まで押し切りましたね( ˘ω˘)9グッ!', 'happy'], ['勝ちましたね♪♪ ためたガッツの使いどころ、ばっちりでした', 'excited'], ['いい勝負でした。火力で押し切るの、気持ちいいでつね', 'wink']],
    lose: [['あれま…惜しかったでつ。次はもっとためて挑みましょう', 'troubled'], ['負けちゃいましたね。でも、ちゃんと食らいついてましたよ(´ー`*)ウンウン', 'normal'], ['そなのか…お相手も強かったでつね。また挑戦しまつか？', 'crying']],
    left: [['あれま、お相手が抜けちゃいましたね。ためたガッツ、使いそびれちゃいました', 'surprise'], ['電波の調子が悪かったのかもしれませんね。次の方をさがしまつか？', 'normal'], ['お相手、行ってしまいました…。またどこかで会えるといいでつね', 'troubled']]
  },
  momosuke: {
    win: [['え、勝った！！ やるじゃん♡ ちょっとだけ見直したw', 'excited'], ['すご！！ 今の、ももでもマネできないかも♡', 'happy'], ['勝ち〜♡ ほらね、やればできるじゃん！！', 'wink']],
    lose: [['あー負けた！！ でもいい勝負だったよ、えらいえらい♡', 'happy'], ['むかつく〜！！ 次はリベンジしよ、もも応援するから！！', 'angry'], ['ドンマイ！ 相手が強すぎただけだよ♡ たぶんw', 'wink']],
    left: [['え、逃げた！？ もも、ちゃんと見てたからね〜♡', 'surprise'], ['まって、相手いなくなったんだけど！！ 勝ち逃げならぬ負け逃げ？w', 'excited'], ['行っちゃった〜。ももの応援が強すぎたかな♡', 'wink']]
  },
  dra: {
    win: [['ふむ、勝ったな。守りの使いどころが良かったぞ', 'happy'], ['おめでとさん。いい勝ち方だったよ、えへへ', 'wink'], ['やるな。カードの組み合わせ、ちゃんと分かってきたな', 'excited']],
    lose: [['わぁ、負けたか。でも惜しかったぞ。山札の残りを見てれば、もう少しいけたな', 'troubled'], ['ドンマイだ。負けた試合のほうが、学ぶことは多いからな', 'normal'], ['ふむ、今日は相手が一枚上だったな。次は守りを厚くしてみるか', 'surprise']],
    left: [['おや、相手が抜けちまったか。最後までやりたかったんだがなぁ', 'surprise'], ['ふむ、急な用事でもできたのかもな。気にせず次いこうな', 'normal'], ['たしかに、決着はつけたかったな。次の相手に期待だ', 'troubled']]
  },
  atsu: {
    win: [['いいね、勝ち！ 最後の詰め、完璧だった笑', 'happy'], ['まじで強くなってるじゃん！ 次は連勝いこ笑', 'excited'], ['ナイス！ その勝ち方、見てて気持ちよかった！', 'wink']],
    lose: [['しゃあない！ デッキいじったら次いけるよ！', 'normal'], ['惜しかったー笑 てか、相手もガチだったな！', 'troubled'], ['負けても胸張っていいよ！ ちゃんと戦えてた笑', 'happy']],
    left: [['あれ、相手抜けた？ 勝ちは勝ちだけど、決着つけたかったな笑', 'surprise'], ['電波かな？ 次の相手さがそ！', 'normal'], ['途中で抜けるのはナシだよな笑 まぁ〜気にせずいこ！', 'wink']]
  },
  kyuko: {
    win: [['ほい、勝ち！ 組み方がはまってたねぇ笑', 'happy'], ['おけ〜、計算どおりって顔してるよぉw', 'wink'], ['いい勝ち方だったねぇ。ガッツの使い方、上手くなってる🫂', 'excited']],
    lose: [['ぐぬぬぬ…惜しかったねぇ。組み方、いっしょに見直そっかぁ', 'angry'], ['まあ、なんとかなるっしょ笑 次は勝てるよぉ', 'normal'], ['負けたけど、見立ては悪くなかったよ。あと一手だったねぇw', 'troubled']],
    left: [['あら、相手いなくなっちゃったぁ。不戦勝はノーカンにしとこ笑', 'surprise'], ['まあ、こういう日もあるっしょ。次いこw', 'normal'], ['ほい、ちょっと物足りないかぁ。次はちゃんと最後までやりたいねぇ', 'wink']]
  },
  sorashido: {
    win: [['勝ちましたね！ 今の組み方、最高でした笑', 'happy'], ['ナイスです！ 読み合い、完全に勝ってました！', 'excited'], ['いい勝ち方ですね！ 攻略まとめに残したいくらいです笑', 'wink']],
    lose: [['惜しい・・・！ 次はどう組むか考えてみませんか', 'troubled'], ['なんくるないさ〜。今の対戦、すごく参考になりました笑', 'normal'], ['相手も強かったですね！ もう1戦いっておきますか？笑', 'happy']],
    left: [['あれ、相手がいなくなりましたね？ 決着つけたかったです笑', 'surprise'], ['電波ですかね？ 次の相手をさがしてみますか！', 'normal'], ['勝ちは勝ちですけど・・・ちょっと物足りないですね', 'troubled']]
  },
  erubin: {
    win: [['勝ったね！ さすが、最後の一手がきれいだったよ☺️', 'happy'], ['いいね！ 見ててこっちまで楽しかったー！', 'excited'], ['おめでとう！ その組み方、俺も参考にしたいな笑', 'wink']],
    lose: [['惜しかったね。でも、いい勝負だったよ', 'troubled'], ['大丈夫、大丈夫。次はきっと勝てるよ😊', 'normal'], ['相手も強かったね。デッキ、いっしょに見直してみよっか？', 'happy']],
    left: [['あれ、相手がいなくなっちゃったね。何かあったのかな？', 'surprise'], ['最後までやりたかったね。次の相手をさがそっか', 'normal'], ['途中で終わっちゃったか…ちょっと物足りないね笑', 'troubled']]
  }
});
const cardPvpResultLine = (who, scene, seed = 0) => {
  const list = (CARD_PVP_RESULT_LINES[who] || CARD_PVP_RESULT_LINES.mua)[scene] || [];
  if (!list.length) return null;
  const [text, face] = list[Math.abs(seed) % list.length];
  return {
    text,
    face
  };
};
const cardPvpSeedOf = text => String(text || '').split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7);
const cardPvpRulesVersion = () => typeof CARD_REPLAY_RULES === 'number' ? CARD_REPLAY_RULES : 0;
const CARD_PVP_UPDATE_TEXT = 'ゲームを更新してください';
const cardPvpRv = v => Number.isInteger(v) && v >= 0 && v <= 100000 ? v : null;
const cardPvpSeekerList = (seekers, now, freshMs = CARD_PVP_LOBBY_FRESH_MS) => Object.entries(seekers && typeof seekers === 'object' ? seekers : {}).filter(([, x]) => x && Number.isFinite(x.seen) && now - x.seen <= freshMs && typeof x.code === 'string' && (x.name || x.icon) && x.rv === cardPvpRulesVersion()).sort((a, b) => a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1)).map(([id, x]) => ({
  id,
  code: x.code,
  name: x.name || 'ブリーダー',
  icon: x.icon || null,
  fr: x.fr || null,
  rt: Number.isInteger(x.rt) ? x.rt : null,
  waitSec: Math.max(0, Math.min(999, Math.floor((now - x.at) / 1000)))
}));
const CARD_CHAT_MAX = 30;
const CARD_CHAT_GAP_MS = 3000;
const CARD_CHAT_LIMIT = Object.freeze({
  pvp: 30,
  watch: 20
});
const CARD_CHAT_LOG_MAX = 50;
const CARD_CHAT_PREFS_KEY = 'mh_card_chat_prefs_v1';
const cardChatNormalizePrefs = v => ({
  free: !(v && typeof v === 'object' && v.free === false),
  flow: !(v && typeof v === 'object' && v.flow === false)
});
const CARD_CHAT_NG = Object.freeze(['しね', 'ころす', 'ころせ', 'きえろ', 'ばか', 'あほ', 'まぬけ', 'ざこ', 'きもい', 'きもち悪', 'うざい', 'ぶす', 'でぶ', 'がいじ', 'ちしょう', 'ちんこ', 'ちんぽ', 'まんこ', 'せっくす', 'えっち', 'おっぱい', 'れいぷ', 'ふぁっく', '死ね', '殺す', '殺せ', '馬鹿', '阿呆', '屑', '池沼', '障害者', '雑魚', '気持ち悪', 'fuck', 'shit', 'bitch', 'sex', 'porn', 'dick', 'pussy', 'asshole', 'idiot', 'stupid']);
const CARD_CHAT_OK = Object.freeze(['ばかり', 'ばかで', 'ばかず', 'しねま', 'あほうどり']);
const cardChatHira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const cardChatFold = t => String(t || '').split('').map(c => {
  let n = c;
  try {
    n = c.normalize('NFKC');
  } catch (_) {}
  if (n.length !== 1) n = c;
  n = cardChatHira(n);
  const l = n.toLowerCase();
  return l.length === 1 ? l : n;
}).join('');
const cardChatClean = (raw, max = CARD_CHAT_MAX) => {
  let t = String(raw == null ? '' : raw);
  t = t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, max).join('');
};
const cardChatMask = text => {
  const t = String(text || '');
  if (!t) return t;
  const low = cardChatFold(t);
  const hit = new Array(t.length).fill(false);
  const ok = new Array(t.length).fill(false);
  CARD_CHAT_OK.forEach(w => {
    let i = low.indexOf(w);
    while (i >= 0) {
      for (let k = i; k < i + w.length; k++) ok[k] = true;
      i = low.indexOf(w, i + 1);
    }
  });
  CARD_CHAT_NG.forEach(w => {
    let i = low.indexOf(w);
    while (i >= 0) {
      if (!ok[i]) for (let k = i; k < i + w.length; k++) hit[k] = true;
      i = low.indexOf(w, i + 1);
    }
  });
  return hit.some(Boolean) ? t.split('').map((c, i) => hit[i] ? '●' : c).join('') : t;
};
const cardChatContact = text => {
  let t = String(text || '');
  try {
    t = t.normalize('NFKC');
  } catch (_) {}
  t = cardChatHira(t).toLowerCase();
  const flat = t.replace(/[\s\-ー_.。・,、:：/／]/g, '');
  if (/https?|www|\.(com|net|org|jp|io|me|ly|co|app|gg|tv)\b|どっとこむ|どっとじぇーぴー/.test(t) || /(com|net|org)$/.test(flat) && /\./.test(t)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9-]+/.test(t) || /あっとまーく/.test(t)) return true;
  if (/\d{7,}/.test(flat) || /[0-9０-９〇一二三四五六七八九零]{7,}/.test(flat)) return true;
  if (/(line|らいん|いんすた|insta|twitter|ついったー|tiktok|てぃっくとっく|discord|でぃすこ|youtube|ゆーちゅーぶ|id|あいでぃー)[:：=＝\s]*@?[a-z0-9_.]{3,}/.test(t)) return true;
  return false;
};
const cardPvpIconIds = () => {
  const out = [];
  try {
    Object.keys(ALL_PLAYER_MONSTERS).forEach(k => {
      if (ALL_PLAYER_MONSTERS[k] && ALL_PLAYER_MONSTERS[k].iconUrl) out.push(k);
    });
  } catch (_) {}
  try {
    BREEDER_MARKET_ITEMS.forEach(m => {
      if (m && m.type === 'icon' && typeof m.id === 'string') out.push(m.id);
    });
  } catch (_) {}
  return out;
};
const cardPvpIconId = v => {
  if (typeof v !== 'string' || !v) return '';
  if (isImageIconValue(v)) return v;
  const ids = cardPvpIconIds();
  if (ids.includes(v)) return v;
  if ([...v].length === 8 && /^[A-Za-z0-9_-]+$/.test(v)) {
    const hit = ids.filter(k => k.startsWith(v)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
    if (hit.length) return hit[0];
  }
  return v;
};
const cardPvpIconSrc = v => {
  const id = cardPvpIconId(v);
  if (!id) return null;
  if (isImageIconValue(id)) return id;
  try {
    const m = ALL_PLAYER_MONSTERS[id];
    if (m && m.iconUrl) return m.faceIconUrl || m.iconUrl;
  } catch (_) {}
  try {
    const it = BREEDER_MARKET_ITEMS.find(x => x.id === id && x.type === 'icon');
    if (it) return it.icon;
  } catch (_) {}
  return null;
};
const cardPvpIconEmoji = v => typeof v === 'string' && v && !/^[\x20-\x7e]+$/.test(v) && [...v].length <= 4 ? v : '';
const CardPvpAvatar = ({
  icon,
  frame = null,
  className = 'h-8 w-8'
}) => {
  const src = cardPvpIconSrc(icon);
  const emoji = src ? '' : cardPvpIconEmoji(icon);
  return React.createElement(ProfileAvatar, {
    src: src || undefined,
    id: cardPvpIconId(icon) || undefined,
    frameId: frame || null,
    fit: true,
    small: true,
    className: `${className} shrink-0`,
    fallback: React.createElement("span", {
      "data-card-pvp-avatar-fallback": true,
      className: "flex h-full w-full items-center justify-center rounded-full bg-slate-800 text-[18px] leading-none"
    }, emoji || '👤')
  });
};
let _cardPvpRatingsUnavailable = false;
const sbCardPvpReport = async ({
  match,
  me,
  foe,
  winner,
  reason,
  turns,
  name,
  icon,
  frame
}) => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/card_battle_pvp_report`, {
      method: 'POST',
      headers: SB_HEADERS,
      signal: controller.signal,
      body: JSON.stringify({
        p_match_id: match,
        p_me: me,
        p_foe: foe,
        p_winner: winner,
        p_reason: String(reason || '').slice(0, 20),
        p_turns: Number.isFinite(turns) ? turns : 0,
        p_name: String(name || '').slice(0, 40),
        p_icon: icon || null,
        p_frame: frame || null
      })
    });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body) || res.status === 404) _cardPvpRatingsUnavailable = true;
      return null;
    }
    try {
      return JSON.parse(body);
    } catch (_) {
      return body;
    }
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardPvpRatingFromRow = row => {
  if (!row || typeof row !== 'object' || typeof row.breeder_id !== 'string') return null;
  const n = v => Number.isFinite(v) ? v : 0;
  return {
    breederId: row.breeder_id,
    userName: typeof row.user_name === 'string' ? row.user_name : '',
    icon: typeof row.icon === 'string' ? row.icon : '',
    profileFrame: typeof row.profile_frame === 'string' ? row.profile_frame : '',
    rating: Number.isFinite(row.rating) ? row.rating : CARD_PVP_RATING_START,
    wins: n(row.wins),
    loses: n(row.loses)
  };
};
const sbFetchCardPvpOwnRating = async breederId => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined' || typeof breederId !== 'string' || !breederId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id,user_name,icon,profile_frame,rating,wins,loses&breeder_id=eq.${encodeURIComponent(breederId)}&limit=1`, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    const e = Array.isArray(rows) ? cardPvpRatingFromRow(rows[0]) : null;
    return e && e.wins + e.loses > 0 ? e : null;
  } finally {
    clearTimeout(timer);
  }
};
const sbCountCardPvpAbove = async rating => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined' || !Number.isFinite(rating)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id&rating=gt.${Math.floor(rating)}&wins=gte.0&limit=1000`, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    return Array.isArray(rows) ? {
      above: rows.length,
      capped: rows.length >= 1000
    } : null;
  } finally {
    clearTimeout(timer);
  }
};
const sbFetchCardPvpRatings = async () => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id,user_name,icon,profile_frame,rating,wins,loses&wins=gte.0&order=rating.desc,updated_at.asc&limit=50`, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body)) {
        _cardPvpRatingsUnavailable = true;
        return null;
      }
      throw new Error(`${CARD_PVP_RATING_TABLE} ${res.status}`);
    }
    const rows = JSON.parse(body || '[]');
    return (Array.isArray(rows) ? rows : []).map(cardPvpRatingFromRow).filter(e => e && e.wins + e.loses > 0);
  } finally {
    clearTimeout(timer);
  }
};
const CARD_PVP_INVITE_TTL_MS = 3 * 60 * 1000;
const CARD_PVP_INVITE_POLL_MS = 8000;
const CARD_PVP_INVITE_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
let _cardPvpInvitesUnavailable = false;
const cardPvpInviteRequest = async (path, {
  method = 'GET',
  body = null,
  prefer = null
} = {}) => {
  if (_cardPvpInvitesUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers: prefer ? {
        ...SB_HEADERS,
        Prefer: prefer
      } : SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal,
      body: body === null ? undefined : JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text)) _cardPvpInvitesUnavailable = true;
      return null;
    }
    return text ? JSON.parse(text) : [];
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const sbSendCardInvite = async (selfId, targetId, code) => {
  const room = rhythmMultiNormalizeCode(code);
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(targetId)) || selfId === targetId || !room) return false;
  const r = await cardPvpInviteRequest('card_battle_invites?on_conflict=sender_id,target_id', {
    method: 'POST',
    body: [{
      sender_id: selfId,
      target_id: targetId,
      room_code: room,
      created_at: new Date().toISOString()
    }],
    prefer: 'resolution=merge-duplicates,return=minimal'
  });
  return r !== null;
};
const sbFetchCardInvites = async (selfId, nowMs) => {
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId))) return [];
  const since = new Date(nowMs - CARD_PVP_INVITE_TTL_MS).toISOString();
  const rows = await cardPvpInviteRequest(`card_battle_invites?select=sender_id,room_code,created_at&target_id=eq.${selfId}&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=20`);
  return (Array.isArray(rows) ? rows : []).map(row => ({
    senderId: typeof row.sender_id === 'string' ? row.sender_id : '',
    roomCode: rhythmMultiNormalizeCode(row.room_code),
    createdAt: Date.parse(row.created_at) || 0
  })).filter(x => CARD_PVP_INVITE_ID_RE.test(x.senderId) && x.roomCode && nowMs - x.createdAt <= CARD_PVP_INVITE_TTL_MS);
};
const cardPvpInviteLeftSec = (at, nowMs) => Math.max(0, Math.min(CARD_PVP_INVITE_TTL_MS / 1000, Math.ceil((CARD_PVP_INVITE_TTL_MS - (nowMs - at)) / 1000)));
const CARD_PVP_INVITE_DECLINED_AT = '1970-01-01T00:00:00.000Z';
const sbDeclineCardInvite = async (selfId, senderId) => {
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(senderId))) return false;
  const r = await cardPvpInviteRequest(`card_battle_invites?sender_id=eq.${senderId}&target_id=eq.${selfId}`, {
    method: 'PATCH',
    body: {
      created_at: CARD_PVP_INVITE_DECLINED_AT
    },
    prefer: 'return=minimal'
  });
  return r !== null;
};
const sbCancelCardInvite = async (selfId, targetId, code) => {
  const room = rhythmMultiNormalizeCode(code);
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(targetId)) || !room) return false;
  const r = await cardPvpInviteRequest(`card_battle_invites?sender_id=eq.${selfId}&target_id=eq.${targetId}&room_code=eq.${room}`, {
    method: 'PATCH',
    body: {
      created_at: CARD_PVP_INVITE_DECLINED_AT
    },
    prefer: 'return=minimal'
  });
  return r !== null;
};
const sbFetchCardInvitesSent = async (selfId, targetIds) => {
  const ids = (targetIds || []).filter(x => CARD_PVP_INVITE_ID_RE.test(String(x)));
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !ids.length) return {};
  const rows = await cardPvpInviteRequest(`card_battle_invites?select=target_id,room_code,created_at&sender_id=eq.${selfId}&target_id=in.(${ids.join(',')})`);
  if (!Array.isArray(rows)) return null;
  const out = {};
  rows.forEach(row => {
    const at = Date.parse(row.created_at);
    if (typeof row.target_id === 'string') out[row.target_id] = {
      code: rhythmMultiNormalizeCode(row.room_code),
      at: Number.isFinite(at) ? at : null
    };
  });
  return out;
};
const cardPvpInviteState = (sent, row, nowMs) => {
  if (row && row.code === sent.code && Number.isFinite(row.at) && row.at < sent.at - 60 * 1000) return 'declined';
  if (nowMs - sent.at > CARD_PVP_INVITE_TTL_MS) return 'expired';
  return 'live';
};
const CARD_PVP_JOIN = (() => {
  let code = '';
  const listeners = new Set();
  return {
    request(c) {
      code = rhythmMultiNormalizeCode(c) || '';
      listeners.forEach(f => f(code));
    },
    peek() {
      return code;
    },
    take() {
      const c = code;
      code = '';
      return c;
    },
    on(f) {
      listeners.add(f);
      return () => listeners.delete(f);
    }
  };
})();
const CARD_PVP_BACK = (() => {
  let asked = false;
  const listeners = new Set();
  return {
    request() {
      asked = true;
      listeners.forEach(f => f());
    },
    take() {
      const a = asked;
      asked = false;
      return a;
    },
    on(f) {
      listeners.add(f);
      return () => listeners.delete(f);
    }
  };
})();
const CARD_PVP_NEXT = (() => {
  let next = null;
  return {
    set(x) {
      next = x && typeof x === 'object' ? x : null;
    },
    peek() {
      return next;
    },
    take() {
      const x = next;
      next = null;
      return x;
    }
  };
})();
const cardPvpInviteDismissed = new Set();
const cardPvpInviteKey = x => `${x.senderId}:${x.roomCode}:${x.createdAt}`;
const cardPvpRoster = async selfId => {
  if (typeof window !== 'undefined' && Array.isArray(window.__mhCardPvpRosterTest)) return window.__mhCardPvpRosterTest;
  if (typeof sbFetchFriendRoster !== 'function') return [];
  try {
    return await sbFetchFriendRoster(selfId);
  } catch (_) {
    return [];
  }
};
let cardPvpLobbyOpen = 0;
const CARD_PVP_NOTICE_BUSY = Object.freeze(['CARD_BATTLE', 'CARD_PACK_OPEN', 'BATTLE', 'BATTLE_TUTORIAL', 'RHYTHM_PLAY', 'RHYTHM_MASU_BEAT', 'RHYTHM_MULTI', 'RAID_JACK', 'RAID_JACK_DEBUG', 'RPG_DEBUG_BATTLE', 'DEBUG_BATTLE_SETUP']);
const CARD_PVP_NOTICE_POLL_MS = 10000;
const CardPvpInviteNotice = ({
  enabled = false,
  busy = false,
  onAccept
}) => {
  const [selfId, setSelfId] = useState('');
  const [roster, setRoster] = useState(null);
  const [list, setList] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [, force] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const loadRoster = async () => {
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      if (!alive || typeof id !== 'string') return;
      setSelfId(id);
      const r = await cardPvpRoster(id);
      if (alive) setRoster(Array.isArray(r) ? r : []);
    };
    void loadRoster();
    const t = setInterval(loadRoster, 5 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !selfId || !roster || !roster.length) {
      setList([]);
      return undefined;
    }
    let alive = true;
    const names = new Map(roster.map(f => [f.otherId, f.userName]));
    const load = async () => {
      if (cardPvpLobbyOpen > 0 || CARD_PVP.get().phase !== 'idle') return;
      const got = await sbFetchCardInvites(selfId, Date.now());
      if (alive) setList(got.filter(x => names.has(x.senderId) && !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).map(x => ({
        ...x,
        name: names.get(x.senderId)
      })));
    };
    void load();
    const t = setInterval(load, CARD_PVP_NOTICE_POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [enabled, selfId, roster]);
  useEffect(() => {
    if (!list.length) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [list.length]);
  const x = list.find(y => now - y.createdAt <= CARD_PVP_INVITE_TTL_MS && !cardPvpInviteDismissed.has(cardPvpInviteKey(y)));
  if (!enabled || busy || !x || cardPvpLobbyOpen > 0 || CARD_PVP.get().phase !== 'idle') return null;
  const close = () => {
    cardPvpInviteDismissed.add(cardPvpInviteKey(x));
    force(n => n + 1);
  };
  return React.createElement("div", {
    "data-card-pvp-notice": x.roomCode,
    role: "alert",
    className: "pointer-events-none fixed inset-x-0 top-0 z-[41000] flex justify-center px-3",
    style: {
      paddingTop: 'max(10px, env(safe-area-inset-top))'
    }
  }, React.createElement("div", {
    className: "pointer-events-auto w-full max-w-md rounded-2xl border-2 border-emerald-300/80 bg-slate-950/95 p-3 text-white shadow-2xl"
  }, React.createElement("p", {
    className: "text-[13px] font-black text-emerald-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`${x.name || 'フレンド'}さんから、MFバトルカードのマルチ対戦の招待が届いています`)), React.createElement("p", {
    className: "mt-0.5 text-[11px] font-bold text-slate-300 tabular-nums"
  }, "あと", cardPvpInviteLeftSec(x.createdAt, now), "秒"), React.createElement("div", {
    className: "mt-2 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-card-pvp-notice-decline": true,
    className: "mh-button min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[13px] font-black text-slate-200",
    onClick: () => {
      Audio_.fgSe.tap();
      close();
      void sbDeclineCardInvite(selfId, x.senderId);
    }
  }, "断る"), React.createElement("button", {
    type: "button",
    "data-card-pvp-notice-accept": true,
    className: "mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[13px] font-black",
    onClick: () => {
      Audio_.fgSe.tap();
      close();
      CARD_PVP_JOIN.request(x.roomCode);
      if (onAccept) onAccept(x.roomCode);
    }
  }, "参加する"))));
};
const CARD_PVP_WATCH_NONE = Object.freeze({
  start: () => {},
  push: () => {},
  say: () => {},
  discard: () => {},
  tick: () => {},
  end: () => {},
  stop: () => {},
  eyes: () => 0
});
const cardPvpWatchHost = () => typeof CARD_WATCH_HOST !== 'undefined' ? CARD_WATCH_HOST : CARD_PVP_WATCH_NONE;
const CARD_PVP = (() => {
  const listeners = new Set();
  let s = null;
  let socket = null;
  let alive = false;
  let lastTickAt = 0;
  let lobbyWatch = false;
  let tick = null;
  let retry = null;
  let lobby = null;
  let lobbyAlive = false;
  let board = null;
  const blank = () => ({
    phase: 'idle',
    code: '',
    me: null,
    foe: null,
    deck: null,
    seed: 0,
    salt: '',
    seal: '',
    match: '',
    hostFirst: false,
    first: 0,
    lostAt: 0,
    game: null,
    startMsg: null,
    foeInMatch: false,
    mySeq: 0,
    outbox: [],
    theirSeq: 0,
    inbox: {},
    history: [],
    result: null,
    foeOpen: null,
    error: '',
    broken: '',
    offline: false,
    timeouts: 0,
    autoActing: false,
    chatAt: 0,
    mode: 'private',
    seekAt: 0,
    seekers: {},
    lobbyCount: 0,
    joining: '',
    joinAt: 0,
    ownCode: '',
    reported: '',
    pick: false,
    notice: '',
    round: 0,
    again: null,
    foeAgain: null,
    foeGone: false,
    invited: {},
    guest: false,
    guestAt: 0,
    via: '',
    cup: null,
    cupSent: false,
    cupResult: null
  });
  let roomWaitSet = false;
  const emit = () => {
    const waitingNow = !!s && (s.phase === 'connecting' || s.phase === 'waiting');
    if (typeof friendsSetRoomWaiting === 'function' && waitingNow !== roomWaitSet) {
      friendsSetRoomWaiting(waitingNow);
      roomWaitSet = waitingNow;
    }
    listeners.forEach(fn => {
      try {
        fn(s);
      } catch (_) {}
    });
  };
  const set = patch => {
    s = {
      ...s,
      ...patch
    };
    emit();
  };
  const send = payload => {
    if (socket && alive) socket.send({
      ...payload,
      from: s.me.id
    });
  };
  const isHost = () => !!(s.foe && (s.me.at < s.foe.at || s.me.at === s.foe.at && s.me.id < s.foe.id));
  const hb = () => send({
    t: 'hb',
    name: s.me.name,
    icon: s.me.icon,
    fr: s.me.fr || null,
    at: s.me.at,
    mons: s.deck.monsters,
    count: s.deck.cards.length,
    seal: s.seal,
    match: s.match || null,
    bid: s.me.bid || null,
    dn: s.me.dn || null,
    rd: s.round || 0,
    w: isHost() ? cardPvpWatchHost().eyes() : 0,
    ov: s.phase === 'over' && s.match ? s.match : null,
    rv: cardPvpRulesVersion(),
    aw: cardPvpLobbyOpen > 0 ? 0 : 1
  });
  const watchPush = (by, act, reveal, st) => {
    if (isHost()) cardPvpWatchHost().push({
      by,
      act,
      reveal,
      turn: st.turn,
      d: [st.players[0].discard, st.players[1].discard]
    });
  };
  const closeLobby = () => {
    lobbyAlive = false;
    if (lobby) {
      try {
        lobby.close();
      } catch (_) {}
    }
    lobby = null;
  };
  const sendOpen = () => send({
    t: 'open',
    seed: s.seed,
    salt: s.salt,
    mons: s.deck.monsters,
    cards: s.deck.cards,
    match: s.match || ''
  });
  const maybeStart = () => {
    if (s.phase === 'waiting' && !s.match && !s.startMsg && s.foe && isHost() && s.foe.mons && s.foe.seal && cardPvpLobbyOpen > 0 && !s.foe.aw) {
      s = {
        ...s,
        startMsg: {
          t: 'start',
          match: rhythmMultiMakeId('m'),
          hostFirst: Math.random() < 0.5,
          guest: s.foe.id
        }
      };
      send(s.startMsg);
    }
  };
  const tryAgain = () => {
    if (!s || s.phase !== 'over' || !s.again || !s.foeAgain || s.foeAgain.rd !== s.again.rd || s.foeGone) return;
    const a = s.again;
    s = {
      ...s,
      phase: 'waiting',
      round: a.rd,
      seed: a.seed,
      salt: a.salt,
      seal: a.seal,
      again: null,
      foeAgain: null,
      match: '',
      startMsg: null,
      game: null,
      foeInMatch: false,
      mySeq: 0,
      outbox: [],
      theirSeq: 0,
      inbox: {},
      history: [],
      result: null,
      foeOpen: null,
      timeouts: 0,
      broken: '',
      first: 0,
      hostFirst: false,
      foe: {
        ...s.foe,
        seal: s.foeAgain.seal
      }
    };
    hb();
    maybeStart();
    emit();
  };
  const inGame = () => !!s && (s.phase === 'playing' || s.phase === 'over');
  const stop = () => {
    if (tick) clearInterval(tick);
    tick = null;
    if (retry) clearTimeout(retry);
    retry = null;
    alive = false;
    if (socket) {
      try {
        socket.close();
      } catch (_) {}
    }
    socket = null;
    closeLobby();
    cardPvpWatchHost().stop();
  };
  const penalize = () => {
    try {
      void storeSet(CARD_PVP_PENALTY_KEY, Date.now() + CARD_PVP_PENALTY_MS, false);
    } catch (_) {}
  };
  const begin = msg => {
    if (s.match || !s.foe) return;
    const iHost = isHost();
    const first = iHost === msg.hostFirst ? 0 : 1;
    const st = cardPvpNewGame(CARD_BATTLE_DATA, {
      myDeck: s.deck,
      mySeed: s.seed,
      foeMonsters: s.foe.mons,
      foeCount: s.foe.count || CARD_BATTLE_DECK_SIZE,
      first,
      names: ['あなた', s.foe.name || 'あいて']
    });
    closeLobby();
    CARD_CHAT.reset(`pvp:${msg.match}`);
    if (iHost) {
      const person = (x, mons, count) => ({
        name: x.name,
        icon: x.icon,
        fr: x.fr || null,
        bid: x.bid || null,
        dn: x.dn || null,
        mons,
        count
      });
      cardPvpWatchHost().start({
        p: [person(s.me, s.deck.monsters, s.deck.cards.length), person(s.foe, s.foe.mons, s.foe.count || CARD_BATTLE_DECK_SIZE)],
        first,
        mode: s.mode === 'free' ? 'free' : 'private'
      }, msg.match);
    }
    set({
      phase: 'playing',
      lostAt: 0,
      match: msg.match,
      hostFirst: msg.hostFirst,
      first,
      game: {
        key: `pvp-${msg.match}`,
        st,
        who: 'pvp',
        level: 'normal',
        pvp: {
          name: s.foe.name || 'あいて',
          icon: s.foe.icon || '🙂',
          frame: s.foe.fr || null,
          deckName: s.foe.dn || null
        }
      }
    });
  };
  const deliver = () => {
    while (board && s.phase === 'playing' && s.inbox[s.theirSeq + 1]) {
      const msg = s.inbox[s.theirSeq + 1];
      const inbox = {
        ...s.inbox
      };
      delete inbox[s.theirSeq + 1];
      const next = typeof window !== 'undefined' && window.__mhCardPvpDesyncTest === true ? null : board.onAct(msg);
      if (!next) {
        s = {
          ...s,
          inbox
        };
        goVoid();
        return;
      }
      s = {
        ...s,
        inbox,
        theirSeq: msg.seq,
        history: [...s.history, {
          by: 1,
          act: cardPvpFlip(msg.act),
          reveal: msg.reveal
        }]
      };
      watchPush(1, cardPvpFlip(msg.act), msg.reveal, next);
      send({
        t: 'ack',
        seq: msg.seq,
        discard: next.players[0].discard
      });
      emit();
    }
  };
  const noteLost = tick => {
    const nowT = Date.now();
    const slept = lastTickAt > 0 && nowT - lastTickAt > CARD_PVP_SLEEP_MS;
    if (tick || slept) lastTickAt = nowT;
    if (s && s.phase === 'playing' && (slept || tick && !alive)) s = {
      ...s,
      lostAt: nowT,
      ...(slept && s.foe ? {
        foe: {
          ...s.foe,
          seen: nowT
        }
      } : {})
    };
    return slept;
  };
  const forceEnd = outcome => {
    if (s && s.phase === 'playing' && board) board.onForceEnd(outcome);
  };
  const goVoid = () => {
    if (!s || !s.match || !(s.phase === 'playing' || s.phase === 'over' && s.result && !s.result.rewarded && !s.cupSent)) return;
    if (isHost()) cardPvpWatchHost().stop();
    const cup = s.cup && !s.cupSent ? s.cup : null;
    set({
      phase: 'void',
      result: null,
      outbox: [],
      again: null,
      foeAgain: null,
      ...(cup ? {
        cupSent: true
      } : {})
    });
    send({
      t: 'void',
      match: s.match
    });
    if (cup) void (async () => {
      const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false).catch(() => null) : null;
      if (key && typeof cardTourRpc === 'function') await cardTourRpc('card_cup_live_void', {
        p_match: cup.matchId,
        p_owner: cup.selfId,
        p_key: key
      }).catch(() => null);
    })();
  };
  const cupSend = async () => {
    if (!s || !s.cup || s.cupSent || !s.result || s.result.verify === 'wait') return;
    const cup = s.cup,
      r = s.result,
      o = s.foeOpen;
    s = {
      ...s,
      cupSent: true
    };
    const acts = r.verify === 'ok' && o ? {
      kind: 'pvp',
      order: cup.side === 0 ? 'ab' : 'ba',
      seeds: [s.seed >>> 0, o.seed >>> 0],
      first: s.first,
      acts: s.history.map(e => [e.by, e.act])
    } : null;
    const kos = Array.isArray(r.kos) ? cup.side === 0 ? r.kos : [r.kos[1], r.kos[0]] : null;
    const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false).catch(() => null) : null;
    const res = key && typeof cardTourRpc === 'function' ? await cardTourRpc('card_cup_live_report', {
      p_match: cup.matchId,
      p_owner: cup.selfId,
      p_key: key,
      p_winner: r.outcome === 'win' ? cup.side : 1 - cup.side,
      p_how: 'pvp',
      p_verified: r.verify === 'ok',
      p_kos: kos,
      p_acts: acts,
      p_rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null
    }) : null;
    if (s && s.cup === cup) set({
      cupResult: res === 'ok' || res === 'wait' || res === 'done' ? res : 'error'
    });
  };
  const tryVerify = async () => {
    if (!s.result || !s.foeOpen || s.result.verify !== 'wait') return;
    const o = s.foeOpen;
    const seal = await cardPvpSha256(cardPvpSealText({
      seed: o.seed,
      salt: o.salt,
      deck: o.deck
    }));
    if (!s.result || s.result.verify !== 'wait') return;
    if (!seal || seal !== (s.foe && s.foe.seal)) {
      set({
        result: {
          ...s.result,
          verify: 'ng',
          why: '相手の山札の封が合いませんでした'
        }
      });
      return;
    }
    const winner = s.result.reward === 'win' && !s.result.forced ? 0 : s.result.reward === 'lose' && !s.result.forced ? 1 : null;
    const v = cardPvpVerify(CARD_BATTLE_DATA, {
      myDeck: s.deck,
      mySeed: s.seed,
      foeDeck: o.deck,
      foeSeed: o.seed,
      first: s.first,
      names: ['あなた', 'あいて'],
      history: s.history,
      winner
    });
    set({
      result: {
        ...s.result,
        verify: v.ok ? 'ok' : 'ng',
        why: v.why
      }
    });
    void cupSend();
    if (v.ok && typeof cardReplayFromPvp === 'function') {
      const match = s.match;
      const rec = cardReplayFromPvp(CARD_BATTLE_DATA, {
        match,
        at: Date.now(),
        myDeck: s.deck,
        mySeed: s.seed,
        foeDeck: o.deck,
        foeSeed: o.seed,
        first: s.first,
        history: s.history,
        foe: {
          name: s.foe && s.foe.name,
          icon: s.foe && s.foe.icon,
          frame: s.foe && s.foe.fr,
          deckName: s.foe && s.foe.dn
        },
        outcome: s.result.outcome,
        reason: s.result.reason
      });
      if (rec && (await cardReplaySave(rec)) && s.result && s.match === match) set({
        result: {
          ...s.result,
          replay: match
        }
      });
    }
  };
  const onMessage = raw => {
    const msg = cardPvpCleanMessage(raw);
    if (!s || !msg) return;
    if (msg.from === s.me.id) {
      if (msg.t === 'start' && isHost()) begin(msg);
      return;
    }
    if (s.foe && s.foe.id !== msg.from) return;
    const now = Date.now();
    if (msg.t === 'hb') {
      if (!s.foe && s.phase !== 'waiting') return;
      if (!s.foe && msg.rv !== cardPvpRulesVersion()) {
        if (s.mode === 'free') return;
        stop();
        set({
          phase: 'error',
          error: CARD_PVP_UPDATE_TEXT
        });
        return;
      }
      if (s.phase === 'over' && s.again && msg.rd === s.again.rd && msg.seal) {
        s = {
          ...s,
          foeAgain: {
            rd: msg.rd,
            seal: msg.seal
          }
        };
        tryAgain();
        return;
      }
      const sameRound = (msg.rd || 0) === (s.round || 0);
      const foe = {
        id: msg.from,
        name: msg.name || 'あいて',
        icon: msg.icon || '🙂',
        fr: msg.fr || null,
        at: msg.at,
        mons: msg.mons,
        count: msg.count,
        seal: sameRound ? msg.seal : s.foe && s.foe.seal || null,
        bid: msg.bid,
        dn: msg.dn || null,
        w: msg.w || 0,
        seen: now
      };
      if (sameRound && s.foe && s.foe.seal && msg.seal && s.foe.seal !== msg.seal && s.phase !== 'waiting') return;
      s = {
        ...s,
        foe: {
          ...(s.foe || {}),
          ...foe
        }
      };
      if (s.phase === 'playing' && msg.ov && msg.ov === s.match && s.lostAt) {
        forceEnd('dropped');
        return;
      }
      maybeStart();
      if (s.match && msg.match === s.match) s = {
        ...s,
        foeInMatch: true
      };
      emit();
      return;
    }
    if (s.foe) s = {
      ...s,
      foe: {
        ...s.foe,
        seen: now
      }
    };
    if (msg.t === 'start') {
      if (!isHost() && msg.guest === s.me.id) begin(msg);
      return;
    }
    if (msg.t === 'void') {
      if (msg.match === s.match && !(typeof window !== 'undefined' && window.__mhCardPvpOldTest === true)) goVoid();
      return;
    }
    if (msg.t === 'act') {
      if (msg.match !== s.match) return;
      if (msg.seq <= s.theirSeq) {
        send({
          t: 'ack',
          seq: s.theirSeq
        });
        return;
      }
      s = {
        ...s,
        inbox: {
          ...s.inbox,
          [msg.seq]: msg
        }
      };
      deliver();
      return;
    }
    if (msg.t === 'ack') {
      s = {
        ...s,
        outbox: s.outbox.filter(m => m.seq > msg.seq)
      };
      if (msg.discard && board) board.onDiscard(msg.discard);
      if (msg.discard && isHost()) cardPvpWatchHost().discard(1, msg.discard);
      emit();
      return;
    }
    if (msg.t === 'open') {
      if (msg.match && msg.match !== s.match) return;
      if (!s.foeOpen) {
        set({
          foeOpen: msg
        });
        void tryVerify();
      }
      return;
    }
    if (msg.t === 'again') {
      if (s.phase === 'over' && !s.foeGone) {
        s = {
          ...s,
          foeAgain: {
            rd: msg.rd,
            seal: msg.seal
          }
        };
        tryAgain();
        emit();
      }
      return;
    }
    if (msg.t === 'chat') {
      if (!inGame()) return;
      if (msg.sf && !MULTI_STAMP.accept('foe')) return;
      const stamp = msg.x === undefined || !!msg.sf;
      const text = msg.x === undefined ? CARD_PVP_STAMPS[msg.i] : msg.x;
      if (isHost()) cardPvpWatchHost().say({
        p: 1,
        x: text,
        sp: stamp
      });
      if (CARD_CHAT.add({
        key: 'foe',
        name: s.foe && s.foe.name || 'あいて',
        text,
        stamp,
        kind: 'foe',
        ...(msg.sf ? {
          sf: msg.sf,
          sw: msg.sw
        } : {})
      }) && s.phase === 'playing' && board && board.onChat) board.onChat(cardChatMask(cardChatClean(text)));
      return;
    }
    if (msg.t === 'wsay') {
      if (inGame()) CARD_CHAT.add({
        key: `v:${msg.v}`,
        name: msg.n,
        text: msg.x,
        stamp: msg.sp,
        kind: 'watch'
      });
      return;
    }
    if (msg.t === 'surrender' || msg.t === 'bye' || msg.t === 'timeout') {
      if (s.phase === 'playing') forceEnd(msg.t === 'surrender' ? 'foeSurrender' : msg.t === 'timeout' ? 'foeTimeout' : 'foeLeft');else if (s.phase === 'waiting') set({
        foe: null
      });else if (s.phase === 'over' && msg.t === 'bye') set({
        foeGone: true,
        foeAgain: null
      });
    }
  };
  const connect = () => {
    if (retry) clearTimeout(retry);
    retry = null;
    if (socket) {
      try {
        socket.close();
      } catch (_) {}
    }
    alive = false;
    const me = socket = rhythmMultiOpenSocket({
      topic: `${CARD_PVP_ROOM_TOPIC}${s.code}`,
      onOpen: () => {
        if (socket !== me) return;
        alive = true;
        set({
          offline: false,
          phase: s.phase === 'connecting' ? 'waiting' : s.phase,
          ...(s.phase === 'connecting' && s.guest ? {
            guestAt: Date.now()
          } : {}),
          ...(s.phase === 'playing' && s.foe ? {
            foe: {
              ...s.foe,
              seen: Date.now()
            }
          } : {})
        });
        hb();
      },
      onMessage: raw => {
        if (socket === me) onMessage(raw);
      },
      onClose: () => {
        if (socket !== me || !s) return;
        alive = false;
        if (s.phase === 'connecting') {
          set({
            phase: 'error',
            error: 'つながりませんでした。電波のよい所で、もう1度お試しください'
          });
          return;
        }
        if (s.phase === 'idle' || s.phase === 'error') return;
        set({
          offline: true
        });
        retry = setTimeout(connect, CARD_PVP_RECONNECT_MS);
      }
    });
  };
  const lobbySend = payload => {
    if (lobby && lobbyAlive) lobby.send({
      ...payload,
      from: s.me.id
    });
  };
  const onLobby = raw => {
    const msg = cardPvpCleanMessage(raw);
    if (!s || !msg || msg.t !== 'seek' || s.me && msg.from === s.me.id) return;
    s = {
      ...s,
      seekers: {
        ...s.seekers,
        [msg.from]: {
          code: msg.code,
          at: msg.at,
          seen: Date.now(),
          name: msg.name,
          icon: msg.icon,
          fr: msg.fr,
          rt: msg.rt,
          rv: msg.rv
        }
      }
    };
    if (s.phase === 'idle') emit();
  };
  const openLobby = () => {
    closeLobby();
    const me = lobby = rhythmMultiOpenSocket({
      topic: CARD_PVP_LOBBY_TOPIC,
      onOpen: () => {
        if (lobby === me) lobbyAlive = true;
      },
      onMessage: raw => {
        if (lobby === me) onLobby(raw);
      },
      onClose: () => {
        if (lobby !== me) return;
        lobbyAlive = false;
        if (s && s.mode === 'free' && s.phase === 'waiting' || lobbyWatch) setTimeout(() => {
          if (lobby === me && (s && s.phase === 'waiting' || lobbyWatch)) openLobby();
        }, CARD_PVP_RECONNECT_MS);
      }
    });
  };
  const seekTick = () => {
    const now = Date.now();
    const fresh = Object.entries(s.seekers).filter(([, x]) => now - x.seen <= CARD_PVP_LOBBY_FRESH_MS);
    s = {
      ...s,
      seekers: Object.fromEntries(fresh),
      lobbyCount: fresh.length + 1
    };
    if (s.foe) {
      emit();
      return;
    }
    if (s.joining) {
      if (now - s.joinAt > CARD_PVP_LOBBY_JOIN_MS) {
        if (s.pick) {
          stop();
          s = {
            ...blank(),
            notice: 'ほかの人と始まりました。ほかの人をえらぶか、自分も待ってください'
          };
          emit();
          return;
        }
        const code = rhythmMultiMakeCode();
        s = {
          ...s,
          joining: '',
          code,
          ownCode: code,
          seekAt: now
        };
        connect();
      }
      emit();
      return;
    }
    const older = fresh.filter(([, x]) => x.rv === cardPvpRulesVersion()).filter(([id, x]) => x.at < s.seekAt || x.at === s.seekAt && id < s.me.id).sort((a, b) => a[1].at - b[1].at)[0];
    if (older) {
      s = {
        ...s,
        joining: older[1].code,
        joinAt: now,
        code: older[1].code
      };
      connect();
      emit();
      return;
    }
    lobbySend({
      t: 'seek',
      code: s.code,
      at: s.seekAt,
      name: s.me.name,
      icon: s.me.icon,
      fr: s.me.fr || null,
      rt: Number.isInteger(s.me.rt) ? s.me.rt : null,
      rv: cardPvpRulesVersion()
    });
    emit();
  };
  const open = async (code, profile, deck, mode = 'private', pick = false, guestVia = null, cup = null) => {
    stop();
    const bid = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
    const seed = (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0;
    const salt = rhythmMultiMakeId('k');
    const seal = await cardPvpSha256(cardPvpSealText({
      seed,
      salt,
      deck
    }));
    s = {
      ...blank(),
      phase: 'connecting',
      code,
      ownCode: code,
      mode,
      cup,
      seekAt: Date.now(),
      pick,
      guest: guestVia !== null,
      via: guestVia || '',
      joining: pick ? code : '',
      joinAt: pick ? Date.now() : 0,
      deck: {
        monsters: deck.monsters.slice(),
        cards: deck.cards.slice()
      },
      seed,
      salt,
      seal,
      me: {
        id: rhythmMultiMakeId('c'),
        name: rhythmMultiText(profile.name || 'ブリーダー', CARD_PVP_NAME_MAX),
        icon: rhythmMultiText(profile.icon || '🙂', CARD_PVP_ICON_MAX),
        fr: typeof profile.frame === 'string' && profile.frame ? profile.frame.slice(0, 40) : null,
        at: Date.now(),
        bid: typeof bid === 'string' ? bid : null,
        rt: Number.isFinite(profile.rt) ? Math.max(0, Math.min(10000, Math.round(profile.rt))) : null,
        dn: rhythmMultiText(typeof deck.name === 'string' ? deck.name : '', 30) || null
      }
    };
    emit();
    if (!seal) {
      set({
        phase: 'error',
        error: 'この端末では、マルチ対戦の封を作れませんでした'
      });
      return;
    }
    connect();
    if (mode === 'free' && !pick) openLobby();else if (pick) closeLobby();
    tick = setInterval(() => {
      if (!s) return;
      noteLost(true);
      if (!socket) return;
      hb();
      if (s.mode === 'free' && s.phase === 'waiting') seekTick();
      if (s.guest && s.phase === 'waiting' && !s.foe && alive && s.guestAt && Date.now() - s.guestAt > CARD_PVP_LOBBY_JOIN_MS) {
        const via = s.via;
        stop();
        if (via) cardPvpInviteDismissed.add(via);
        s = {
          ...blank(),
          notice: '部屋がもうありません'
        };
        emit();
        return;
      }
      if (s.startMsg && !s.foeInMatch && isHost()) send(s.startMsg);
      s.outbox.forEach(m => send(m));
      if (s.phase === 'over') sendOpen();
      if (inGame() && isHost()) cardPvpWatchHost().tick();
      if (s.phase === 'over' && s.again) send({
        t: 'again',
        rd: s.again.rd,
        seal: s.again.seal
      });
      if (s.phase === 'void' && s.match) send({
        t: 'void',
        match: s.match
      });
      if (s.phase === 'playing' && s.foe && alive && Date.now() - s.foe.seen > CARD_PVP_ALIVE_MS) forceEnd('foeLeft');
      if (s.phase === 'over' && s.foe && alive && !s.foeGone && Date.now() - s.foe.seen > CARD_PVP_ALIVE_MS) set({
        foeGone: true,
        foeAgain: null
      });
    }, CARD_PVP_HEARTBEAT_MS);
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (inGame() || s && s.phase === 'void') && !alive) connect();
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      if (s && s.phase === 'playing') {
        send({
          t: 'bye'
        });
        penalize();
      }
    });
  }
  return {
    get: () => s || blank(),
    subscribe: fn => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    create: (profile, deck) => open(rhythmMultiMakeCode(), profile, deck),
    free: (profile, deck) => open(rhythmMultiMakeCode(), profile, deck, 'free'),
    pick: (code, profile, deck) => {
      const c = rhythmMultiNormalizeCode(code);
      if (!c) return false;
      void open(c, profile, deck, 'free', true);
      return true;
    },
    watch: on => {
      lobbyWatch = !!on;
      if (on) {
        if (!s) s = blank();
        if (s.phase === 'idle' && !lobby) openLobby();
      } else if (!s || s.phase === 'idle') closeLobby();
    },
    clearNotice: () => {
      if (s && s.notice) {
        s = {
          ...s,
          notice: ''
        };
        emit();
      }
    },
    cup: (code, profile, deck, info) => {
      const c = String(code || '').toUpperCase();
      if (!/^[A-Z2-9]{8}$/.test(c) || !info || !Number.isFinite(info.matchId) || info.side !== 0 && info.side !== 1) return false;
      void open(c, profile, deck, 'cup', false, null, {
        matchId: info.matchId,
        cupId: String(info.cupId || ''),
        side: info.side,
        selfId: String(info.selfId || '')
      });
      return true;
    },
    join: (code, profile, deck, via = '') => {
      const c = rhythmMultiNormalizeCode(code);
      if (!c) return false;
      void open(c, profile, deck, 'private', false, via);
      return true;
    },
    leave: () => {
      if (s && s.me && s.me.bid && s.code) {
        const nowT = Date.now();
        Object.entries(s.invited || {}).filter(([, x]) => x && x.ok && x.code === s.code && nowT - x.at <= CARD_PVP_INVITE_TTL_MS).forEach(([to, x]) => {
          void sbCancelCardInvite(s.me.bid, to, x.code);
        });
      }
      if (s && s.phase === 'playing') penalize();
      if (s && socket && s.phase !== 'void') send({
        t: 'bye'
      });
      stop();
      board = null;
      s = blank();
      emit();
    },
    noteInvite: (to, rec) => {
      if (s && rec && s.code === rec.code) set({
        invited: {
          ...s.invited,
          [to]: rec
        }
      });
    },
    ping: () => {
      if (s) {
        s = {
          ...s
        };
        emit();
        if (socket && alive && s.me && s.deck) hb();
      }
    },
    attach: h => {
      board = h;
      deliver();
      return () => {
        if (board === h) board = null;
      };
    },
    local: (prev, act, next) => {
      if (!s || s.phase !== 'playing') return;
      const msg = {
        t: 'act',
        match: s.match,
        seq: s.mySeq + 1,
        act,
        reveal: cardPvpRevealOf(prev, act),
        discard: next.players[0].discard
      };
      s = {
        ...s,
        mySeq: msg.seq,
        outbox: [...s.outbox, msg],
        history: [...s.history, {
          by: 0,
          act,
          reveal: {}
        }],
        timeouts: s.autoActing ? s.timeouts : 0
      };
      watchPush(0, act, msg.reveal, next);
      send(msg);
      emit();
    },
    timedOut: () => {
      if (!s || s.phase !== 'playing') return 0;
      s = {
        ...s,
        timeouts: s.timeouts + 1
      };
      emit();
      return s.timeouts;
    },
    timeoutLose: () => {
      if (!s || s.phase !== 'playing') return;
      send({
        t: 'timeout'
      });
      forceEnd('timeout');
    },
    foeStalled: () => {
      noteLost(false);
      if (s && s.lostAt && Date.now() - s.lostAt < CARD_PVP_ALIVE_MS) return;
      forceEnd(s && s.foe && Date.now() - s.foe.seen > CARD_PVP_QUIET_MS ? 'foeLeft' : 'foeTimeout');
    },
    auto: fn => {
      if (!s) return fn();
      s.autoActing = true;
      try {
        return fn();
      } finally {
        s.autoActing = false;
      }
    },
    chat: i => {
      if (!s || s.phase !== 'playing' || !CARD_PVP_STAMPS[i] || Date.now() - s.chatAt < CARD_PVP_CHAT_GAP_MS) return false;
      s = {
        ...s,
        chatAt: Date.now()
      };
      send({
        t: 'chat',
        i
      });
      if (isHost()) cardPvpWatchHost().say({
        p: 0,
        x: CARD_PVP_STAMPS[i],
        sp: true
      });
      return true;
    },
    stamp: x => {
      if (!s || s.phase !== 'playing' || !x || !multiStampCleanFace(x.f) || !multiStampCleanWord(x.w) || Date.now() - s.chatAt < CARD_PVP_CHAT_GAP_MS) return false;
      const text = cardChatClean(x.w === 'x' ? multiStampCleanText(x.text) : (multiStampWord(x.w) || {}).text || '');
      if (!text) return false;
      const i = CARD_PVP_STAMPS.indexOf(text);
      s = {
        ...s,
        chatAt: Date.now()
      };
      send({
        t: 'chat',
        ...(i >= 0 ? {
          i
        } : {
          x: text
        }),
        sf: x.f,
        sw: x.w
      });
      if (isHost()) cardPvpWatchHost().say({
        p: 0,
        x: text,
        sp: true
      });
      return true;
    },
    say: text => {
      if (!s || !inGame() || !text) return false;
      send({
        t: 'chat',
        x: text
      });
      if (isHost()) cardPvpWatchHost().say({
        p: 0,
        x: text,
        sp: false
      });
      return true;
    },
    watchSay: (v, name, text, stamp = false) => {
      if (!s || !inGame() || !text || !isHost()) return;
      const nowT = Date.now();
      s.relayAt = (s.relayAt || []).filter(x => nowT - x < 1000);
      if (s.relayAt.length >= 2) return;
      s.relayAt.push(nowT);
      CARD_CHAT.add({
        key: `v:${v}`,
        name,
        text,
        stamp,
        kind: 'watch'
      });
      send({
        t: 'wsay',
        v,
        n: name,
        x: text,
        sp: stamp
      });
    },
    alive: () => alive,
    eyes: () => !s || !inGame() ? 0 : isHost() ? cardPvpWatchHost().eyes() : s.foe && s.foe.w || 0,
    surrender: () => {
      if (s && s.phase === 'playing') send({
        t: 'surrender'
      });
    },
    finish: (outcome, st) => {
      if (!s || s.phase !== 'playing') return;
      const label = {
        win: '勝ち',
        lose: '負け',
        surrender: '投了',
        foeSurrender: '相手の投了',
        foeLeft: '相手が抜けた',
        timeout: '時間切れ',
        foeTimeout: '相手の時間切れ',
        dropped: '通信が切れた'
      }[outcome] || '';
      const reward = ['win', 'foeSurrender', 'foeLeft', 'foeTimeout'].includes(outcome) ? 'win' : outcome === 'surrender' ? 'surrender' : outcome === 'dropped' ? 'left' : 'lose';
      const forced = !['win', 'lose'].includes(outcome);
      if (isHost()) cardPvpWatchHost().end(reward === 'win' ? 0 : 1, label);
      set({
        phase: 'over',
        result: {
          outcome: reward === 'win' ? 'win' : 'lose',
          reward,
          forced,
          reason: label,
          facts: cardResultFacts(st, CARD_ME),
          verify: outcome === 'foeLeft' ? 'skip' : 'wait',
          why: '',
          rewarded: false,
          kos: [cardKoCount(st, CARD_ME), cardKoCount(st, CARD_CPU)]
        }
      });
      void cupSend();
      sendOpen();
      void tryVerify();
      setTimeout(() => {
        if (s && s.result && s.result.verify === 'wait') {
          set({
            result: {
              ...s.result,
              verify: 'skip'
            }
          });
          void cupSend();
        }
      }, CARD_PVP_VERIFY_WAIT_MS);
    },
    again: async () => {
      if (!s || s.phase !== 'over' || s.again || s.foeGone) return false;
      const rd = (s.round || 0) + 1;
      const seed = (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0;
      const salt = rhythmMultiMakeId('k');
      const seal = await cardPvpSha256(cardPvpSealText({
        seed,
        salt,
        deck: s.deck
      }));
      if (!seal || !s || s.phase !== 'over' || s.again) return false;
      s = {
        ...s,
        again: {
          rd,
          seed,
          salt,
          seal
        }
      };
      send({
        t: 'again',
        rd,
        seal
      });
      tryAgain();
      emit();
      return true;
    },
    markRewarded: got => {
      if (s && s.result) set({
        result: {
          ...s.result,
          rewarded: true,
          got
        }
      });
    },
    report: async ({
      frame = null
    } = {}) => {
      if (!frame && s && s.me && s.me.fr) frame = s.me.fr;
      if (!s || !s.result || s.reported === s.match || !s.match || !s.me.bid || !s.foe || !s.foe.bid) return null;
      if (s.result.verify !== 'ok' && s.result.verify !== 'skip') return null;
      s = {
        ...s,
        reported: s.match
      };
      const winner = s.result.outcome === 'win' ? s.me.bid : s.foe.bid;
      return sbCardPvpReport({
        match: s.match,
        me: s.me.bid,
        foe: s.foe.bid,
        winner,
        reason: s.result.reason,
        turns: s.result.facts && s.result.facts.ownTurns || 0,
        name: s.me.name,
        icon: s.me.icon,
        frame
      });
    }
  };
})();
const cardPvpLobbyMark = d => {
  cardPvpLobbyOpen = Math.max(0, cardPvpLobbyOpen + d);
  CARD_PVP.ping();
};
const useCardPvpSentRows = room => {
  const [rows, setRows] = useState({});
  const invited = room.invited || {};
  const sentIds = Object.keys(invited).filter(k => invited[k] && invited[k].ok).join(',');
  const bid = room.me && room.me.bid;
  useEffect(() => {
    if (room.phase !== 'waiting' || room.foe || !bid || !sentIds) {
      setRows({});
      return undefined;
    }
    let alive = true;
    const load = async () => {
      const got = await sbFetchCardInvitesSent(bid, sentIds.split(','));
      if (alive && got) setRows(got);
    };
    void load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [room.phase, !!room.foe, bid, sentIds]);
  return rows;
};
const CardMultiAwayBar = ({
  busy = false,
  onReturn = null
}) => {
  const [room, setRoom] = useState(() => CARD_PVP.get());
  useEffect(() => CARD_PVP.subscribe(setRoom), []);
  const [now, setNow] = useState(() => Date.now());
  const sentRows = useCardPvpSentRows(room);
  const shown = cardPvpLobbyOpen === 0 && room.mode !== 'free' && !room.guest && (room.phase === 'connecting' || room.phase === 'waiting');
  useEffect(() => {
    if (!shown) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [shown]);
  if (!shown || typeof MultiAwayBar !== 'function') return null;
  const hot = !!room.foe;
  if (busy && !hot) return null;
  const sec = Object.entries(room.invited || {}).reduce((m, [to, x]) => x && x.ok && cardPvpInviteState(x, sentRows[to], now) === 'live' ? Math.max(m, cardPvpInviteLeftSec(x.at, now)) : m, 0);
  const text = hot ? `${room.foe.name || 'フレンド'}さんが来ました` : sec > 0 ? `フレンドを招待中・あと${sec}秒` : `部屋で待っています(合言葉 ${room.code})`;
  return React.createElement(MultiAwayBar, {
    text: text,
    hot: hot,
    busy: busy,
    onReturn: onReturn,
    onLeave: () => CARD_PVP.leave(),
    icon: "🃏",
    game: "card"
  });
};
const CARD_PVP_FACE_RE = /(\([^()\s]*(?:\s[^()\s]*)*\)[0-9\u30A0-\u30FF\uFF65-\uFF9F!！]*|[\u0660-\u06FF٩][^\s、。！？]*[و])/;
const CARD_PVP_PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'も', 'と', 'の', 'へ', 'まで', 'から', 'けど', 'ので', '、']);
const cardPvpSplitWords = piece => {
  if (piece.length <= 11 || typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') return [piece];
  const words = [...new Intl.Segmenter('ja', {
    granularity: 'word'
  }).segment(piece)].map(x => x.segment);
  const P = CARD_PVP_PARTICLES;
  const out = [''];
  words.forEach((w, i) => {
    out[out.length - 1] += w;
    const next = words[i + 1];
    if (!next || /^[ぁぃぅぇぉっゃゅょゎー〜…！？!?wｗ笑。、]/.test(next)) return;
    if (out[out.length - 1].length < 2 || P.has(w) && P.has(words[i - 1]) || w === 'で' && /^[つす]/.test(next)) return;
    if (P.has(w) && !P.has(next) || /^[ぁ-ん]+$/.test(w) && /^[\u4E00-\u9FFF]/.test(next) || /^[\u4E00-\u9FFF]{2,}$/.test(w) && /^[ぁ-ん]/.test(next) && !P.has(next) || ['だけど', 'けど', 'かも', 'だから'].includes(next)) out.push('');
  });
  return out.filter(x => x !== '');
};
const cardPvpLinePieces = text => {
  const out = [];
  String(text).split(CARD_PVP_FACE_RE).filter(x => x !== '').forEach(part => {
    if (CARD_PVP_FACE_RE.test(part) && /^[(٩]/.test(part)) {
      out.push(part);
      return;
    }
    part.split(/(?<=[、。！？!?…ｗw♪♡])(?![、。！？!?…ｗw♪♡])|(?<=\s)/).filter(x => x !== '').forEach(x => cardPvpSplitWords(x).forEach(y => out.push(y)));
  });
  return out;
};
const cardPvpLineNode = text => cardPvpLinePieces(text).map((x, i) => React.createElement("span", {
  key: i,
  "data-pvp-phrase": true,
  className: "inline-block"
}, /^[(٩]/.test(x) ? x : jaWrap(x)));
const cardPvpPhrases = text => String(text).split(/(?<=、)/).map((x, i) => React.createElement("span", {
  key: i,
  className: "inline-block"
}, x));
const CardPvpVoidDialog = ({
  onExit
}) => React.createElement("div", {
  "data-card-pvp-void": true,
  role: "dialog",
  "aria-modal": "true",
  "aria-labelledby": "mh-card-pvp-void-title",
  className: "fixed inset-0 flex items-center justify-center overflow-y-auto p-4",
  style: {
    ...(typeof cardSafePad === 'function' ? cardSafePad('1rem') : {}),
    zIndex: MODAL_Z.dialog + 200,
    backgroundColor: 'rgba(2,6,23,0.88)'
  }
}, React.createElement("div", {
  className: "w-full max-w-sm rounded-2xl border border-rose-300/40 bg-slate-900 p-5 text-center shadow-2xl"
}, React.createElement("p", {
  id: "mh-card-pvp-void-title",
  className: "text-[17px] font-black text-rose-100"
}, "この試合は続けられません"), React.createElement("p", {
  className: "mt-3 text-left text-[13px] font-bold leading-relaxed text-slate-200 [word-break:keep-all]"
}, "通信のずれで、", React.createElement("wbr", null), "相手と場が", React.createElement("wbr", null), "合わなく", React.createElement("wbr", null), "なりました。", React.createElement("wbr", null), "この試合は", React.createElement("wbr", null), "記録に", React.createElement("wbr", null), "残さずに", React.createElement("wbr", null), "終わります。", React.createElement("wbr", null), "ビートPと", React.createElement("wbr", null), "強さの点数は、", React.createElement("wbr", null), "増えも", React.createElement("wbr", null), "減りも", React.createElement("wbr", null), "しません。"), React.createElement("button", {
  type: "button",
  "data-card-pvp-void-exit": true,
  onClick: () => {
    Audio_.fgSe.tap();
    onExit();
  },
  className: "mh-button mt-4 min-h-[52px] w-full rounded-2xl bg-amber-400 font-black text-slate-950 active:scale-[.98]"
}, "試合を終える")));
const CardPvpDeckStrip = ({
  deck,
  label,
  rating = null,
  className = ''
}) => {
  if (!deck) return null;
  return React.createElement("div", {
    "data-card-pvp-deck-strip": true,
    className: `${SCREEN_PANEL_CLASS} ${className}`
  }, React.createElement("div", {
    className: "flex items-baseline gap-2"
  }, React.createElement("p", {
    className: "shrink-0 text-[11px] font-bold text-slate-400"
  }, label), React.createElement("p", {
    className: "min-w-0 flex-1 truncate text-[13px] font-black text-white"
  }, deck.name || 'デッキ'), rating && React.createElement("p", {
    className: "shrink-0 text-[13px] font-black text-sky-200 tabular-nums"
  }, "強さ ", rating.rating)), React.createElement("div", {
    className: "mt-2 grid grid-cols-3 gap-2"
  }, (deck.monsters || []).map((no, i) => {
    const m = cardMonsterOf(CARD_BATTLE_DATA, no);
    return React.createElement("img", {
      key: `${no}-${i}`,
      src: CARD_IMG(m ? m.img : no),
      alt: m ? m.name : no,
      className: "aspect-[5/7] w-full rounded-lg object-cover"
    });
  })));
};
const CardPvpLobby = ({
  meIcon = null,
  meFrame = null,
  deck,
  deckIssues = [],
  onStart,
  onBack,
  onStepAway = null,
  onPickDeck = null,
  onReward,
  assistant = null,
  point = null,
  onAssistant = null,
  rankSend = false,
  onOpenReplay = null,
  replayHas = null
}) => {
  const [room, setRoom] = useState(() => CARD_PVP.get());
  const [code, setCode] = useState('');
  const [profile, setProfile] = useState({
    name: 'ブリーダー',
    icon: '🙂'
  });
  const [profileReady, setProfileReady] = useState(false);
  useEffect(() => CARD_PVP.subscribe(setRoom), []);
  useEffect(() => {
    cardPvpLobbyMark(1);
    return () => cardPvpLobbyMark(-1);
  }, []);
  const [penaltyUntil, setPenaltyUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    storeGet(CARD_PVP_PENALTY_KEY, 0, false).then(v => setPenaltyUntil(cardPvpNormalizePenalty(v))).catch(() => {});
  }, [room.phase]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const penaltyMin = penaltyUntil > now ? Math.ceil((penaltyUntil - now) / 60000) : 0;
  const seekerList = room.phase === 'idle' ? cardPvpSeekerList(room.seekers, now) : [];
  const [selfBid, setSelfBid] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (room.phase !== 'idle') return undefined;
    CARD_PVP.watch(true);
    return () => CARD_PVP.watch(false);
  }, [room.phase]);
  const [myRating, setMyRating] = useState(null);
  useEffect(() => {
    if (!selfBid || typeof sbFetchMyCardPvpRating !== 'function') return undefined;
    let alive = true;
    void sbFetchMyCardPvpRating(selfBid).then(x => {
      if (alive && x) setMyRating(x);
    });
    return () => {
      alive = false;
    };
  }, [selfBid]);
  const [roster, setRoster] = useState(null);
  const [invites, setInvites] = useState([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [presence, setPresence] = useState({});
  useEffect(() => {
    if (!inviteOpen || !roster || !roster.length || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    const load = () => {
      void friendsPresenceFor(roster.map(f => f.otherId)).then(p => {
        if (alive) setPresence(p || {});
      });
    };
    load();
    const t = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [inviteOpen, roster]);
  const invited = room.invited || {};
  const [linkShared, setLinkShared] = useState(false);
  const shareRoomLink = async () => {
    const url = mhRoomLinkUrl('card', room.code);
    const text = `MFバトルカードで対戦しよう! 部屋の合言葉: ${room.code}${url ? `\n下のリンクを押すと、この部屋に入れるよ\n${url}` : ''}`;
    try {
      if (navigator.share) await navigator.share({
        text
      });else if (navigator.clipboard) await navigator.clipboard.writeText(text);
      setLinkShared(true);
      setTimeout(() => setLinkShared(false), 2000);
    } catch (_) {}
  };
  const [inviteNext, setInviteNext] = useState('');
  const sentRows = useCardPvpSentRows(room);
  const [watchOpen, setWatchOpen] = useState(false);
  const [watch, setWatch] = useState(() => CARD_WATCH.get());
  useEffect(() => CARD_WATCH.subscribe(setWatch), []);
  useEffect(() => {
    let alive = true;
    (async () => {
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      if (!alive || typeof id !== 'string') return;
      setSelfBid(id);
      const list = await cardPvpRoster(id);
      if (alive) setRoster(Array.isArray(list) ? list : []);
    })();
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (room.phase !== 'idle' || !selfBid || !roster || !roster.length) {
      setInvites([]);
      return undefined;
    }
    let alive = true;
    const ids = new Map(roster.map(f => [f.otherId, f.userName]));
    const load = async () => {
      const list = await sbFetchCardInvites(selfBid, Date.now());
      if (alive) setInvites(list.filter(x => ids.has(x.senderId) && !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).map(x => ({
        ...x,
        name: ids.get(x.senderId)
      })));
    };
    void load();
    const t = setInterval(load, CARD_PVP_INVITE_POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [room.phase, selfBid, roster]);
  const sendInvite = async (to, roomCode) => {
    const at = Date.now();
    const ok = await sbSendCardInvite(selfBid, to, roomCode);
    CARD_PVP.noteInvite(to, {
      code: rhythmMultiNormalizeCode(roomCode),
      at,
      ok
    });
  };
  useEffect(() => {
    if (!inviteNext || room.phase !== 'waiting' || !room.code) return;
    const to = inviteNext;
    setInviteNext('');
    setInviteOpen(true);
    void sendInvite(to, room.code);
  }, [inviteNext, room.phase, room.code]);
  const [joinAsk, setJoinAsk] = useState(() => CARD_PVP_JOIN.peek());
  useEffect(() => CARD_PVP_JOIN.on(setJoinAsk), []);
  useEffect(() => {
    if (!joinAsk || !profileReady || room.phase !== 'idle') return;
    if (!deck || deckIssues.length || penaltyMin > 0) return;
    const c = CARD_PVP_JOIN.take();
    setJoinAsk('');
    if (c) CARD_PVP.join(c, profile, deck);
  }, [joinAsk, profileReady, room.phase, !!deck, deckIssues.length, penaltyMin]);
  const run = (act, d = deck) => {
    if (!act || !d) return;
    const prof = {
      ...profile,
      rt: myRating ? myRating.rating : null
    };
    if (act.kind === 'free') {
      CARD_PVP.clearNotice();
      void CARD_PVP.free(prof, d);
    } else if (act.kind === 'pick') {
      CARD_PVP.clearNotice();
      CARD_PVP.pick(act.code, prof, d);
    } else if (act.kind === 'create') void CARD_PVP.create(profile, d);else if (act.kind === 'invite') {
      setInviteNext(act.to);
      void CARD_PVP.create(profile, d);
    } else if (act.kind === 'join') CARD_PVP.join(act.code, profile, d, act.via || '');
  };
  const go = act => {
    if (onPickDeck) {
      CARD_PVP_NEXT.set(act);
      onPickDeck();
    } else run(act);
  };
  useEffect(() => {
    if (!CARD_PVP_NEXT.peek() || !profileReady || room.phase !== 'idle') return;
    const act = CARD_PVP_NEXT.take();
    if (!deckOk || penaltyMin > 0) return;
    run(act);
  }, [profileReady, room.phase]);
  const declineInvite = x => {
    cardPvpInviteDismissed.add(cardPvpInviteKey(x));
    setInvites(cur => cur.filter(y => y !== x));
    void sbDeclineCardInvite(selfBid, x.senderId);
  };
  const rewardRef = useRef(onReward);
  rewardRef.current = onReward;
  useEffect(() => {
    const r = room.result;
    if (room.phase !== 'over' || !r || r.rewarded) return;
    if (room.cup) {
      if (r.verify !== 'wait') CARD_PVP.markRewarded(null);
      return;
    }
    if (r.verify !== 'wait' && typeof cardPvpHistoryRecord === 'function') void cardPvpHistoryRecord(CARD_PVP.get(), {
      rankable: r.verify !== 'ng' && (rankSend || typeof window !== 'undefined' && window.__mhCardPvpRankTest === true)
    });
    if (r.verify === 'ng') {
      CARD_PVP.markRewarded(null);
      return;
    }
    if (r.verify !== 'ok' && r.verify !== 'skip') return;
    CARD_PVP.markRewarded({
      pending: true
    });
    Promise.resolve(rewardRef.current ? rewardRef.current(r) : null).then(got => CARD_PVP.markRewarded(got)).catch(() => CARD_PVP.markRewarded(null));
    if (rankSend || typeof window !== 'undefined' && window.__mhCardPvpRankTest === true) void CARD_PVP.report();
  }, [room.phase, room.result && room.result.verify]);
  useEffect(() => {
    let alive = true;
    Promise.all([storeGet('mh_breeder_name', 'ブリーダー', false), storeGet('mh_breeder_icon', '🙂', false)]).then(([name, icon]) => {
      if (alive) {
        setProfile({
          name: typeof name === 'string' && name ? name : 'ブリーダー',
          icon: typeof icon === 'string' && icon ? icon : '🙂',
          frame: typeof meFrame === 'string' && meFrame ? meFrame : null
        });
        setProfileReady(true);
      }
    }).catch(() => {
      if (alive) setProfileReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const started = useRef('');
  useEffect(() => {
    if (room.phase === 'playing' && room.game && started.current !== room.match) {
      started.current = room.match;
      onStart(room.game);
      if (typeof cardPvpHistoryBegin === 'function' && (rankSend || typeof window !== 'undefined' && window.__mhCardPvpRankTest === true)) cardPvpHistoryBegin(room.match, room.me && room.me.bid);
    }
  }, [room.phase, room.match]);
  const btn = 'mh-button min-h-[52px] w-full rounded-2xl font-black active:scale-[.98] disabled:opacity-40';
  const rowBtn = 'mh-button min-h-[48px] min-w-0 flex-1 whitespace-nowrap rounded-2xl px-2 text-[14px] font-black active:scale-[.98] disabled:opacity-40';
  const deckOk = !!deck && deckIssues.length === 0;
  const ready = (onPickDeck ? true : deckOk) && penaltyMin === 0;
  const back = () => {
    const wasCup = !!CARD_PVP.get().cup;
    CARD_PVP.leave();
    CARD_WATCH.leave();
    onBack(wasCup);
  };
  const r = room.result;
  if (watch.phase !== 'idle' && room.phase === 'idle') return React.createElement(CardPvpWatchScreen, null);
  if (historyOpen && room.phase === 'idle' && typeof CardPvpHistory === 'function') return React.createElement(CardPvpHistory, {
    onBack: () => setHistoryOpen(false),
    onOpenReplay: onOpenReplay,
    replayHas: replayHas,
    meIcon: meIcon,
    meName: profile.name
  });
  if (room.phase === 'void') {
    const exitVoid = () => {
      const wasCup = !!CARD_PVP.get().cup;
      CARD_PVP.leave();
      if (wasCup) onBack(true);
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-pvp": "void",
      className: SCREEN_SHELL_CLASS
    }, React.createElement(CardPvpVoidDialog, {
      onExit: exitVoid
    }));
  }
  if (room.phase === 'over' && r) {
    const noAgain = !!room.cup || room.foeGone || r.reason === '相手が抜けた' || r.reason === '相手の時間切れ' || r.reason === '通信が切れた';
    const win = r.outcome === 'win';
    const a = assistant && typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find(x => x.id === assistant.id && cardFoeReleased(x.id)) || null : null;
    const got = r.got && !r.got.pending ? r.got : null;
    const foeName = room.foe ? room.foe.name : 'あいて';
    const scene = r.reason === '相手が抜けた' ? 'left' : win ? 'win' : 'lose';
    const lineSeed = typeof window !== 'undefined' && Number.isInteger(window.__mhCardPvpLineSeed) ? window.__mhCardPvpLineSeed : cardPvpSeedOf(room.match);
    const line = a ? cardPvpResultLine(a.id, scene, lineSeed) : null;
    const verifyText = r.verify === 'ok' ? 'おたがいの山札を見せ合って、正しく終わったことを確かめました' : r.verify === 'ng' ? `この試合は無効です(${r.why})` : r.verify === 'skip' ? '相手の山札は届きませんでした(相手が抜けたため)' : 'おたがいの山札を見せ合って、確かめています…';
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-pvp": "over",
      "data-card-pvp-result": r.outcome,
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: win ? '勝ち！' : r.reward === 'surrender' ? '投了' : '負け…',
      accent: win ? 'text-amber-200' : 'text-slate-300',
      onBack: back
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
    }, got && got.rankGain && typeof CardRankResult === 'function' && React.createElement(CardRankResult, {
      gain: got.rankGain
    }), a && line && React.createElement("div", {
      className: "flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2"
    }, React.createElement(CardAssistantArt, {
      src: assistantFullImage(a, line.face),
      alt: a.name,
      className: "h-[min(200px,26svh)] w-[42%]"
    }), React.createElement("div", {
      "data-card-pvp-line": scene,
      className: "mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]",
      style: {
        borderColor: a.accent,
        ...JA_WRAP_STYLE
      }
    }, cardPvpLineNode(line.text))), React.createElement(CardResultVsRow, {
      meIcon: meIcon,
      meName: profile.name,
      foeNode: React.createElement(CardPvpAvatar, {
        icon: room.foe && room.foe.icon,
        frame: room.foe && room.foe.fr
      }),
      foeName: foeName,
      outcome: win ? '勝ち' : r.reward === 'surrender' ? '投了' : '負け'
    }), React.createElement("div", {
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "text-[14px] font-black text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(`${foeName}さんとのマルチ対戦`)), React.createElement("div", {
      className: "text-[12px] font-bold text-slate-300"
    }, win ? '勝ち' : r.reward === 'surrender' ? '投了' : '負け', r.reason && !['勝ち', '負け', '投了'].includes(r.reason) ? `(${r.reason})` : ''), r.reason === '通信が切れた' && React.createElement("p", {
      "data-card-pvp-dropped": true,
      className: "mt-1 text-[12px] font-bold text-amber-100",
      style: JA_WRAP_STYLE
    }, jaWrap('通信が切れていたため、この試合は負けになりました')), React.createElement("p", {
      "data-card-pvp-verify": r.verify,
      className: `mt-1 rounded-xl px-2 py-1.5 text-[12px] font-bold ${r.verify === 'ok' ? 'bg-emerald-500/15 text-emerald-100' : r.verify === 'ng' ? 'bg-rose-500/15 text-rose-100' : 'bg-white/5 text-slate-200'}`,
      style: JA_WRAP_STYLE
    }, cardPvpPhrases(verifyText))), React.createElement("div", {
      className: SCREEN_PANEL_CLASS
    }, !got && r.verify !== 'ng' && React.createElement("div", {
      className: "text-[12px] font-bold text-slate-300"
    }, "ごほうびを確かめています…"), r.verify === 'ng' && React.createElement("div", {
      className: "text-[12px] font-bold text-slate-300"
    }, "無効の試合なので、ビートPとクイック周回は入りません"), got && React.createElement(React.Fragment, null, React.createElement("div", {
      "data-card-pvp-reward": true,
      className: "text-[13px] font-black text-amber-200"
    }, "もらったビートP: ", got.point), got.eventMult > 1 && typeof CARD_EVENT_BONUS !== 'undefined' && React.createElement("div", {
      "data-card-pvp-event-bonus": true,
      className: "mt-1 text-[12px] font-black text-emerald-200",
      style: JA_LABEL_STYLE
    }, jaWrap(`🎄 ${CARD_EVENT_BONUS.name}のあいだは ${CARD_EVENT_BONUS.label}`)), got.short && React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, jaWrap('自分のターンを3回やる前に終わったので、ビートPとクイック周回は入りません')), !got.short && got.loops > 0 && React.createElement("div", {
      "data-card-quick-loops": got.quick ? got.loops : 0,
      className: "mt-2 rounded-xl border border-sky-300/40 bg-sky-500/10 px-2 py-1.5"
    }, got.quick ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "text-[13px] font-black text-sky-200"
    }, "クイック周回 ", got.loops, "周ぶん"), React.createElement("div", {
      className: "mt-0.5 text-[11px] font-bold text-slate-300",
      style: JA_WRAP_STYLE
    }, "裏のクイック周回(", got.quick.quickDifficulty && quickDifficultySetting(got.quick.quickDifficulty)?.label || 'AUTO設定', ")が", got.loops, "周ぶん進みました")) : React.createElement("div", {
      className: "text-[12px] font-bold text-slate-300",
      style: JA_LABEL_STYLE
    }, jaWrap('クイック周回をしていないときは入りません'))), point !== null && React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-slate-300"
    }, "いまのビートP: ", point), got.saved === false && React.createElement("div", {
      className: "mt-1 text-[12px] font-bold text-rose-300",
      style: JA_LABEL_STYLE
    }, jaWrap('保存できませんでした(ビートPは増えていません)'))))), room.cup && React.createElement("p", {
      "data-card-pvp-cup-sent": room.cupResult || 'sending',
      className: "mx-3 rounded-xl bg-slate-900 p-2 text-center text-[13px] font-black text-amber-100",
      style: JA_WRAP_STYLE
    }, jaWrap(!room.cupResult ? '結果を杯に送っています…' : room.cupResult === 'error' ? '結果を送れませんでした。杯の画面を開き直してください' : room.cupResult === 'wait' ? '結果を杯に送りました(相手の結果を待っています)' : '結果を杯に送りました')), React.createElement("div", {
      className: `${SCREEN_FOOTER_CLASS} flex flex-col gap-2`
    }, !noAgain && React.createElement("button", {
      type: "button",
      "data-card-pvp-again": room.again ? 'waiting' : room.foeAgain ? 'foe' : 'ready',
      disabled: !!room.again,
      className: `${btn} mh-button-primary`,
      onClick: () => {
        Audio_.fgSe.tap();
        void CARD_PVP.again();
      }
    }, room.again ? '相手を待っています…' : room.foeAgain ? 'もう1戦(相手が待っています)' : 'もう1戦'), room.foeGone && React.createElement("p", {
      "data-card-pvp-foe-gone": true,
      className: "text-center text-[12px] font-bold text-slate-400",
      style: JA_LABEL_STYLE
    }, jaWrap('相手は部屋を出ました')), React.createElement("div", {
      className: "flex gap-2"
    }, r.replay && onOpenReplay && React.createElement("button", {
      type: "button",
      "data-card-pvp-replay": true,
      className: `${rowBtn} mh-button-secondary`,
      onClick: () => {
        Audio_.fgSe.tap();
        onOpenReplay(r.replay);
      }
    }, "この対戦を見る"), React.createElement("button", {
      type: "button",
      "data-card-pvp-leave": true,
      className: `${rowBtn} ${noAgain ? 'mh-button-primary' : 'border border-white/15 bg-slate-900 text-slate-100'}`,
      onClick: () => {
        Audio_.fgSe.tap();
        if (room.cup) {
          back();
          return;
        }
        CARD_PVP.leave();
      }
    }, "部屋を出る"))));
  }
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-pvp": room.phase,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "マルチ対戦",
    accent: "text-sky-200",
    onBack: back,
    note: cardPvpOpen() ? 'ほかのブリーダーと1対1で戦えます' : 'ほかのブリーダーと1対1で戦えます(デバッグ専用・つくっている途中)'
  }), room.phase === 'idle' && deck && React.createElement("div", {
    "data-card-pvp-me-summary": true,
    className: "hidden landscape:block rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-white"
  }, React.createElement("p", {
    className: "text-[12px] font-bold text-slate-300"
  }, "使うデッキ"), React.createElement("p", {
    className: "truncate text-[14px] font-black"
  }, deck.name || 'デッキ'), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5"
  }, (deck.monsters || []).map((no, i) => {
    const m = cardMonsterOf(CARD_BATTLE_DATA, no);
    return React.createElement("img", {
      key: `${no}-${i}`,
      src: CARD_IMG(m ? m.img : no),
      alt: m ? m.name : no,
      className: "aspect-[5/7] w-full rounded-[5px] object-cover"
    });
  })), myRating && React.createElement("p", {
    "data-card-pvp-me-rating": true,
    className: "mt-2 text-[13px] font-black text-sky-200 tabular-nums"
  }, "強さ ", myRating.rating, myRating.games > 0 ? `(${myRating.games}試合)` : '')), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-3 pb-4`
  }, room.phase === 'idle' && React.createElement(React.Fragment, null, penaltyMin > 0 && React.createElement("p", {
    "data-card-pvp-penalty": true,
    className: "rounded-xl border border-rose-300/40 bg-rose-500/10 p-2 text-[13px] font-bold text-rose-100"
  }, "試合の途中で抜けたので、あと", penaltyMin, "分は部屋に入れません"), penaltyMin === 0 && !ready && !onPickDeck && React.createElement("p", {
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[13px] font-bold text-amber-100"
  }, deckIssues.join('・') || 'デッキがありません'), room.notice && React.createElement("p", {
    "data-card-pvp-notice-text": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(room.notice)), React.createElement("div", {
    "data-card-pvp-seekers": seekerList.length,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("p", {
    className: "text-[13px] font-black text-white"
  }, seekerList.length ? `いま相手を待っている人 ${seekerList.length}人` : 'いまは、待っている人はいません'), seekerList.length === 0 && React.createElement("p", {
    className: "mt-0.5 text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('「だれとでも」で待つと、ここに名前が出ます')), seekerList.length > 0 && React.createElement(React.Fragment, null, React.createElement("ul", {
    className: "space-y-1"
  }, seekerList.slice(0, 8).map(x => React.createElement("li", {
    key: x.id,
    "data-card-pvp-seeker": x.id,
    className: "flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5"
  }, React.createElement(CardPvpAvatar, {
    icon: x.icon,
    frame: x.fr,
    className: "h-9 w-9"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-[14px] font-black text-white"
  }, x.name), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400 tabular-nums"
  }, x.rt !== null ? `強さ ${x.rt}・` : '', "待って ", x.waitSec, "秒")), React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-seeker-pick": x.id,
    disabled: !ready || !profileReady,
    className: "shrink-0",
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'pick',
        code: x.code
      });
    }
  }, "対戦する")))), React.createElement("p", {
    className: "mt-1 px-1 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('押すと、その人の部屋に入って対戦が始まります')))), React.createElement(PlateButton, {
    wide: true,
    "data-card-pvp-free": true,
    disabled: !ready || !profileReady,
    gain: "自分も待つ",
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'free'
      });
    }
  }, "だれとでも"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-create": true,
    disabled: !ready || !profileReady,
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'create'
      });
    }
  }, "合言葉の部屋"), React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-invite-open": true,
    disabled: !ready || !profileReady || !roster,
    "aria-pressed": inviteOpen,
    className: inviteOpen ? 'is-down' : '',
    onClick: () => {
      Audio_.fgSe.tap();
      setInviteOpen(v => !v);
      setWatchOpen(false);
      if (selfBid) void cardPvpRoster(selfBid).then(list => setRoster(Array.isArray(list) ? list : []));
    }
  }, "フレンド招待"), React.createElement(PlateButton, {
    thin: true,
    "data-card-watch-open": true,
    "aria-pressed": watchOpen,
    className: watchOpen ? 'is-down' : '',
    onClick: () => {
      Audio_.fgSe.tap();
      setWatchOpen(v => !v);
      setInviteOpen(false);
      if (selfBid) void cardPvpRoster(selfBid).then(list => setRoster(Array.isArray(list) ? list : []));
    }
  }, "観戦する"), typeof CardPvpHistory === 'function' && React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-history-open": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setHistoryOpen(true);
    }
  }, "マルチの履歴")), inviteOpen && roster && React.createElement("div", {
    "data-card-pvp-invite-pick": true,
    className: SCREEN_PANEL_CLASS
  }, roster.length === 0 ? React.createElement("p", {
    className: "p-2 text-[13px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('まだフレンドがいません。HOME左上のプロフィールの「フレンド」から、フレンドコードで申請できます')) : React.createElement("ul", {
    "data-card-pvp-roster": true,
    className: "max-h-[40vh] space-y-1 overflow-y-auto"
  }, (typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster.slice(0, 30), presence) : roster.slice(0, 30)).map(f => React.createElement("li", {
    key: f.otherId,
    "data-card-pvp-roster-row": true,
    className: "flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5"
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "block truncate text-[13px] font-bold text-white"
  }, f.userName), typeof FriendPresenceTag === 'function' && React.createElement(FriendPresenceTag, {
    info: presence[f.otherId]
  })), React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-invite-to": f.otherId,
    disabled: !ready || !profileReady,
    className: "shrink-0",
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'invite',
        to: f.otherId
      });
    }
  }, "招待する")))), React.createElement("p", {
    className: "mt-1 px-1 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('選ぶと部屋を作り、招待を3分届けます'))), invites.some(x => !cardPvpInviteDismissed.has(cardPvpInviteKey(x))) && React.createElement("div", {
    "data-card-pvp-invites": true,
    className: "space-y-2 rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-3"
  }, invites.filter(x => !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).slice(0, 3).map(x => React.createElement("div", {
    key: `${x.senderId}-${x.roomCode}`,
    className: "flex items-center gap-2"
  }, React.createElement("p", {
    className: "min-w-0 flex-1 text-[13px] font-bold text-emerald-50",
    style: JA_WRAP_STYLE
  }, jaWrap(`${x.name || 'フレンド'}さんから、マルチ対戦の招待が届いています`), React.createElement("small", {
    className: "block text-[11px] text-emerald-200/80 tabular-nums"
  }, "あと", cardPvpInviteLeftSec(x.createdAt, now), "秒")), React.createElement("button", {
    type: "button",
    "data-card-pvp-decline": x.roomCode,
    className: "mh-button min-h-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-900 px-3 text-[13px] font-black text-slate-200",
    onClick: () => {
      Audio_.fgSe.tap();
      declineInvite(x);
    }
  }, "断る"), React.createElement("button", {
    type: "button",
    "data-card-pvp-accept": x.roomCode,
    disabled: !ready || !profileReady,
    className: "mh-button mh-button-primary min-h-[44px] shrink-0 rounded-xl px-3 text-[13px] font-black disabled:opacity-40",
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'join',
        code: x.roomCode,
        via: cardPvpInviteKey(x)
      });
    }
  }, "参加する")))), watchOpen && React.createElement(CardPvpWatchList, {
    roster: roster || []
  }), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("p", {
    className: "mb-2 text-[13px] font-bold text-slate-300"
  }, "フレンドの合言葉で入る"), React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("input", {
    "data-card-pvp-code": true,
    value: code,
    onChange: e => setCode(e.target.value.toUpperCase().slice(0, 4)),
    maxLength: 4,
    inputMode: "text",
    autoCapitalize: "characters",
    placeholder: "K7Q3",
    className: "min-h-[48px] w-0 flex-1 rounded-xl border border-white/20 bg-black/40 px-3 text-center text-[22px] font-black tracking-[.3em] text-white"
  }), React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-join": true,
    disabled: !ready || !profileReady || !rhythmMultiNormalizeCode(code),
    className: "shrink-0",
    style: {
      minHeight: 48
    },
    onClick: () => {
      Audio_.fgSe.tap();
      go({
        kind: 'join',
        code
      });
    }
  }, "入る"))), React.createElement(CardPvpDeckStrip, {
    deck: deck,
    label: "前に使ったデッキ",
    rating: myRating,
    className: "landscape:hidden"
  })), (room.phase === 'connecting' || room.phase === 'waiting') && room.mode === 'free' && React.createElement("div", {
    "data-card-pvp-seek": true,
    className: "rounded-2xl border border-sky-300/40 bg-sky-500/10 p-4 text-center"
  }, React.createElement("p", {
    className: "text-[15px] font-black text-white"
  }, room.foe ? `${room.foe.name}さんが見つかりました。始めます…` : '相手を探しています…'), React.createElement("p", {
    "data-card-pvp-waiting": Math.max(0, room.lobbyCount - 1),
    className: "mt-1 text-[13px] font-bold text-sky-100"
  }, room.lobbyCount > 1 ? `あなたのほかに ${room.lobbyCount - 1}人が待っています` : 'いまは、ほかに待っている人はいません')), (room.phase === 'connecting' || room.phase === 'waiting') && room.mode !== 'free' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} text-center`
  }, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "合言葉"), React.createElement("p", {
    "data-card-pvp-room": true,
    className: "my-1 text-[40px] font-black tracking-[.3em] text-white"
  }, room.code), React.createElement("p", {
    className: "mb-2 text-[13px] font-bold text-slate-200",
    style: JA_LABEL_STYLE
  }, room.phase === 'connecting' ? 'つないでいます…' : room.foe ? room.foe.aw ? `${room.foe.name}さんが部屋に戻るのを待っています…` : `${room.foe.name}さんが来ました。始めます…` : room.guest ? '部屋に入っています…' : 'この合言葉をフレンドに伝えて、待っています…'), room.phase === 'waiting' && !room.foe && !room.guest && React.createElement(PlateButton, {
    wide: true,
    "data-card-pvp-share": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void shareRoomLink();
    }
  }, linkShared ? 'コピーした!' : 'リンクをフレンドに送る'), room.phase === 'waiting' && !room.foe && !room.guest && onStepAway && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-step-away": true,
    onClick: () => {
      Audio_.fgSe.tap();
      CARD_WATCH.leave();
      onStepAway();
    }
  }, "ほかの画面へ"), roster && roster.length > 0 && React.createElement(PlateButton, {
    thin: true,
    "data-card-pvp-invite": true,
    "aria-pressed": inviteOpen,
    className: inviteOpen ? 'is-down' : '',
    onClick: () => {
      Audio_.fgSe.tap();
      setInviteOpen(v => !v);
    }
  }, "フレンド招待")), React.createElement("p", {
    "data-card-pvp-away-note": true,
    className: "mt-1 text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('ほかの画面へ行っても、部屋は開いたままです'))), room.phase === 'waiting' && !room.foe && roster && roster.length > 0 && React.createElement("div", {
    className: "mt-2 text-left"
  }, !(!room.guest && onStepAway) && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-pvp-invite": true,
    "aria-pressed": inviteOpen,
    className: inviteOpen ? 'is-down' : '',
    onClick: () => {
      Audio_.fgSe.tap();
      setInviteOpen(v => !v);
    }
  }, "フレンド招待"), inviteOpen && React.createElement("ul", {
    "data-card-pvp-roster": true,
    className: "mt-2 max-h-[40vh] space-y-1 overflow-y-auto"
  }, (typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster.slice(0, 30), presence) : roster.slice(0, 30)).map(f => React.createElement("li", {
    key: f.otherId,
    "data-card-pvp-roster-row": true,
    className: "flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5"
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "block truncate text-[13px] font-bold text-white"
  }, f.userName), typeof FriendPresenceTag === 'function' && React.createElement(FriendPresenceTag, {
    info: presence[f.otherId]
  })), (() => {
    const sent = invited[f.otherId];
    const state = sent && sent.ok ? cardPvpInviteState(sent, sentRows[f.otherId], now) : sent ? 'ng' : '';
    const label = state === 'live' ? `招待しました(あと${cardPvpInviteLeftSec(sent.at, now)}秒)` : state === 'declined' ? '断られました' : state === 'expired' ? '時間切れ' : state === 'ng' ? '送れませんでした' : '';
    return React.createElement(React.Fragment, null, label && React.createElement("span", {
      "data-card-pvp-invite-state": state,
      className: `shrink-0 text-[11px] font-bold tabular-nums ${state === 'live' ? 'text-emerald-200' : 'text-amber-200'}`
    }, label), state !== 'live' && React.createElement(PlateButton, {
      thin: true,
      "data-card-pvp-invite-to": f.otherId,
      className: "shrink-0",
      onClick: () => {
        Audio_.fgSe.tap();
        void sendInvite(f.otherId, room.code);
      }
    }, state ? 'もう1度' : '招待する'));
  })()))))), React.createElement(CardPvpDeckStrip, {
    deck: deck,
    label: "使うデッキ"
  })), room.phase === 'error' && React.createElement("p", {
    className: "rounded-xl border border-rose-300/40 bg-rose-500/10 p-3 text-[13px] font-bold text-rose-100"
  }, room.error), room.broken && React.createElement("p", {
    className: "rounded-xl border border-rose-300/40 bg-rose-500/10 p-3 text-[13px] font-bold text-rose-100"
  }, room.broken)), room.phase !== 'idle' && React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-pvp-leave": true,
    onClick: () => {
      Audio_.fgSe.tap();
      if (room.cup) {
        back();
        return;
      }
      CARD_PVP.leave();
    }
  }, "部屋を出る")));
};
const useCardPvpAuto = (db, pvp, st, step, paused) => useEffect(() => {
  if (!pvp || paused || typeof window === 'undefined' || !window.__mhCardPvpAuto || st.winner !== null || cardPvpDecider(st) !== 0 || CARD_PVP.get().phase !== 'playing') return undefined;
  const t = setTimeout(() => {
    if (st.phase === 'guts' && !st.pending && Number(window.__mhCardPvpAutoBack) > 0 && step({
      type: 'backToAttack'
    })) {
      window.__mhCardPvpAutoBack = Number(window.__mhCardPvpAutoBack) - 1;
      window.__mhCardPvpBackDone = (Number(window.__mhCardPvpBackDone) || 0) + 1;
      return;
    }
    const act = cardAiChooseAction(db, st, cardAiPolicy('kyuko', 'easy'));
    if (act && step(act)) return;
    step(cardPvpTimeoutAct(st));
  }, Number(window.__mhCardPvpAutoMs) || 150);
  return () => clearTimeout(t);
}, [st, paused]);
const useCardPvpClock = (pvp, st, step) => {
  const [now, setNow] = useState(() => Date.now());
  const keyRef = useRef('');
  const startRef = useRef(Date.now());
  const pauseRef = useRef({
    ms: 0,
    at: Date.now()
  });
  const firedRef = useRef('');
  const gutsRef = useRef(-1);
  const key = pvp ? cardPvpClockKey(st) : '';
  if (key !== keyRef.current) {
    keyRef.current = key;
    startRef.current = Date.now();
    pauseRef.current = {
      ms: 0,
      at: Date.now()
    };
  }
  useEffect(() => {
    if (!pvp) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const decider = pvp ? cardPvpDecider(st) : -1;
  const room = CARD_PVP.get();
  const quiet = pvp && room.foe ? now - room.foe.seen : 0;
  if (pvp && now > pauseRef.current.at) {
    const gap = now - pauseRef.current.at;
    if (gap > CARD_PVP_SLEEP_MS || decider === 1 && quiet > CARD_PVP_QUIET_MS || decider === 0 && room.offline) pauseRef.current.ms += gap;
    pauseRef.current.at = now;
  }
  const left = pvp ? cardPvpLimitMs(st) - (now - startRef.current - pauseRef.current.ms) : 0;
  useEffect(() => {
    if (!pvp || st.winner !== null || CARD_PVP.get().phase !== 'playing') return;
    if (decider === 0 && st.phase === 'guts' && !st.pending && gutsRef.current === st.turn) {
      gutsRef.current = -1;
      CARD_PVP.auto(() => step({
        type: 'guts',
        hand: []
      }));
      return;
    }
    if (decider === 0 && left <= 0 && firedRef.current !== key) {
      firedRef.current = key;
      if (CARD_PVP.timedOut() >= CARD_PVP_TIMEOUT_LOSE) {
        CARD_PVP.timeoutLose();
        return;
      }
      if (st.phase === 'main' && !st.pending) gutsRef.current = st.turn;
      CARD_PVP.auto(() => step(cardPvpTimeoutAct(st)));
      return;
    }
    if (decider === 1 && left <= -CARD_PVP_STALL_GRACE_MS && CARD_PVP.alive() && firedRef.current !== key) {
      firedRef.current = key;
      CARD_PVP.foeStalled();
    }
  }, [now, key]);
  return {
    left: Math.max(0, Math.min(Math.ceil(left / 1000), pvp ? cardPvpLimitMs(st) / 1000 : 0)),
    mine: decider === 0,
    timeouts: room.timeouts,
    offline: room.offline,
    foeQuietSec: quiet > CARD_PVP_QUIET_MS ? Math.max(0, Math.ceil((CARD_PVP_ALIVE_MS - quiet) / 1000)) : 0,
    eyes: pvp ? CARD_PVP.eyes() : 0
  };
};
const CardPvpStatus = ({
  clock
}) => React.createElement(React.Fragment, null, React.createElement("span", {
  "data-card-pvp-clock": clock.mine ? 'mine' : 'foe',
  className: `shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[13px] font-black tabular-nums ${clock.mine ? clock.left <= 10 ? 'bg-rose-500/30 text-rose-100' : 'bg-amber-400/20 text-amber-100' : 'bg-white/10 text-slate-200'}`
}, clock.mine ? `残り ${clock.left}秒` : `相手 ${clock.left}秒`, clock.mine && clock.timeouts > 0 ? `(時間切れ ${clock.timeouts}/${CARD_PVP_TIMEOUT_LOSE})` : ''), clock.eyes > 0 && React.createElement("span", {
  "data-card-pvp-eyes": clock.eyes,
  className: "ml-1 shrink-0 whitespace-nowrap rounded-full bg-violet-500/25 px-1.5 py-0.5 text-[11px] font-black text-violet-100 tabular-nums",
  "aria-label": `${clock.eyes}人が観戦しています`
}, "👀 ", clock.eyes));
const CardPvpSignal = ({
  clock
}) => clock.offline || clock.foeQuietSec > 0 ? React.createElement("div", {
  "data-card-pvp-signal": true,
  className: "shrink-0 border-y border-amber-300/40 bg-amber-500/15 px-2 py-1 text-center text-[12px] font-bold text-amber-100"
}, clock.offline ? '電波が途切れています。つなぎ直しています…' : `相手の電波が途切れています(あと${clock.foeQuietSec}秒で相手の負け)`) : null;
const CardPvpRankingList = ({
  renderBreederIcon = null,
  selfId = '',
  reloadKey = 0
}) => {
  const [state, setState] = useState({
    status: 'loading',
    entries: []
  });
  const [mine, setMine] = useState(null);
  useEffect(() => {
    let alive = true;
    setState(cur => cur.status === 'ready' ? cur : {
      status: 'loading',
      entries: []
    });
    sbFetchCardPvpRatings().then(entries => {
      if (alive) setState(entries == null ? {
        status: 'missing',
        entries: []
      } : {
        status: 'ready',
        entries
      });
    }).catch(() => {
      if (alive) setState({
        status: 'error',
        entries: []
      });
    });
    return () => {
      alive = false;
    };
  }, [reloadKey]);
  const places = [];
  state.entries.forEach((e, i) => {
    places.push(i > 0 && state.entries[i - 1].rating === e.rating ? places[i - 1] : i + 1);
  });
  const inListAt = state.entries.findIndex(e => selfId && e.breederId === selfId);
  useEffect(() => {
    if (state.status !== 'ready' || !selfId) {
      setMine(null);
      return undefined;
    }
    if (inListAt >= 0) {
      setMine({
        entry: state.entries[inListAt],
        place: places[inListAt],
        capped: false
      });
      return undefined;
    }
    let alive = true;
    (async () => {
      const e = await sbFetchCardPvpOwnRating(selfId).catch(() => null);
      if (!alive) return;
      if (!e) {
        setMine(null);
        return;
      }
      const r = await sbCountCardPvpAbove(e.rating).catch(() => null);
      if (alive) setMine({
        entry: e,
        place: r ? r.above + 1 : null,
        capped: !!(r && r.capped)
      });
    })();
    return () => {
      alive = false;
    };
  }, [state, selfId]);
  const medal = place => place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : String(place);
  const mineBox = state.status === 'ready' && React.createElement("div", {
    "data-card-pvp-rank-mine": true,
    className: `${SCREEN_PANEL_FLAT_CLASS} mb-1.5 flex items-center gap-2 text-[12px] font-bold`
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "あなたの強さ"), mine && mine.place && React.createElement("b", {
    className: "rounded-full bg-sky-400/20 px-2 py-0.5 text-[12px] font-black text-sky-100"
  }, mine.place.toLocaleString(), "位", mine.capped ? '以下' : ''), mine ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "ml-auto text-[11px] font-bold text-slate-300"
  }, mine.entry.wins, "勝", mine.entry.loses, "敗"), React.createElement("b", {
    className: "text-base font-black text-sky-200"
  }, mine.entry.rating)) : React.createElement("span", {
    className: "ml-auto text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('マルチで対戦すると、ここに出ます')));
  if (state.status === 'loading') return React.createElement("p", {
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, "読み込み中…");
  if (state.status === 'missing') return React.createElement("p", {
    "data-card-pvp-rank": "missing",
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, "強さの点数の表は、まだ準備中です");
  if (state.status === 'error') return React.createElement("p", {
    className: "py-8 text-center text-sm font-bold text-rose-200"
  }, "読み込めませんでした");
  if (!state.entries.length) return React.createElement(React.Fragment, null, mineBox, React.createElement("p", {
    "data-card-pvp-rank": "empty",
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, "まだ記録がありません"));
  return React.createElement(React.Fragment, null, mineBox, React.createElement("ol", {
    "data-card-pvp-rank": "ready",
    className: "space-y-1.5 text-left"
  }, state.entries.map((e, i) => {
    const me = !!selfId && e.breederId === selfId;
    return React.createElement("li", {
      key: e.breederId,
      "data-card-pvp-rank-place": places[i],
      className: `grid grid-cols-[28px_32px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 ${me ? 'border-sky-300/70 bg-sky-500/10' : places[i] === 1 ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`
    }, React.createElement("b", {
      className: "text-center text-sm font-black text-slate-200"
    }, medal(places[i])), renderBreederIcon ? renderBreederIcon({
      userName: e.userName,
      icon: cardPvpIconId(e.icon),
      profileFrame: e.profileFrame,
      breederId: e.breederId
    }) : React.createElement(CardPvpAvatar, {
      icon: e.icon,
      frame: e.profileFrame
    }), React.createElement("span", {
      className: "min-w-0 leading-tight"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black text-white"
    }, e.userName || 'ブリーダー', me ? '(あなた)' : ''), React.createElement("small", {
      className: "block text-[10px] font-bold text-slate-400"
    }, e.wins, "勝", e.loses, "敗")), React.createElement("b", {
      className: "text-right text-base font-black leading-tight text-sky-200"
    }, e.rating));
  })));
};
const CARD_CHAT = (() => {
  const listeners = new Set();
  let s = {
    scope: '',
    list: [],
    muted: new Set(),
    sent: 0,
    lastAt: 0,
    seq: 0
  };
  let prefs = cardChatNormalizePrefs(null);
  let prefsLoaded = false;
  const emit = () => listeners.forEach(fn => {
    try {
      fn(s);
    } catch (_) {}
  });
  const loadPrefs = () => {
    if (prefsLoaded || typeof storeGet !== 'function') return;
    prefsLoaded = true;
    storeGet(CARD_CHAT_PREFS_KEY, null, false).then(v => {
      prefs = cardChatNormalizePrefs(v);
      s = {
        ...s
      };
      emit();
    }).catch(() => {});
  };
  return {
    get: () => s,
    prefs: () => {
      loadPrefs();
      return prefs;
    },
    setPrefs: patch => {
      prefs = cardChatNormalizePrefs({
        ...prefs,
        ...patch
      });
      try {
        void storeSet(CARD_CHAT_PREFS_KEY, prefs, false);
      } catch (_) {}
      s = {
        ...s
      };
      emit();
    },
    subscribe: fn => {
      loadPrefs();
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reset: scope => {
      if (s.scope === scope) return;
      s = {
        scope,
        list: [],
        muted: new Set(),
        sent: 0,
        lastAt: 0,
        seq: s.seq
      };
      emit();
    },
    add: e => {
      if (!e || !s.scope) return false;
      const text = cardChatMask(cardChatClean(e.text));
      if (!text || s.muted.has(e.key)) return false;
      if (!e.stamp && e.kind !== 'me' && !prefs.free) return false;
      const row = {
        id: s.seq + 1,
        key: String(e.key || ''),
        name: cardChatMask(cardChatClean(e.name, CARD_PVP_NAME_MAX)) || 'ブリーダー',
        text,
        stamp: !!e.stamp,
        kind: e.kind || 'watch',
        at: Date.now(),
        ...(e.sf && e.sw ? {
          sf: e.sf,
          sw: e.sw
        } : {})
      };
      s = {
        ...s,
        seq: row.id,
        list: [...s.list, row].slice(-CARD_CHAT_LOG_MAX)
      };
      emit();
      return true;
    },
    check: (raw, kind, stamp = false) => {
      const text = cardChatClean(raw);
      if (!text) return {
        ok: false,
        why: ''
      };
      if (!stamp && cardChatContact(text)) return {
        ok: false,
        why: 'URL・メール・電話番号・SNSのIDは送れません'
      };
      if (s.sent >= (CARD_CHAT_LIMIT[kind] || 20)) return {
        ok: false,
        why: 'この試合では、もう送れません'
      };
      if (Date.now() - s.lastAt < (stamp ? CARD_PVP_CHAT_GAP_MS : CARD_CHAT_GAP_MS)) return {
        ok: false,
        why: '少しあけてから送ってください'
      };
      return {
        ok: true,
        text: cardChatMask(text),
        why: ''
      };
    },
    sent: () => {
      s = {
        ...s,
        sent: s.sent + 1,
        lastAt: Date.now()
      };
      emit();
    },
    mute: key => {
      if (!key) return;
      const muted = new Set(s.muted);
      muted.add(key);
      s = {
        ...s,
        muted,
        list: s.list.filter(x => x.key !== key)
      };
      emit();
    }
  };
})();
const CardChatFlow = ({
  mode = 'watch'
}) => {
  const [rows, setRows] = useState([]);
  const lastId = useRef(CARD_CHAT.get().seq);
  const queue = useRef([]);
  const lanes = mode === 'watch' ? 4 : 2;
  useEffect(() => CARD_CHAT.subscribe(s => {
    const fresh = s.list.filter(x => x.id > lastId.current);
    if (s.list.length) lastId.current = Math.max(lastId.current, s.list[s.list.length - 1].id);
    if (!CARD_CHAT.prefs().flow) return;
    fresh.filter(x => mode === 'watch' || x.kind === 'watch').forEach(x => {
      if (queue.current.length < 6) queue.current.push(x);
    });
  }), [mode]);
  useEffect(() => {
    const t = setInterval(() => {
      const x = queue.current.shift();
      if (!x) return;
      setRows(cur => {
        const now = Date.now();
        const live = cur.filter(r => now - r.at < 5200);
        const used = new Set(live.filter(r => now - r.at < 1800).map(r => r.lane));
        let lane = 0;
        while (used.has(lane) && lane < lanes - 1) lane++;
        return [...live, {
          ...x,
          lane,
          at: now
        }].slice(-8);
      });
    }, mode === 'watch' ? 500 : 1000);
    return () => clearInterval(t);
  }, [mode]);
  useEffect(() => {
    if (!rows.length) return undefined;
    const t = setTimeout(() => setRows(cur => cur.filter(r => Date.now() - r.at < 5200)), 5300);
    return () => clearTimeout(t);
  }, [rows]);
  if (!rows.length) return null;
  const h = mode === 'watch' ? 26 : 22;
  return React.createElement("div", {
    "data-card-chat-flow": mode,
    "aria-hidden": "true",
    className: "pointer-events-none fixed inset-x-0 z-[35] overflow-hidden",
    style: {
      top: mode === 'watch' ? '29%' : '33%',
      height: `${h * lanes}px`
    }
  }, React.createElement("style", null, '@keyframes mhCardChatFlow{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}'), rows.map(r => React.createElement("span", {
    key: r.id,
    "data-card-chat-flow-row": r.kind,
    className: `absolute left-0 whitespace-nowrap font-black ${mode === 'watch' ? 'text-[16px]' : 'text-[13px]'} ${r.kind === 'watch' ? 'text-violet-100' : 'text-white'}`,
    style: {
      top: `${r.lane * h}px`,
      animation: 'mhCardChatFlow 5s linear forwards',
      textShadow: '0 0 3px #000,0 0 3px #000,0 2px 4px #000'
    }
  }, React.createElement("small", {
    className: `mr-1 text-[11px] ${r.kind === 'watch' ? 'text-violet-300' : 'text-amber-200'}`
  }, r.name), r.text)));
};
const CardChatPanel = ({
  mode = 'pvp',
  onClose
}) => {
  const [c, setC] = useState(() => CARD_CHAT.get());
  useEffect(() => CARD_CHAT.subscribe(setC), []);
  const prefs = CARD_CHAT.prefs();
  const [text, setText] = useState('');
  const [why, setWhy] = useState('');
  const [pick, setPick] = useState(null);
  const [myName, setMyName] = useState('ブリーダー');
  useEffect(() => {
    if (mode !== 'watch' || typeof storeGet !== 'function') return;
    storeGet('mh_breeder_name', 'ブリーダー', false).then(v => {
      if (typeof v === 'string' && v) setMyName(v);
    }).catch(() => {});
  }, [mode]);
  const logRef = useRef(null);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [c.list.length]);
  const send = (raw, stampIndex = null) => {
    const stamp = stampIndex !== null;
    const r = CARD_CHAT.check(raw, mode, stamp);
    if (!r.ok) {
      setWhy(r.why);
      return;
    }
    const ok = mode === 'pvp' ? stamp ? CARD_PVP.chat(stampIndex) : CARD_PVP.say(r.text) : CARD_WATCH.say(r.text, myName, stamp);
    if (!ok) {
      setWhy('いまは送れません');
      return;
    }
    if (mode !== 'pvp' || !stamp) CARD_CHAT.sent();
    CARD_CHAT.add({
      key: 'me',
      name: mode === 'pvp' ? 'あなた' : myName,
      text: r.text,
      stamp,
      kind: 'me'
    });
    setWhy('');
    if (!stamp) setText('');
  };
  const [stampEdit, setStampEdit] = useState(false);
  const sendStamp = x => {
    if (!CARD_PVP.stamp(x)) {
      setWhy('いまは送れません');
      return false;
    }
    CARD_CHAT.add({
      key: 'me',
      name: 'あなた',
      text: x.text,
      stamp: true,
      kind: 'me',
      sf: x.f,
      sw: x.w
    });
    setWhy('');
    return true;
  };
  const left = Math.max(0, (CARD_CHAT_LIMIT[mode] || 20) - c.sent);
  const tone = k => k === 'me' ? 'text-sky-200' : k === 'watch' ? 'text-violet-300' : 'text-amber-200';
  const toggle = (k, on) => React.createElement("button", {
    type: "button",
    "data-card-chat-pref": k,
    "aria-pressed": on,
    onClick: () => CARD_CHAT.setPrefs({
      [k]: !on
    }),
    className: `min-h-[34px] flex-1 rounded-lg px-2 text-[11px] font-black ${on ? 'bg-emerald-600 text-white' : 'border border-white/15 bg-slate-800 text-slate-300'}`
  }, k === 'free' ? '自由文を出す' : '観戦のコメントを流す', " ", on ? 'ON' : 'OFF');
  return React.createElement("div", {
    "data-card-chat-panel": mode,
    className: "fixed inset-0 z-[60] flex flex-col justify-end bg-black/40",
    style: cardSafePad('0px'),
    onClick: onClose
  }, React.createElement("div", {
    className: "mx-auto w-full max-w-[520px] rounded-t-2xl border-t-2 border-sky-400 bg-slate-950 px-3 pt-2 text-white",
    style: {
      paddingBottom: 'max(10px, env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "mb-1 flex items-center"
  }, React.createElement("b", {
    className: "flex-1 text-[13px] text-sky-100"
  }, "💬 コメント", mode === 'watch' ? '(観戦)' : ''), React.createElement("button", {
    type: "button",
    "data-card-chat-close": true,
    onClick: onClose,
    className: "min-h-[32px] rounded-lg px-2 text-[12px] font-black text-slate-300"
  }, "✕ 閉じる")), React.createElement("div", {
    ref: logRef,
    "data-card-chat-log": c.list.length,
    className: "mb-2 max-h-[26vh] min-h-[56px] overflow-y-auto rounded-xl border border-violet-300/40 bg-black/40 px-2 py-1"
  }, c.list.length === 0 ? React.createElement("p", {
    className: "py-3 text-center text-[12px] font-bold text-slate-400"
  }, "まだコメントはありません") : c.list.map(x => React.createElement("div", {
    key: x.id
  }, React.createElement("button", {
    type: "button",
    "data-card-chat-line": x.kind,
    onClick: () => setPick(x.kind === 'me' ? null : pick === x.id ? null : x.id),
    className: "block w-full border-b border-white/5 py-1 text-left text-[13px] leading-snug",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: `mr-1.5 text-[11px] ${tone(x.kind)}`
  }, x.name, x.kind === 'watch' ? '(観戦)' : ''), x.sf ? React.createElement(MultiStampView, {
    f: x.sf,
    w: x.sw,
    text: x.text,
    size: 56,
    className: "align-middle"
  }) : x.text), pick === x.id && React.createElement("button", {
    type: "button",
    "data-card-chat-mute": x.key,
    onClick: () => {
      CARD_CHAT.mute(x.key);
      setPick(null);
    },
    className: "my-1 min-h-[34px] w-full rounded-lg border border-rose-300/50 bg-rose-500/15 text-[12px] font-black text-rose-100"
  }, "🔇 ", x.name, "さんのコメントを消す(この", mode === 'watch' ? '観戦' : '試合', "のあいだ)")))), mode === 'pvp' && React.createElement(MultiStampPalette, {
    onSend: sendStamp,
    onEdit: () => setStampEdit(true),
    cols: 6,
    className: "mb-2 max-h-[24vh] overflow-y-auto"
  }), stampEdit && React.createElement(MultiStampEditor, {
    onClose: () => setStampEdit(false)
  }), React.createElement("div", {
    className: "mb-2 grid grid-cols-3 gap-1"
  }, CARD_PVP_STAMPS.map((t, i) => React.createElement("button", {
    key: t,
    type: "button",
    "data-card-chat-stamp": i,
    onClick: () => send(t, i),
    className: "min-h-[36px] rounded-lg bg-white/10 px-1 text-[12px] font-bold active:scale-[.97]"
  }, t))), prefs.free ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex gap-1.5"
  }, React.createElement("input", {
    "data-card-chat-input": true,
    value: text,
    maxLength: CARD_CHAT_MAX * 2,
    autoComplete: "off",
    enterKeyHint: "send",
    placeholder: `自分で打つ(${CARD_CHAT_MAX}字まで)`,
    onChange: e => {
      setText([...e.target.value.replace(/[\r\n]/g, '')].slice(0, CARD_CHAT_MAX).join(''));
      setWhy('');
    },
    onKeyDown: e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        send(text);
      }
    },
    className: "min-h-[44px] min-w-0 flex-1 rounded-xl border-2 border-sky-400/70 bg-black/50 px-3 text-[15px] text-white"
  }), React.createElement("button", {
    type: "button",
    "data-card-chat-send": true,
    disabled: !text.trim(),
    onClick: () => send(text),
    className: "min-h-[44px] shrink-0 rounded-xl bg-amber-300 px-4 text-[14px] font-black text-slate-950 disabled:opacity-40"
  }, "送る")), React.createElement("p", {
    className: "mt-1 flex text-[11px] font-bold text-slate-400"
  }, React.createElement("span", {
    className: "flex-1"
  }, "URL・連絡先は送れません・あと", left, "回"), React.createElement("span", {
    className: "tabular-nums"
  }, [...text].length, "/", CARD_CHAT_MAX))) : React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "自由文はOFF(定型のひとことだけ出します)"), why && React.createElement("p", {
    "data-card-chat-why": true,
    className: "mt-1 text-[12px] font-black text-rose-300"
  }, why), React.createElement("div", {
    className: "mt-2 flex gap-1.5"
  }, toggle('free', prefs.free), toggle('flow', prefs.flow))));
};
const CardChatButton = ({
  mode = 'pvp'
}) => {
  const [open, setOpen] = useState(false);
  const [c, setC] = useState(() => CARD_CHAT.get());
  useEffect(() => CARD_CHAT.subscribe(setC), []);
  const seen = useRef(c.seq);
  if (open) seen.current = c.seq;
  const fresh = c.list.filter(x => x.id > seen.current && x.kind !== 'me').length;
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-card-pvp-chat": true,
    "data-card-chat-open": mode,
    "aria-label": "コメントを見る・送る",
    onClick: () => {
      Audio_.fgSe.tap();
      setOpen(true);
    },
    className: "relative grid h-[28px] w-[30px] place-items-center rounded-lg border border-white/20 bg-white/10 text-[14px]"
  }, "💬", fresh > 0 && React.createElement("span", {
    "data-card-chat-new": fresh,
    className: "absolute -right-1.5 -top-1.5 min-w-[16px] rounded-full bg-rose-500 px-1 text-[10px] font-black leading-[16px] text-white"
  }, Math.min(fresh, 99))), open && React.createElement(CardChatPanel, {
    mode: mode,
    onClose: () => setOpen(false)
  }));
};
