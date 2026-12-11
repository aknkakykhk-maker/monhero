const CARD_TUTORIAL_LINES = Object.freeze({
  D1: 'よし、練習試合だ。相手はみゅあ、デッキはおでが貸すからな',
  M1: '手加減しないって言ったでしょ♪ よろしくね！',
  D2: 'おでが横で教えるから、光ってる所を押してくれればいいよ。5つ覚えたら一人前だ',
  D3: 'まずは引くところから。ターンのはじめに、手札が5枚になるまで山札から引くんだ。見ててな',
  D4: 'ほら、3枚から5枚になったろ？ これは押さなくても、毎ターン勝手に引かれるからな',
  D5: 'もう5枚あるときは、引くかわりに山札の上が1枚ガッツになる。これも覚えといてな',
  D6: '技を見てみな。暗いだろ？ 技を出すには「ガッツ」が要るんだよ',
  D7: '「攻撃終わり → ガッツへ」を押して、要らないカードを2枚ガッツに置こう。何枚置いてもいいんだ',
  D8: 'ふむ、上出来。ガッツは次から使えるし、何枚あるかは相手からも見えるからな',
  M2: 'じゃあ次はあたしの番ね！ いっくよー！',
  M3: 'これでどーだ！',
  D9: 'みゅあが攻めてきたぞ。相手のターンでも、回避か防御のカードで守れるんだ',
  D10: '光ってる「ステップ」をタップか、狙われたピクシーまで運んでみな。守りのカードは、狙われたモンスターのぶん(か、誰でも使えるもの)だけ使えるぞ',
  D10b: 'よし、それでいい。最後に光ってる「これで守る」を押して決めな',
  M4: 'えー！ よけられた！？ うまっ！ｗ',
  D11: 'ほらな、守りは大事なんだよ。おでの膝くらい大事だ。えへへ',
  D12: '今度はこっちのターン。ガッツが2つあるから「パンチ」が出せる',
  D13: '技をタップして相手をタップ。相手まで運んで離してもいいぞ。1体は1ターンに1回まで攻撃できるからな',
  M5: 'いったぁ…！ 今のはまぢ効いた…',
  D14: 'いい当たりだ。ダメージの数だけライフが減って、0になったらKOだよ',
  D15: '最後にもうひとつ。ちょっと時間を進めるぞ…',
  M6: 'あれ？ あたしの山札、なんか少なくない？',
  D16: 'みゅあの山札、もう0枚だろ？ 次のターンに引けなかったら、その時点で負けなんだ',
  D17: 'まずは光ってる「攻撃終わり → ガッツへ」を押してみな',
  D17b: '次は「ガッツにしないでターン終了」だ。みゅあのターンになるぞ',
  M7: 'えっ、引けないぢゃん…！ 負けたー！🤣ｗ',
  D18: 'これが山札切れ。3体全部倒しても勝ちだけど、山札の残りも気にしような',
  D19: 'これで5つ全部だ。あとはデッキを組んで、いろんな相手と戦ってみな',
  M8: '楽しかった！ 次は本気で勝負しよ٩(`･ω･´)و',
  D20: 'ワイがいなくても大丈夫だよな？ ルールの画面から、いつでもこの練習試合をやり直せるからな',
  D21: 'まずは光ってる所だよ',
  D22: 'あわてなくていい。光ってる所からな'
});
const CARD_TUTORIAL_FACE = Object.freeze({
  M1: 'wink',
  M2: 'happy',
  M3: 'excited',
  M4: 'surprise',
  M5: 'troubled',
  M6: 'surprise',
  M7: 'crying',
  M8: 'happy'
});
const CARD_TUTORIAL_WRONG = Object.freeze(['D21', 'D22']);
const CARD_TUTORIAL_POINT = 100;
const CARD_TUTORIAL_CARD = Object.freeze({
  step: '059',
  punch: '061',
  sobat: '086'
});
const CARD_TUTORIAL_STAGES = Object.freeze([{
  id: 'intro',
  lines: ['D1', 'M1', 'D2'],
  next: true
}, {
  id: 'draw',
  lines: ['D3'],
  next: true,
  onNext: 'draw'
}, {
  id: 'drawAfter',
  lines: ['D4', 'D5'],
  next: true
}, {
  id: 'guts',
  lines: ['D6', 'D7']
}, {
  id: 'gutsAfter',
  lines: ['D8', 'M2'],
  next: true
}, {
  id: 'guard',
  lines: ['M3', 'D9', 'D10']
}, {
  id: 'guardAfter',
  lines: ['M4', 'D11'],
  next: true
}, {
  id: 'attack',
  lines: ['D12', 'D13']
}, {
  id: 'attackAfter',
  lines: ['M5', 'D14'],
  next: true
}, {
  id: 'deck',
  lines: ['D15'],
  next: true,
  onNext: 'fastForward'
}, {
  id: 'deckEnd',
  lines: ['M6', 'D16', 'D17']
}, {
  id: 'deckTurn',
  lines: ['D17b']
}, {
  id: 'finish',
  lines: ['M7', 'D18', 'D19', 'M8', 'D20'],
  next: true,
  onNext: 'finish'
}]);
const cardTutorialGame = db => {
  const myHand = ['027', CARD_TUTORIAL_CARD.step, '029'];
  const myTop = ['026', CARD_TUTORIAL_CARD.punch];
  const count = {};
  const nameOf = no => (cardOf(db, no) || {}).name;
  [...myHand, ...myTop].forEach(no => {
    count[nameOf(no)] = (count[nameOf(no)] || 0) + 1;
  });
  const mons = ['C-006', 'C-005', 'C-003'].map(no => ({
    ...cardMonsterOf(db, no),
    ko: false
  }));
  const pool = Object.values(db.cards).filter(c => c.ready && c.wave === 1 && c.kind !== 'spe' && c.user !== 'breeder' && (c.user === 'any' || mons.some(m => cardUsableBy(c, m))) && !cardHasEff(c, 'attach')).sort((a, b) => b.guts - a.guts || (a.no < b.no ? -1 : 1));
  const rest = [];
  for (let round = 0; round < CARD_DECK_COPY_MAX && rest.length < 43; round++) {
    for (const c of pool) {
      if (rest.length >= 43) break;
      if ((count[c.name] || 0) > round) continue;
      rest.push(c.no);
      count[c.name] = (count[c.name] || 0) + 1;
    }
  }
  const myDeck = [...rest.reverse(), ...myTop];
  const kit = cardAiBuildDeck(db, 'speed').cards.slice();
  const take = no => {
    const k = kit.indexOf(no);
    return k >= 0 ? kit.splice(k, 1)[0] : null;
  };
  const muaHand = [take(CARD_TUTORIAL_CARD.sobat) || CARD_TUTORIAL_CARD.sobat];
  while (muaHand.length < CARD_BATTLE_HAND_MAX) muaHand.push(kit.pop());
  const muaGuts = [kit.pop(), kit.pop()];
  const decks = [{
    monsters: ['C-006', 'C-005', 'C-003'],
    cards: [...myHand, ...myDeck]
  }, {
    monsters: ['C-006', 'C-008', 'C-009'],
    cards: [...muaHand, ...muaGuts, ...kit]
  }];
  let st = cardCreateGame(db, {
    decks,
    names: ['あなた', 'みゅあ'],
    seed: 11,
    first: 0
  });
  st = cardApplyAction(db, st, {
    type: 'setupGuts',
    hand: []
  });
  st.players[0].hand = myHand.slice();
  st.players[0].deck = myDeck;
  st.players[0].guts = [];
  st.players[1].hand = muaHand;
  st.players[1].guts = muaGuts;
  st.players[1].deck = kit;
  st.log = [{
    turn: 1,
    text: '練習試合(あなたが先攻)'
  }];
  return st;
};
const cardTutorialCopyProblems = (db, st) => {
  const out = [];
  st.players.forEach((pl, p) => {
    const n = {};
    [...pl.hand, ...pl.deck, ...pl.guts, ...pl.discard].forEach(no => {
      const c = cardOf(db, no);
      if (c) n[c.name] = (n[c.name] || 0) + 1;
    });
    Object.entries(n).forEach(([name, k]) => {
      if (k > CARD_DECK_COPY_MAX) out.push(`${p === 0 ? '自分' : 'みゅあ'}の「${name}」が${k}枚`);
    });
  });
  return out;
};
const cardTutorialMutate = (db, st0, kind) => {
  const st = cardClone(st0);
  st.events = [];
  if (kind === 'draw') {
    const me = st.players[0];
    while (me.hand.length < CARD_BATTLE_HAND_MAX && me.deck.length) me.hand.push(me.deck.pop());
    cardLog(st, 'あなたは手札が5枚になるまで引いた');
  }
  if (kind === 'fastForward') {
    st.players[1].deck = [];
    cardLog(st, 'みゅあの山札は0枚');
  }
  return st;
};
const cardTutorialAllow = (db, stageId, st, act) => {
  const me = st.players[0];
  if (stageId === 'guts') {
    if (act.type === 'endAttacks') return st.phase === 'main' && st.active === 0;
    if (act.type === 'guts') return (act.hand || []).length >= 1 && !(act.hand || []).some(i => [CARD_TUTORIAL_CARD.step, CARD_TUTORIAL_CARD.punch].includes(me.hand[i]));
    return false;
  }
  if (stageId === 'guard') {
    if (act.type === 'guard') return me.hand[act.hand] === CARD_TUTORIAL_CARD.step;
    if (act.type === 'pass') return !!(st.pending && st.pending.evaded);
    return false;
  }
  if (stageId === 'attack') return act.type === 'attack' && me.hand[act.hand[0]] === CARD_TUTORIAL_CARD.punch;
  if (stageId === 'deckEnd') return act.type === 'endAttacks';
  if (stageId === 'deckTurn') return act.type === 'guts' && !(act.hand || []).length;
  return false;
};
const cardTutorialHandOk = (stageId, st, i) => {
  const no = st.players[0].hand[i];
  if (stageId === 'guts') return no !== CARD_TUTORIAL_CARD.step && no !== CARD_TUTORIAL_CARD.punch;
  if (stageId === 'guard') return no === CARD_TUTORIAL_CARD.step;
  if (stageId === 'attack') return no === CARD_TUTORIAL_CARD.punch;
  return false;
};
const cardTutorialDone = (stageId, before, after) => {
  const evs = after.events || [];
  if (stageId === 'guts') return after.active === 1;
  if (stageId === 'guard') return evs.some(e => e.t === 'hit' && e.p === 0 && e.evaded);
  if (stageId === 'attack') return evs.some(e => e.t === 'hit' && e.p === 1 && e.dmg > 0);
  if (stageId === 'deckEnd') return after.phase === 'guts' && after.active === 0;
  if (stageId === 'deckTurn') return after.winner === 0;
  return false;
};
const cardTutorialCpu = (db, stageId, st) => {
  if (st.winner !== null) return null;
  if (st.pending) return st.pending.defender === 1 ? {
    type: 'pass'
  } : null;
  if (st.active !== 1) return null;
  if (stageId === 'guard' && st.phase === 'main') {
    const opp = st.players[1];
    return cardAttackOptions(db, st).find(o => opp.hand[o.hand[0]] === CARD_TUTORIAL_CARD.sobat && o.target && o.target.p === 0 && o.target.m === 1) || null;
  }
  if (stageId === 'attack' || stageId === 'guardAfter' || stageId === 'attackAfter') {
    if (st.phase === 'main') return {
      type: 'endAttacks'
    };
    if (st.phase === 'guts') return {
      type: 'guts',
      hand: []
    };
  }
  return null;
};
const cardNormalizeTutorial = v => {
  const r = cardIsPlainObject(v) ? v : {};
  return {
    done: r.done === true,
    skipped: r.skipped === true,
    rewarded: r.rewarded === true,
    at: Number.isFinite(Number(r.at)) ? Number(r.at) : 0
  };
};
const cardTutorialFinish = (tutorial, outcome, now) => {
  const t = cardNormalizeTutorial(tutorial);
  const done = outcome === 'done';
  const reward = done && !t.rewarded ? CARD_TUTORIAL_POINT : 0;
  return {
    tutorial: {
      done: t.done || done,
      skipped: t.skipped || !done,
      rewarded: t.rewarded || reward > 0,
      at: now
    },
    reward
  };
};
const CARD_RULE_PAGES = Object.freeze([{
  id: 'deck',
  title: 'デッキ',
  lines: ['モンスター3体と、技などのカード50枚で1つのデッキ', '同じモンスターは1体まで(キラ・レアキラも同じモンスター)。同じ種族でも、別の混血モンスターなら入れてよい', '同じカードは3枚まで。名前が同じでも、使うモンスターがちがうカードは別に数える', 'デッキ編成で5つまで作れる。★のデッキで対戦する']
}, {
  id: 'start',
  title: '始め方',
  lines: ['先攻・後攻はランダム。おたがいに手札を5枚引く', '後攻は、始める前に手札から2枚までガッツにできる', 'そのあと、おたがいのモンスターを表にして、先攻のターンから始める']
}, {
  id: 'turn',
  title: 'ターンの流れ',
  lines: ['① 引く: 手札が5枚になるまで山札から引く(先攻の1ターン目は引かない)', '手札がもう5枚あるときは、山札の1番上が1枚ガッツになる', '② 攻撃: 技を使う(使わないモンスターがいてもよい)', '③ ガッツ: 手札から好きな枚数をガッツにする', '④ 「ターン終了」で相手のターンへ']
}, {
  id: 'attack',
  title: '攻撃',
  lines: ['それぞれのモンスターは、1ターンに攻撃の技(ちから・かしこさ・特殊)を1枚まで', '3体がそれぞれ1枚ずつ使ってよく、順番は自由', '技はカードに書いてあるモンスターだけが使える。「全モンスター」のカードは誰でも使える', 'ガッツが足りない技は使えない。ガッツ0の技はガッツが無くても使える', 'ブリーダーのカードは、モンスターの攻撃とは別に1ターンに1枚まで', '混血モンスターは、攻撃・特殊はメインの種族の技、防御・回避はサブの種族の技を使う(メインの種族の防御・回避は使えない)', 'サブが「？？？」の混血モンスターは、防御・回避もメインの種族の技を使う']
}, {
  id: 'guard',
  title: '守り',
  lines: ['攻撃された側は、回避・防御のカードを何枚でも出せる(ガッツが足りる限り)', '回避はよけてダメージを0にする。防御はダメージを減らす', 'そのモンスターの守りのカードは、そのモンスターが狙われたときだけ使える。「全モンスター」の守りは、狙われたモンスターが使う', '特殊技は、ふつうの回避・防御では守れない', '守っても、次の自分のターンの攻撃はなくならない']
}, {
  id: 'guts',
  title: 'ガッツ',
  lines: ['技を使うためのもの。カード1枚で1ガッツ', 'ガッツはプレイヤーが持つもの(モンスターそれぞれではない)。何枚あるかは相手にも見える', '使ったガッツは捨て札へ。ガッツにしたカードは技として使い直せない', 'ガッツをためすぎると山札が減る。山札切れに気をつけよう']
}, {
  id: 'field',
  title: '空中・地上・水中',
  lines: ['モンスターカードの右上の丸がそのモンスターの特徴(空中・地上・水中)', '技の文が特徴にふれていれば、そのとおり(「空中にいるモンスターには当たらない」など)']
}, {
  id: 'win',
  title: '勝ち負け',
  lines: ['相手のモンスター3体を全員KOしたら勝ち', '引くときに山札が無かったら、そのプレイヤーの負け(山札切れ。相手が切れたら自分の勝ち)', '相手が投了したら勝ち', '両方の最後の1体が同時にKOされたときは、攻撃した側の勝ち']
}, {
  id: 'text',
  title: 'カードの文が1番',
  lines: ['カードに書いてある文は、ここの決まりより先に効く', '「同時に使用できる」「同一ターンに連続して使用できる」などは、その文のとおり', 'カードを長押しすると、大きな絵と文が見られる']
}]);
const CARD_PACKS = Object.freeze([{
  id: 'p1',
  no: 1,
  species: ['dino', 'hare', 'mocchi'],
  color: '#2f7fe0'
}, {
  id: 'p2',
  no: 2,
  species: ['golem', 'pixie', 'naga'],
  color: '#ef4444'
}, {
  id: 'p3',
  no: 3,
  species: ['suezo', 'gali', 'tiger'],
  color: '#e0a420'
}, {
  id: 'p4',
  no: 4,
  species: ['phoenix', 'monol', 'henger', 'ghost'],
  color: '#f97316'
}, {
  id: 'p5',
  no: 5,
  species: ['plant', 'dragon', 'jell'],
  color: '#22c55e'
}, {
  id: 'p6',
  no: 6,
  species: ['mew', 'worm', 'durahan'],
  color: '#a855f7'
}, {
  id: 'p7',
  no: 7,
  species: ['zilla', 'metalner', 'joker', 'kyubi'],
  color: '#14b8a6'
}, {
  id: 'p8',
  no: 8,
  species: ['arrowhead', 'centaur', 'colorpandora', 'undine'],
  hybrids: ['C-069', 'C-070'],
  color: '#ec4899'
}].map(p => Object.freeze({
  ...p,
  hybrids: Object.freeze(p.hybrids || []),
  name: `第${p.no}弾パック`,
  price: 300,
  bundle: Object.freeze({
    n: 5,
    price: 1350
  }),
  tech: 7,
  mon: 1,
  rarity: Object.freeze(p.no <= 3 || p.no === 5 || p.no === 7 || p.no === 8 ? {
    normal: 85,
    kira: 12,
    alt: 3
  } : {
    normal: 85,
    kira: 15,
    alt: 0
  }),
  pity: true
})));
const CARD_PACK_SHARED = Object.freeze({
  p1: ['109', '112'],
  p2: ['113', '110', '114'],
  p3: ['111'],
  p4: ['122', '121', '126', '123', '127', '124', 'F255', 'F256', 'F257', 'F258'],
  p5: ['125', '128', '249', '252', '250', '253'],
  p6: ['254', '251', '276', '273', '277', '274', 'F263'],
  p7: ['275', '278', '345', '279', '346', '280', 'F259', 'F260', 'F261', 'F262'],
  p8: ['351', '347', '352', '348', '366', '349', '350', 'F115', 'F116', 'F117', 'F118', 'F119', 'F120']
});
const CARD_PACK_LEGACY_IDS = Object.freeze(['w1', 'w2', 'w3', 'w4', 'hybrid']);
const CARD_PACK_PITY_FROM = Object.freeze({
  p1: 'w1',
  p2: 'w1',
  p3: 'w1',
  p4: 'w2',
  p5: 'w2',
  p6: 'w3',
  p7: 'w4',
  p8: 'w4'
});
const CARD_PACK_PITY_AT = 7;
const CARD_TECH_KEEP_MAX = 3;
const CARD_DUP_POINT = Object.freeze({
  tech: 5,
  normal: 50,
  kira: 100,
  alt: 200
});
const CARD_STARTER_SHOP_PRICE = 1500;
const cardPackOf = id => CARD_PACKS.find(p => p.id === id) || null;
const cardMonRarity = m => !m || !m.variant ? 'normal' : /別絵キラ/.test(m.variant) ? 'alt' : /キラ/.test(m.variant) ? 'kira' : 'normal';
const cardPackIdOfSpecies = species => (CARD_PACKS.find(p => p.species.includes(species)) || {}).id || null;
const cardPackIdOfHybrid = m => {
  const base = String(m.species).replace(/^hybrid:/, '');
  return (CARD_PACKS.find(p => p.hybrids.includes(base)) || {}).id || cardPackIdOfSpecies(m.main);
};
const cardPackIdOf = (db, no) => {
  const m = db.monsters[no];
  if (m) return String(m.wave) === 'hybrid' ? cardPackIdOfHybrid(m) : cardPackIdOfSpecies(m.species);
  const c = db.cards[no];
  if (!c) return null;
  if (c.user === 'any' || c.user === 'breeder') return (Object.entries(CARD_PACK_SHARED).find(([, list]) => list.includes(no)) || [])[0] || null;
  return cardPackIdOfSpecies(c.user);
};
const cardPackTechPool = (db, pack) => Object.values(db.cards).filter(c => c.ready && cardPackIdOf(db, c.no) === pack.id).map(c => c.no).sort();
const cardPackMonPool = (db, pack, rarity) => Object.values(db.monsters).filter(m => m.ready !== false && !m.dexOnly && cardMonRarity(m) === rarity && cardPackIdOf(db, m.no) === pack.id).map(m => m.no).sort();
const cardPackProgress = (db, pack, collection) => {
  const own = no => {
    const n = Math.floor(Number(collection && collection[no]));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const techs = cardPackTechPool(db, pack);
  const tech = techs.reduce((sum, no) => sum + Math.max(0, CARD_TECH_KEEP_MAX - own(no)), 0);
  const mons = ['normal', 'kira', 'alt'].filter(r => (pack.rarity[r] || 0) > 0).flatMap(r => cardPackMonPool(db, pack, r));
  const mon = mons.filter(no => own(no) === 0).length;
  return {
    tech,
    techKinds: techs.length,
    mon,
    monKinds: mons.length
  };
};
const cardPackAllCards = (db, pack) => ({
  monsters: Object.values(db.monsters).filter(m => cardPackIdOf(db, m.no) === pack.id).map(m => m.no).sort(),
  cards: Object.values(db.cards).filter(c => cardPackIdOf(db, c.no) === pack.id).map(c => c.no).sort()
});
const cardNormalizePity = v => {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  [...CARD_PACKS.map(p => p.id), ...CARD_PACK_LEGACY_IDS].forEach(id => {
    const x = Number(v[id]);
    if (Number.isFinite(x) && x > 0) out[id] = Math.min(999, Math.floor(x));
  });
  return out;
};
const cardSplitPity = pity => {
  const out = {
    ...(pity || {})
  };
  CARD_PACKS.forEach(p => {
    const from = Number(out[CARD_PACK_PITY_FROM[p.id]]);
    if (!(out[p.id] > 0) && Number.isFinite(from) && from > 0) out[p.id] = from;
  });
  return out;
};
const cardNormalizeShop = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const st = r.starters && typeof r.starters === 'object' && !Array.isArray(r.starters) ? r.starters : {};
  return {
    starters: Object.fromEntries(Object.entries(st).filter(([, at]) => Number.isFinite(Number(at))).map(([k, at]) => [k, Number(at)]))
  };
};
const cardPickWeighted = (items, weightOf, rand) => {
  const total = items.reduce((a, x) => a + weightOf(x), 0);
  if (!(total > 0)) return items[0];
  let r = rand() * total;
  for (const x of items) {
    r -= weightOf(x);
    if (r < 0) return x;
  }
  return items[items.length - 1];
};
const cardOpenPack = (db, packId, {
  collection,
  pity
}, rand) => {
  const pack = cardPackOf(packId);
  if (!pack) return null;
  const col = {
    ...(collection || {})
  };
  const nextPity = {
    ...(pity || {})
  };
  const cards = [];
  let point = 0;
  const techPool = cardPackTechPool(db, pack);
  for (let i = 0; i < pack.tech && techPool.length; i++) {
    const no = techPool[Math.floor(rand() * techPool.length) % techPool.length];
    const dup = (col[no] || 0) >= CARD_TECH_KEEP_MAX;
    const fresh = !((col[no] || 0) > 0);
    if (dup) point += CARD_DUP_POINT.tech;else col[no] = (col[no] || 0) + 1;
    cards.push({
      no,
      slot: 'tech',
      rarity: 'normal',
      dup,
      point: dup ? CARD_DUP_POINT.tech : 0,
      fresh
    });
  }
  let hit = false;
  for (let i = 0; i < pack.mon; i++) {
    const forced = pack.pity && i === pack.mon - 1 && (nextPity[pack.id] || 0) >= CARD_PACK_PITY_AT;
    const rar = Object.entries(pack.rarity).filter(([k, w]) => w > 0 && (!forced || k !== 'normal') && cardPackMonPool(db, pack, k).length);
    const rarity = cardPickWeighted(rar, ([, w]) => w, rand)[0];
    const pool = cardPackMonPool(db, pack, rarity);
    const no = pool[Math.floor(rand() * pool.length) % pool.length];
    const dup = (col[no] || 0) >= 1;
    const dupPoint = CARD_DUP_POINT[rarity];
    const fresh = !dup;
    if (dup) point += dupPoint;else col[no] = 1;
    if (rarity !== 'normal') hit = true;
    cards.push({
      no,
      slot: 'mon',
      rarity,
      dup,
      point: dup ? dupPoint : 0,
      fresh
    });
  }
  if (pack.pity) nextPity[pack.id] = hit ? 0 : (nextPity[pack.id] || 0) + 1;
  return {
    cards,
    collection: col,
    pity: nextPity,
    point,
    hit
  };
};
const cardPackPrice = (pack, count) => pack.bundle && count === pack.bundle.n ? pack.bundle.price : pack.price * count;
const cardBuyPacks = (db, packId, count, {
  collection,
  pity,
  point
}, rand) => {
  const pack = cardPackOf(packId);
  const n = Math.max(1, Math.min(5, Math.floor(Number(count) || 1)));
  if (!pack) return null;
  const cost = cardPackPrice(pack, n);
  if (!(point >= cost)) return null;
  let cur = {
    collection,
    pity
  };
  const packs = [];
  let dupPoint = 0;
  for (let i = 0; i < n; i++) {
    const r = cardOpenPack(db, packId, cur, rand);
    packs.push(r.cards);
    dupPoint += r.point;
    cur = {
      collection: r.collection,
      pity: r.pity
    };
  }
  return {
    packs,
    collection: cur.collection,
    pity: cur.pity,
    point: point - cost + dupPoint,
    cost,
    dupPoint
  };
};
const CARD_GACHA_PER_PACK = 10;
const CARD_CATALOG_COST = 500;
const cardNormalizeCount = v => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
const cardNormalizeGacha = cardNormalizeCount;
const cardNormalizeCatalogs = cardNormalizeCount;
const cardGachaProgress = gacha => cardNormalizeGacha(gacha) % CARD_CATALOG_COST;
const cardExchangeCatalog = ({
  gacha,
  catalogs
}) => {
  const g = cardNormalizeGacha(gacha);
  if (g < CARD_CATALOG_COST) return null;
  return {
    gacha: g - CARD_CATALOG_COST,
    catalogs: cardNormalizeCatalogs(catalogs) + 1
  };
};
const cardCatalogPool = db => {
  const out = [];
  CARD_PACKS.forEach(pack => {
    ['alt', 'kira', 'normal'].forEach(rar => cardPackMonPool(db, pack, rar).forEach(no => out.push({
      no,
      packId: pack.id,
      slot: 'mon',
      rarity: rar,
      max: 1
    })));
    cardPackTechPool(db, pack).forEach(no => out.push({
      no,
      packId: pack.id,
      slot: 'tech',
      rarity: 'normal',
      max: CARD_TECH_KEEP_MAX
    }));
  });
  return out;
};
const cardUseCatalog = (db, no, {
  catalogs,
  collection
}) => {
  const c = cardNormalizeCatalogs(catalogs);
  if (c < 1) return null;
  const item = cardCatalogPool(db).find(x => x.no === no);
  if (!item) return null;
  const col = {
    ...(collection || {})
  };
  if ((col[no] || 0) >= item.max) return null;
  col[no] = (col[no] || 0) + 1;
  return {
    catalogs: c - 1,
    collection: col
  };
};
const cardPackRates = (db, packId) => {
  const pack = cardPackOf(packId);
  if (!pack) return null;
  const tech = cardPackTechPool(db, pack).length;
  const mons = Object.fromEntries(['normal', 'kira', 'alt'].map(k => [k, cardPackMonPool(db, pack, k).length]));
  return {
    pack,
    techKinds: tech,
    techEach: tech ? 1 / tech : 0,
    mons,
    rarity: pack.rarity
  };
};
const cardPackCardRates = (db, packId) => {
  const pack = cardPackOf(packId);
  if (!pack) return null;
  const techPool = cardPackTechPool(db, pack);
  const tech = techPool.map(no => ({
    no,
    p: 1 / techPool.length
  }));
  const rar = Object.entries(pack.rarity).filter(([k, w]) => w > 0 && cardPackMonPool(db, pack, k).length);
  const rarTotal = rar.reduce((a, [, w]) => a + w, 0);
  const rarity = {};
  const mon = [];
  rar.forEach(([k, w]) => {
    const pool = cardPackMonPool(db, pack, k);
    rarity[k] = w / rarTotal;
    pool.forEach(no => mon.push({
      no,
      rarity: k,
      p: w / rarTotal / pool.length
    }));
  });
  return {
    pack,
    tech,
    mon,
    rarity
  };
};
const cardBuyStarter = (db, kitId, {
  collection,
  decks,
  point,
  starter,
  shop
}, now) => {
  const kit = db.starters[kitId];
  if (!kit || starter && starter.kit === kitId || shop.starters && shop.starters[kitId] || !(point >= CARD_STARTER_SHOP_PRICE)) return null;
  const col = {
    ...(collection || {})
  };
  let dupPoint = 0;
  kit.monsters.forEach(no => {
    if ((col[no] || 0) >= 1) dupPoint += CARD_DUP_POINT[cardMonRarity(cardMonsterOf(db, no))];else col[no] = 1;
  });
  kit.cards.forEach(no => {
    if ((col[no] || 0) >= CARD_TECH_KEEP_MAX) dupPoint += CARD_DUP_POINT.tech;else col[no] = (col[no] || 0) + 1;
  });
  const deck = {
    id: `starter_${kitId}`,
    name: kit.name,
    monsters: kit.monsters.slice(),
    cards: kit.cards.slice()
  };
  const nextDecks = decks.decks.some(d => d.id === deck.id) || decks.decks.length >= CARD_DECK_MAX ? decks : {
    ...decks,
    decks: [...decks.decks, deck]
  };
  return {
    collection: col,
    decks: nextDecks,
    point: point - CARD_STARTER_SHOP_PRICE + dupPoint,
    shop: {
      starters: {
        ...shop.starters,
        [kitId]: Math.floor(Number(now) || 0)
      }
    },
    dupPoint
  };
};
const CARD_STARTER_OPEN_PER_PAGE = 8;
const cardStarterOpenResult = (db, kitId, before, dupRule) => {
  const kit = db.starters[kitId];
  if (!kit) return null;
  const col = {
    ...(before || {})
  };
  const mons = kit.monsters.map(no => {
    const rarity = cardMonRarity(cardMonsterOf(db, no));
    const had = col[no] || 0;
    const dup = !!dupRule && had >= 1;
    col[no] = had + 1;
    return {
      no,
      slot: 'mon',
      rarity,
      dup,
      point: dup ? CARD_DUP_POINT[rarity] : 0,
      fresh: had === 0
    };
  });
  const order = [];
  const count = {};
  kit.cards.forEach(no => {
    if (!count[no]) order.push(no);
    count[no] = (count[no] || 0) + 1;
  });
  const techs = order.map(no => {
    const had = col[no] || 0;
    const over = dupRule ? Math.max(0, had + count[no] - CARD_TECH_KEEP_MAX) - Math.max(0, had - CARD_TECH_KEEP_MAX) : 0;
    col[no] = had + count[no];
    return {
      no,
      slot: 'tech',
      rarity: 'normal',
      count: count[no],
      dup: over >= count[no],
      point: over * CARD_DUP_POINT.tech,
      fresh: had === 0
    };
  });
  const packs = [mons];
  for (let i = 0; i < techs.length; i += CARD_STARTER_OPEN_PER_PAGE) packs.push(techs.slice(i, i + CARD_STARTER_OPEN_PER_PAGE));
  const dupPoint = [...mons, ...techs].reduce((a, c) => a + c.point, 0);
  return {
    kitId,
    packs,
    dupPoint,
    cost: 0
  };
};
const CARD_MOTION_SPECS = Object.freeze({
  cardJab: skm('jab', {
    c: 'white',
    over: 'fist',
    burst: 'star'
  }),
  cardKick: skm('kick', {
    c: 'gold',
    burst: 'star'
  }),
  cardDash: skm('dash', {
    c: 'white',
    burst: 'dust'
  }),
  cardBash: skm('bash', {
    c: 'white',
    burst: 'star'
  }),
  cardClaw: skm('slash', {
    c: 'white',
    over: 'claw'
  }),
  cardBlade: skm('slash', {
    c: 'sky',
    over: 'xslash'
  }),
  cardBite: skm('bash', {
    c: 'red',
    over: 'bite'
  }),
  cardThrow: skm('flip', {
    c: 'rock',
    over: 'boom',
    burst: 'dust'
  }),
  cardSpin: skm('spin', {
    c: 'wind',
    over: 'tornado'
  }),
  cardThunder: skm('cast', {
    c: 'thunder',
    over: 'thunder',
    fx: skmFx('fall', 'bolt', 3)
  }),
  cardFire: skm('cast', {
    c: 'fire',
    fx: skmFx('shot', 'fire', 3),
    burst: 'spark'
  }),
  cardIce: skm('cast', {
    c: 'ice',
    fx: skmFx('shot', 'ice', 3),
    over: 'ice'
  }),
  cardWater: skm('cast', {
    c: 'blue',
    fx: skmFx('shot', 'water', 3),
    burst: 'water'
  }),
  cardKiss: skm('lick', {
    c: 'pink',
    line: 'tongue',
    burst: 'heart'
  }),
  cardSong: skm('cast', {
    c: 'pink',
    fx: skmFx('shot', 'note', 3),
    burst: 'note'
  }),
  cardOrb: skm('cast', {
    c: 'cosmic',
    fx: skmFx('shot', 'orb', 3),
    burst: 'spark'
  }),
  cardLight: skm('float', {
    c: 'holy',
    line: 'ray',
    over: 'pillar'
  }),
  cardRock: skm('toss', {
    c: 'rock',
    fx: skmFx('lob', 'rock', 3),
    burst: 'rock'
  }),
  cardLeaf: skm('cast', {
    c: 'plant',
    fx: skmFx('shot', 'leaf', 3),
    burst: 'leaf'
  }),
  cardGas: skm('toss', {
    c: 'gas',
    fx: skmFx('lob', 'gas', 3),
    over: 'gas'
  }),
  cardAreaFire: skm('cast', {
    c: 'fire',
    fx: skmFx('fall', 'fire', 8),
    over: 'wave'
  }),
  cardAreaIce: skm('cast', {
    c: 'ice',
    fx: skmFx('fall', 'snow', 8),
    over: 'wave'
  }),
  cardAreaRock: skm('jump', {
    c: 'rock',
    fx: skmFx('rise', 'rock', 6),
    over: 'wave',
    burst: 'dust'
  }),
  cardAreaWind: skm('spin', {
    c: 'wind',
    over: 'tornado',
    fx: skmFx('fall', 'feather', 6)
  }),
  cardAreaStar: skm('cast', {
    c: 'gold',
    fx: skmFx('fall', 'star', 8),
    over: 'wave'
  }),
  cardSpeRing: skm('gather', {
    c: 'holy',
    over: 'aurora',
    burst: 'spark'
  }),
  cardSpeSong: skm('float', {
    c: 'pink',
    fx: skmFx('orbit', 'note', 6),
    burst: 'note'
  }),
  cardSpeEye: skm('gather', {
    c: 'gold',
    over: 'eye'
  }),
  cardPress: skm('jump', {
    c: 'rock',
    over: 'boom',
    burst: 'dust',
    form: 'rubble'
  }),
  cardDrill: skm('dash', {
    c: 'sky',
    over: 'claw',
    burst: 'spark',
    line: 'arc'
  }),
  cardBeam: skm('cast', {
    c: 'holy',
    line: 'ray',
    over: 'pillar',
    form: 'light'
  }),
  cardDark: skm('cast', {
    c: 'dark',
    fx: skmFx('shot', 'ghost', 4),
    over: 'shadow',
    form: 'void'
  }),
  cardHammer: skm('bash', {
    c: 'gold',
    over: 'boom',
    burst: 'star',
    form: 'rubble'
  }),
  cardCombo: skm('jab', {
    c: 'white',
    over: 'fist',
    burst: 'star',
    hit2: true
  }),
  cardBreath: skm('cast', {
    c: 'fire',
    fx: skmFx('shot', 'fire', 6, {
      step: 30
    }),
    over: 'boom',
    form: 'fire'
  }),
  cardSword: skm('slash', {
    c: 'sky',
    over: 'sword',
    line: 'arc',
    form: 'slash'
  }),
  cardTail: skm('spin', {
    c: 'white',
    over: 'slash',
    burst: 'star'
  })
});
Object.entries(CARD_MOTION_SPECS).forEach(([kind, sp]) => {
  SKILL_FX_SPEC_CACHE[kind] = skmNormalize(sp);
});
const CARD_MOTION_RULES = Object.freeze([[/コンビネーション|ラッシュ|連|乱れ|3段|三段|マシンガン|ダブル|ワンツー|ポカポカ|わらわら/, 'cardCombo'], [/ブレス/, 'cardBreath'], [/デス|死神|ドクロ|悪夢|冥|ソウル|シャドー|闇/, 'cardDark'], [/プレス|ふみつけ|ボディ|たおれこみ|ヒップ|ドロップ|メテオ/, 'cardPress'], [/ドリル|ニードル|針|ターン/, 'cardDrill'], [/ハンマー|げんこつ|たたき|ごっちん|ボンバ/, 'cardHammer'], [/剣|ソード|ブレード|スラッシュ|斬/, 'cardSword'], [/しっぽ/, 'cardTail'], [/キッス|ぺろ|なめ|ベロ|舌/, 'cardKiss'], [/歌|うた|ソング|音/, 'cardSong'], [/雷|電撃|ライトニング|サンダー|稲妻|放電/, 'cardThunder'], [/炎|火|ファイア|フレイム|熱|バーニング/, 'cardFire'], [/冷|氷|ブリザード|吹雪|凍/, 'cardIce'], [/水|泡|ツバ|しぶき|ウォーター/, 'cardWater'], [/ビーム|レーザー|キャノン|砲|光線/, 'cardBeam'], [/光|聖|ビッグバン/, 'cardLight'], [/魔空|ドレイン|弾|玉|波動|念/, 'cardOrb'], [/毒|ガス|おなら|胞子/, 'cardGas'], [/葉|花|さくら|種|つる/, 'cardLeaf'], [/岩|石|地震|ロック/, 'cardRock'], [/投げ/, 'cardThrow'], [/回転|ぐるぐる|竜巻|スピン|旋風|まわし/, 'cardSpin'], [/剣|斬|まっぷたつ|Vの字|居合|カッター/, 'cardBlade'], [/かみ|噛|かじ/, 'cardBite'], [/ひっかき|爪|ツノ|クロー|突き|つき|くしざし|ヤリ|槍/, 'cardClaw'], [/キック|けり|蹴|ひざ/, 'cardKick'], [/体当たり|タックル|頭つき|突進|ダッシュ|ころがる|転がる/, 'cardDash'], [/パンチ|チョップ|はたき|ソバット|ビンタ|でこぴん|こぶし|殴/, 'cardJab']]);
const CARD_SPECIAL_MOTION_RULES = Object.freeze([[/歌|うた|ソング|音|笛|おどり|踊/, 'cardSpeSong'], [/偵察|にらむ|睨|見|挑発|のぞ|ガン/, 'cardSpeEye']]);
const CARD_MOTION_BY_NO = Object.freeze({});
const CARD_KYUBI_PALETTE = Object.freeze({
  Kyubi: {
    blue: 'blue',
    bh: 205,
    fire: 'fire',
    fh: 22,
    star: 'gold'
  },
  Orihime: {
    blue: 'sky',
    bh: 195,
    fire: 'cosmic',
    fh: 265,
    star: 'cosmic'
  }
});
const CARD_KYUBI_LOOK = Object.freeze({
  '901': ['提灯落とし', false, p => skm('jump', {
    c: p.fire,
    fx: skmFx('fall', 'orb', 1, {
      s: 2.4,
      h: p.fh
    }),
    over: 'boom',
    burst: 'spark',
    form: 'fire'
  })],
  '902': ['陽炎', true, p => skm('warp', {
    c: p.blue,
    over: 'claw',
    burst: 'spark',
    hit2: true,
    form: 'slash'
  })],
  '903': ['狐火', false, p => skm('cast', {
    c: p.blue,
    fx: skmFx('shot', 'fire', 3, {
      s: 1.6,
      h: p.bh,
      step: 70
    }),
    burst: 'spark',
    form: 'fire'
  })],
  '904': ['ひのこ', false, p => skm('cast', {
    c: p.fire,
    fx: skmFx('shot', 'fire', 7, {
      step: 28,
      h: p.fh
    }),
    over: 'boom',
    burst: 'spark',
    form: 'fire'
  })],
  '905': ['超狐火', true, p => skm('cast', {
    c: p.blue,
    fx: skmFx('orbit', 'fire', 9, {
      s: 1.4,
      h: p.bh
    }),
    over: 'pillar',
    burst: 'star',
    form: 'fire'
  })],
  '906': ['なめろう', false, p => skm('lick', {
    c: 'gold',
    line: 'tongue',
    over: 'boom',
    burst: 'spark'
  })],
  '907': ['火炎車', true, p => skm('roll', {
    c: p.fire,
    fx: skmFx('orbit', 'fire', 10, {
      s: 1.3,
      h: p.fh
    }),
    over: 'tornado',
    burst: 'spark',
    form: 'fire'
  })],
  '908': ['天河天翔', true, p => skm('float', {
    c: p.star,
    fx: skmFx('fall', 'meteor', 14, {
      w: 150
    }),
    over: 'aurora',
    burst: 'star',
    form: 'light'
  })],
  '909': ['神狐蒼火', true, p => skm('gather', {
    c: p.blue,
    fx: skmFx('fall', 'fire', 12, {
      s: 1.7,
      h: p.bh
    }),
    over: 'pillar',
    burst: 'spark',
    form: 'fire'
  })],
  '910': ['炸裂気泡陣', true, p => skm('cast', {
    c: p.fire,
    fx: skmFx('orbit', 'orb', 10, {
      s: 1.9,
      h: p.fh
    }),
    over: 'boom',
    burst: 'spark',
    form: 'fire'
  })]
});
Object.entries(CARD_KYUBI_PALETTE).forEach(([who, pal]) => Object.entries(CARD_KYUBI_LOOK).forEach(([no, [, big, make]]) => {
  const norm = skmNormalize(make(pal), big);
  SKILL_FX_SPEC_CACHE[`card${who}${no}`] = big ? {
    ...norm,
    uex: true
  } : {
    ...norm,
    impact: true
  };
}));
const CARD_MOTION_GAME_ID = Object.freeze({
  tiger: 'Tiger',
  golem: 'Golem',
  suezo: 'Suezo',
  pixie: 'Pixie',
  hare: 'Ham',
  mocchi: 'Mocchi',
  monol: 'Monol',
  plant: 'Plant',
  ghost: 'Ghost'
});
const CARD_MOTION_TIER_OF = c => {
  const d = Number.isFinite(c && c.damage) ? c.damage : 0;
  if (d >= 6) return 'L';
  if (d >= 3 || cardHasEff(c, 'area')) return 'M';
  return 'S';
};
const CARD_MOTION_FORM = Object.freeze({
  cardClaw: 'rend',
  cardBite: 'rend',
  cardBlade: 'slash',
  cardSpin: 'slash',
  cardTail: 'slash',
  cardKick: 'burst',
  cardJab: 'burst',
  cardDash: 'rubble',
  cardBash: 'burst',
  cardThrow: 'rubble',
  cardKiss: 'bloom',
  cardSong: 'bloom',
  cardOrb: 'psy',
  cardLeaf: 'thorn',
  cardGas: 'thorn',
  cardRock: 'rubble',
  cardDrill: 'slash',
  cardCombo: 'burst'
});
const cardMotionTiered = (base, tier) => {
  if (tier === 'S' || !CARD_MOTION_SPECS[base]) return base;
  const kind = `${base}@${tier}`;
  if (SKILL_FX_SPEC_CACHE[kind]) return kind;
  const sp = CARD_MOTION_SPECS[base];
  const norm = skmNormalize({
    ...sp,
    fx: skmBoostFx(sp.fx),
    hit2: true,
    bits: tier === 'L' ? SKM_UNIQUE_BITS : sp.bits,
    burst: sp.burst || 'star',
    form: sp.form || CARD_MOTION_FORM[base] || skmFormOf(sp.c)
  });
  SKILL_FX_SPEC_CACHE[kind] = {
    ...norm,
    ms: Math.min(SKM_MAX_MS, norm.ms + (tier === 'L' ? 120 : 60)),
    ...(tier === 'L' ? {
      uex: true
    } : {
      impact: true
    })
  };
  return kind;
};
const cardMotionKindOf = (db, cardNo, mon) => {
  const c0 = cardOf(db, cardNo);
  const kind = cardMotionBaseOf(db, cardNo, mon);
  if (!kind || !c0 || c0.kind === 'spe') return kind;
  return cardMotionTiered(kind, CARD_MOTION_TIER_OF(c0));
};
const cardMotionBaseOf = (db, cardNo, mon) => {
  const c = cardOf(db, cardNo);
  if (!c || !cardIsAttackKind(c.kind) || c.user === 'breeder') return null;
  if (CARD_MOTION_BY_NO[c.no]) return CARD_MOTION_BY_NO[c.no];
  if (CARD_KYUBI_LOOK[c.no]) return `card${mon && String(mon.species) === 'hybrid:C-951' ? 'Orihime' : 'Kyubi'}${c.no}`;
  if (c.kind === 'spe') {
    const sp = CARD_SPECIAL_MOTION_RULES.find(([re]) => re.test(c.name));
    return sp ? sp[1] : 'cardSpeRing';
  }
  const id = mon && (CARD_MOTION_GAME_ID[mon.species] || CARD_MOTION_GAME_ID[mon.main]);
  const names = id && typeof HERO_ATK_NAMES !== 'undefined' ? HERO_ATK_NAMES[id] : null;
  const i = Array.isArray(names) ? names.indexOf(c.name) : -1;
  const set = id && typeof SKILL_MOTION_SETS !== 'undefined' ? SKILL_MOTION_SETS[id] : null;
  if (i >= 0 && set && set.normal && set.normal[i] && set.normal[i] !== SKM_SIG && i < 10) return `${id}-n${i}`;
  const hit = CARD_MOTION_RULES.find(([re]) => re.test(c.name));
  const base = hit ? hit[1] : c.kind === 'int' ? 'cardOrb' : 'cardBash';
  if (cardHasEff(c, 'area')) {
    if (base === 'cardFire') return 'cardAreaFire';
    if (base === 'cardIce') return 'cardAreaIce';
    if (base === 'cardRock') return 'cardAreaRock';
    if (base === 'cardSpin') return 'cardAreaWind';
    return 'cardAreaStar';
  }
  return base;
};
const CARD_CUTIN_MS = 1000;
const cardMotionIsBig = c => !!c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && c.user !== 'breeder' && CARD_MOTION_TIER_OF(c) === 'L';
const CardCutIn = ({
  db,
  cut
}) => {
  const c = cardOf(db, cut.no);
  if (!c) return null;
  const n = c.name.length;
  return React.createElement("div", {
    "data-card-cutin": c.no,
    "aria-hidden": "true",
    className: "mh-cutin pointer-events-none absolute inset-x-0 top-1/2 z-[51] h-[210px] -translate-y-1/2 overflow-hidden"
  }, React.createElement("div", {
    className: "mh-cutin-flash"
  }), React.createElement("div", {
    className: "mh-cutin-band"
  }), React.createElement("div", {
    className: "mh-cutin-lines"
  }), React.createElement("img", {
    className: "mh-cutin-card",
    src: CARD_IMG(c.img),
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mh-cutin-name",
    style: {
      fontSize: n <= 4 ? 46 : n <= 6 ? 36 : 28
    }
  }, c.name), cut.mon && React.createElement("div", {
    className: "mh-cutin-sub"
  }, cut.mon, "の大技!"));
};
const cardIsBreederCard = (db, cardNo) => {
  const c = cardOf(db, cardNo);
  return !!c && c.user === 'breeder';
};
const cardDodgeIsJump = c => !!c && (cardHasEff(c, 'becomeAir') || /ジャンプ|舞い上が|飛び|飛ぶ|浮|空中/.test(c.name));
const cardGuardLabel = c => {
  if (!c) return '';
  if (cardHasEff(c, 'reflect')) return 'はね返す';
  const r = cardEff(c, 'reduce');
  if (r && r.n) return `−${r.n}`;
  if (cardHasEff(c, 'reduceHalf')) return '半分';
  if (cardHasEff(c, 'reduceAll')) return '0';
  return '';
};
const cardMotionMs = kind => {
  const sp = kind && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(kind) : null;
  return sp && sp.ms ? sp.ms : 650;
};
const cardMotionDemo = db => {
  const decks = [{
    monsters: ['C-004', 'C-002', 'C-003'],
    cards: Array(50).fill('100')
  }, {
    monsters: ['C-001', 'C-009', 'C-007'],
    cards: Array(50).fill('100')
  }];
  let st = cardCreateGame(db, {
    decks,
    names: ['あなた', 'みゅあ'],
    seed: 7,
    first: 0
  });
  st = cardApplyAction(db, st, {
    type: 'setupGuts',
    hand: []
  });
  st.players[0].hand = ['040', '018', '032', '112', '023', '045'];
  st.players[0].guts = Array(20).fill('100');
  st.players[1].hand = ['012', '106', '105'];
  st.players[1].guts = Array(20).fill('100');
  st.log = [{
    turn: 1,
    text: '動きの見本(決まった順に進みます)'
  }];
  const steps = [{
    attack: '040',
    mon: 0,
    target: {
      p: 1,
      m: 2
    }
  }, {
    pass: true
  }, {
    attack: '018',
    mon: 1,
    target: {
      p: 1,
      m: 1
    }
  }, {
    pass: true
  }, {
    attack: '032',
    mon: 2
  }, {
    guard: '012'
  }, {
    pass: true
  }, {
    guard: '106'
  }, {
    pass: true
  }, {
    pass: true
  }, {
    attack: '112',
    mon: 0,
    target: {
      p: 1,
      m: 1
    }
  }, {
    pass: true
  }, {
    act: {
      type: 'endAttacks'
    }
  }, {
    act: {
      type: 'guts',
      hand: []
    }
  }, {
    attack: '105',
    mon: 1,
    target: {
      p: 0,
      m: 1
    }
  }, {
    guard: '023'
  }, {
    pass: true
  }, {
    act: {
      type: 'endAttacks'
    }
  }, {
    act: {
      type: 'guts',
      hand: []
    }
  }, {
    attack: '045',
    mon: 0
  }];
  return {
    st,
    steps
  };
};
const cardMotionDemoAction = (db, st, step) => {
  if (!step) return null;
  if (step.act) return step.act;
  if (step.pass) return st.pending ? {
    type: 'pass'
  } : null;
  if (step.guard) {
    const q = st.pending ? st.pending.defender : -1;
    return cardGuardOptions(db, st).find(o => st.players[q].hand[o.hand] === step.guard) || {
      type: 'pass'
    };
  }
  const me = st.players[st.active];
  return cardAttackOptions(db, st).find(o => me.hand[o.hand[0]] === step.attack && o.mon === step.mon && o.hand.length === 1 && JSON.stringify(o.target || null) === JSON.stringify(step.target || null)) || null;
};
const CARD_IDLE_BODY = Object.freeze({
  ghost: 'hover',
  dino: 'heavy',
  gali: 'hover',
  naga: 'sway',
  dragon: 'heavy',
  henger: 'breathe',
  durahan: 'heavy',
  arrowhead: 'heavy',
  zilla: 'heavy',
  phoenix: 'glide',
  joker: 'drift',
  jell: 'jelly',
  mew: 'bounce',
  metalner: 'hover',
  worm: 'sway',
  centaur: 'breathe',
  colorpandora: 'hover'
});
const CARD_IDLE_FLOAT = ['hover', 'glide', 'drift'];
const cardIdleBodyOf = (mon, ty) => {
  if (!mon) return null;
  const sp = mon.main || mon.species;
  const ally = CARD_SPECIES_ART[sp];
  const rig = ally && typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(ally) : null;
  let body = rig && rig.body || CARD_IDLE_BODY[sp] || 'breathe';
  if (ty === 'water') body = 'swim';else if (ty === 'air' && !CARD_IDLE_FLOAT.includes(body)) body = 'hover';
  return body;
};
const CARD_IDLE_MS = Object.freeze({
  hover: 2600,
  bounce: 1800,
  breathe: 3200,
  sway: 3000,
  swim: 2800,
  jelly: 2000,
  hop: 2800,
  heavy: 3600,
  glide: 3200,
  drift: 4200
});
const cardIdleStyleOf = (body, p, m, no) => {
  let h = 2166136261;
  for (const c of `${p}|${m}|${no}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const ms = Math.round((CARD_IDLE_MS[body] || 3000) * (0.88 + h % 25 / 100));
  return {
    animationDuration: `${ms}ms`,
    animationDelay: `-${Math.round(ms * ((h >>> 8) % 100 / 100))}ms`
  };
};
