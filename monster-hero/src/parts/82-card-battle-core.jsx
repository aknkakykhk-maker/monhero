// ===== MFバトルカード: ルールの本体とコンピューターの考え方(純粋な計算) =====
// 紙の『モンスターファームバトルカード』のルールを、カードの文のとおりに動かす。
// 設計: docs/spec/CARD_BATTLE.md(1-3 ルール本文・2-3 効果の部品・5-5 コンピューター戦)。元のルールの正本は docs/spec/card-battle/RULES_SOURCE.md
// ★この部品は pure(React・画面・保存・タイマーを触らない)。カードの表(CARD_BATTLE_DATA)は引数で受け取る。
//   同じ式を検査(tools/card/card-rules-check.js)とコンピューターどうしの対戦(勝率を出す)でもそのまま使う。
//
// 状態はただのオブジェクトで、操作のたびに作り直して返す(画面はそれを描くだけ)。
//   players[0/1] … mons(場の3体)・deck(山札・上が末尾)・hand(手札)・guts(ガッツ・新しく置いたものが末尾)・discard(捨て札)
//   phase … 'setup'(後攻が始める前に2枚までガッツ)/ 'main'(攻撃)/ 'guts'(手札をガッツへ)/ 'over'
//   pending … 攻撃を受けている途中(守る側が回避・防御を出せる)
//
// 効果の部品(tools/card/card-data-build.js がカードの文から作る。名前はここが正本)
//   攻撃: noEvade 回避されない / halfOnEvade 回避されても半分(切り上げ) / stunOnHit 当てた子は次のターン攻撃できない /
//         selfDamageIfHit(n) 回避されなかったら自分もnダメージ / selfDamageIfEvaded(n) / selfDamage(n) 使ったら自分もn /
//         gutsLossOnHit(n|'all') 当てたら相手のガッツを減らす / noBlockReduce 防御で減らされない /
//         area(who:'enemies'|'others', only:'ground'|'air') 全員に / cannotHit(type) その特徴の子には当たらない /
//         onlyHit(type) その特徴の子にしか当たらない / multVs(type,n) その特徴の子にはn倍 / drain 与えたぶん回復 /
//         chain(names) 同じターンに続けて使える / combo(names,table) 同時に使う種類の数でダメージが変わる / nonLethal とどめにならない
//   付ける: attach(when) 技に付けて使う(攻撃の回数に数えない) / attachMult(n) 付けた技のダメージn倍
//         when … kinds(付けられる技の種類。無ければちから・かしこさ)/ lifeMax / deckEmpty(山札0)/ area(全員に当たる技)/
//                pure(純血の子)/ breederMaxGuts(n)(そのガッツ以下のブリーダーのカードに付ける)
//         attachAdd(n) +n / attachCost(n) 払うガッツ-n / attachCostHalf 半分(切り上げ)/ attachFree 0 /
//         attachNoEvade 回避されない / attachNoGuard 回避も防御もされない / attachNoBlockReduce 防御で減らない /
//         attachNoZeroGuard そのとき払うガッツが0の守りは出せない / attachNoGuardIfGuarded このターンもう守った子は守れない /
//         attachNoEvadeHybrid 混血(派生)の子は回避できない / attachBind 守りの札を1つ名前で名指し(act.bind)/ attachSelfIfHit(n)
//         付ける札は1回の攻撃に2枚まで(ブリーダーのカードは1枚)
//   特殊: draw(n) / peekHand / discardOpp(n) 相手が選んで捨てる / heal(n) 味方1体 / forbidThisTurn(kinds) このターン相手は回避(防御)を使えない
//         gutsGuard 次のターンまでガッツを減らされない / charge(kinds,n) 次のその種類の技1回をn倍(ダメージを受けると消える)
//         freeSpeThisTurn このターン、味方の特殊技(モンスターの)は0ガッツ(友情の証)
//         extraAttack(n) この子はこのターンもうn回攻撃できる / extraAttackTarget(n) もう攻撃した味方1体に / useWhenAllies(n) 味方がn体のときだけ /
//         unstunTarget 味方1体の「攻撃できない」を消す / liftTarget 相手1体をこのターンだけ空中に / unlimitedAttacks この子はこのターン何枚でも /
//         breederUnlimited このターン、ブリーダーのカードを何枚でも / taunt(mode:'only'|'not', noArea) 相手の次の番に狙える相手を縛る /
//         stunAllEnemies・stunTarget 相手(1体)は次のターン攻撃できない / skipTurn 相手の次の番を飛ばす /
//         rage 次の自分の番まで、この子は守れない。次の自分の番の技は2倍
//         ---- 区切り4: 山札・手札・捨て札・ガッツ ----
//         choose(src:'discard'|'hand', filter:{kind,attack,usable}, then) 1枚選ぶ段(st.pendingChoice)。then … toHand / toDeckBottom /
//                toDeckShuffleDraw(山札へ戻して切り、1枚引く)/ discardDraw2(捨てて2枚引く)/ oppDiscard(相手の手札から捨てさせる)
//         peekPick 相手が手札を見せる段(st.pendingReveal)→ こちらが1枚選んで捨てさせる / rush(n) 山札の上からnをガッツ。そのターンはもう出せない /
//         lastWish 自分をKO、残りライフの枚数を捨て札の新しいほうからガッツへ / gutsZeroBoth / deckToGuts / oppHandToDeckBottom・oppDraw(n) /
//         gutsToDeckShuffle / selfHurt(n) 味方1体 / oppGutsLoss(n) / refresh 手札を全部捨てて同じ数引く / millOpp(n) / discardBothHands
//         ★山札を切り直すのは、その山札の持ち主の種(players[i].rng)。マルチで相手の端末と同じ順になる(場の種 st.seed は使わない)
//         ---- 区切り5: 守りの新しい形・持ちょう ----
//         守り: redirect 目標を自分から他の味方へ(act.to。移した先はもう守れない)/ endure(kinds) ライフ1で残る / evadeAll 全員に当たる技を全員が回避 /
//               shield 1回の攻撃で味方が受けるダメージを全部この子が / noGutsLoss / takeMult(kinds,n) 受けるダメージn倍 /
//               liftAllies・waterAll 狙われていなくても出せる(自分以外の味方を空中に・味方を全員このターン水中に)
//         特殊: safe 次の自分の番まで、どこからのダメージも0 / form 空中か地上かを選ぶ(act.form)
//         ★守りで持ちょうが変わったら、当てる直前に「当たるか」を見直す(当たらなければ0)
//         ---- 区切り6: 同時に2枚・ダメージの数え方 ----
//         pair(dmg) 同じ名前を2枚同時に出したらdmg / requires(names) その札を全部一緒に出すときだけ(払うのはこの札のガッツだけ)/
//         toGutsOnHit ダメージを与えたらガッツへ(ひのこ) / safeOnHit 当てた子は次の自分の番までダメージ0(陽炎) / gutsFromDiscard(n) 当てたら捨て札からランダムに n 枚をガッツへ(なめろう) /
//         nextOwnCost(n,kinds) 当てた子が次に使うその種類の技のガッツ −n(天河天翔・重ねない・KO で消える。mons[].costDown) /
//         costUpOnHit(n) 当てた子は、次の相手のターン、ちから技・かしこさ技の払うガッツ +n(アクアウェイブ・クリスタルレイン。重ねず大きいほう。mons[].costUp) /
//         costUpAll(n) 特殊: 次の相手のターン、水中にいない相手全員のちから技・かしこさ技の払うガッツ +n(アクアドーム。水中かはそのターンに見る。players[].costUpAll)
//         ★水牢2つは足し合わせる(当てた +1 とアクアドームの +2 で +3)。払うガッツの計算は cardActionCost の1か所(cardCostUpOf)
//         守り: toGutsAfterUse 使ったら捨て札でなくガッツへ(九重神眼) / 特殊: gutsFromDiscardNow(n) 捨て札からランダムに n 枚をガッツへ(霊魂操作)
//         returnOnHit ダメージを与えたら手札へ戻る / split ダメージを相手に割り振る(act.split … 相手の3体ぶんの点)/
//         bonusDiscard(user) 捨て札のその種族の攻撃の技の枚数を足す / bonusLost 減ったライフのぶんを足す / mimic(attach) どの種族のちから技でもこの子が出せる
//         tossBonus 使うときに手札を好きな枚数捨て、その枚数をダメージに足す(act.toss … 捨てる手札の番号。0枚でもよい。カード投げ)
//         ---- 区切り7: モンスターが入れ替わる ----
//         revive(species,life) 倒れたその種族の子を戻す(そのターンは攻撃できない)/ cocoon その子は emerge の札のほかを出せない /
//         emerge(to) まゆ化した子を「その種族がSUB」の派生モンスター(act.emerge で選ぶ)と取りかえ、ライフを最大に。to は選んでいない古い手のときだけ / fuse 味方2体をKOし、メインとサブが合う混血を出す(act.fuse)/
//         ancient(attach) 混血の子が、サブの種族の特殊技を出せる /
//         possess KOされた味方1体を、この子の今のライフで戻し(もとの最大まで)、この子はKO。戻った子はそのターン攻撃できない(のりうつる)
//   使える時: useWhen(lifeMax) 自分のライフがその数以下のときだけ出せる
//   守り: evade(kinds,minGuts) / reduce(kinds,n) / reduceHalf(kinds) 半分(切り捨て)減らす / reduceAll(kinds) / reflect(kinds,frac,keep) はね返す /
//         cover 味方への1回分を自分が受ける / nextTurnMult(kinds,n) 次の自分のターンの技n倍 / becomeAir 次のターン終わりまで空中 /
//         selfGutsAll 使った人が自分のガッツを全て失う(緊急回避)
//
// 決まり(社長が決めたもの。台帳 2026-10-24)
//   ・各モンスターは1ターンに攻撃用の技(ちから・かしこさ・特殊)1枚まで。ただしカードの文が先(chain・combo・attach)
//   ・ブリーダーカードは1ターン1枚。モンスターの攻撃とは別(加勢はその子が攻撃したあとにも使える)
//   ・特殊技はふつうの回避・防御で守れない
//   ・回避されても半分は切り上げ(文に「切り捨て」とあるカードは文のとおり)
//   ・最後の1体どうしが同時に倒れたら攻撃した側の勝ち
//   ・全員に当たる技は、狙われた1体ずつ守るかどうかを選べる
//   ・相手の手札を捨てさせるのは、捨てる側が選ぶ
const CARD_BATTLE_HAND_MAX = 5;
const CARD_BATTLE_DECK_SIZE = 50;
const CARD_BATTLE_SETUP_GUTS_MAX = 2;
const CARD_BATTLE_LOG_MAX = 80;

// ---- 乱数(種から決まる。対人戦で両方の端末が同じ山札になるように) ----
const cardRngNext = (s) => {
  let t = (s + 0x6D2B79F5) >>> 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return { s: t, v: ((r ^ (r >>> 14)) >>> 0) / 4294967296 };
};
const cardShuffle = (arr, seed) => {
  const a = arr.slice();
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    const n = cardRngNext(s); s = n.s;
    const j = Math.floor(n.v * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return { list: a, seed: s };
};

const cardEff = (card, t) => (card && Array.isArray(card.effects) ? card.effects.find((e) => e && e.t === t) : null);
const cardHasEff = (card, t) => !!cardEff(card, t);
const cardOf = (db, no) => (db && db.cards && db.cards[no]) || null;
const cardMonsterOf = (db, no) => (db && db.monsters && db.monsters[no]) || null;
const cardIsAttackKind = (k) => k === 'pow' || k === 'int' || k === 'spe';
const cardIsGuardKind = (k) => k === 'dge' || k === 'blk';
// ---- 全体カード(2026-10-25)。場に1枚だけ残り、両方のブリーダーに効く。st.field = { no, p(出した人), effects(置いたときに写す) } ----
// 効き目は、ほかの技の効果より先に見る(持ちょうは cardMonType がいちばん先に見る)
const cardFieldEff = (st, t) => (st && st.field && Array.isArray(st.field.effects) ? st.field.effects.find((e) => e.t === t) || null : null);
// カードを使うのに要るガッツ(ホリィの声援 -1・師匠のまなざし +1。0 より下にならない)
const cardFieldCostOf = (st, n) => { const e = cardFieldEff(st, 'fieldCost'); return e ? Math.max(0, n + e.n) : n; };
const cardGuardCost = (st, c) => cardFieldCostOf(st, (c && c.guts) || 0);
// 当たったダメージに足す数(その技の種類に効くものだけ)
const cardFieldDmgAdd = (st, main) => (st && st.field && Array.isArray(st.field.effects) ? st.field.effects : [])
  .filter((e) => e.t === 'fieldDmg' && main && e.kinds.includes(main.kind)).reduce((a, e) => a + e.n, 0);
const cardClone = (st) => JSON.parse(JSON.stringify(st));
// 「次のターンの技を◯倍」の印(ジャンプ・舞い上がる・飛び上がる・肉を切らせて・怒り)。文に「1回の」が無いので、そのターンの技の全部に効く。
//   2つ重なったら、どちらの文も効くので掛け合わせる(ちから技・かしこさ技で別々に数える)。静の構えなど「次の1回」は charge の側(2026-12-22 社長「動きを説明に合わせる」)
//   { turn, by:{ pow, int }, kinds, n } … kinds・n は画面用(by が無い古い途中の対戦も読める)
// ルールの版13(2026-12-22 総点検・カードの文どおりに動かす)。前の版の見返しだけは st.rules に古い版が入っていて、前の動きのままなぞる(版の数は 93 の CARD_REPLAY_RULES)
const cardRules13 = (st) => !(st && Number.isInteger(st.rules) && st.rules < 13);
//   mon.multNow … いまのターンの倍。効いている間に「怒り」で次のターンの倍が付いても消えないように、mult から移しておく
const cardTurnMultOf = (mon, turn, kind) => { const m = !mon ? null : mon.mult && mon.mult.turn === turn ? mon.mult : mon.multNow; if (!m || m.turn !== turn) return 1; if (m.by) return Number(m.by[kind]) || 1; return Array.isArray(m.kinds) && m.kinds.includes(kind) ? m.n : 1; };
const cardAddTurnMult = (st, mon, turn, kinds, n) => {
  if (!cardRules13(st)) { mon.mult = { turn, kinds, n }; return; }
  const by = {}; ['pow', 'int'].forEach((k) => { const v = cardTurnMultOf(mon, turn, k) * (kinds.includes(k) ? n : 1); if (v > 1) by[k] = v; });
  if (mon.mult && mon.mult.turn === st.turn && turn > st.turn) mon.multNow = mon.mult;
  mon.mult = { turn, by, kinds: Object.keys(by), n: Math.max(...Object.values(by)) };
};
const cardOther = (p) => 1 - p;

// 混血(派生)の子か。サブが「？？？」(unknown)の子(剣士モッチー・パンドラなど・レア)は純血と同じに扱う(2026-10-27 社長「サブが？？？は純血扱い」)
const cardIsHybridMon = (mon) => !!(mon && mon.main && mon.sub && mon.sub !== 'unknown');
// 純血かどうか(純血のスピード・純血のプライドで見る)。メインの種族が無い子だけが純血。サブが「？？？」の子は純血ではない
//   (2026-10-27 社長 案A「サブレアは純血扱いじゃなくす。ただ防御回避カードは純血と同じ扱いはルールのまま」)。守りの札をどの種族で使うかは cardIsHybridMon のまま
const cardIsPureMon = (mon) => !!mon && !mon.main;
// その子が、そのカードを使えるか(専用の技は書いてある種族だけ。全モンスターは誰でも)
//   混血: 攻撃・特殊はメインの種族の札だけ、防御・回避はサブの種族の札だけ(2026-10-27 社長「ヘルファットがモッチーの守備技使ってきます」。
//   前は「サブの守りも使える」と読み、メインの守りまで使えていた)。サブが？？？の子は純血と同じで、メインの種族の札を全部使える
const cardUsableBy = (card, mon) => {
  if (!card || !mon || mon.ko) return false;
  if (card.user === 'any') return true;
  if (card.user === 'breeder') return false;
  if (card.user === mon.species) return true;
  if (!mon.main) return false;
  if (!cardIsHybridMon(mon)) return card.user === mon.main;
  return card.user === (cardIsGuardKind(card.kind) ? mon.sub : mon.main);
};
// デッキの3体のだれも使えないカードの枚数(ブリーダー・全モンスター・全体のカードは数えない)。
//   混血のメイン・サブの直し(2026-10-27)で、前に入れたメインの種族の守りが使えなくなった人に、デッキの画面で知らせる。デッキはそのまま使える
const cardDeckDeadCount = (db, deck) => {
  const mons = ((deck && deck.monsters) || []).map((no) => cardMonsterOf(db, no)).filter(Boolean);
  if (!mons.length) return 0;
  return ((deck && deck.cards) || []).filter((no) => { const c = cardOf(db, no); return c && c.user !== 'breeder' && c.user !== 'any' && c.kind !== 'fld' && !mons.some((m) => cardUsableBy(c, { ...m, ko: false })); }).length;
};
// いまの特徴(空中・地上・水中)。ジャンプなどで期限つきで空中になる
const cardMonType = (mon, turn) => (mon.fieldType ? mon.fieldType : mon.waterUntil >= turn ? 'water' : mon.airUntil >= turn ? 'air' : mon.type); // 全体カード(悪天候・空間のひずみ)がいちばん先・ひきずりこむ(水中)は空中より先

const cardLog = (st, text, extra) => {
  st.log.push({ turn: st.turn, text, ...(extra || {}) });
  if (st.log.length > CARD_BATTLE_LOG_MAX) st.log.splice(0, st.log.length - CARD_BATTLE_LOG_MAX);
};
const cardEvent = (st, ev) => { st.events.push(ev); };

// ---- ゲームを始める ----
// decks: [{ monsters:[3つの番号], cards:[50枚の番号] }, …]。first: 先攻(0/1)
const cardCreateGame = (db, { decks, names = ['あなた', 'あいて'], seed = 1, first = 0 }) => {
  let s = seed >>> 0;
  const players = decks.map((d, i) => {
    const sh = cardShuffle(d.cards, s); s = sh.seed;
    const mons = d.monsters.map((no) => {
      const m = cardMonsterOf(db, no);
      return { no, species: m.species, name: m.name, main: m.main || null, sub: m.sub || null, type: m.type, life: m.life, max: m.life,
        ko: false, attacks: 0, lastCard: null, stunTurn: -1, airUntil: -1, mult: null, charge: null };
    });
    const deck = sh.list;
    const hand = deck.splice(deck.length - CARD_BATTLE_HAND_MAX, CARD_BATTLE_HAND_MAX).reverse();
    // rng … この山札を試合の中で切り直すときの種(自分の山札の切り方から決まる。マルチでも、山札の持ち主の端末と同じ数になる)
    return { name: names[i] || `P${i + 1}`, mons, deck, hand, guts: [], discard: [], breederUsed: false, gutsGuardUntil: -1, prayTurn: -1, rng: (sh.seed ^ 0x9E3779B9) >>> 0 };
  });
  // field … 場の全体カード { no, p(出した人) }。場に1枚だけ
  const st = { v: 1, seed: s, turn: 0, first, active: cardOther(first), phase: 'setup', players, pending: null, field: null, forbid: {}, winner: null, reason: null, log: [], events: [] };
  cardLog(st, `${players[first].name}が先攻、${players[cardOther(first)].name}が後攻`);
  return st;
};

const cardGameOver = (st, winner, reason) => {
  if (st.winner !== null) return;
  st.winner = winner; st.reason = reason; st.phase = 'over'; st.pending = null;
  cardLog(st, `${st.players[winner].name}の勝ち(${reason})`, { kind: 'over' });
  cardEvent(st, { t: 'over', winner, reason });
};

// ターンのはじめ: ドロー(手札5枚まで。5枚なら山札の上をガッツへ)。引けなければ負け
const cardBeginTurn = (st) => {
  st.turn += 1;
  const p = st.active;
  const me = st.players[p];
  me.breederUsed = false;
  st.forbid = {};
  me.mons.forEach((m) => { m.attacks = 0; m.lastCard = null; });
  st.phase = 'main';
  cardLog(st, `ターン${st.turn}: ${me.name}のターン`, { kind: 'turn' });
  cardEvent(st, { t: 'turn', p, turn: st.turn });
  if (st.turn === 1) return; // 先攻の1ターン目は引かない
  // 大混乱(全体カード): ドローの前に、その番の人の山札の上から n 枚を捨て札へ
  const mill = cardFieldEff(st, 'fieldMill');
  if (mill) { const k = Math.min(mill.n, me.deck.length); for (let i = 0; i < k; i++) me.discard.push(me.deck.pop()); if (k) cardLog(st, `大混乱: ${me.name}は山札の上から${k}枚を捨てた`); }
  if (me.hand.length >= CARD_BATTLE_HAND_MAX) {
    if (!me.deck.length) { cardGameOver(st, cardOther(p), '山札切れ'); return; }
    me.guts.push(me.deck.pop());
    cardLog(st, `${me.name}の手札は5枚なので、山札の上をガッツにした`);
    return;
  }
  while (me.hand.length < CARD_BATTLE_HAND_MAX) {
    if (!me.deck.length) { cardGameOver(st, cardOther(p), '山札切れ'); return; }
    me.hand.push(me.deck.pop());
  }
};

// 捨て札からランダムに n 枚をガッツへ(足りなければある分だけ)。
// ★選ぶ場所は、2台のどちらの端末でも同じに見える値(番・先攻か後攻か・捨て札とガッツの枚数・何枚目か)から決める(2026-11-08 ソランド)。
//   前は持ち主の種(players[p].rng)で選んでいたが、マルチでは相手の種は試合が終わるまで封をされていて、こちらの端末の種は本物と違う。
//   そのため相手の端末と違う札がガッツへ移り、2台の捨て札がずれて、届いた手をはね合い、両方が「相手の番」のまま止まった(社長が2回続けて止まった)。
//   選ぶのは「何番目か」だけなので、相手の捨て札にまだ仮の札が混ざっていても、同じ場所の札が動く。持ち主の種は進めない(山札の切り直しの種はそのまま)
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
// 山札を切り直す(持ち主の種で。古い保存で種が無ければ場の種)
const cardReshuffle = (st, p) => {
  const me = st.players[p];
  const sh = cardShuffle(me.deck, Number.isFinite(me.rng) ? me.rng : st.seed);
  me.deck = sh.list; me.rng = sh.seed;
};
const cardDrawN = (st, p, n) => { const me = st.players[p]; let k = 0; for (let i = 0; i < n; i++) { if (!me.deck.length) break; me.hand.push(me.deck.pop()); k += 1; } return k; };
// 選ぶ段の候補(手札・捨て札の番号)。discardLen … 選ぶ段を作ったときの捨て札の数(いま使った札は選べない)
const cardChoiceCands = (db, st, p, mi, e, discardLen) => {
  const me = st.players[p];
  const list = e.src === 'hand' ? me.hand : me.discard.slice(0, discardLen === undefined ? me.discard.length : discardLen);
  const mon = mi >= 0 ? me.mons[mi] : null;
  const f = e.filter || {};
  // 絞り込みの無い選び方なら、中身の分からない札(マルチで相手の手札は仮の札)も候補に数える。数がずれると、相手の手が当てられない
  const any = !f.kind && !f.attack && !f.usable;
  return list.map((no, i) => ({ i, c: cardOf(db, no) })).filter(({ c }) => (c ? (!f.kind || c.kind === f.kind) && (!f.attack || cardIsAttackKind(c.kind)) && (!f.usable || (mon && cardUsableBy(c, mon))) : any)).map((x) => x.i);
};
const cardLoseGuts = (st, p, n) => {
  const me = st.players[p];
  if (me.gutsGuardUntil >= st.turn) { cardLog(st, `${me.name}のガッツは減らされなかった(精神集中)`); return 0; }
  const k = n === 'all' ? me.guts.length : Math.min(n, me.guts.length);
  for (let i = 0; i < k; i++) me.discard.push(me.guts.pop());
  return k;
};
// 手札の番号の組が正しいか(整数・手札の中・重ならない)。ガッツにする手・捨てる手で使う
//   2026-10-27 総点検 E: 確かめていなかったので、手札に無い番号を送ると、何も無いガッツが増えた(マルチで相手が送る手も同じ)
const cardHandIdxsOk = (hand, idxs) => Array.isArray(idxs) && idxs.every((i) => Number.isInteger(i) && i >= 0 && i < hand.length) && new Set(idxs).size === idxs.length;
const cardTakeFromHand = (st, p, idxs) => {
  const me = st.players[p];
  const sorted = [...new Set(idxs)].sort((a, b) => b - a);
  const taken = sorted.map((i) => me.hand[i]);
  sorted.forEach((i) => me.hand.splice(i, 1));
  return taken;
};

// 水牢(ウンディーネ 2026-11-11): その子がそのターンに出すちから技・かしこさ技に足すガッツ。
//   mons[].costUp … 当てられた子だけ(アクアウェイブ・クリスタルレイン)/ players[].costUpAll … 水中にいない子全員(アクアドーム。水中かはそのターンで見る)
const cardCostUpOf = (st, p, mi, turn) => {
  const me = st && st.players && st.players[p];
  const mon = me && Number.isInteger(mi) && mi >= 0 ? me.mons[mi] : null;
  if (!mon || mon.ko) return 0;
  const T = Number.isFinite(turn) ? turn : st.turn;
  const one = mon.costUp && mon.costUp.turn === T ? Number(mon.costUp.n) || 0 : 0;
  const all = me.costUpAll && me.costUpAll.turn === T && cardMonType(mon, T) !== 'water' ? Number(me.costUpAll.n) || 0 : 0;
  return one + all;
};
// 攻撃の総ガッツ(付ける札も含む)。技のぶん(組の札も)に、付けた札の「ガッツ-n・半分・0」と友情の証を効かせてから、付けた札のぶんを足す
const cardActionCost = (db, st, p, hand, idxs, mi = null) => {
  const cards = idxs.map((i) => cardOf(db, hand[i])).filter(Boolean);
  const att = cards.filter((c) => cardHasEff(c, 'attach'));
  const core = cards.filter((c) => !cardHasEff(c, 'attach'));
  let main = core.reduce((s, c) => s + (c.guts || 0), 0);
  // 天河天翔(キュービ): 技を使う子が持つ割引。その子が次に使う指定の種類の技だけ −n(0より下にしない)
  const cd = Number.isInteger(mi) && mi >= 0 && st && st.players[p] && st.players[p].mons[mi] ? st.players[p].mons[mi].costDown : null;
  if (cd && core[0] && Array.isArray(cd.kinds) && cd.kinds.includes(core[0].kind)) main = Math.max(0, main - cd.n);
  if (core[0] && cardHasEff(core[0], 'requires')) main = core[0].guts || 0; // コンビネーション: 一緒に出す2枚のガッツは無視
  const fs = st && st.freeSpe;
  if (core[0] && core[0].kind === 'spe' && core[0].user !== 'breeder' && fs && fs.p === p && fs.turn === st.turn) main = 0;
  if (att.some((c) => cardHasEff(c, 'attachCostHalf'))) main = Math.ceil(main / 2);
  att.forEach((c) => { const e = cardEff(c, 'attachCost'); if (e) main -= e.n; });
  if (att.some((c) => cardHasEff(c, 'attachFree'))) main = 0;
  // 水牢: ちから技・かしこさ技を出すときだけ +n(特殊・防御・回避・ブリーダーのカードは増えない)
  const up = core[0] && (core[0].kind === 'pow' || core[0].kind === 'int') && core[0].user !== 'breeder' && st ? cardCostUpOf(st, p, mi) : 0;
  if (!cardRules13(st)) return cardFieldCostOf(st, Math.max(0, main) + up + att.reduce((s, c) => s + (c.guts || 0), 0));
  // 全体カード(ホリィの声援 −1・師匠のまなざし +1)は「カードを使用するのに」必要なガッツなので、1枚ごとに足し引きしてから合計する(手札に出ている数の合計を払う・2026-12-22)
  //   組の2枚目からの分は、技のガッツに足し引きする(下は0)
  const fe = cardFieldEff(st, 'fieldCost');
  const lone = main <= 0 || (core[0] && cardHasEff(core[0], 'requires')); // 組の2枚目からのガッツを払わないとき
  const moreCore = fe ? core.slice(1).reduce((s, c) => s + (lone ? cardFieldCostOf(st, 0) : cardFieldCostOf(st, c.guts || 0) - (c.guts || 0)), 0) : 0;
  // 友情の証のターンは、付ける特殊技(モンスターのカード)も0ガッツ
  const freeAtt = (c) => c.kind === 'spe' && c.user !== 'breeder' && fs && fs.p === p && fs.turn === st.turn;
  return Math.max(0, cardFieldCostOf(st, Math.max(0, main) + up) + moreCore) + att.reduce((s, c) => s + cardFieldCostOf(st, freeAtt(c) ? 0 : c.guts || 0), 0);
};
// 付けた札の効き目をまとめる(ダメージ +n・×n と、守りの縛り)。攻撃を出すときとコンピューターの見積もりで同じものを使う
const CARD_ATTACH_FLAGS = ['attachNoEvade', 'attachNoGuard', 'attachNoBlockReduce', 'attachNoZeroGuard', 'attachNoGuardIfGuarded', 'attachNoEvadeHybrid'];
const cardAttachMods = (cards) => {
  const m = { add: 0, mult: 1, flags: {} };
  cards.forEach((c) => {
    if (!cardHasEff(c, 'attach')) return;
    (c.effects || []).forEach((e) => {
      if (e.t === 'attachAdd') m.add += e.n;
      if (e.t === 'attachMult') m.mult *= e.n;
      if (e.t === 'attachSelfIfHit') m.flags.selfIfHit = (m.flags.selfIfHit || 0) + e.n;
      if (CARD_ATTACH_FLAGS.includes(e.t)) m.flags[e.t] = true;
    });
  });
  return m;
};
// 全体カードで、その手が出せないか(がんじがらめ: モンスターの特殊技 / 必殺技の応酬・封印: 最終的なダメージで決める)
//   最終的なダメージ … 書いてある数・同時に使う組・付けた札(+n・×n)・次のターンn倍・静の構え・全体カードの足し引き(守る前の数)
//   extra … カード投げで捨てる枚数(ダメージに足す)/ target … 狙う子(ボンバのように「空中の子には2倍」の技は、狙う子で数が変わる)
//   2026-10-27 総点検 E: カード投げは捨てる枚数を、ボンバ・牙きり・地雷針・大旋風は狙う子の2倍を数えていなかった(応酬・封印をすり抜けた/出せる手を止めていた)
const cardFieldBanned = (db, st, p, mi, card, idxs, extra = 0, target = null) => {
  if (!st.field || !card) return false;
  const kinds = cardFieldEff(st, 'fieldBanKind');
  if (kinds && mi >= 0 && kinds.kinds.includes(card.kind)) return true;
  if (kinds && mi >= 0 && cardRules13(st) && idxs.some((i) => { const c = cardOf(db, st.players[p].hand[i]); return c && c.user !== 'breeder' && cardHasEff(c, 'attach') && kinds.kinds.includes(c.kind); })) return true; // 技に付けるモンスターの特殊技も「使用」
  const ban = cardFieldEff(st, 'fieldBanDmg');
  if (!ban || !ban.kinds.includes(card.kind)) return false;
  const me = st.players[p];
  const cards = idxs.map((i) => cardOf(db, me.hand[i])).filter(Boolean);
  const mods = cardAttachMods(cards);
  const mon = mi >= 0 ? me.mons[mi] : null;
  let mult = mods.mult;
  const own = card.user !== 'breeder' || !cardRules13(st); // ブリーダーのカード(加勢)は、モンスターの技ではないので倍にならない(660)
  if (own) mult *= cardTurnMultOf(mon, st.turn, card.kind);
  if (own && mon && mon.charge && mon.charge.kinds.includes(card.kind)) mult *= mon.charge.n;
  const mv = cardEff(card, 'multVs');
  if (mv && target && cardMonType(target, st.turn) === mv.type) mult *= mv.n;
  const dmg = Math.max(0, (cardBaseDamage(db, st, p, mi, card, cards) + mods.add + extra) * mult + cardFieldDmgAdd(st, card));
  return (ban.max !== undefined && dmg <= ban.max) || (ban.min !== undefined && dmg >= ban.min);
};
// 場の全体カードを置く・外す。外すときは出した人の捨て札へ、持ちょうを元に戻す(悪天候・空間のひずみ)
const cardFieldClear = (st) => {
  if (!st.field) return;
  const f = st.field;
  st.players[f.p].discard.push(f.no);
  st.field = null;
  st.players.forEach((pl) => pl.mons.forEach((m) => { m.fieldType = null; }));
};
const cardFieldPlace = (db, st, p, no) => {
  const c = cardOf(db, no);
  const old = st.field ? cardOf(db, st.field.no) : null;
  if (old) cardLog(st, `全体カード「${old.name}」は場から無くなった`);
  cardFieldClear(st);
  st.field = { no, p, effects: (c.effects || []).map((e) => ({ ...e })) };
  cardLog(st, `全体カード「${c.name}」が場に出た`, { kind: 'field' });
  cardEvent(st, { t: 'field', p, no });
  const ty = cardFieldEff(st, 'fieldType');
  if (ty) st.players.forEach((pl) => pl.mons.forEach((m) => { m.fieldType = ty.type; }));
  const dr = cardFieldEff(st, 'fieldDrawOnPlay');
  if (dr) { const k = cardDrawN(st, p, dr.n); if (k) cardLog(st, `${st.players[p].name}は${k}枚引いた`); }
};
// おいのりの窓を開くか(マルチでも両方の端末で同じになるよう、隠れた手札の中身は見ない: 手札がある・その番にまだ出していない・ガッツが足りる)
const cardPrayWindowOpen = (st, q) => {
  const me = st.players[q];
  return me.hand.length > 0 && me.prayTurn !== st.turn && me.guts.length >= cardFieldCostOf(st, 0);
};
// おいのりの手: 出す(手札のおいのりの、いちばん前の1枚)か、出さない
const cardPrayOptions = (db, st) => {
  const pr = st.pendingPray;
  if (!pr) return [];
  const me = st.players[pr.p];
  const out = [];
  const i = me.hand.findIndex((no) => { const c = cardOf(db, no); return c && c.ready && cardHasEff(c, 'pray'); });
  if (i >= 0 && me.guts.length >= cardGuardCost(st, cardOf(db, me.hand[i]))) out.push({ type: 'pray', hand: [i] });
  out.push({ type: 'pray' });
  return out;
};
// その札を、その技に付けられるか(main … 付ける先の技。mon … 技を出す子。ブリーダーのカードに付ける札は mon が無くてよい)
const cardAttachOk = (db, st, p, mon, main, c) => {
  const w = (cardEff(c, 'attach') || {}).when || {};
  const me = st.players[p];
  if (w.breederMaxGuts !== undefined) return main.user === 'breeder' && !cardHasEff(main, 'attach') && (main.guts || 0) <= w.breederMaxGuts;
  if (!mon || main.user === 'breeder') return false;
  if (!(w.kinds || ['pow', 'int']).includes(main.kind)) return false;
  if (w.area && !cardHasEff(main, 'area') && !cardHasEff(main, 'split')) return false; // 急襲: 割り振る技は、2体以上に割り振る手だけ(cardAttackOptions)
  if (w.lifeMax !== undefined && mon.life > w.lifeMax) return false;
  if (w.deckEmpty && me.deck.length) return false;
  if (w.pure && !cardIsPureMon(mon)) return false;
  if (w.subSpe && !(cardIsHybridMon(mon) && main.user === mon.sub)) return false; // 太古の記憶: サブの種族の特殊技にだけ
  return c.user === 'breeder' ? (!me.breederUsed || cardBreederFree(st, p)) : cardUsableBy(c, mon);
};
// 付ける札の組み合わせ(0〜2枚。ブリーダーのカードは1枚まで)
const cardAttachSets = (db, st, p, mon, main, exclude) => {
  const me = st.players[p];
  const idx = me.hand.map((no, j) => ({ j, c: cardOf(db, no) })).filter(({ j, c }) => !exclude.includes(j) && c && c.ready && cardHasEff(c, 'attach') && cardAttachOk(db, st, p, mon, main, c));
  const out = [[]];
  idx.forEach((a) => out.push([a.j]));
  idx.forEach((a, k) => idx.slice(k + 1).forEach((b) => { if (a.c.name !== b.c.name && !(a.c.user === 'breeder' && b.c.user === 'breeder')) out.push([a.j, b.j]); }));
  return out;
};
// 影縛りで名指しできる名前(回避・防御の札の名前)
const cardBindNames = (db) => [...new Set(Object.values(db.cards).filter((c) => c.ready && cardIsGuardKind(c.kind)).map((c) => c.name))].sort();

// 攻撃の1回に数えない特殊技(孤軍奮闘: 「このターン、もう一回攻撃できる」。使うこと自体を1回に数えると、回数が増えなかった・2026-12-22)
const cardIsFreeAct = (st, c) => cardRules13(st) && cardHasEff(c, 'extraAttack') && cardHasEff(c, 'useWhenAllies');
// その子が、いまもう一度攻撃できるか(1ターン1枚。chain の続きだけはもう一度)
const cardMonCanAttack = (db, st, p, mi, card) => {
  const mon = st.players[p].mons[mi];
  if (!mon || mon.ko) return false;
  if (mon.stunTurn === st.turn) return false;
  if (mon.attacks === 0 || cardIsFreeAct(st, card)) return true;
  if (mon.unlimited === st.turn) return true; // 死亡遊戯・タイムディレイ
  if (mon.bonus && mon.bonus.turn === st.turn && mon.attacks < 1 + mon.bonus.n) return true; // 孤軍奮闘・オイリーオイル・ほうり上げる
  const prev = cardOf(db, mon.lastCard);
  const chainNow = cardEff(card, 'chain');
  const chainPrev = cardEff(prev, 'chain');
  if (chainNow && chainPrev && chainNow.names.includes(prev.name) && chainPrev.names.includes(card.name)) return true;
  return false;
};

// 狙える相手か(cannotHit・onlyHit)
const cardCanTarget = (card, target, turn) => {
  if (!target || target.ko) return false;
  const ty = cardMonType(target, turn);
  const ch = cardEff(card, 'cannotHit'); if (ch && ch.type === ty) return false;
  const oh = cardEff(card, 'onlyHit'); if (oh && oh.type !== ty) return false;
  return true;
};

// 全員に当たる技の相手(自分以外の地上の全員、なら味方も入る)
const cardAreaTargets = (st, p, mi, card) => {
  const ar = cardEff(card, 'area');
  const out = [];
  const pushIf = (q, j) => {
    const t = st.players[q].mons[j];
    if (t.ko) return;
    if (ar.only && cardMonType(t, st.turn) !== ar.only) return;
    out.push({ p: q, m: j });
  };
  st.players[cardOther(p)].mons.forEach((_, j) => pushIf(cardOther(p), j));
  if (ar.who === 'others') st.players[p].mons.forEach((_, j) => { if (j !== mi) pushIf(p, j); });
  return out;
};

// このターン、ブリーダーのカードを何枚でも出せるか(うたうニャ)
const cardBreederFree = (st, p) => !!(st.breederFree && st.breederFree.p === p && st.breederFree.turn === st.turn);
// 挑発・魅了などの縛り(相手の次の番に効く)。いま攻撃する p に効いているもの(縛った子が倒れていたら効かない)
const cardTauntsOn = (st, p) => (st.taunts || []).filter((t) => t.turn === st.turn && t.by === cardOther(p) && !st.players[t.by].mons[t.m].ko);
// 狙う相手の組(1体を狙う技は [その子]、全員に当たる技は当たる子の全部)が、縛りに合うか
const cardTauntOk = (st, p, targets, area) => cardTauntsOn(st, p).every((t) => {
  const hits = targets.filter((x) => x.p === t.by);
  if (t.mode === 'not') return !hits.some((x) => x.m === t.m);
  // 全員に当たる技も、縛った子に当たらないもの(空中だけ・地上だけで外れる)は出せない(2026-10-27 総点検D。文「このモンスターにダメージを与える技しか」)
  if (area) return hits.some((x) => x.m === t.m) && (!t.noArea || !hits.some((x) => x.m !== t.m));
  return hits.every((x) => x.m === t.m);
});
// 合体: 生きている味方2体(a のメイン・b のサブ)で出せる混血の組。混血の子は、もとの種族が無いので材料にならない
const cardFuseOptions = (db, st, p) => {
  const mons = st.players[p].mons;
  const out = [];
  mons.forEach((a, ai) => mons.forEach((b, bi) => {
    if (ai === bi || a.ko || b.ko || a.main || b.main) return;
    Object.values(db.monsters).filter((m) => m.main === a.species && m.sub === b.species && m.ready !== false).sort((x, y) => (x.no < y.no ? -1 : 1)).slice(0, 1).forEach((m) => out.push({ a: ai, b: bi, no: m.no }));
  }));
  return out;
};
// 羽化: 取りかえる先の候補。札の使い手の種族が SUB の派生モンスター(使えるものだけ・番号の順)。
//   2026-10-31 テスターさんの報告で直した(前は to のムラサキチュウに決め打ちで、しかもワームが MAIN の子だった)。
//   候補が無い札は、前と同じ to へ取りかえる
const cardEmergeOptions = (db, card) => {
  const sub = card && card.user;
  const out = sub ? Object.values(db.monsters).filter((m) => m.sub === sub && m.ready !== false).sort((x, y) => (x.no < y.no ? -1 : 1)).map((m) => m.no) : [];
  if (out.length) return out;
  const e = cardEff(card, 'emerge');
  return e && e.to ? [e.to] : [];
};
// 子を別のモンスターに取りかえる(羽化・合体)。ライフは最大・印は消す
const cardSwapMon = (db, mon, no) => {
  const m = cardMonsterOf(db, no);
  Object.assign(mon, { no: m.no, species: m.species, name: m.name, main: m.main || null, sub: m.sub || null, type: m.type, life: m.life, max: m.life, ko: false,
    cocoon: false, charge: null, mult: null, multNow: null, airUntil: -1, waterUntil: -1, safeUntil: -1, noGuardUntil: -1 });
};
// 特殊技の狙い(null は狙わない技)。使えない場面なら空
const cardSpeTargets = (db, st, p, mi, card) => {
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  const ua = cardEff(card, 'useWhenAllies'); if (ua && me.mons.filter((m) => !m.ko).length !== ua.n) return [];
  if (cardHasEff(card, 'heal')) return me.mons.map((m, j) => (!m.ko && m.life < m.max ? { p, m: j } : null)).filter(Boolean);
  if (cardHasEff(card, 'extraAttackTarget')) return me.mons.map((m, j) => (!m.ko && m.attacks > 0 && m.stunTurn !== st.turn ? { p, m: j } : null)).filter(Boolean);
  if (cardHasEff(card, 'unstunTarget')) return me.mons.map((m, j) => (!m.ko && m.stunTurn === st.turn ? { p, m: j } : null)).filter(Boolean);
  if (cardHasEff(card, 'stunTarget') || cardHasEff(card, 'liftTarget')) return opp.mons.map((m, j) => (!m.ko ? { p: cardOther(p), m: j } : null)).filter(Boolean);
  if (cardHasEff(card, 'selfHurt')) return me.mons.map((m, j) => (!m.ko ? { p, m: j } : null)).filter(Boolean);
  const rv = cardEff(card, 'revive'); if (rv) return me.mons.map((m, j) => (m.ko && m.species === rv.species ? { p, m: j } : null)).filter(Boolean);
  if (cardHasEff(card, 'possess')) return me.mons.map((m, j) => (m.ko && j !== mi ? { p, m: j } : null)).filter(Boolean); // のりうつる: KOされた味方(この子のほか)
  const self0 = mi >= 0 ? me.mons[mi] : null;
  if (cardHasEff(card, 'emerge') && !(self0 && self0.cocoon)) return [];
  if (cardHasEff(card, 'cocoon') && self0 && self0.cocoon) return [];
  if (cardHasEff(card, 'fuse') && !cardFuseOptions(db, st, p).length) return [];
  // 選ぶ札が1枚も無いときは出さない(手札から選ぶ札は、このカードのほかに手札が要る)
  const ch = cardEff(card, 'choose');
  if (ch) { const n = cardChoiceCands(db, st, p, mi, ch).length - (ch.src === 'hand' ? 1 : 0); if (n <= 0) return []; }
  if (cardHasEff(card, 'peekPick') && !opp.hand.length) return [];
  return [null];
};

// ---- いまできる操作 ----
// 攻撃の候補を全部並べる(コンピューターと画面の「使えるカード」の両方に使う)
const cardAttackOptions = (db, st) => {
  if (st.phase !== 'main' || st.pending || st.pendingChoice || st.pendingReveal || st.pendingPray || st.winner !== null) return [];
  const p = st.active;
  if (st.lock && st.lock.p === p && st.lock.turn === st.turn) return []; // 突進のあと: そのターンはもう出せない
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  const guts = me.guts.length;
  const out = [];
  me.hand.forEach((no, hi) => {
    const card = cardOf(db, no);
    if (!card || !card.ready || !(cardIsAttackKind(card.kind) || card.kind === 'fld')) return;
    if (cardHasEff(card, 'attach')) return; // 付ける札は単独では出さない(下で技に付ける)
    if (card.user === 'breeder') {
      if (me.breederUsed && !cardBreederFree(st, p)) return;
      if (cardHasEff(card, 'rush') && me.playedTurn === st.turn) return; // 突進は、そのターンの最初のカード
      // ジョイのサポートなど、ブリーダーのカードに付ける札も一緒に(付けると払うガッツが変わる)
      cardAttachSets(db, st, p, null, card, [hi]).forEach((att) => {
        const hand = [hi, ...att];
        if (cardActionCost(db, st, p, me.hand, hand) > guts) return;
        if (card.kind === 'fld') { if (!att.length) out.push({ type: 'breeder', hand, target: null }); return; } // 全体カード: 場に置く(狙いは無い)
        if (cardFieldBanned(db, st, p, -1, card, hand)) return; // 必殺技の応酬・封印
        if (card.kind === 'spe') {
          if (cardHasEff(card, 'fuse')) { cardFuseOptions(db, st, p).forEach((fuse) => out.push({ type: 'breeder', hand, target: null, fuse })); return; }
          cardSpeTargets(db, st, p, -1, card).forEach((target) => out.push({ type: 'breeder', hand, target }));
        } else {
          me.mons.forEach((m, mi) => { if (m.ko) return; opp.mons.forEach((t, j) => { if (cardCanTarget(card, t, st.turn)) out.push({ type: 'breeder', hand, mon: mi, target: { p: cardOther(p), m: j } }); }); });
        }
      });
      return;
    }
    me.mons.forEach((mon, mi) => {
      // ものまね: その子が使えないちから技でも、ものまねを付ければ出せる / 太古の記憶: 混血の子が、サブの種族の特殊技を出せる
      const enabler = card.kind === 'pow' ? 'mimic' : card.kind === 'spe' && cardIsHybridMon(mon) && card.user === mon.sub ? 'ancient' : null;
      const mimicIdx = enabler ? me.hand.map((n2, j) => ({ j, c: cardOf(db, n2) })).filter(({ j, c }) => j !== hi && c && c.ready && cardHasEff(c, enabler) && cardUsableBy(c, mon)).map((x) => x.j) : [];
      const byMimic = !cardUsableBy(card, mon) && card.user !== 'breeder' && mimicIdx.length > 0 && !mon.ko;
      if ((!cardUsableBy(card, mon) && !byMimic) || !cardMonCanAttack(db, st, p, mi, card)) return;
      if (mon.cocoon && !cardHasEff(card, 'emerge')) return; // まゆ化: 羽化のほかは出せない
      const uw = cardEff(card, 'useWhen'); if (uw && uw.lifeMax !== undefined && mon.life > uw.lifeMax) return; // 最終奥義など: ライフが少ないときだけ
      const combo = cardEff(card, 'combo');
      // 同時に使う札の組(右爪・左爪・ツノ)。いちばん小さい手札の番号の札を主にして、ほかを足す
      const sets = [[hi]];
      if (combo) {
        const others = me.hand.map((n2, j) => ({ j, c: cardOf(db, n2) })).filter(({ j, c }) => j !== hi && c && combo.names.includes(c.name) && c.name !== card.name && cardUsableBy(c, mon));
        const byName = {};
        others.forEach((o) => { if (!(o.c.name in byName)) byName[o.c.name] = o.j; });
        const names = Object.keys(byName);
        if (names.length >= 1) { names.forEach((n) => sets.push([hi, byName[n]])); }
        if (names.length >= 2) sets.push([hi, byName[names[0]], byName[names[1]]]);
        // 同じ組を別の主の札で二重に数えない(主は組の中でいちばん小さい手札の番号)
        for (let k = sets.length - 1; k >= 0; k--) if (Math.min(...sets[k]) !== hi) sets.splice(k, 1);
      }
      // キック・しっぽキック: 同じ名前の札を2枚同時に(主は手札の番号の小さいほう)
      if (cardHasEff(card, 'pair')) { const j = me.hand.findIndex((n2, k) => k > hi && (cardRules13(st) ? n2 === me.hand[hi] : cardOf(db, n2) && cardOf(db, n2).name === card.name)); if (j >= 0) sets.push([hi, j]); }
      // コンビネーション: 決まった札を全部一緒に出すときだけ
      const req = cardEff(card, 'requires');
      if (req) {
        const pick = req.names.map((nm) => me.hand.findIndex((n2, k) => k !== hi && cardOf(db, n2) && cardOf(db, n2).name === nm && cardUsableBy(cardOf(db, n2), mon)));
        sets.splice(0, sets.length);
        if (pick.every((k) => k >= 0)) sets.push([hi, ...pick]);
      }
      // 付ける札(底力・クリティカルなど。0〜2枚)
      const withAttach = [];
      sets.forEach((s) => { cardAttachSets(db, st, p, mon, card, s).forEach((att) => { if (mon.cocoon && att.length) return; if (!byMimic || att.some((a) => mimicIdx.includes(a))) withAttach.push([...s, ...att]); }); });
      // カード投げ: 捨てる手札の組ごとに1つの手(toss。残りの手札の組を全部。0枚も入る)
      const tossSets = (idxs) => {
        if (!cardHasEff(card, 'tossBonus')) return [undefined];
        const rest = me.hand.map((_, j) => j).filter((j) => !idxs.includes(j)).slice(0, 6);
        const out2 = [];
        for (let bits = 0; bits < (1 << rest.length); bits++) out2.push(rest.filter((_, k) => bits & (1 << k)));
        return out2;
      };
      withAttach.forEach((idxs) => {
        const cost = cardActionCost(db, st, p, me.hand, idxs, mi);
        if (cost > guts) return;
        if (cardHasEff(card, 'tossBonus')) {
          tossSets(idxs).forEach((toss) => { if (cardFieldBanned(db, st, p, mi, card, idxs, toss.length)) return; opp.mons.forEach((t, j) => { if (cardCanTarget(card, t, st.turn) && cardTauntOk(st, p, [{ p: cardOther(p), m: j }], false)) out.push({ type: 'attack', mon: mi, hand: idxs, target: { p: cardOther(p), m: j }, toss }); }); });
          return;
        }
        // 全体カード: がんじがらめ・必殺技の応酬・必殺技の封印(狙う子で数が変わる技は、下で1体ずつ見る)
        const byTarget = cardHasEff(card, 'multVs') && !cardHasEff(card, 'area') && !cardHasEff(card, 'split');
        if (!byTarget && cardFieldBanned(db, st, p, mi, card, idxs)) return;
        if (card.kind === 'spe') {
          // 挑発・レロレロ: 「このモンスターにダメージを与える技しか使用できない」ので、ダメージの無い特殊技は出せない(ブリーダーのカードは出せる。たちはだかるの文は「ほかの味方にダメージを与える技」なので止めない・2026-12-22)
          if (card.user !== 'breeder' && cardRules13(st) && cardTauntsOn(st, p).some((t) => t.mode === 'only' && !t.noArea)) return;
          // 変形・トランスフォーム: 空中か地上かを選ぶ(手に form を持たせる)
          const forms = cardHasEff(card, 'form') ? ['air', 'ground'] : [undefined];
          // 羽化: 取りかえる先ごとに1つずつ(選ぶのは使う人)
          const emerges = cardHasEff(card, 'emerge') ? cardEmergeOptions(db, card) : [null];
          cardSpeTargets(db, st, p, mi, card).forEach((target) => forms.forEach((form) => emerges.forEach((emerge) => {
            const o = form ? { type: 'attack', mon: mi, hand: idxs, target, form } : { type: 'attack', mon: mi, hand: idxs, target };
            if (emerge) o.emerge = emerge;
            out.push(o);
          })));
          return;
        }
        if (cardHasEff(card, 'area')) {
          const at = cardAreaTargets(st, p, mi, card);
          if (at.some((t) => t.p !== p) && cardTauntOk(st, p, at, true)) out.push({ type: 'attack', mon: mi, hand: idxs, target: null });
          return;
        }
        if (cardHasEff(card, 'split')) {
          // ショットガン: 割り振りごとに1つの手(target は無し・split に相手の3体ぶんの点)
          const alive = opp.mons.map((t) => cardCanTarget(card, t, st.turn));
          // 急襲(複数のモンスターにダメージを与える技に付ける札)は、2体以上に割り振ったときだけ(2026-12-26 社長)
          const many = idxs.some((i) => { const w = (cardEff(cardOf(db, me.hand[i]), 'attach') || {}).when; return !!(w && w.area); });
          cardSplits(card.damage || 0, alive).forEach((sp) => { const ts = sp.map((x, j) => (x > 0 ? { p: cardOther(p), m: j } : null)).filter(Boolean); if (many && ts.length < 2) return; if (cardTauntOk(st, p, ts, false)) out.push({ type: 'attack', mon: mi, hand: idxs, target: null, split: sp }); });
          return;
        }
        opp.mons.forEach((t, j) => { if (cardCanTarget(card, t, st.turn) && cardTauntOk(st, p, [{ p: cardOther(p), m: j }], false) && !(byTarget && cardFieldBanned(db, st, p, mi, card, idxs, 0, t))) out.push({ type: 'attack', mon: mi, hand: idxs, target: { p: cardOther(p), m: j } }); });
      });
    });
  });
  return out;
};

// 守りの候補(攻撃を受けている途中だけ)。狙われた子が使えるカード・誰でも使える守り・味方をかばう札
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
  if (fl.attachNoGuard) return []; // 瞬殺: 回避も防御も出せない
  if (pd.redirected) return []; // 隠れるで目標を移したら、移した先の子はもう守れない
  const isArea = cardHasEff(atkCard, 'area');
  // 純血のプライド(全体カード): 純血の子の攻撃に、派生の子は回避を出せない
  const atkMon0 = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const pride = !!cardFieldEff(st, 'fieldPurePride') && atkMon0 && cardIsPureMon(atkMon0) && !cardIsPureMon(target);
  const evadeBlocked = cardHasEff(atkCard, 'noEvade') || pd.noEvade || fl.attachNoEvade;
  const guts = me.guts.length;
  const out = [];
  // 挟み撃ち: このターンもう守りを出した子は、守れない
  const guardedNow = (m) => (fl.attachNoGuardIfGuarded && m.guardTurn === st.turn) || m.noGuardUntil >= st.turn || !!m.cocoon; // 挟み撃ち・怒り・まゆ化
  me.hand.forEach((no, hi) => {
    const c = cardOf(db, no);
    if (!c || !c.ready || !cardIsGuardKind(c.kind)) return;
    if (forbid.includes(c.kind)) return;
    if (cardGuardCost(st, c) > guts) return;
    if (pride && c.kind === 'dge') return; // 純血のプライド: 回避の札は出せない(狙われた派生の子)
    // 集中: そのとき払うガッツが0の守りは出せない(全体カードのホリィの声援で0になった札も止める・師匠のまなざしで1になった札は出せる。2026-10-27 案A)
    if (fl.attachNoZeroGuard && cardGuardCost(st, c) === 0) return;
    if (fl.bind && c.name === fl.bind) return; // 影縛りで名指しされた札
    // ---- 区切り5 ----
    // 狙われていなくても出せる守り(吹き上げる・ひきずりこむ): 味方のだれかが狙われているとき、カードの持ち主が出す
    if (cardHasEff(c, 'liftAllies') || cardHasEff(c, 'waterAll')) {
      if (tgt.p === q) me.mons.forEach((m, mi) => { if (cardUsableBy(c, m) && !guardedNow(m)) out.push({ type: 'guard', hand: hi, mon: mi }); });
      return;
    }
    // 盾になる: かばう(cover)と同じく、狙われた味方の代わりの子が出す。全員に当たる技なら、そのあとの味方のぶんも全部
    if (cardHasEff(c, 'shield')) {
      if (pd.shield !== null && pd.shield !== undefined) return;
      me.mons.forEach((m, mi) => { if (mi !== tgt.m && tgt.p === q && cardUsableBy(c, m) && !guardedNow(m)) out.push({ type: 'guard', hand: hi, mon: mi }); });
      return;
    }
    if (cardHasEff(c, 'redirect')) {
      if (tgt.p !== q || isArea || !['pow', 'int'].includes(atkCard.kind) || !cardUsableBy(c, target) || guardedNow(target)) return;
      me.mons.forEach((m, j) => { if (j !== tgt.m && !m.ko) out.push({ type: 'guard', hand: hi, mon: tgt.m, to: j }); });
      return;
    }
    if (cardHasEff(c, 'evadeAll')) {
      if (tgt.p === q && (isArea || (pd.shares && pd.targets.length > 1 && cardRules13(st))) && !pd.evadeAll && !evadeBlocked && !(fl.attachNoEvadeHybrid && !cardIsPureMon(target)) && cardUsableBy(c, target) && !guardedNow(target)) out.push({ type: 'guard', hand: hi, mon: tgt.m });
      return;
    }
    const en = cardEff(c, 'endure') || cardEff(c, 'takeMult');
    const moved = cardRules13(st) && ((pd.cover !== null && pd.cover !== undefined) || (pd.shield !== null && pd.shield !== undefined)); // もう味方が代わりに受ける
    if (en) { if (cardHasEff(c, 'endure') && moved) return; if (tgt.p === q && en.kinds.includes(atkCard.kind) && cardUsableBy(c, target) && !guardedNow(target)) out.push({ type: 'guard', hand: hi, mon: tgt.m }); return; }
    if (cardHasEff(c, 'noGutsLoss')) { if (tgt.p === q && cardHasEff(atkCard, 'gutsLossOnHit') && !pd.noGutsLoss && cardUsableBy(c, target) && !guardedNow(target)) out.push({ type: 'guard', hand: hi, mon: tgt.m }); return; }
    if (cardHasEff(c, 'cover')) {
      // 味方への1回分を自分が受ける: 狙われたのが味方で、カードの持ち主(生きている別の子)が使う
      if (pd.cover !== null && pd.cover !== undefined) return;
      me.mons.forEach((m, mi) => { if (mi !== tgt.m && tgt.p === q && cardUsableBy(c, m) && !guardedNow(m)) out.push({ type: 'guard', hand: hi, mon: mi }); });
      return;
    }
    if (tgt.p !== q || !cardUsableBy(c, target) || guardedNow(target)) return;
    const ev = cardEff(c, 'evade');
    if (ev) {
      if (pd.evaded) return;
      if (cardHasEff(atkCard, 'noEvade') || pd.noEvade || fl.attachNoEvade) return;
      if (fl.attachNoEvadeHybrid && !cardIsPureMon(target)) return; // 純血のスピード
      if (!ev.kinds.includes(atkCard.kind)) return;
      if (ev.minGuts && pd.cost < ev.minGuts) return;
      out.push({ type: 'guard', hand: hi, mon: tgt.m });
      return;
    }
    const re = cardEff(c, 'reduce') || cardEff(c, 'reduceHalf') || cardEff(c, 'reduceAll');
    // 防御でマイナスされない技(技そのもの・渾身を付けたちから技)には、−N・半分・0 の防御の札は出せない(効かないので。社長の答え 2026-10-27・案A。回避されない技の回避の札と同じ扱い)
    if (re) { if (re.kinds.includes(atkCard.kind) && !cardHasEff(atkCard, 'noBlockReduce') && !fl.attachNoBlockReduce) out.push({ type: 'guard', hand: hi, mon: tgt.m }); return; }
    const rf = cardEff(c, 'reflect');
    if (rf) { if (rf.kinds.includes(atkCard.kind) && !pd.reflect) out.push({ type: 'guard', hand: hi, mon: tgt.m }); return; }
  });
  return out;
};

const cardLegalActions = (db, st) => {
  if (st.winner !== null) return [];
  if (st.phase === 'setup') return [{ type: 'setupGuts', hand: [] }];
  if (st.pendingPray) return cardPrayOptions(db, st);
  if (st.pendingReveal) return [{ type: 'reveal' }];
  if (st.pendingChoice) return st.pendingChoice.cands.map((i) => ({ type: 'choose', pick: i }));
  if (st.pending) return [...cardGuardOptions(db, st), { type: 'pass' }];
  if (st.phase === 'main') return [...cardAttackOptions(db, st), { type: 'endAttacks' }];
  if (st.phase === 'guts') return [{ type: 'guts', hand: [] }];
  return [];
};
// いま決める番の人(守りの途中なら守る側)
// 攻撃に戻れるか。ガッツの段で、守り・選ぶ・捨てるの途中でなく、灼熱の地が効いた番でないときだけ(助手は使わない)
const cardCanBackToAttack = (st) => !!st && st.winner === null && st.phase === 'guts' && !st.pending && !st.pendingDiscard && !st.pendingChoice && !st.pendingPray && !st.pendingReveal && st.noBackTurn !== st.turn;
const cardDecider = (st) => (st.pendingPray ? st.pendingPray.p : st.pendingReveal ? st.pendingReveal.p : st.pendingChoice ? st.pendingChoice.p : st.pending ? st.pending.defender : st.active);

// ---- 攻撃を出す ----
// 技を使った人の書き方(2026-10-24 窓口・カゲあつくん: 記録・まんなかの「いま使った技」・守りの番の文を1つの形にそろえる)。
//   モンスターの技 … 「モッチーの「ローリン」」 / ブリーダーのカード … 「検査ブリーダーの「加勢」(モッチーで)」(子を選ばないカードは「(…で)」なし)
const cardUseWho = (db, st, p, mi, cardNo) => {
  const c = cardOf(db, cardNo);
  const pl = st.players[p];
  const mon = mi >= 0 ? pl.mons[mi] : null;
  if (c && c.user === 'breeder') return { who: pl.name, by: mon ? mon.name : '' };
  return { who: mon ? mon.name : pl.name, by: '' };
};
const cardUseText = (db, st, p, mi, cards) => {
  const l = cardUseWho(db, st, p, mi, cards[0]);
  return `${l.who}の「${cards.map((n) => (cardOf(db, n) || {}).name || '').join('＋')}」${l.by ? `(${l.by}で)` : ''}`;
};
// 技のダメージの元(書いてある数・組・2枚同時・捨て札やライフで増える分)。付けた札・倍は別(攻撃を出すときとコンピューターの見積もりで同じ)
// discard … 技を出す前の捨て札(払ったガッツは入れない。マルチで相手の端末では、払ったガッツは仮の札のため)
const cardBaseDamage = (db, st, p, mi, main, cards, discard = st.players[p].discard) => {
  let dmg = main.damage || 0;
  const combo = cardEff(main, 'combo');
  if (combo) {
    const kinds = new Set(cards.filter((c) => combo.names.includes(c.name)).map((c) => c.name)).size;
    if (combo.table[kinds]) dmg = combo.table[kinds];
  }
  const pair = cardEff(main, 'pair'); if (pair && cards.filter((c) => c.name === main.name).length >= 2) dmg = pair.dmg;
  const me = st.players[p];
  const bd = cardEff(main, 'bonusDiscard'); if (bd) dmg += discard.map((no) => cardOf(db, no)).filter((c) => c && c.user === bd.user && cardIsAttackKind(c.kind)).length;
  const mon = mi >= 0 ? me.mons[mi] : null;
  if (cardHasEff(main, 'bonusLost') && mon) dmg += mon.max - mon.life;
  return dmg;
};
// ショットガン: ダメージの点を、生きている相手に割り振る全部の分け方(1体に全部も入る)
const cardSplits = (total, alive) => {
  const out = [];
  const rec = (i, left, cur) => {
    if (i === 3) { if (left === 0) out.push(cur.slice()); return; }
    if (!alive[i]) { cur.push(0); rec(i + 1, left, cur); cur.pop(); return; }
    for (let k = left; k >= 0; k--) { cur.push(k); rec(i + 1, left - k, cur); cur.pop(); }
  };
  rec(0, total, []);
  return out.filter((sp) => sp.some((x) => x > 0));
};
const cardStartAttack = (db, st, act) => {
  const p = st.active;
  const me = st.players[p];
  const isBreeder = act.type === 'breeder';
  const mainNo = me.hand[act.hand[0]];
  const main = cardOf(db, mainNo);
  const cost = cardActionCost(db, st, p, me.hand, act.hand, isBreeder ? null : act.mon);
  // カード投げ: 捨てる手札(技の札と重ならない番号だけ)。技の札を取ったあとの番号に直して取る
  const tossIdx = cardHasEff(main, 'tossBonus') && Array.isArray(act.toss) ? [...new Set(act.toss)].filter((i) => Number.isInteger(i) && i >= 0 && i < me.hand.length && !act.hand.includes(i)) : [];
  const used = cardTakeFromHand(st, p, act.hand);
  const tossed = cardTakeFromHand(st, p, tossIdx.map((i) => i - act.hand.filter((h) => h < i).length));
  const discardBefore = me.discard.slice(); // 魔神ファイナルが数える(払うガッツより前)
  cardPayGuts(st, p, cost);
  me.playedTurn = st.turn; // 突進(そのターンの最初のカード)が見る
  const mi = isBreeder ? (act.mon !== undefined ? act.mon : -1) : act.mon;
  const mon = mi >= 0 ? me.mons[mi] : null;
  if (isBreeder || used.some((n) => { const c = cardOf(db, n); return c && c.user === 'breeder'; })) me.breederUsed = true; // 影縛りなどブリーダーの札を付けたときも1枚に数える
  if (!isBreeder && !cardIsFreeAct(st, main)) { mon.attacks += 1; mon.lastCard = mainNo; }
  if (mon && mon.costDown && Array.isArray(mon.costDown.kinds) && mon.costDown.kinds.includes(main.kind)) mon.costDown = null; // 天河天翔の割引は、その種類の技を1回使ったら終わり
  cardLog(st, cardUseText(db, st, p, mi, used), { kind: 'use', p, cards: used });
  cardEvent(st, { t: 'use', p, mon: mi, cards: used, target: act.target || null });
  if (tossed.length) { me.discard.push(...tossed); cardLog(st, `${me.name}は手札を${tossed.length}枚捨てた`); }
  // 全体カード: 場に置く。相手は出た瞬間に「おいのり」で無くせる(窓は、隠れた手札を見ずに開く。マルチの2台で同じにするため)
  if (main.kind === 'fld') {
    const q = cardOther(p);
    if (cardPrayWindowOpen(st, q)) { st.pendingPray = { p: q, by: p, no: mainNo }; return; }
    cardFieldPlace(db, st, p, mainNo);
    return;
  }
  // 特殊技: 守れない。その場で効く
  if (main.kind === 'spe') {
    cardApplySpecial(db, st, p, mi, main, act.target, act);
    me.discard.push(...used);
    return;
  }
  // ダメージの元: 書いてある数・同時に使う組・付けた札・次のターンn倍
  let dmg = cardBaseDamage(db, st, p, mi, main, used.map((n) => cardOf(db, n)).filter(Boolean), discardBefore);
  const mods = cardAttachMods(used.map((n) => cardOf(db, n)).filter(Boolean));
  dmg += mods.add + tossed.length; // カード投げ: 捨てた枚数を足す
  let mult = mods.mult;
  const own = !isBreeder || !cardRules13(st); // ブリーダーのカード(加勢)は、モンスターの技の倍を使わない
  if (own) { const tm = cardTurnMultOf(mon, st.turn, main.kind); mult *= tm; if (tm > 1 && !cardRules13(st)) mon.mult = null; }
  if (own && mon && mon.charge && mon.charge.kinds.includes(main.kind)) { mult *= mon.charge.n; mon.charge = null; } // 静の構え
  // ショットガン: 割り振った点のある子だけが目標。付けた札の +n は、いちばん前の子のぶんに足す
  const split = cardHasEff(main, 'split') && Array.isArray(act.split) ? act.split.slice() : null;
  if (split && mods.add) { const k = split.findIndex((x) => x > 0); split[k] += mods.add; }
  const targets = split ? split.map((x, j) => (x > 0 ? { p: cardOther(p), m: j } : null)).filter(Boolean) : cardHasEff(main, 'area') ? cardAreaTargets(st, p, mi, main) : [act.target];
  st.pending = { attacker: p, defender: cardOther(p), mon: mi, main: mainNo, used, cost, base: dmg, mult, targets, ti: 0, shares: split,
    evaded: false, reduce: 0, reduceHalf: false, reduceAll: false, reflect: null, cover: null, hitAny: false, evadedAny: false, results: [],
    flags: { ...mods.flags, bind: act.bind || null } };
  cardAdvancePending(db, st);
};

// 守る番を、次に守れる相手へ進める(自分の味方に当たる分=地震など は守りを聞かない)
const cardAdvancePending = (db, st) => {
  const pd = st.pending;
  while (pd && pd.ti < pd.targets.length) {
    const t = pd.targets[pd.ti];
    pd.defender = t.p;
    // 味方(攻撃した側)に当たる分は守らずにそのまま当てる
    if (t.p === pd.attacker) { cardResolveTarget(db, st); continue; }
    return;
  }
  if (pd) cardFinishAttack(db, st);
};

// 根性を出した子が受けるか(古い途中の対戦の true は、だれでも)
const cardEndureOn = (pd, m) => pd.endure === true || (!!pd.endure && pd.endure.m === m);
// いま狙われている所のダメージを、実際に受ける子(かばう・盾になる)。盾は守る側のぶんだけを受け、同じ攻撃のあいだは倒れても受け続ける
const cardHitTargetOf = (st, pd) => {
  const t = pd.targets[pd.ti];
  if (!cardRules13(st)) {
    if (pd.shield !== null && pd.shield !== undefined && t.p === pd.defender && !st.players[t.p].mons[pd.shield].ko) return { p: t.p, m: pd.shield };
    return pd.cover !== null && pd.cover !== undefined ? { p: t.p, m: pd.cover } : t;
  }
  if (pd.shield !== null && pd.shield !== undefined && t.p !== pd.attacker) return { p: t.p, m: pd.shield };
  if (pd.cover !== null && pd.cover !== undefined) return { p: t.p, m: pd.cover };
  return t;
};
// ショットガンの割り振った点。隠れるで移しても、もとの子に割り振られた点のまま
const cardShareOf = (pd) => pd.shares[pd.shareAt !== null && pd.shareAt !== undefined ? pd.shareAt : pd.targets[pd.ti].m];
// 1体ぶんの結果を出す
const cardResolveTarget = (db, st) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  const t = cardHitTargetOf(st, pd); // かばう・盾になるなら、受ける子が替わる
  const aimed = !cardRules13(st) ? st.players[t.p].mons[t.m] : st.players[pd.targets[pd.ti].p].mons[pd.targets[pd.ti].m]; // もともと狙われた子(当たるかは、この子で見る)
  const target = st.players[t.p].mons[t.m];
  let dmg = (pd.shares ? cardShareOf(pd) : pd.base) * pd.mult; // ショットガンは、その子に割り振った点
  const mv = cardEff(main, 'multVs');
  if (mv && cardMonType(target, st.turn) === mv.type) dmg *= mv.n;
  // 守らなかったら受けたダメージ(画面の「5 → 2」の「前」。全体カードの足し引きは守らなくても掛かるので含め、
  //   守る側が出す肉を切らせては含めない)。出来事に付けるだけで、結果は変えない(2026-10-27 社長・案A)
  const baseDmg = dmg > 0 ? Math.max(0, dmg + cardFieldDmgAdd(st, main)) : dmg;
  if (pd.takeMult) dmg *= pd.takeMult; // 肉を切らせて
  // 守りで持ちょうが変わった(吹き上げる・ひきずりこむ)ときは、当てる直前に当たるかを見直す
  const ar = cardEff(main, 'area');
  const missed = t.p !== pd.attacker && (!cardCanTarget(main, aimed, st.turn) || (ar && ar.only && cardMonType(aimed, st.turn) !== ar.only)); // かばった子の持ちょうで外れると、ダメージが丸ごと消えていた(2026-12-22)
  if (missed) dmg = 0;
  // みんな下がれ: 純血のプライド(純血の子の攻撃)と純血のスピードのときは、派生の味方は一緒に回避できない(かばう回避も止める。2026-10-27 社長・案A)
  const atkMon1 = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const noEvadeHere = !cardIsPureMon(target) && ((!!cardFieldEff(st, 'fieldPurePride') && atkMon1 && cardIsPureMon(atkMon1)) || !!(pd.flags || {}).attachNoEvadeHybrid);
  const evaded = pd.evaded || (pd.evadeAll && t.p !== pd.attacker && !noEvadeHere);
  if (evaded) dmg = cardHasEff(main, 'halfOnEvade') ? Math.ceil(dmg / 2) : 0;
  if (!cardHasEff(main, 'noBlockReduce') && !(pd.flags || {}).attachNoBlockReduce) {
    if (pd.reduceAll) dmg = 0;
    for (let k = Number(pd.reduceHalf || 0); k > 0; k--) dmg -= Math.floor(dmg / 2);
    dmg = Math.max(0, dmg - pd.reduce);
  }
  // 全体カード(壮絶な戦い・興奮のるつぼ・飛び散る火花): 当たったダメージ(最終的なダメージ)に足す・引く
  if (dmg > 0) dmg = Math.max(0, dmg + cardFieldDmgAdd(st, main));
  let reflected = 0;
  if (pd.reflect) {
    // カウンター(keep): 半分(切り捨て)を返し、残りだけ受ける(5ダメージなら2を返して3を受ける。2026-10-27 社長)
    if (pd.reflect.keep) { reflected = Math.floor(dmg * pd.reflect.frac); dmg -= reflected; }
    else { reflected = dmg; dmg = 0; }
  }
  if (cardHasEff(main, 'nonLethal')) dmg = Math.max(0, Math.min(dmg, target.life - 1));
  if (cardEndureOn(pd, t.m) && dmg >= target.life && target.life > 0) dmg = target.life - 1; // 根性: ライフ1で残る
  if (target.safeUntil >= st.turn) dmg = 0; // ぬいぐるみ
  const lifeBefore = target.life; // ドレインは、実際に減ったライフだけ回復する
  target.life = Math.max(0, target.life - dmg);
  if (dmg > 0) target.charge = null; // 静の構えはダメージを受けると終わる
  const guarded = pd.reduce > 0 || pd.reduceHalf || pd.reduceAll || !!pd.reflect || pd.cover !== null;
  const res = { p: t.p, m: t.m, dmg, evaded, reflected };
  pd.results.push(res);
  cardEvent(st, { t: 'hit', p: t.p, m: t.m, dmg, base: baseDmg, evaded, guarded, card: pd.main });
  // 守り・回避で減ったときは、記録の行に「前 → 後」の数も持たせる(文は変えない。画面が「(5 → 2)」を添える。2026-10-27 社長・案A)
  cardLog(st, missed ? `${target.name}には当たらなかった` : evaded && dmg === 0 ? `${target.name}は回避した` : `${target.name}に${dmg}ダメージ${evaded ? '(回避されても半分)' : ''}`, { kind: 'hit', ...(!missed && (evaded || guarded) && baseDmg !== dmg ? { from: baseDmg, to: dmg } : {}) });
  const atkMon = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  if (dmg > 0) {
    pd.hitAny = true;
    const gl = cardEff(main, 'gutsLossOnHit');
    if (gl && t.p !== pd.attacker && !pd.noGutsLoss) { const k = cardLoseGuts(st, t.p, gl.n); if (k) cardLog(st, `${st.players[t.p].name}はガッツを${k}失った`); }
    if (cardHasEff(main, 'stunOnHit')) { target.stunTurn = st.turn + 1; cardLog(st, `${target.name}は次のターン攻撃できない`); }
    // 水牢(アクアウェイブ・クリスタルレイン): 当てた子は、次の相手のターン、ちから技・かしこさ技の払うガッツ +n(重ねがけは大きいほう)
    const cu = cardEff(main, 'costUpOnHit');
    if (cu && t.p !== pd.attacker && !target.ko && target.life > 0) {
      const prev = target.costUp && target.costUp.turn === st.turn + 1 ? target.costUp.n : 0;
      target.costUp = { turn: st.turn + 1, n: Math.max(prev, cu.n) };
      cardLog(st, `${target.name}は次のターン、ちから技・かしこさ技のガッツ+${target.costUp.n}`);
    }
    // なめろう(キュービ): 相手のガッツを減らしたあと、自分の捨て札からランダムに n 枚をガッツへ(相手が減少を無効にしても行う・1回の攻撃で1度だけ)
    const gd = cardEff(main, 'gutsFromDiscard');
    if (gd && t.p !== pd.attacker && !pd.gutsFromDiscardDone) { pd.gutsFromDiscardDone = true; const k = cardDiscardToGuts(st, pd.attacker, gd.n); if (k) cardLog(st, `${st.players[pd.attacker].name}は捨て札から${k}枚をガッツにした`); }
    // 陽炎(キュービ): 当てた子は、次の自分のターンまでダメージを受けない(ぬいぐるみと同じ印)
    if (cardHasEff(main, 'safeOnHit') && t.p !== pd.attacker && atkMon && !atkMon.ko && !(atkMon.safeUntil >= st.turn + 1)) { atkMon.safeUntil = st.turn + 1; cardLog(st, `${atkMon.name}は次の自分のターンまでダメージを受けない`); }
    // 天河天翔(キュービ): 当てた子が次に使う指定の種類の技の払うガッツ −n(重ねがけしない・期限なし・KO で消える)
    const nc = cardEff(main, 'nextOwnCost');
    if (nc && t.p !== pd.attacker && atkMon && !atkMon.ko && !(atkMon.costDown && atkMon.costDown.n >= nc.n)) { atkMon.costDown = { kinds: nc.kinds || ['int'], n: nc.n }; cardLog(st, `${atkMon.name}が次に使う${(nc.kinds || ['int']).includes('pow') ? 'ちから' : 'かしこさ'}技のガッツが${nc.n}少なくなる`); }
    // ドレイン: 「与えたダメージ分」は、実際に減ったライフ(残りライフ1の子を倒したら1。2026-10-27 社長が案Aに決めた)
    if (cardHasEff(main, 'drain') && atkMon && !atkMon.ko) { const h = Math.min(lifeBefore - target.life, atkMon.max - atkMon.life); atkMon.life += h; if (h) cardLog(st, `${atkMon.name}はライフを${h}回復`); }
  }
  if (!evaded || cardHasEff(main, 'halfOnEvade')) { if (!evaded) pd.hitAnyNotEvaded = true; }
  if (evaded) pd.evadedAny = true;
  if (atkMon && atkMon.safeUntil >= st.turn) reflected = 0; // ぬいぐるみ: はね返しも0
  if (reflected > 0 && atkMon && !atkMon.ko) {
    atkMon.life = Math.max(0, atkMon.life - reflected);
    atkMon.charge = null;
    cardEvent(st, { t: 'hit', p: pd.attacker, m: pd.mon, dmg: reflected, reflect: true });
    cardLog(st, `${reflected}ダメージをはね返した`);
    // はね返されてライフが0になったら、攻撃した子も倒れる(2026-10-24 までここが抜けていて、ライフ0のまま場に残っていた)
    if (atkMon.life <= 0) cardKo(st, pd.attacker, pd.mon);
  }
  if (target.life <= 0 && !target.ko) cardKo(st, t.p, t.m);
  // 次の相手へ(守りの状態は1体ごとに戻す)
  pd.ti += 1; pd.evaded = false; pd.reduce = 0; pd.reduceHalf = false; pd.reduceAll = false; pd.reflect = null; pd.cover = null; pd.noEvade = false;
  pd.redirected = false; pd.shareAt = null; pd.endure = false; pd.takeMult = 0; pd.guardCards = []; // 隠れる・根性・肉を切らせては1体ぶん(盾になる・みんな下がれ・我慢は1回の攻撃ぶん)
};

const cardKo = (st, p, m) => {
  const mon = st.players[p].mons[m];
  mon.ko = true; mon.life = 0; mon.costDown = null; // 天河天翔の割引も消える
  cardLog(st, `${mon.name}はKOされた`, { kind: 'ko' });
  cardEvent(st, { t: 'ko', p, m });
};

const cardFinishAttack = (db, st) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  const me = st.players[pd.attacker];
  const atkMon = pd.mon >= 0 ? me.mons[pd.mon] : null;
  // 使った子が自分もダメージを受ける(回避されなかった・回避された・いつでも)
  let self = 0;
  const sh = cardEff(main, 'selfDamageIfHit'); if (sh && pd.results.some((r) => !r.evaded)) self += sh.n;
  const se = cardEff(main, 'selfDamageIfEvaded'); if (se && pd.results.some((r) => r.evaded)) self += se.n;
  const sa = cardEff(main, 'selfDamage'); if (sa) self += sa.n;
  if (pd.flags && pd.flags.selfIfHit && pd.results.some((r) => !r.evaded)) self += pd.flags.selfIfHit; // 捨て身
  if (atkMon && atkMon.safeUntil >= st.turn) self = 0; // ぬいぐるみ: 自分の技の反動も0
  if (self > 0 && atkMon && !atkMon.ko) {
    atkMon.life = Math.max(0, atkMon.life - self);
    atkMon.charge = null;
    cardEvent(st, { t: 'hit', p: pd.attacker, m: pd.mon, dmg: self, self: true });
    cardLog(st, `${atkMon.name}も${self}ダメージを受けた`);
    if (atkMon.life <= 0) cardKo(st, pd.attacker, pd.mon);
  }
  // ポン拳: ダメージを与えたら、この札は捨て札にならず手札へ戻る
  if (cardHasEff(main, 'toGutsOnHit') && pd.results.some((r) => r.dmg > 0 && r.p !== pd.attacker)) {
    // ひのこ・火炎車(キュービ): ダメージを与えたら、この札は捨て札にならずガッツへ
    const k = pd.used.indexOf(pd.main);
    me.discard.push(...pd.used.filter((_, i) => i !== k));
    me.guts.push(pd.main);
    cardLog(st, `「${main.name}」はガッツになった`);
  } else if (cardHasEff(main, 'returnOnHit') && pd.results.some((r) => r.dmg > 0 && r.p !== pd.attacker)) {
    const k = pd.used.indexOf(pd.main);
    me.discard.push(...pd.used.filter((_, i) => i !== k));
    me.hand.push(pd.main);
    cardLog(st, `「${main.name}」は手札に戻った`);
  } else me.discard.push(...pd.used);
  st.pending = null;
  cardCheckWin(st, pd.attacker);
};

// 勝ち負け: 3体とも KO。同時なら攻撃した側の勝ち
const cardCheckWin = (st, attacker) => {
  const dead = st.players.map((pl) => pl.mons.every((m) => m.ko));
  if (dead[0] && dead[1]) cardGameOver(st, attacker, '同時にKO(攻撃した側の勝ち)');
  else if (dead[0]) cardGameOver(st, 1, '全員KO');
  else if (dead[1]) cardGameOver(st, 0, '全員KO');
};

// 特殊技・ブリーダーの特殊
const cardApplySpecial = (db, st, p, mi, card, target, act = {}) => {
  const me = st.players[p];
  const opp = st.players[cardOther(p)];
  (card.effects || []).forEach((e) => {
    if (e.t === 'draw') { const k = cardDrawN(st, p, e.n); cardLog(st, `${me.name}は${k}枚引いた`); }
    if (e.t === 'gutsFromDiscardNow') { const k = cardDiscardToGuts(st, p, e.n); cardLog(st, `${me.name}は捨て札から${k}枚をガッツにした`); } // 霊魂操作(キュービ) // 山札が足りなければ引けた枚数を書く(2026-10-27 総点検D)
    if (e.t === 'peekHand') { cardEvent(st, { t: 'peek', p, hand: opp.hand.slice() }); cardLog(st, `${me.name}は相手の手札を見た`); }
    if (e.t === 'discardOpp') { st.pendingDiscard = { p: cardOther(p), n: Math.min(e.n, opp.hand.length) }; if (!st.pendingDiscard.n) st.pendingDiscard = null; }
    if (e.t === 'heal' && target) { const m = me.mons[target.m]; const h = Math.min(e.n, m.max - m.life); m.life += h; cardEvent(st, { t: 'heal', p, m: target.m, n: h }); cardLog(st, `${m.name}のライフが${h}回復`); }
    if (e.t === 'gutsGuard') { me.gutsGuardUntil = st.turn + 1; cardLog(st, `${me.name}は次のターンまでガッツを減らされない`); }
    if (e.t === 'charge' && mi >= 0) { me.mons[mi].charge = { kinds: e.kinds, n: e.n }; cardLog(st, `${me.mons[mi].name}は次の${e.kinds.includes('pow') ? 'ちから' : 'かしこさ'}技のダメージが${e.n}倍`); }
    const self = mi >= 0 ? me.mons[mi] : null;
    const tm = target ? st.players[target.p].mons[target.m] : null;
    // 攻撃できる回数 = 1 + bonus.n。もう上限より多く攻撃した子(組の続き・いくつでも出せる子)には、いまの回数から数えて足す(前は、続けて2回攻撃した子に効かなかった・2026-12-22)
    const addBonus = (m, n) => { const cur = m.bonus && m.bonus.turn === st.turn ? m.bonus.n : 0; m.bonus = { turn: st.turn, n: (cardRules13(st) ? Math.max(cur, m.attacks - 1) : cur) + n }; };
    if (e.t === 'extraAttack' && self) { addBonus(self, e.n); cardLog(st, `${self.name}はこのターン、もう${e.n}回攻撃できる`); }
    if (e.t === 'extraAttackTarget' && tm) { addBonus(tm, e.n); cardLog(st, `${tm.name}はもう${e.n}回攻撃できる`); }
    if (e.t === 'unstunTarget' && tm) { tm.stunTurn = -1; cardLog(st, `${tm.name}は攻撃できるようになった`); }
    if (e.t === 'liftTarget' && tm) { tm.airUntil = Math.max(tm.airUntil, st.turn); cardLog(st, `${tm.name}はこのターン空中になった`); }
    if (e.t === 'unlimitedAttacks' && self) { self.unlimited = st.turn; cardLog(st, `${self.name}はこのターン、技を何枚でも出せる`); }
    if (e.t === 'breederUnlimited') { st.breederFree = { p, turn: st.turn }; cardLog(st, `このターン、${me.name}はブリーダーのカードを何枚でも出せる`); }
    if (e.t === 'taunt' && self) { st.taunts = [...(st.taunts || []).filter((t) => t.turn >= st.turn), { by: p, m: mi, mode: e.mode, noArea: !!e.noArea, turn: st.turn + 1 }]; cardLog(st, e.mode === 'not' ? `相手は次のターン、${self.name}に当たる技を出せない` : `相手は次のターン、${self.name}を狙う技しか出せない`); }
    // アクアドーム: 次の相手のターン、水中にいない相手全員のちから技・かしこさ技 +n(重ねがけは大きいほう)
    if (e.t === 'costUpAll') { const prev = opp.costUpAll && opp.costUpAll.turn === st.turn + 1 ? opp.costUpAll.n : 0; opp.costUpAll = { turn: st.turn + 1, n: Math.max(prev, e.n) }; cardLog(st, `次のターン、${opp.name}の水中にいないモンスターは、ちから技・かしこさ技のガッツ+${opp.costUpAll.n}`); }
    if (e.t === 'stunAllEnemies') { opp.mons.forEach((m) => { if (!m.ko) m.stunTurn = st.turn + 1; }); cardLog(st, '相手のモンスターは全員、次のターン攻撃できない'); }
    if (e.t === 'stunTarget' && tm) { tm.stunTurn = st.turn + 1; cardLog(st, `${tm.name}は次のターン攻撃できない`); }
    if (e.t === 'skipTurn') { st.skip = cardOther(p); cardLog(st, `${opp.name}の次のターンを飛ばす`); }
    if (e.t === 'rage' && self) { self.noGuardUntil = st.turn + 1; cardAddTurnMult(st, self, st.turn + 2, ['pow', 'int'], 2); cardLog(st, `${self.name}は次のターンまで守れない。次のターンの技は2倍`); }
    // ---- 区切り7 ----
    if (e.t === 'revive' && tm && tm.ko) { tm.ko = false; tm.life = Math.min(e.life, tm.max); tm.stunTurn = st.turn; tm.attacks = 0; cardLog(st, `${tm.name}がライフ${tm.life}で戻った(このターンは攻撃できない)`); }
    if (e.t === 'possess' && self && !self.ko && tm && tm.ko && tm !== self) {
      const n = self.life;
      tm.ko = false; tm.life = Math.max(1, Math.min(n, tm.max)); tm.stunTurn = st.turn; tm.attacks = 0;
      cardLog(st, `${self.name}が${tm.name}にのりうつった(${tm.name}はライフ${tm.life}で戻った。このターンは攻撃できない)`);
      cardKo(st, p, mi);
    }
    if (e.t === 'cocoon' && self) { self.cocoon = true; cardLog(st, `${self.name}はまゆになった(羽化のほかは出せない)`); }
    // act.emerge の無い手(直す前に記録した見返し・古い版の相手)は、前と同じ to へ取りかえる(結果を変えない)
    if (e.t === 'emerge' && self && self.cocoon) { const from = self.name; cardSwapMon(db, self, typeof act.emerge === 'string' ? act.emerge : e.to); cardLog(st, `${from}は${self.name}になった(ライフ${self.life})`); }
    if (e.t === 'fuse' && act.fuse) {
      const f = act.fuse; const a = me.mons[f.a], b = me.mons[f.b];
      cardKo(st, p, f.a); cardKo(st, p, f.b);
      cardSwapMon(db, a, f.no); a.stunTurn = st.turn; a.attacks = 0;
      cardLog(st, `${b.name}と合体して、${a.name}が出た(このターンは攻撃できない)`);
    }
    // ---- 区切り5 ----
    if (e.t === 'safe' && self) { self.safeUntil = st.turn + 1; cardLog(st, `${self.name}は次のターンまでダメージを受けない`); }
    if (e.t === 'form' && self && (act.form === 'air' || act.form === 'ground')) { self.type = act.form; cardLog(st, `${self.name}は${act.form === 'air' ? '空中' : '地上'}になった`); }
    // ---- 区切り4 ----
    if (e.t === 'choose') {
      const cands = cardChoiceCands(db, st, p, mi, e);
      if (cands.length) st.pendingChoice = { p, src: e.src, then: e.then, cands, card: card.no };
      else cardLog(st, '選べるカードが無かった');
    }
    if (e.t === 'peekPick') {
      if (opp.hand.length) { st.pendingReveal = { p: cardOther(p), next: { p, src: 'oppHand', then: 'oppDiscard', card: card.no } }; cardLog(st, `${opp.name}は手札を見せる`); }
    }
    if (e.t === 'rush') { let k = 0; for (let i = 0; i < e.n && me.deck.length; i++) { me.guts.push(me.deck.pop()); k += 1; } st.lock = { p, turn: st.turn }; cardLog(st, `${me.name}は山札の上から${k}枚をガッツにした。このターンはもう出せない`); }
    if (e.t === 'lastWish' && self) {
      const n = self.life;
      cardKo(st, p, mi);
      const k = Math.min(n, me.discard.length);
      me.guts.push(...me.discard.splice(me.discard.length - k, k));
      cardLog(st, `捨て札から${k}枚をガッツにした`);
      cardCheckWin(st, p);
    }
    if (e.t === 'gutsZeroBoth') { me.discard.push(...me.guts.splice(0)); const k = cardLoseGuts(st, cardOther(p), 'all'); cardLog(st, `お互いのガッツが0になった${k === 0 && opp.guts.length ? '(相手は精神集中で減らない)' : ''}`); }
    if (e.t === 'deckToGuts') { const k = me.deck.length; me.guts.push(...me.deck.splice(0)); cardLog(st, `山札の${k}枚を全部ガッツにした`); }
    if (e.t === 'oppHandToDeckBottom') { const k = opp.hand.length; opp.deck.unshift(...opp.hand.splice(0)); cardLog(st, `${opp.name}の手札${k}枚を山札の1番下へ`); }
    if (e.t === 'oppDraw') { const k = cardDrawN(st, cardOther(p), e.n); cardLog(st, `${opp.name}は${k}枚引いた`); }
    if (e.t === 'gutsToDeckShuffle') { const k = me.guts.length; me.deck.push(...me.guts.splice(0)); cardReshuffle(st, p); cardLog(st, `${me.name}はガッツ${k}枚を山札に戻して切った`); }
    if (e.t === 'selfHurt' && tm && tm.safeUntil >= st.turn) cardLog(st, `${tm.name}はダメージを受けない(ぬいぐるみ)`);
    else if (e.t === 'selfHurt' && tm) { tm.life = Math.max(0, tm.life - e.n); tm.charge = null; /* 溜めはダメージで終わる(はね返し・反動と同じ。2026-10-27 総点検D) */ cardEvent(st, { t: 'hit', p: target.p, m: target.m, dmg: e.n, self: true }); cardLog(st, `${tm.name}のライフが${e.n}減った`); if (tm.life <= 0) { cardKo(st, target.p, target.m); cardCheckWin(st, p); } }
    if (e.t === 'oppGutsLoss') { const k = cardLoseGuts(st, cardOther(p), e.n); cardLog(st, `${opp.name}はガッツを${k}失った`); }
    if (e.t === 'refresh') { const k = me.hand.length; me.discard.push(...me.hand.splice(0)); cardDrawN(st, p, k); cardLog(st, `${me.name}は手札を${k}枚捨てて、引き直した`); }
    if (e.t === 'millOpp') { let k = 0; for (let i = 0; i < e.n && opp.deck.length; i++) { opp.discard.push(opp.deck.pop()); k += 1; } cardLog(st, `${opp.name}の山札を${k}枚捨て札にした`); }
    if (e.t === 'discardBothHands') { me.discard.push(...me.hand.splice(0)); opp.discard.push(...opp.hand.splice(0)); cardLog(st, 'お互いの手札を全部捨てた'); }
    if (e.t === 'freeSpeThisTurn') { st.freeSpe = { p, turn: st.turn }; cardLog(st, `このターン、${me.name}の味方の特殊技は0ガッツ`); }
    if (e.t === 'forbidThisTurn') { st.forbid[cardOther(p)] = [...(st.forbid[cardOther(p)] || []), ...e.kinds]; cardLog(st, `このターン、相手は${e.kinds.includes('dge') ? '回避' : '防御'}を使えない`); }
  });
};

// 守りのカードを1枚出す
const cardApplyGuard = (db, st, act) => {
  const pd = st.pending;
  const q = pd.defender;
  const me = st.players[q];
  const no = me.hand[act.hand];
  const c = cardOf(db, no);
  cardTakeFromHand(st, q, [act.hand]);
  cardPayGuts(st, q, cardGuardCost(st, c));
  if (cardHasEff(c, 'toGutsAfterUse')) { me.guts.push(no); cardLog(st, `「${c.name}」はガッツになった`); } else me.discard.push(no); // 九重神眼(キュービ): 使ったら捨て札でなくガッツへ(同じ相手ターンのうちにまた使える)
  const user = me.mons[act.mon];
  user.guardTurn = st.turn; // 挟み撃ちが見る
  cardLog(st, `${user.name}の「${c.name}」`, { kind: 'guard', p: q, cards: [no] });
  cardEvent(st, { t: 'guard', p: q, mon: act.mon, card: no });
  (pd.guardCards || (pd.guardCards = [])).push(no); // 画面の「◯◯(防御 −3)を使った」用(ルールは見ない)
  (c.effects || []).forEach((e) => {
    if (e.t === 'evade') pd.evaded = true;
    if (e.t === 'reduce') pd.reduce += e.n;
    if (e.t === 'reduceHalf') pd.reduceHalf = cardRules13(st) ? Number(pd.reduceHalf || 0) + 1 : true; // 重ねた枚数だけ半分にする
    if (e.t === 'reduceAll') pd.reduceAll = true;
    if (e.t === 'reflect') pd.reflect = { frac: e.frac, keep: !!e.keep };
    if (e.t === 'cover') pd.cover = act.mon;
    if (e.t === 'redirect') { if (pd.shares && cardRules13(st)) pd.shareAt = pd.targets[pd.ti].m; pd.targets[pd.ti] = { p: q, m: act.to }; pd.redirected = true; cardLog(st, `目標が${me.mons[act.to].name}に変わった`); }
    if (e.t === 'endure') pd.endure = cardRules13(st) ? { m: act.mon } : true; // 出した子が実際に受けるときだけ効く
    if (e.t === 'evadeAll') { pd.evadeAll = true; pd.evaded = true; }
    if (e.t === 'shield') pd.shield = act.mon;
    if (e.t === 'noGutsLoss') pd.noGutsLoss = true;
    if (e.t === 'takeMult') pd.takeMult = e.n;
    if (e.t === 'liftAllies') { me.mons.forEach((m, j) => { if (j !== act.mon && !m.ko) m.airUntil = Math.max(m.airUntil, st.turn + 1); }); cardLog(st, `${user.name}以外の味方が空中になった`); }
    if (e.t === 'waterAll') { me.mons.forEach((m) => { if (!m.ko) m.waterUntil = st.turn; }); cardLog(st, '味方が全員水中になった'); }
    if (e.t === 'nextTurnMult') cardAddTurnMult(st, user, st.turn + 1, e.kinds, e.n);
    if (e.t === 'becomeAir') user.airUntil = st.turn + 1;
    // 自分で捨てるガッツなので、精神集中(相手に減らされない)でも止まらない
    if (e.t === 'selfGutsAll' && me.guts.length) { const k = me.guts.length; me.discard.push(...me.guts.splice(0)); cardLog(st, `${me.name}はガッツを${k}失った`); }
  });
};

// ---- 操作を1つ進める(作り直した状態を返す。だめな操作は null) ----
const cardApplyAction = (db, st0, act) => {
  if (!act || st0.winner !== null) return null;
  const st = cardClone(st0);
  st.events = [];
  const p = st.active;
  // おいのりの窓: 相手が全体カードを出した瞬間。出すと、その全体カードは効かずに捨て札へ(前から場にあった全体カードはそのまま)
  if (st.pendingPray) {
    if (act.type !== 'pray') return null;
    const pr = st.pendingPray;
    const key = (o) => JSON.stringify(o.hand || null);
    if (!cardPrayOptions(db, st0).some((o) => key(o) === key(act))) return null;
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
      cardLog(st, `${me.name}の「${c.name}」で、全体カード「${fc.name}」は場から無くなった`, { kind: 'use', p: pr.p, cards: [no] });
      cardEvent(st, { t: 'use', p: pr.p, mon: -1, cards: [no], target: null });
      cardEvent(st, { t: 'pray', p: pr.p, no: pr.no });
    } else cardFieldPlace(db, st, pr.by, pr.no);
    return st;
  }
  // 見せる段(死神の力): 手札の持ち主が見せる。そのあと、使った人が1枚選ぶ
  if (st.pendingReveal) {
    if (act.type !== 'reveal') return null;
    const nx = st.pendingReveal.next;
    const q = st.pendingReveal.p;
    st.pendingReveal = null;
    cardEvent(st, { t: 'peek', p: nx.p, hand: st.players[q].hand.slice() });
    const cands = st.players[q].hand.map((_, i) => i);
    if (cands.length) st.pendingChoice = { ...nx, cands };
    return st;
  }
  // 選ぶ段: 候補の中から1枚
  if (st.pendingChoice) {
    const ch = st.pendingChoice;
    if (act.type !== 'choose' || !ch.cands.includes(act.pick)) return null;
    const me = st.players[ch.p];
    const opp = st.players[cardOther(ch.p)];
    const take = (list) => list.splice(act.pick, 1)[0];
    st.pendingChoice = null;
    if (ch.then === 'toHand') { const no = take(me.discard); me.hand.push(no); cardLog(st, `${me.name}は捨て札から「${(cardOf(db, no) || {}).name || ''}」を手札に加えた`); }
    if (ch.then === 'toDeckBottom') { const no = take(me.discard); me.deck.unshift(no); cardLog(st, `${me.name}は捨て札から「${(cardOf(db, no) || {}).name || ''}」を山札の1番下へ戻した`); }
    if (ch.then === 'toDeckShuffleDraw') { me.deck.push(take(me.hand)); cardReshuffle(st, ch.p); cardDrawN(st, ch.p, 1); cardLog(st, `${me.name}は手札を1枚山札に戻して切り、1枚引いた`); }
    if (ch.then === 'discardDraw2') { me.discard.push(take(me.hand)); const k = cardDrawN(st, ch.p, 2); cardLog(st, `${me.name}は手札を1枚捨てて、${k}枚引いた`); }
    if (ch.then === 'oppDiscard') { const no = take(opp.hand); opp.discard.push(no); cardLog(st, `${opp.name}は「${(cardOf(db, no) || {}).name || ''}」を捨てた`); }
    return st;
  }
  if (st.pendingDiscard) {
    // 相手の手札を捨てさせる: 捨てる側が選ぶ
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
    if (act.type === 'pass') { cardResolveTarget(db, st); cardAdvancePending(db, st); return st; }
    if (act.type !== 'guard') return null;
    const ok = cardGuardOptions(db, st0).some((o) => o.hand === act.hand && o.mon === act.mon && o.to === act.to); // 隠れるは移す先(to)も合わせる
    if (!ok) return null;
    cardApplyGuard(db, st, act);
    return st;
  }
  if (st.phase === 'main') {
    if (act.type === 'endAttacks') {
      // 灼熱の地(全体カード): 攻撃を終えたとき、攻撃した側のモンスター全員に n ダメージ
      const burn = cardFieldEff(st, 'fieldBurn');
      if (burn) {
        st.players[p].mons.forEach((m, mi) => {
          if (m.ko) return;
          const d = m.safeUntil >= st.turn ? 0 : burn.n; // ぬいぐるみの子は0
          m.life = Math.max(0, m.life - d);
          if (d > 0) m.charge = null; // 力をためる・根を張る・静の構えは、ダメージを受けると終わる(2026-10-27 総点検D)
          cardEvent(st, { t: 'hit', p, m: mi, dmg: d, self: true });
          cardLog(st, `灼熱の地: ${m.name}に${d}ダメージ`, { kind: 'hit' });
          if (m.life <= 0) cardKo(st, p, mi);
        });
        if (st.players[p].mons.every((m) => m.ko)) { cardGameOver(st, cardOther(p), '全員KO'); return st; }
        st.noBackTurn = st.turn; // 灼熱の地が効いた番は、攻撃に戻れない(案A)
      }
      st.phase = 'guts'; return st;
    }
    if (act.type !== 'attack' && act.type !== 'breeder') return null;
    const ok = cardAttackOptions(db, st0).some((o) => o.type === act.type && o.mon === act.mon && JSON.stringify(o.hand) === JSON.stringify(act.hand) && JSON.stringify(o.target) === JSON.stringify(act.target || null) && o.form === act.form && JSON.stringify(o.split) === JSON.stringify(act.split) && JSON.stringify(o.fuse) === JSON.stringify(act.fuse)
      && (act.emerge === undefined || o.emerge === act.emerge) // 羽化の取りかえ先(選んでいない古い手は、どの候補とも合う)
      && JSON.stringify(o.toss) === JSON.stringify(Array.isArray(act.toss) ? act.toss.slice().sort((x, y) => x - y) : act.toss)); // カード投げ: 捨てる手札の組
    if (!ok) return null;
    // 影縛り: 名指しが要る札を付けたら、回避・防御の札の名前が1つ要る(付けていなければ名指しは持たない)
    const needBind = act.hand.some((i) => cardHasEff(cardOf(db, st0.players[p].hand[i]), 'attachBind'));
    if (needBind ? !(typeof act.bind === 'string' && cardBindNames(db).includes(act.bind)) : act.bind !== undefined && act.bind !== null) return null;
    cardStartAttack(db, st, act);
    return st;
  }
  if (st.phase === 'guts') {
    // 攻撃に戻る: ガッツにする前なら、攻撃の番へ戻れる。その番に攻撃した印などはそのまま(2026-10-27 社長)
    if (act.type === 'backToAttack') {
      if (!cardCanBackToAttack(st0)) return null;
      st.phase = 'main';
      cardLog(st, `${st.players[p].name}は攻撃に戻った`);
      return st;
    }
    if (act.type !== 'guts') return null;
    const gm = cardFieldEff(st, 'fieldGutsMax'); // 長期戦の予感: ガッツの段で n 枚まで
    if (gm && (act.hand || []).length > gm.n) return null;
    if (!cardHandIdxsOk(st.players[p].hand, act.hand || [])) return null;
    const taken = cardTakeFromHand(st, p, act.hand || []);
    st.players[p].guts.push(...taken);
    if (taken.length) cardLog(st, `${st.players[p].name}は${taken.length}枚をガッツにした`);
    st.active = cardOther(p);
    // 歌う: 相手の番を飛ばす(引く・攻撃・ガッツ置きが無い。その番の数だけ進めて、こちらの番へ)
    //   飛ばした番では「攻撃できない」(吠え・吹き飛ばしなど)を使い切らず、次の本当の番(2つ先)まで残す(2026-10-27 社長)
    if (st.skip === st.active) {
      st.skip = null; st.turn += 1;
      st.players[st.active].mons.forEach((m) => { if (m.stunTurn === st.turn) m.stunTurn = st.turn + 2; });
      cardLog(st, `ターン${st.turn}: ${st.players[st.active].name}のターンは飛ばされた`, { kind: 'turn' }); st.active = p;
    }
    cardBeginTurn(st);
    return st;
  }
  return null;
};

// ===== コンピューターの考え方 =====
// 外のAIは入れない(社長)。いまの手を並べて点を付け、助手ごとの「くせの重み」を掛けて選ぶ。
// 先読みの深さと気まぐれは難易度で決まる(5-5)。★次の1手を選ぶ所・デッキを組む所は差し替えられる口にしておく
// sloppy … その場の1手を、考えずに選ぶ割合(守りを出し忘れる・手札を適当にガッツへ回す・適当な相手を狙う)
const CARD_AI_LEVELS = Object.freeze({
  // stackGuard … 最後の1体のとき、1枚では助からない攻撃を、守りの重ね合わせで助かるかまで見る(cardAiStackGuard)
  // point … 勝ったときのビートP / loops … 勝ったときのクイック周回(◯周ぶん)。社長が案Aに決めた(台帳 #3484)
  easy:   { depth: 0, whim: 0.30, sloppy: 0.55, point: 80, loops: 14 },
  normal: { depth: 1, whim: 0.15, sloppy: 0.30, point: 110, loops: 16 },
  hard:   { depth: 2, whim: 0.08, sloppy: 0.15, point: 140, loops: 18 },
  expert: { depth: 3, whim: 0.04, sloppy: 0.06, point: 170, loops: 20 },
  master: { depth: 3, whim: 0.01, sloppy: 0, point: 200, loops: 22, readHand: true, stackGuard: true },
});
// くせの重み(設計書 5-5 の表と同じ数)
const CARD_AI_HABITS = Object.freeze({
  mua:      { attack: 1.5, keepGuard: 0.2, saveGuts: 0.2, big: 0.8, disrupt: 0.5, area: 0.8, finish: 0.5 },
  momosuke: { attack: 1.0, keepGuard: 0.6, saveGuts: 0.8, big: 0.6, disrupt: 1.8, area: 0.8, finish: 0.8 },
  kiki:     { attack: 0.9, keepGuard: 0.7, saveGuts: 1.6, big: 1.8, disrupt: 0.5, area: 1.0, finish: 1.0 },
  kyuko:    { attack: 1.0, keepGuard: 1.0, saveGuts: 1.0, big: 1.0, disrupt: 1.0, area: 1.0, finish: 1.2 },
  dra:      { attack: 0.7, keepGuard: 1.5, saveGuts: 1.0, big: 0.6, disrupt: 0.8, area: 0.8, finish: 0.8 },
  // あつ: 臨機応変(2026-10-29 社長「頭も良く、ゴリ押しもできる。型がいちばん多い子」)。土台は全部ふつうで、場を見て型を切り替える(cardAiHabitNow)
  atsu:     { attack: 1.0, keepGuard: 1.0, saveGuts: 1.0, big: 1.0, disrupt: 1.0, area: 1.0, finish: 1.0, flex: true },
  // ソラシド: 計算して山札切れを狙う(2026-10-29 社長「山札やガッツを削って山札勝ちを狙いやすい」)。mill … 山札を削る・引かせる・ガッツを削る札の重み
  sorashido: { attack: 1.1, keepGuard: 0.9, saveGuts: 1.0, big: 0.9, disrupt: 1.5, area: 1.0, finish: 1.3, mill: 1 },   // 相手の手を崩す(2026-10-27 ルールくんの S2。好きな子ハムで5段×450試合を測った)
  // えるびん: 少し年上の落ち着いた大人(2026-11-05 社長)。無理をせず、守りを残して、決めどころで大技ととどめ。デッキは型をいくつか持つ(CARD_AI_DECKS の variants)
  erubin: { attack: 1.0, keepGuard: 1.2, saveGuts: 1.1, big: 1.2, disrupt: 0.8, area: 0.9, finish: 1.2 },
});
// 公開の印(RELEASE_FLAGS・data/assistants.js の ASSISTANT_RELEASE_FLAGS)が立つまで、カードの相手えらび・マルチ・観戦・記録・曲の並びに出さない(2026-10-27。ソラシド)。
//   カードだけの一覧は作らず、助手の一覧と同じ assistantReleased で見る。デバッグからも出さない
const cardFoeReleased = (who) => typeof assistantReleased !== 'function' || assistantReleased(who);
// デッキを組むときだけ、くせの値を強さごとに上書きする(打ち方のくせは CARD_AI_HABITS のまま)
//   ドラ MASTER: 大技を軽く見るくせ(big 0.6)でデッキが弱く、プレイヤー役への勝率が目安(38〜65%)の下の境目だった。
//   デッキを組むときだけ 1.0 にして 39%→44%(900試合。2026-10-27 社長が案Aを選んだ)。守りを手放さない打ち方はそのまま
const CARD_AI_DECK_HABIT = Object.freeze({ dra: { master: { big: 1.0 } } });
const cardAiDeckHabit = (who, levelId) => { const h = CARD_AI_HABITS[who] || CARD_AI_HABITS.kyuko; const o = ((CARD_AI_DECK_HABIT[who] || {})[levelId]) || null; return o ? { ...h, ...o } : h; };
// 助手どうしの強さをそろえる数(雑な手の割合に掛ける)。くせとデッキの違いで、同じ難易度でも勝率に差が出るため。
// tools/card/card-rules-check.js の試算で、どの助手もスターター相手に同じくらいの勝率になるように決めた
const CARD_AI_TUNE = Object.freeze({ mua: 0.6, momosuke: 0.5, kiki: 1.3, kyuko: 1, dra: 1.15, atsu: 1, sorashido: 1 });
// 深く読む難易度で、くせの重みを「真ん中(1.0)」へ寄せる割合(1 = そのまま・0.5 = 半分だけ寄せる)。くせの向きは変えない。
//   みゅあ(攻める 1.5・守りを残す 0.2・ガッツをためる 0.2)は、深く読む相手には極端なくせが裏目に出て、
//   EXPERT・MASTER でプレイヤー役に 29〜32% しか勝てなかった(公開の条件。tools/card/card-ai-balance.js で測る)
const CARD_AI_HABIT_BLEND = Object.freeze({ expert: { mua: 0.6 }, master: { mua: 0.6, momosuke: 0.5 } });
// 助手ごと・強さごとに「その場の1手を考えずに選ぶ割合」へ足す値(+ で弱く・- で強く。0〜0.9 に収める)。
// デッキの組み方を毎試合変えた(2026-10-25)ので、card-ai-balance.js で勝率がそろうように決め直した。
// ★きゅうこは足さない(プレイヤー役の考え方にも使うので。きゅうこはデッキ側の CARD_AI_DECK_TUNE だけで合わせる)
const CARD_AI_PLAY_TUNE = Object.freeze({
  // EASY・NORMAL で同じ血統(モッチーの仲間)でも組むようになって強くなった(2026-10-26)ぶん、みゅあの雑さを戻した(前は easy -0.035・normal -0.105)
  mua: { easy: 0.1, normal: -0.04, hard: -0.11, expert: 0.03, master: 0 },   // MASTER はいつも本気(雑な手0%。2026-11-03 社長 A)
  momosuke: { easy: 0.12, normal: 0.06, hard: 0, expert: 0.04, master: 0 },   // 全体カードを入れた(2026-10-30)ぶん EXPERT 0.1 → 0.04・MASTER 0.05 → 0。   // MASTER は3体目を揺らした(2026-10-26)ぶん 0.165 → 0.14。混血のメイン・サブの直し(2026-10-27)で弱くなったぶん 0.05
  kiki: { easy: -0.045, normal: 0.06, hard: 0.15, expert: -0.08, master: 0 },   // 全体カードを入れた(2026-10-30)ぶん EXPERT 0 → -0.08・MASTER 0.1 → 0   // MASTER は3体目を揺らした(2026-10-26)ぶん 0.345 → 0.3。意味不明(277)・混血の直し(2026-10-27)のあと 0.1
  dra: { easy: -0.075, normal: -0.075, hard: 0.03, expert: -0.06, master: 0 },
  sorashido: { master: 0 },   // MASTER はいつも本気(2026-11-03 社長 A。前は 0.06)   // 手が詰まったときの入れ替え(2026-11-02 案A)で MASTER 54→71% に上がったので雑さを足した(450試合で 50%)
  atsu: { easy: 0.05, normal: 0, hard: 0.02, expert: 0.06, master: 0 },   // 臨機応変(2026-10-29)で強くなった(NORMAL 55→69%・EASY 73%・EXPERT 69%)ので、各強さで雑さを足した(40戦で測った)   // EXPERT は同じ血統(弱い)でも組むようになった(2026-10-26)ので 0.03 → 0
});
// 同じ血統で組んだ試合だけの、カードの出し方の雑さの足し引き(2026-10-26。HARD から上でも同じ血統で組むようにしたぶん)。
//   モッチーの仲間(みゅあ)は強く、ドラゴンの仲間(あつ)・グジラの仲間(ドラ)は弱かったので、その試合だけ戻す。MASTER は雑さがもう0なので強くはできない
const CARD_AI_SAME_BLOOD_PLAY = Object.freeze({
  mua: { hard: 0.25, expert: 0.1 },
  atsu: { hard: -0.1, expert: -0.1 },
  dra: { expert: -0.06 },
});
// opts.sameBlood … 同じ血統で組んだデッキか(cardAiBuildDeck の返り値の sameBlood)
const cardAiPolicy = (habitId, levelId, opts = {}) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  const tune = CARD_AI_TUNE[habitId] === undefined ? 1 : CARD_AI_TUNE[habitId];
  const base = CARD_AI_HABITS[habitId] || CARD_AI_HABITS.kyuko;
  const blend = (CARD_AI_HABIT_BLEND[levelId] || {})[habitId];
  const habit = blend === undefined ? base : Object.fromEntries(Object.entries(base).map(([k, v]) => [k, typeof v === 'number' ? 1 + (v - 1) * blend : v]));
  const add = (((CARD_AI_PLAY_TUNE[habitId] || {})[levelId]) || 0) + (opts && opts.sameBlood ? (((CARD_AI_SAME_BLOOD_PLAY[habitId] || {})[levelId]) || 0) : 0);
  // opts.playerRole … 勝率を測るときのプレイヤー役(tools/card の検査・道具だけが付ける)。山札切れを気にしない前の打ち方のまま
  //   (2026-10-27 ソランド判断: 人が相手のときと測り方をそろえるため。プレイヤー役まで山札切れを避けると、守り型のドラが EXPERT 34%・MASTER 36% に下がった)
  const out = { habit, level: { ...level, sloppy: Math.max(0, Math.min(0.9, (level.sloppy || 0) * tune + add)) }, playerRole: !!(opts && opts.playerRole) };
  // 助手の得意な全体カード(CARD_AI_DECKS の field)。デッキに入れるだけでは場の点が低くて出さない札があったので、出すときに点を足す(2026-10-30)
  if (!out.playerRole && CARD_AI_DECKS[habitId] && CARD_AI_DECKS[habitId].field) out.fields = CARD_AI_DECKS[habitId].field;
  // 助手と対戦の EXPERT・MASTER は、戦術カードの基本カードを2枚・3枚持つ(82-card-tactics-core の CARD_AI_TACTIC_BASE)。プレイヤー役は持たない
  const gambit = !out.playerRole && !(opts && opts.noTactics) && typeof cardAiTacticGambit === 'function' ? cardAiTacticGambit(habitId, levelId) : null;
  const when = gambit && typeof CARD_AI_TACTIC_WHEN !== 'undefined' ? CARD_AI_TACTIC_WHEN[habitId] || null : null;
  return gambit ? { ...out, gambit, gambitKeepMain: true, gambitWhen: when } : out;
};

// その場で使うくせの値。ふつうは policy.habit のまま。flex(あつ)の子だけ、自分(p)から見た場で型を1つ選び、その向きを 1.6 にする(2026-10-29 社長)
//   上から順に見て、最初に当たった型: とどめ(この番に倒せる相手がいる)→ 全体(相手が2体以上で、全体攻撃を出せる)→
//   守り(倒された数で負けている・主力のライフが半分以下。守りとガッツを残す)→ ゴリ押し(攻める)
const CARD_AI_FLEX_HIGH = 1.6;
const cardAiFlexMode = (db, st, p) => {
  const me = st.players[p], opp = st.players[cardOther(p)];
  const mine = me.mons.filter((m) => !m.ko), foes = opp.mons.filter((m) => !m.ko);
  const ready = me.hand.map((n) => cardOf(db, n)).filter((c) => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardFieldCostOf(st, c.guts || 0) <= me.guts.length && mine.some((m) => cardUsableBy(c, m)));
  if (ready.some((c) => foes.some((t) => (c.damage || 0) >= t.life))) return 'finish';
  if (foes.length >= 2 && ready.some((c) => cardHasEff(c, 'area'))) return 'area';
  const lost = me.mons.filter((m) => m.ko).length, took = opp.mons.filter((m) => m.ko).length;
  const top = mine.slice().sort((a, b) => b.max - a.max)[0];
  if (lost > took || (top && top.life * 2 <= top.max)) return 'guard';
  return 'attack';
};
const cardAiHabitNow = (db, st, p, policy) => {
  const habit = policy.habit;
  if (!habit || !habit.flex) return habit;
  const mode = cardAiFlexMode(db, st, p);
  if (mode === 'guard') return { ...habit, keepGuard: CARD_AI_FLEX_HIGH, saveGuts: CARD_AI_FLEX_HIGH };
  return { ...habit, [mode]: CARD_AI_FLEX_HIGH };
};

// 相手が回避できそうな見込み(見えない手札は、残りの山札＋手札から平均で見積もる)
// atkMon … 攻める子(純血のプライドを見る)。ルールの守りの候補(cardGuardOptions)と同じ決まりで、出せない回避は見込まない
// 切り札(みんなのデッキ・95 の cardSharePolicy が policy.aces にカード番号を3つまで入れる)。手に切り札が入っていれば、その手を優先する。
//   aces が無い・空なら何もしない(助手と対戦・マルチの検査・勝率は変わらない。2026-10-29 社長「戦術カードなどを細かく設定」・ルールくんと相談)
const cardAiAceHit = (policy, hand, idxs) => {
  const aces = policy && Array.isArray(policy.aces) ? policy.aces : null;
  if (!aces || !aces.length || !Array.isArray(hand)) return false;
  const list = Array.isArray(idxs) ? idxs : Number.isInteger(idxs) ? [idxs] : [];
  return list.some((i) => aces.includes(hand[i]));
};
const cardAiEvadeChance = (db, st, p, card, target, level, flags = {}, atkMon = null) => {
  if (cardHasEff(card, 'noEvade') || card.kind === 'spe') return 0;
  if (flags.attachNoEvade || flags.attachNoGuard) return 0; // 電光石火・瞬殺など
  const q = cardOther(p);
  const opp = st.players[q];
  const tmon = opp.mons[target.m];
  if (flags.attachNoEvadeHybrid && !cardIsPureMon(tmon)) return 0; // 純血のスピード
  if (cardFieldEff(st, 'fieldPurePride') && atkMon && cardIsPureMon(atkMon) && !cardIsPureMon(tmon)) return 0; // 純血のプライド: 派生の子は回避を出せない
  // 払うのは「そのとき払うガッツ」(全体カードで変わる)。集中を付けた技には、払うガッツが0の守りは出せない
  // 「2以上のガッツを使う技」を回避する札(潜る・見切りなど)は、攻める子が払う数(水牢込み・使える子でいちばん少ない数)で見る(2026-11-11 ウンディーネ)
  const me = st.players[p];
  const ami = atkMon ? me.mons.indexOf(atkMon) : -1;
  const ups = ami >= 0 ? [cardCostUpOf(st, p, ami)] : me.mons.map((m, mi) => (!m.ko && cardUsableBy(card, m) ? cardCostUpOf(st, p, mi) : null)).filter((x) => x !== null);
  const atkGuts = (card.guts || 0) + (ups.length ? Math.min(...ups) : 0);
  const fits = (no) => { const c = cardOf(db, no); const ev = cardEff(c, 'evade'); const cost = c ? cardGuardCost(st, c) : 99; return c && ev && ev.kinds.includes(card.kind) && cardUsableBy(c, tmon) && cost <= opp.guts.length && !(flags.attachNoZeroGuard && cost === 0) && (!ev.minGuts || atkGuts >= ev.minGuts); };
  if ((st.forbid[q] || []).includes('dge')) return 0;
  if (level.readHand) return opp.hand.some(fits) ? 0.85 : 0;
  const unseen = [...opp.hand, ...opp.deck];
  if (!unseen.length) return 0;
  const frac = unseen.filter(fits).length / unseen.length;
  return Math.min(0.8, 1 - Math.pow(1 - frac, opp.hand.length));
};

// 攻撃の1手に点を付ける
// 全体カードを出すかの見積もり(両方に効くので、自分に得な向きのときだけ点が上がる)。見るのは自分のカードと、相手の見えている札(捨て札・場)だけ
const cardAiScoreField = (db, st, p, card, cost, habit = null) => {
  const me = st.players[p], op = st.players[cardOther(p)];
  const mine = [...me.hand, ...me.deck, ...me.discard].map((n) => cardOf(db, n)).filter(Boolean);
  const theirs = op.discard.map((n) => cardOf(db, n)).filter(Boolean);
  const share = (list, f, d) => (list.length ? list.filter(f).length / list.length : d);
  const alive = (pl) => pl.mons.filter((m) => !m.ko);
  let v = -cost * 0.25;
  if (st.field) v += st.field.p === p ? -3 : 0.8; // 自分の全体カードは入れ替えない・相手のものは消すと得
  (card.effects || []).forEach((e) => {
    if (e.t === 'fieldDrawOnPlay') v += 0.9 * e.n;
    if (e.t === 'fieldDmg') v += e.n * (share(mine, (c) => e.kinds.includes(c.kind), 0.5) - share(theirs, (c) => e.kinds.includes(c.kind), 0.5)) * 4;
    if (e.t === 'fieldCost') v += e.n < 0 ? 0.6 : (op.guts.length - me.guts.length) * 0.2;
    if (e.t === 'fieldBanDmg') {
      const hit = (c) => ['pow', 'int'].includes(c.kind) && Number.isFinite(c.damage) && (e.max !== undefined ? c.damage <= e.max : c.damage >= e.min);
      v += (share(theirs, hit, 0.3) - share(mine, hit, 0.3)) * 4;
    }
    if (e.t === 'fieldMill') v += (me.deck.length > op.deck.length + 5 ? 1 : -1.5) + (habit && habit.mill ? (me.deck.length >= op.deck.length ? 2 : 0.5) * habit.mill : 0);
    if (e.t === 'fieldPurePride') v += (alive(op).filter((m) => !cardIsPureMon(m)).length - alive(me).filter((m) => !cardIsPureMon(m)).length) * 0.6;
    if (e.t === 'fieldBanKind') v += (share(theirs, (c) => e.kinds.includes(c.kind), 0.2) - share(mine, (c) => e.kinds.includes(c.kind), 0.2)) * 4;
    if (e.t === 'fieldType') v += (alive(me).filter((m) => m.type === e.type).length - alive(op).filter((m) => m.type === e.type).length) * 0.2;
    if (e.t === 'fieldBurn') v += (alive(me).length - alive(op).length) * 0.5 - 0.4;
    if (e.t === 'fieldGutsMax') v += (me.guts.length - op.guts.length) * 0.15;
  });
  return v;
};
const cardAiScoreAttack = (db, st, opt, policy) => {
  const p = st.active;
  const me = st.players[p];
  const { level } = policy;
  const habit = cardAiHabitNow(db, st, p, policy);
  const main = cardOf(db, me.hand[opt.hand[0]]);
  const cost = cardActionCost(db, st, p, me.hand, opt.hand, opt.type === 'attack' ? opt.mon : null);
  let score = 0;
  let hurts = true; // 相手にダメージが入る見込み(攻めの技だけ下で見直す)
  if (main.kind === 'fld') return cardAiScoreField(db, st, p, main, cost, habit) + (policy.fields && policy.fields.includes(main.name) && !(st.field && st.field.p === p) ? CARD_AI_FIELD_LIKE : 0);
  if (main.kind === 'spe') {
    (main.effects || []).forEach((e) => {
      if (e.t === 'heal' && opt.target) { const m = me.mons[opt.target.m]; score += Math.min(e.n, m.max - m.life) * 1.1; }
      if (e.t === 'draw') score += e.n * 0.9;
      if (e.t === 'peekHand') score += 0.4 * habit.disrupt;
      if (e.t === 'discardOpp' && st.players[cardOther(p)].hand.length > 0) score += 1.4 * habit.disrupt; // 相手の手札が0なら効き目が無い(2026-10-27 見回り)
      if (e.t === 'gutsGuard') score += st.players[cardOther(p)].hand.length >= 3 ? 0.4 : 0.1;
      // 区切り7
      if (e.t === 'revive') score += 4;
      // のりうつる: 戻す子が、この子より強い(最大ライフが大きい・手札に使える技が多い)ときだけ得。この子は KO になる
      if (e.t === 'possess' && opt.target && opt.mon >= 0) {
        const self0 = me.mons[opt.mon], back = me.mons[opt.target.m];
        const usable = (m) => me.hand.filter((_, i) => !opt.hand.includes(i)).map((n) => cardOf(db, n)).filter((c) => c && cardIsAttackKind(c.kind) && cardUsableBy(c, { ...m, ko: false })).length;
        score += (Math.min(self0.life, back.max) - self0.life) * 0.4 + (usable(back) - usable(self0)) * 0.7 + (back.max - self0.max) * 0.15 - 0.3;
      }
      if (e.t === 'cocoon') score += me.hand.some((n) => cardHasEff(cardOf(db, n), 'emerge')) ? 1 : -3;
      if (e.t === 'emerge') { const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null; const to = cardMonsterOf(db, opt.emerge || e.to); score += 2 + (m0 && to ? (to.life - m0.life) * 0.3 : 0); }
      if (e.t === 'fuse' && opt.fuse) { const to = cardMonsterOf(db, opt.fuse.no); score += to.life - (me.mons[opt.fuse.a].life + me.mons[opt.fuse.b].life) * 0.8 - 1; }
      // 区切り5
      if (e.t === 'gutsFromDiscardNow') score += Math.min(e.n, me.discard.length) * (me.guts.length < 4 ? 0.6 : 0.3); // 霊魂操作: 捨て札からガッツを作る(ガッツが少ないほど得)
      if (e.t === 'safe') { const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null; score += m0 && m0.life <= Math.ceil(m0.max / 2) ? 1.4 : 0.4; }
      if (e.t === 'form') score += 0.2;
      // 区切り4: 山札・手札・捨て札・ガッツ
      const oppP = st.players[cardOther(p)];
      if (e.t === 'choose') score += e.then === 'toHand' ? 1.3 : e.then === 'discardDraw2' ? 0.9 : 0.3;
      if (e.t === 'peekPick') score += 1.4 * habit.disrupt;
      if (e.t === 'rush') score += me.guts.length < 4 ? 1.6 : 0.2;
      if (e.t === 'lastWish') { const m0 = opt.mon >= 0 ? me.mons[opt.mon] : null; score += m0 ? Math.min(m0.life, me.discard.length) * 0.6 - 2.5 - (me.mons.filter((m) => !m.ko).length <= 1 ? 99 : 0) : -9; }
      if (e.t === 'gutsZeroBoth') score += (oppP.guts.length - me.guts.length) * 0.6;
      if (e.t === 'deckToGuts') score += me.deck.length <= 3 ? 1 : -3;
      if (e.t === 'oppHandToDeckBottom') score += 0.5 * habit.disrupt;
      if (e.t === 'gutsToDeckShuffle') score += me.deck.length < 6 ? me.guts.length * 0.5 : -1;
      if (e.t === 'selfHurt') { const t0 = opt.target ? me.mons[opt.target.m] : null; score += t0 && t0.life >= 3 ? 0.3 : -5; }
      if (e.t === 'oppGutsLoss') score += Math.min(e.n, oppP.guts.length) * 0.8 * habit.disrupt;
      if (e.t === 'refresh') score += me.hand.filter((_, i) => !opt.hand.includes(i)).map((n) => cardOf(db, n)).filter((c) => c && c.user !== 'breeder' && c.user !== 'any' && !me.mons.some((m) => !m.ko && cardUsableBy(c, m))).length * 0.6 - 0.4;
      if (e.t === 'millOpp') score += oppP.deck.length <= e.n ? 3 : 0.5;
      // 山札切れを狙う子(mill): 相手の山札が少ないほど、削る・引かせる手を高く見る(自分の山札のほうが多いときだけ)。自分の山札は長持ちさせる
      if (habit.mill) {
        const ahead = me.deck.length >= oppP.deck.length;
        const near = 1 + Math.max(0, 20 - oppP.deck.length) / 10;
        if (e.t === 'millOpp' && ahead) score += Math.min(e.n, oppP.deck.length) * 0.6 * near * habit.mill;
        if (e.t === 'oppDraw' && ahead) score += Math.min(e.n, oppP.deck.length) * 0.4 * near * habit.mill;
        if (e.t === 'gutsToDeckShuffle' && me.deck.length < oppP.deck.length + 3) score += me.guts.length * 0.3 * habit.mill;
      }
      if (e.t === 'discardBothHands') score += (oppP.hand.length - (me.hand.length - opt.hand.length)) * 0.6;
      // 区切り3: もう1回・何枚でも・攻撃できない・縛り・番を飛ばす
      const mine = opt.mon >= 0 ? me.mons[opt.mon] : null;
      const tmon = opt.target ? st.players[opt.target.p].mons[opt.target.m] : null;
      const attacksFor = (m) => (m ? me.hand.filter((_, i) => !opt.hand.includes(i)).map((n) => cardOf(db, n)).filter((c) => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardUsableBy(c, m) && c.guts <= me.guts.length - cost).length : 0);
      if (e.t === 'extraAttack') score += Math.min(1, attacksFor(mine)) * 1.6;
      if (e.t === 'extraAttackTarget' || e.t === 'unstunTarget') score += Math.min(1, attacksFor(tmon)) * 1.6;
      if (e.t === 'unlimitedAttacks') score += Math.min(3, attacksFor(mine)) * 0.9 - 0.4;
      if (e.t === 'breederUnlimited') score += me.hand.filter((n) => (cardOf(db, n) || {}).user === 'breeder').length * 0.7 - 0.3;
      if (e.t === 'liftTarget') score += 0.3;
      if (e.t === 'taunt') score += 0.9 * habit.disrupt;
      // もう止まっている子・もう飛ばすと決まっている番に重ねても、効き目が無い
      if (e.t === 'stunAllEnemies') { const live = st.players[cardOther(p)].mons.filter((m) => !m.ko && !(m.stunTurn > st.turn)).length; score += live ? live * 1.0 : -3; }
      // アクアドーム(ウンディーネ): 相手のガッツが2〜4のときだけ使う(設計書の測定でいちばん良かった仮の値。少ないと高くしても意味が薄く、多いと払えてしまう)
      if (e.t === 'costUpAll') { const op = st.players[cardOther(p)]; const g = op.guts.length; const nw = op.mons.filter((m) => !m.ko && cardMonType(m, st.turn + 1) !== 'water').length; score += g >= 2 && g <= 4 ? nw * 0.9 * habit.disrupt : -1.5; }
      // もう「次のターン攻撃できない」印が付いている子に重ねても効き目が無い(2026-10-27 見回り: EXPERT・MASTER で1試合に約0.3回)
      if (e.t === 'stunTarget' && tmon) score += tmon.stunTurn > st.turn ? -3 : 0.8 + (tmon.life / Math.max(1, tmon.max)) * 0.6;
      if (e.t === 'skipTurn') score += st.skip === cardOther(p) ? -3 : 3;
      if (e.t === 'rage' && mine) score += Math.max(0, ...me.hand.map((n) => cardOf(db, n)).filter((c) => c && (c.kind === 'pow' || c.kind === 'int') && cardUsableBy(c, mine)).map((c) => c.damage || 0)) * 0.35 - 0.6;
      // 友情の証: このターン、手札のほかの特殊技を0ガッツで出せる
      if (e.t === 'freeSpeThisTurn') score += me.hand.filter((_, i) => !opt.hand.includes(i)).map((n) => cardOf(db, n)).filter((c) => c && c.kind === 'spe' && c.user !== 'breeder' && !cardHasEff(c, 'attach')).reduce((s2, c) => s2 + (c.guts || 0) * 0.4, 0);
      if (e.t === 'charge') {
        const m = opt.mon >= 0 ? me.mons[opt.mon] : null;
        const big = m && !m.charge ? Math.max(0, ...me.hand.map((n) => cardOf(db, n)).filter((c) => c && e.kinds.includes(c.kind) && cardUsableBy(c, m)).map((c) => c.damage || 0)) : 0;
        score += big * 0.5;
      }
      if (e.t === 'forbidThisTurn') {
        const followUp = cardAttackOptions(db, st).filter((o) => o.type === 'attack' && cardOf(db, me.hand[o.hand[0]]).kind !== 'spe').length;
        score += followUp ? 1.5 * habit.disrupt : 0;
      }
    });
  } else {
    let dmg = cardBaseDamage(db, st, p, opt.mon, main, opt.hand.map((i) => cardOf(db, me.hand[i])).filter(Boolean));
    const mods = cardAttachMods(opt.hand.map((i) => cardOf(db, me.hand[i])).filter(Boolean));
    // カード投げ: 捨てた枚数を足す。捨てる札の値打ちを引く(だれも使えない札は安い。守りの札は高い)
    const toss = Array.isArray(opt.toss) ? opt.toss : [];
    if (toss.length) {
      const live = me.mons.filter((m) => !m.ko);
      score -= toss.map((i) => cardOf(db, me.hand[i])).reduce((a, c) => a + (!c ? 0.3 : c.user === 'breeder' ? 0.6 : !live.some((m) => cardUsableBy(c, m)) ? 0.15 : cardIsGuardKind(c.kind) ? 1.3 * habit.keepGuard : 1.0), 0); // 手札はあとでガッツにもなるので、捨てる値打ちは高め(0.7 だと4枚まとめて捨てがちだった)
    }
    dmg = (dmg + mods.add + toss.length) * mods.mult;
    const mon = opt.mon >= 0 ? me.mons[opt.mon] : null;
    if (main.user !== 'breeder') { dmg *= cardTurnMultOf(mon, st.turn, main.kind); if (mon && mon.charge && mon.charge.kinds.includes(main.kind)) dmg *= mon.charge.n; }
    const targets = opt.split ? opt.split.map((x, j) => (x > 0 ? { p: cardOther(p), m: j } : null)).filter(Boolean) : cardHasEff(main, 'area') ? cardAreaTargets(st, p, opt.mon, main) : [opt.target];
    let drained = 0; // ドレインで回復すると見込んだ合計(全員に当たる技でも、減っている分までしか回復しない)
    hurts = false; // 相手にダメージが1以上入る見込みがあるか(全体カードで0になる技は、狙う相手の良さも数えない)
    let kills = 0; // 倒せる相手の数(相手の最後の子まで倒せるなら、自分へのダメージは気にしない)
    const per = dmg / Math.max(1, main.damage || 1); // ショットガン: 割り振った点に、付けた札・倍の割合を掛ける
    targets.forEach((t) => {
      const tm = st.players[t.p].mons[t.m];
      let d = opt.split ? Math.round(opt.split[t.m] * per) : dmg;
      const mv = cardEff(main, 'multVs'); if (mv && cardMonType(tm, st.turn) === mv.type) d *= mv.n;
      // 全体カードのダメージの足し引き(興奮のるつぼ -2 など)も入れる。ルールと同じく最後に足す(2026-11-02 社長)
      if (d > 0) d = Math.max(0, d + cardFieldDmgAdd(st, main));
      if (cardHasEff(main, 'nonLethal')) d = Math.min(d, tm.life - 1);
      // とどめにならない技(加勢)をライフ1の子に撃っても0ダメージ。撃たない(2026-10-27 見回り)
      if (t.p !== p && d <= 0 && cardHasEff(main, 'nonLethal')) { score -= 2; return; }
      if (t.p !== p && d >= tm.life) kills += 1;
      if (t.p !== p && d > 0) hurts = true;
      // 影縛り: 名指しで当たりやすくなる見込み(半分)
      const ev = cardAiEvadeChance(db, st, p, main, t, level, mods.flags, mon) * (opt.hand.some((i) => cardHasEff(cardOf(db, me.hand[i]), 'attachBind')) ? 0.5 : 1);
      const half = cardHasEff(main, 'halfOnEvade') ? Math.ceil(d / 2) : 0;
      const exp = d * (1 - ev) + half * ev;
      const sign = t.p === p ? -1.3 : 1;
      score += sign * Math.min(exp, tm.life) * habit.attack;
      // ドレイン: 実際に減らしたライフの分だけ、減っている自分のライフまで回復する(2026-10-27 社長)
      if (cardHasEff(main, 'drain') && mon && t.p !== p) { const heal = Math.min(Math.min(exp, tm.life), Math.max(0, mon.max - mon.life - drained)); drained += heal; score += heal * 0.5; }
      if (t.p !== p && d >= tm.life) score += (1 - ev) * 4 * habit.finish;
      const gl = cardEff(main, 'gutsLossOnHit');
      // ダメージが0になる技は、「当たれば〜」の効果も出ないので数えない
      if (gl && t.p !== p && d > 0) score += (1 - ev) * (gl.n === 'all' ? st.players[t.p].guts.length : Math.min(gl.n, st.players[t.p].guts.length)) * 0.8 * habit.disrupt;
      if (cardHasEff(main, 'stunOnHit') && t.p !== p && d > 0) score += (1 - ev) * 1.2;
      // キュービの当てたときの効き目(当たる見込みぶん)
      if (t.p !== p && d > 0) {
        if (cardHasEff(main, 'toGutsOnHit')) score += (1 - ev) * (main.guts || 0) * 0.35 * habit.saveGuts; // この札がガッツに戻る
        if (cardHasEff(main, 'safeOnHit') && mon) score += (1 - ev) * (mon.life * 2 <= mon.max ? 1.4 : 0.6); // 次の自分のターンまでダメージ0
        const gfd = cardEff(main, 'gutsFromDiscard'); if (gfd) score += (1 - ev) * Math.min(gfd.n, me.discard.length) * 0.35 * habit.saveGuts; // 捨て札からガッツ
        if (cardHasEff(main, 'costUpOnHit')) score += (1 - ev) * (tm.costUp && tm.costUp.turn === st.turn + 1 ? 0 : 0.5) * habit.disrupt; // 水牢: 次のターンの技が重くなる(もう付いていれば効き目なし)
        if (cardHasEff(main, 'nextOwnCost') && mon) score += (1 - ev) * (me.hand.some((n2, j) => !opt.hand.includes(j) && (cardOf(db, n2) || {}).kind === 'int' && cardUsableBy(cardOf(db, n2), mon)) ? 0.8 : 0.3); // 次のかしこさ技が軽くなる
      }
    });
    if (targets.length > 1) score *= 1 + 0.15 * (habit.area - 1);
    if (cost >= 5) score *= 1 + 0.12 * (habit.big - 1);
    // 相手の残りを全部倒せる手は、自分も倒れても勝ち(同時に全滅=攻撃した側の勝ち)。自分へのダメージを引かない(2026-10-27 見回り: 相打ちで勝てるのに攻撃をやめていた)
    const winsNow = kills > 0 && kills >= st.players[cardOther(p)].mons.filter((m) => !m.ko).length;
    // 相手の最後の子まで倒せる手(当たれば勝ち)は、回避されそうでも、自分が傷つく技でも打つ(2026-11-02 社長「勝ちになる攻撃は打つ」)
    if (winsNow) score += CARD_AI_WIN_STRIKE_ADD;
    const sh = cardEff(main, 'selfDamageIfHit'); if (sh && mon && !winsNow) score -= sh.n * (mon.life <= sh.n ? 3 : 0.6);
    const si = mods.flags.selfIfHit; if (si && mon && !winsNow) score -= si * (mon.life <= si ? 3 : 0.6); // 捨て身
    const sa = cardEff(main, 'selfDamage'); if (sa && mon && !winsNow) score -= sa.n * (mon.life <= sa.n ? 3 : 0.6);
  }
  // ガッツを使いすぎると、相手の番に守れない(先読み1以上・くせ「守りを残す」「ガッツをためる」)
  const left = me.guts.length - cost;
  const cheapGuard = Math.min(9, ...me.hand.filter((_, i) => !opt.hand.includes(i)).map((n) => cardOf(db, n)).filter((c) => c && cardIsGuardKind(c.kind)).map((c) => c.guts));
  if (level.depth >= 1 && cheapGuard < 9 && left < cheapGuard) score -= 1.2 * habit.keepGuard;
  score -= cost * 0.12 * habit.saveGuts * (level.depth >= 2 ? 1.2 : 1);
  // 先読み2以上: 相手のいちばん強い子(残りライフあたりの火力)を先に落とす
  if (level.depth >= 2 && opt.target && opt.target.p !== p && hurts) {
    const tm = st.players[opt.target.p].mons[opt.target.m];
    score += (tm.max - tm.life) * 0.15 + (tm.life <= 3 ? 0.8 : 0);
  }
  return score;
};

// 狙われた子が受けるダメージを、ルール(cardResolveTarget)と同じ順で見込む: 回避 → 防御で減らす → 全体カードで足し引き → はね返す → 根性
//   add … これから出す守りで足される分 { evaded, reduce, reduceHalf, reduceAll, reflect, endure }。返す { dmg, back }
const cardAiFinalDamage = (db, st, add = {}) => {
  const pd = st.pending;
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const hit = cardHitTargetOf(st, pd);
  const target = st.players[hit.p].mons[hit.m];
  const aimed = st.players[tgt.p].mons[tgt.m];
  let dmg = (pd.shares ? cardShareOf(pd) : pd.base) * pd.mult;
  const mv = cardEff(main, 'multVs'); if (mv && cardMonType(target, st.turn) === mv.type) dmg *= mv.n;
  if (pd.takeMult) dmg *= pd.takeMult;
  const ar = cardEff(main, 'area');
  if (tgt.p !== pd.attacker && (!cardCanTarget(main, aimed, st.turn) || (ar && ar.only && cardMonType(aimed, st.turn) !== ar.only))) dmg = 0; // もう当たらない
  const atk = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const allOut = pd.evadeAll && tgt.p !== pd.attacker && !(!cardIsPureMon(target) && ((!!cardFieldEff(st, 'fieldPurePride') && atk && cardIsPureMon(atk)) || !!(pd.flags || {}).attachNoEvadeHybrid)); // みんな下がれ
  if (pd.evaded || allOut || add.evaded) dmg = cardHasEff(main, 'halfOnEvade') ? Math.ceil(dmg / 2) : 0;
  if (!cardHasEff(main, 'noBlockReduce') && !(pd.flags || {}).attachNoBlockReduce) {
    if (pd.reduceAll || add.reduceAll) dmg = 0;
    for (let k = Number(pd.reduceHalf || 0) + (add.reduceHalf ? 1 : 0); k > 0; k--) dmg -= Math.floor(dmg / 2);
    dmg = Math.max(0, dmg - pd.reduce - (add.reduce || 0));
  }
  if (dmg > 0) dmg = Math.max(0, dmg + cardFieldDmgAdd(st, main));
  let back = 0;
  const rf = add.reflect || pd.reflect;
  if (rf) { if (rf.keep) { back = Math.floor(dmg * rf.frac); dmg -= back; } else { back = dmg; dmg = 0; } }
  if (cardHasEff(main, 'nonLethal')) dmg = Math.max(0, Math.min(dmg, target.life - 1));
  if ((cardEndureOn(pd, hit.m) || (add.endure && hit.m === tgt.m)) && dmg >= target.life && target.life > 0) dmg = target.life - 1;
  if (target.safeUntil >= st.turn) dmg = 0;
  return { dmg, back };
};
const cardAiIncomingDamage = (db, st) => cardAiFinalDamage(db, st).dmg;
// 守りの番の画面に出す「受けるダメージ 前 → 後」(2026-10-27 社長「いくつからいくつとか、わかりやすい表記」)。
//   before … 守りを使わなかったら受けるダメージ / after … いま出した守りで受けるダメージ / cards … 出した守りの札
//   みんな下がれ(evadeAll)は狙われた子も回避する。かばう・身代わりで受ける子が替わったときは after を出さない(null)
const cardGuardPreview = (db, st) => {
  const pd = st && st.pending;
  if (!pd || !Array.isArray(pd.targets) || !pd.targets[pd.ti]) return null;
  const cards = Array.isArray(pd.guardCards) ? pd.guardCards.slice() : [];
  const clean = { ...pd, evaded: false, evadeAll: false, reduce: 0, reduceHalf: false, reduceAll: false, reflect: null, endure: false, cover: null, shield: null, takeMult: 0 };
  const before = cardAiFinalDamage(db, { ...st, pending: clean }).dmg;
  // まだ守りを出していないとき: 同じ攻撃で先に出した「みんな下がれ」「盾になる」がまだ効いている(前は元の数を出していた・2026-12-22)。by … 代わりに受けるモンスター
  const by = pd.shield !== null && pd.shield !== undefined ? pd.shield : null;
  if (!cards.length) { const now = pd.evadeAll || by !== null ? cardAiFinalDamage(db, st).dmg : before; return { before: now, after: now, cards, by }; }
  const moved = (pd.cover !== null && pd.cover !== undefined) || (pd.shield !== null && pd.shield !== undefined);
  const after = moved ? null : (pd.evadeAll ? cardAiFinalDamage(db, st, { evaded: true }).dmg : cardAiFinalDamage(db, st).dmg);
  return { before, after, cards, by };
};
// 守りの1枚を出したときの見込み。ルール(cardResolveTarget)と同じ決まりで数える。tools/card/card-ai-rule-sync-check.js が実際の結果と突き合わせる
//   返す: after(狙われた子が受けるダメージ)/ extra(ほかの得損)/ back(はね返すダメージ)/ cost(そのとき払うガッツ)
const cardAiGuardEstimate = (db, st, o, dmg) => {
  const pd = st.pending;
  const me = st.players[pd.defender];
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const target = st.players[cardHitTargetOf(st, pd).p].mons[cardHitTargetOf(st, pd).m];
  const c = cardOf(db, me.hand[o.hand]);
  let after = dmg;
  // 回避・防御・はね返す・根性は、ルールと同じ順で数える(防御でマイナスされない技・全体カードの足し引きも cardAiFinalDamage が見る)
  const re = cardEff(c, 'reduce'); const rf = cardEff(c, 'reflect');
  const add = { evaded: cardHasEff(c, 'evade') || cardHasEff(c, 'evadeAll'), reduce: re ? re.n : 0, reduceHalf: cardHasEff(c, 'reduceHalf'), reduceAll: cardHasEff(c, 'reduceAll'), reflect: rf ? { frac: rf.frac, keep: !!rf.keep } : null, endure: cardHasEff(c, 'endure') };
  const fin = (add.evaded || add.reduce || add.reduceHalf || add.reduceAll || add.reflect || add.endure) ? cardAiFinalDamage(db, st, add) : null;
  if (fin) after = fin.dmg;
  if (cardHasEff(c, 'cover') || cardHasEff(c, 'shield')) {
    const cm = me.mons[o.mon];
    after = target.life <= dmg && cm.life > dmg ? 0 : dmg; // 倒れそうな味方を、硬い子がかばう
  }
  // 区切り5
  let extra = 0;
  if (cardHasEff(c, 'redirect')) { const am = me.mons[o.to]; after = 0; extra -= Math.min(dmg, am.life) * 0.9 + (am.life <= dmg ? 5 : 0); }
  if (cardHasEff(c, 'evadeAll')) { extra += cardAiEvadeAllCovers(st, pd) * Math.min(3, dmg) * 0.6; }
  if (cardHasEff(c, 'noGutsLoss')) { const gl = cardEff(main, 'gutsLossOnHit'); extra += (gl ? (gl.n === 'all' ? me.guts.length : Math.min(gl.n, me.guts.length)) : 0) * 0.6; }
  if (cardHasEff(c, 'takeMult')) { after = dmg * 2; extra += 1.2; }
  if (cardHasEff(c, 'liftAllies') || cardHasEff(c, 'waterAll')) {
    const tmp = JSON.parse(JSON.stringify(target));
    if (cardHasEff(c, 'waterAll')) tmp.waterUntil = st.turn; else if (o.mon !== tgt.m) tmp.airUntil = st.turn + 1;
    const ar = cardEff(main, 'area');
    after = !cardCanTarget(main, tmp, st.turn) || (ar && ar.only && cardMonType(tmp, st.turn) !== ar.only) ? 0 : dmg;
  }
  const back = fin ? fin.back : 0;
  return { after, extra, back, cost: cardGuardCost(st, c), c };
};
// みんな下がれで、このあと狙われる子のうち一緒に回避できる子の数(純血のプライド・純血のスピードのとき、派生の子は外す)
const cardAiEvadeAllCovers = (st, pd) => {
  const atk = pd.mon >= 0 ? st.players[pd.attacker].mons[pd.mon] : null;
  const noHybrid = (!!cardFieldEff(st, 'fieldPurePride') && atk && cardIsPureMon(atk)) || !!(pd.flags || {}).attachNoEvadeHybrid;
  return pd.targets.slice(pd.ti + 1).filter((t) => t.p !== pd.attacker && !(noHybrid && !cardIsPureMon(st.players[t.p].mons[t.m]))).length;
};
// 守りの1枚に点を付ける(出さないなら pass)
// gopt … 戦術カード(82-card-tactics-core)から: only(守りの候補を絞る)・force(守れるなら、しきい値を見ずに守る)。無ければ今のまま
const CARD_AI_STACK_GUARD_MAX = 3; // 重ねて試す守りの枚数の上限
// 最後の1体が倒れる攻撃で、守りを何枚か続けて出せば負けないなら、その1枚目を返す(少ない枚数・払うガッツの少ない組から)。無ければ null
//   1枚ずつ見る cardAiChooseGuard は「1枚では倒れるのが変わらない守り」を外すので、重ねれば助かる所を見送っていた(2026-12-26 社長)
const cardAiStackGuard = (db, st, only = null) => {
  const q = st.pending.defender;
  let line = [{ s: st, head: null, paid: 0 }];
  for (let n = 1; n <= CARD_AI_STACK_GUARD_MAX && line.length; n++) {
    const next = [];
    let best = null;
    line.forEach((x) => {
      const hand = x.s.players[q].hand;
      const seen = new Set(); // 同じ番号の札は1回だけ試す
      cardGuardOptions(db, x.s).filter((o) => !only || only(o)).forEach((o) => {
        const key = `${hand[o.hand]}:${o.mon}`;
        if (seen.has(key)) return;
        seen.add(key);
        const s = cardApplyAction(db, x.s, o);
        if (!s) return;
        const y = { s, head: x.head || o, paid: x.s.players[q].guts.length - s.players[q].guts.length + x.paid };
        const end = cardAiSettle(db, s);
        if (end && (end.winner === null || end.winner === q)) { if (!best || y.paid < best.paid) best = y; } else if (s.pending && s.pending.defender === q) next.push(y);
      });
    });
    if (best) return best.head;
    line = next;
  }
  return null;
};
const cardAiChooseGuard = (db, st, policy, rand, gopt = null) => {
  const pd = st.pending;
  const q = pd.defender;
  const me = st.players[q];
  const habit = cardAiHabitNow(db, st, q, policy);
  // 生き残りが2体以下のときは、守りをためしに当てて「守らなければ負けないのに、守ると負ける」守り(肉を切らせて・かばう など)を外す
  const loseAfter = (a) => { try { const s = cardAiSettle(db, cardApplyAction(db, st, a)); return !!s && s.winner !== null && s.winner !== undefined && s.winner !== q; } catch (_) { return false; } };
  const few = me.mons.filter((m) => !m.ko).length <= 2;
  const passLoses = few && loseAfter({ type: 'pass' });
  const opts = cardGuardOptions(db, st).filter((o) => (!few || passLoses || !loseAfter(o)) && (!gopt || !gopt.only || gopt.only(o)));
  if (!opts.length) return { type: 'pass' };
  const main = cardOf(db, pd.main);
  const tgt = pd.targets[pd.ti];
  const target = st.players[cardHitTargetOf(st, pd).p].mons[cardHitTargetOf(st, pd).m];
  // もう全部はね返した攻撃・とどめにならない技(加勢)も cardAiFinalDamage が見込む(前カード部長の見回り 2026-10-27 の2行を取り込んだ)
  const dmg = cardAiIncomingDamage(db, st);
  if (dmg <= 0) return { type: 'pass' };
  // 守らないを選ぶこともある(2026-10-29 社長「場合によっては、ガードを残さない選択もあってよい」)。倒れる攻撃はいつもどおり守る
  const dies = target.life <= dmg;
  if (dies && passLoses && policy.level && policy.level.stackGuard && me.mons.filter((m) => !m.ko).length === 1 && opts.every(loseAfter)) {
    const stack = cardAiStackGuard(db, st, gopt && gopt.only);
    if (stack) return stack;
  }
  const guardsInHand = me.hand.filter((n) => cardIsGuardKind((cardOf(db, n) || {}).kind)).length;
  // とどめ向きの子: 次の自分の番に倒せる相手がいて、守るとそのガッツが足りなくなるなら、倒れない攻撃は受ける
  const opp = st.players[cardOther(q)];
  const finisher = me.hand.map((n) => cardOf(db, n)).filter((c) => c && cardIsAttackKind(c.kind) && c.kind !== 'spe' && me.mons.some((m) => !m.ko && cardUsableBy(c, m)) && opp.mons.some((t) => !t.ko && (c.damage || 0) >= t.life));
  const finishCost = finisher.length ? Math.min(...finisher.map((c) => cardFieldCostOf(st, c.guts || 0))) : null;
  let best = null;
  opts.forEach((o) => {
    const { after, extra, back, cost, c } = cardAiGuardEstimate(db, st, o, dmg);
    // 守っても倒れるのが変わらず、はね返し・まとめて回避などの得も無い守りは出さない(戦術カードの「守る」で必ず守るときも。2026-11-02 社長)
    if (target.life <= after && back <= 0 && extra - (cardHasEff(c, 'takeMult') ? 1.2 : 0) <= 0) return;
    const saved = Math.min(dmg, target.life) - Math.min(after, target.life);
    const ko = target.life <= dmg && target.life > after ? 5 : 0;
    const lostAll = cardHasEff(c, 'selfGutsAll') ? me.guts.length - cost : 0; // 緊急回避: 残りのガッツも全部なくなる
    let v = extra + saved * (0.6 + 0.4 * habit.keepGuard) + ko - (cost + lostAll) * 0.35 * habit.saveGuts + back * 0.6 + (cardAiAceHit(policy, me.hand, o.hand) ? 1.5 : 0);
    if (cardHasEff(c, 'toGutsAfterUse')) v += 0.35 * habit.saveGuts; // 九重神眼: 使ったらガッツに戻る(1つ軽い)
    // ガッツをためる子でも、ライフの半分以上を減らす攻撃は守る(2026-10-29 社長 案B: ききが払うガッツ2の守りを見送っていた)
    if (!dies && habit.saveGuts >= 1.3 && Math.min(dmg, target.life) * 2 >= target.life && saved > 0) v += (cost + lostAll) * 0.35 * habit.saveGuts + 1;
    if (!dies && finishCost !== null && habit.finish >= 1.3 && me.guts.length - cost - lostAll < finishCost && me.guts.length >= finishCost) v -= 2;
    // 守りの札が最後の1枚の子(守り ふつう)は、倒れない小さい攻撃には取っておく
    if (!dies && guardsInHand <= 1 && habit.keepGuard >= 0.55 && habit.keepGuard < 1.3 && Math.min(dmg, target.life) * 2 < target.life) v -= 0.8;
    if (!best || v > best.v) best = { v, o };
  });
  if (!best || (!(gopt && gopt.force) && best.v < 0.8 + rand() * 0.3)) return { type: 'pass' };
  return best.o;
};

// 手札をガッツへ: 使えない札(持ち主が KO)・使えそうにない重い札から。くせ「ガッツをためる」でためる量が増える
// gopt … 戦術カードから: count(この枚数だけ置く)・keepGuards(回避・防御の札を CARD_TACTIC_KEEP_GUARD_MAX 枚まで残す)。無ければ今のまま
// 手が詰まったとき(2026-11-02 社長「案A + 案B」・点検): その番に技もブリーダーのカードも1枚も使わず手札が5枚なら、ガッツが足りていても入れ替える。
//   守りの札は CARD_AI_STUCK_KEEP 枚(「守りを残す」の札なら CARD_TACTIC_KEEP_GUARD_MAX 枚)まで・切り札は残し、ほかの札をガッツへ(最低1枚)。
//   前は、ガッツがたまると手札を置かず、守りの札・付ける先の無い札で手札が埋まると、山札切れまで何もしない番が続いた(オートで挑むの不具合)
const cardAiChooseGuts = (db, st, policy, gopt = null) => {
  const p = st.active;
  const me = st.players[p];
  const habit = cardAiHabitNow(db, st, p, policy);
  const target = Math.round(3 + 1.6 * habit.saveGuts);
  const need = Math.max(0, target - me.guts.length);
  const keep = (no) => {
    const c = cardOf(db, no);
    if (!c) return -9;
    const usable = c.user === 'breeder' || me.mons.some((m) => !m.ko && cardUsableBy(c, m)); // 倒れた子しか使えない札は使えない
    if (!usable) return -10;
    // 使える守りは、攻めの札よりなるべく残す(2026-11-02 社長「防御系ガンガン捨てるくせに、もう死んでるモンスターのカードは残したりする」)
    if (cardIsGuardKind(c.kind)) return 2 * habit.keepGuard - c.guts * 0.2 + CARD_AI_GUARD_KEEP_ADD;
    // 付ける札は、手札に付ける先(場の子が使える攻めの技)が無ければ先にガッツへ
    const noHost = cardHasEff(c, 'attach') && !me.hand.some((n2) => n2 !== no && (() => { const h = cardOf(db, n2); return !!h && cardIsAttackKind(h.kind) && h.kind !== 'spe' && me.mons.some((m) => !m.ko && cardUsableBy(h, m)); })());
    const value = (c.damage || 1) * 0.5 - Math.max(0, cardFieldCostOf(st, c.guts || 0) - (me.guts.length + 2)) * 0.8 - (noHost ? 2 : 0);
    // 場の全体カードで使えない技(必殺技の封印・応酬・がんじがらめ)は、場が替わるまで使えない。使える札より先にガッツへ
    //   (2026-11-04 社長「必殺技の封印を使われてるのに、威力が高い技を温存して、ほかをガッツにする」)。
    //   場は、どちらかが別の全体カードを置くまで残る。自分の手札に全体カードがあれば外せる見込みがあるので、少しだけ残す
    if (cardAiFieldBlocked(db, st, p, no)) return CARD_AI_BLOCKED_KEEP + (me.hand.some((n2) => n2 !== no && (cardOf(db, n2) || {}).kind === 'fld') ? value * CARD_AI_BLOCKED_HOPE : 0);
    return value;
  };
  // 切り札(policy.aces・みんなのデッキ)はガッツにしない(手札に残す)。aces が無ければ今と同じ
  const aceKeep = (no) => (policy && Array.isArray(policy.aces) && policy.aces.includes(no) ? 10 : 0);
  const ks = me.hand.map((no, i) => ({ i, k: keep(no) + (keep(no) > -9 ? aceKeep(no) : 0), g: cardIsGuardKind((cardOf(db, no) || {}).kind) }));
  // 守りの札を1枚は手元に残す(2026-10-29 社長「ガード軽視が目立つ」: 守りの札を全部ガッツにして、次の相手の番に守れない)
  //   いちばん残したい守りの札を、攻めの札より後(ガッツにしない側)へ回す
  //   守りを残すくせが低い子(みゅあ)も1枚は残す。残さないと NORMAL 62→50%・MASTER 48→35% に落ちた(2026-10-29 小さく測った)。
  //   みゅあの「守らない」は、攻撃を受けたときの選び方(cardAiChooseGuard・守りを残すくせ 0.2)で出る
  const guardKeep = ks.filter((x) => x.g && x.k > -9).sort((a, b) => b.k - a.k)[0];
  if (guardKeep) guardKeep.k += 3 + habit.keepGuard;
  const order = ks.sort((a, b) => a.k - b.k);
  const pick = [];
  order.forEach((o) => { if (o.k <= -9) pick.push(o.i); });
  for (const o of order) { if (pick.length >= Math.max(need, pick.length) || me.hand.length - pick.length <= 1) break; if (!pick.includes(o.i)) pick.push(o.i); }
  if (gopt && Number.isInteger(gopt.count)) {
    pick.splice(0, pick.length, ...order.map((o) => o.i).slice(0, gopt.count));
  }
  if (gopt && gopt.keepGuards) {
    // 守りの札は、いちばん残したい物から CARD_TACTIC_KEEP_GUARD_MAX 枚までガッツにしない(4枚目からはふだんどおり)
    const keepSet = new Set(order.filter((o) => o.g && o.k > -9).sort((a, b) => b.k - a.k).slice(0, CARD_TACTIC_KEEP_GUARD_MAX).map((o) => o.i));
    for (let k = pick.length - 1; k >= 0; k--) if (keepSet.has(pick[k])) pick.splice(k, 1);
  }
  const live = me.mons.filter((m) => !m.ko);
  const idle = !me.breederUsed && me.mons.every((m) => !m.attacks);   // この番に技もブリーダーのカードも使っていない
  if (live.length && me.hand.length >= CARD_BATTLE_HAND_MAX && idle && pick.length === 0) {
    const keepN = gopt && gopt.keepGuards ? CARD_TACTIC_KEEP_GUARD_MAX : CARD_AI_STUCK_KEEP;
    const keepG = new Set(order.filter((o) => o.g && o.k > -9).sort((a, b) => b.k - a.k).slice(0, keepN).map((o) => o.i));
    const isAce = (i) => policy && Array.isArray(policy.aces) && policy.aces.includes(me.hand[i]);
    // 決めた枚数より多い守りの札は、全部ガッツへ。守り以外は、いちばん残したい1枚だけ手元に残す(order は残したくない順)
    const tossG = order.filter((o) => o.g && !keepG.has(o.i) && !isAce(o.i)).map((o) => o.i);
    const tossO = order.filter((o) => !o.g && !isAce(o.i)).map((o) => o.i);
    pick.push(...tossG, ...tossO.slice(0, Math.max(tossG.length ? 0 : 1, tossO.length - 1)));
  }
  const gm = cardFieldEff(st, 'fieldGutsMax'); // 長期戦の予感
  // 山札切れを自分から呼ばない(2026-10-27 あつさん「山札を気にせず負ける」):
  //   次の自分の番に引く枚数(手札が5枚なら1枚・それ未満なら5枚まで)が山札より多くなるほど、手札をガッツにしない
  return { type: 'guts', hand: (gm ? pick.slice(0, gm.n) : pick).slice(0, policy.playerRole ? 99 : cardAiGutsCap(me)) };
};
// 場の全体カードで、この札がいま使えないか(使える子全員で。ブリーダーのカードはブリーダーとして)。攻めの技・特殊技だけを見る
const cardAiFieldBlocked = (db, st, p, no) => {
  const c = cardOf(db, no);
  if (!st.field || !c || !cardIsAttackKind(c.kind)) return false;
  const me = st.players[p];
  const at = me.hand.indexOf(no);
  const idxs = at >= 0 ? [at] : [];
  if (c.user === 'breeder') return cardFieldBanned(db, st, p, -1, c, idxs);
  const users = me.mons.map((m, mi) => ({ m, mi })).filter(({ m }) => !m.ko && cardUsableBy(c, m));
  return users.length > 0 && users.every(({ mi }) => cardFieldBanned(db, st, p, mi, c, idxs));
};
const CARD_AI_BLOCKED_KEEP = -1.5;    // 場で使えない技の「残したさ」(使える札よりガッツにしやすく。使えない札(-10)よりは残す)
const CARD_AI_BLOCKED_HOPE = 0.3;     // 自分の手札に全体カードがあって、場を替えられる見込みがあるとき、元の値打ちのうち残す割合
const CARD_AI_GUARD_KEEP_ADD = 1.5;   // ガッツにする札を選ぶとき、使える守りの札に足す「残したさ」(2026-11-02 社長「防御系ガンガン捨てる」)
const CARD_AI_STUCK_KEEP = 2;           // 手が詰まった番に残す守りの札
const CARD_TACTIC_KEEP_GUARD_MAX = 3;   // 戦術カード「守りのカードを3枚まで残す」の枚数
// ガッツにしてよい枚数の上限(次の番に引く枚数が山札を超えないように)。山札が5枚以上あれば上限なし
const cardAiGutsCap = (me) => (me.deck.length >= CARD_BATTLE_HAND_MAX ? 99 : Math.max(0, me.hand.length - (CARD_BATTLE_HAND_MAX - me.deck.length)));

// ---- 自分で負けにいく手を選ばない(2026-10-27 遊ぶ人の声。カード部の割り当て) ----
// ソラシドさん「最後の1体しかいないのに自爆して負ける」・あつさん「山札を気にせず負ける」。
// 危ない部品を持つ手だけ、ためしに打って(相手は守らない・選ぶ段は先頭)、次のどれかになる手は選ばない(どの強さでも。雑な手のときも)
//   ・その手で自分のモンスターが全員倒れて負ける(相手も同時に全滅して勝てるなら選んでよい。攻撃した側の勝ち・ルール⑧)
//   ・その手で山札が減り、次の自分の番に引く枚数より山札が少なくなる(もともと足りないときは、その手のせいではないので数えない)
// 当たれば勝ちになる攻撃に足す点(2026-11-02 社長)
const CARD_AI_WIN_STRIKE_ADD = 3;
// その手で、相手が守らなければ勝つか(相手の最後の子まで倒せる)。p … 手を出す人
const cardAiWinsBy = (db, st, opt, p = st.active) => {
  if (!opt || opt.type !== 'attack') return false;
  try { const s = cardAiSettle(db, cardApplyAction(db, st, opt)); return !!s && s.winner === p; } catch (_) { return false; }
};
const CARD_AI_RISKY_EFFS = ['selfDamage', 'selfDamageIfHit', 'selfDamageIfEvaded', 'attachSelfIfHit', 'lastWish', 'selfHurt', 'fuse',
  'draw', 'deckToGuts', 'rush', 'refresh', 'choose', 'fieldMill', 'fieldDrawOnPlay', 'fieldBurn'];
const cardAiDrawNeed = (pl) => (pl.hand.length >= CARD_BATTLE_HAND_MAX ? 1 : CARD_BATTLE_HAND_MAX - pl.hand.length);
const cardAiSettle = (db, st) => {
  let s = st;
  for (let i = 0; i < 40 && s && s.winner === null; i++) {
    let a = null;
    if (s.pendingPray) a = { type: 'pray' };
    else if (s.pendingReveal) a = { type: 'reveal' };
    else if (s.pendingChoice) a = { type: 'choose', pick: s.pendingChoice.cands[0] };
    else if (s.pendingDiscard) a = { type: 'discard', hand: s.players[s.pendingDiscard.p].hand.map((_, k) => k).slice(0, s.pendingDiscard.n) };
    else if (s.pending) a = { type: 'pass' };
    if (!a) break;
    s = cardApplyAction(db, s, a) || null;
  }
  return s;
};
// その手で自分から負けるか(true なら選ばない)。p … 手を出す人
const cardAiLosesBy = (db, st, opt, p = st.active, policy = null) => {
  if (!opt || !Array.isArray(opt.hand) || (opt.type !== 'attack' && opt.type !== 'breeder')) return false;
  const me = st.players[p];
  const risky = opt.hand.some((i) => { const c = cardOf(db, me.hand[i]); return c && (c.effects || []).some((e) => CARD_AI_RISKY_EFFS.includes(e.t)); });
  if (!risky) return false;
  let s;
  try { s = cardAiSettle(db, cardApplyAction(db, st, opt)); } catch (_) { return false; }
  if (!s) return false;
  if (s.winner !== null && s.winner !== undefined) return s.winner !== p;
  const after = s.players[p];
  if (!(policy && policy.playerRole) && after.deck.length < me.deck.length && after.deck.length < cardAiDrawNeed(after) && me.deck.length >= cardAiDrawNeed(me)) return true;
  return false;
};

// 影縛りを付けた手に、名指しする守りの名前を入れる。手札を読む難易度は相手の手札の守り、
//   ほかは相手の捨て札でいちばん多い守り(見えている札だけ)、無ければ狙う子が使える回避の札
const cardAiFillBind = (db, st, o, policy) => {
  if (!o || !Array.isArray(o.hand)) return o;
  const me = st.players[st.active];
  if (!o.hand.some((i) => cardHasEff(cardOf(db, me.hand[i]), 'attachBind'))) return o;
  const opp = st.players[cardOther(st.active)];
  const tmon = o.target && o.target.p !== st.active ? opp.mons[o.target.m] : opp.mons.find((m) => !m.ko);
  const guardName = (no) => { const c = cardOf(db, no); return c && c.ready && cardIsGuardKind(c.kind) && (!tmon || c.user === 'any' || cardUsableBy(c, tmon)) ? c.name : null; };
  const seen = (policy.level.readHand ? opp.hand : opp.discard).map(guardName).filter(Boolean);
  const count = {}; seen.forEach((n) => { count[n] = (count[n] || 0) + 1; });
  let name = Object.keys(count).sort((a, b) => count[b] - count[a] || (a < b ? -1 : 1))[0];
  if (!name) name = Object.values(db.cards).filter((c) => c.ready && cardHasEff(c, 'evade') && (!tmon || cardUsableBy(c, tmon))).map((c) => c.name).sort()[0] || cardBindNames(db)[0];
  return { ...o, bind: name };
};

// 次の1手を選ぶ(★差し替えられる口。別の考え方を差すときは、同じ形 (db, st, policy, rand) → 操作 で渡す)
// 付ける札が何も変えない手か(2026-10-27 観戦の記録: ドラがカララギマンゴーにジョイのサポートを付けて2枚出していた。社長が案A＋Bを選んだ)
//   助手(cardAiChooseAction)は選ばない・画面(84)は組み合わせのボタンに出さない。どちらもこの関数で決める(ルールでは出してよい手のまま)
//   o … cardAttackOptions の手1つ(st.active の手札で見る)。むだと見るのは次の2つ
//   ・払うガッツを減らすだけの札(ジョイのサポート・光合成・団結・急襲)で、外しても払うガッツが同じか少ない
//   ・純血のスピードを、狙う相手に純血でない子がいない技に付ける
const CARD_COST_ONLY_EFFS = ['attach', 'attachFree', 'attachCost', 'attachCostHalf'];
const cardAttachUseless = (db, st, o) => {
  const p = st.active;
  const me = st.players[p];
  if (!o || (o.type !== 'attack' && o.type !== 'breeder') || !Array.isArray(o.hand) || o.hand.length < 2) return false;
  const main = cardOf(db, me.hand[o.hand[0]]);
  if (!main) return false;
  const targets = (cardHasEff(main, 'area') ? cardAreaTargets(st, p, o.mon, main) : o.target ? [o.target] : []).filter((t) => t.p !== p);
  const cost = cardActionCost(db, st, p, me.hand, o.hand, o.type === 'attack' ? o.mon : null);
  return o.hand.slice(1).some((i) => {
    const c = cardOf(db, me.hand[i]);
    if (!c) return false;
    const effs = (c.effects || []).map((e) => e.t);
    if (effs.length && effs.every((t) => CARD_COST_ONLY_EFFS.includes(t))) return cardActionCost(db, st, p, me.hand, o.hand.filter((x) => x !== i), o.type === 'attack' ? o.mon : null) <= cost;
    if (cardHasEff(c, 'attachNoEvadeHybrid') && targets.length && !targets.some((t) => !cardIsPureMon(st.players[t.p].mons[t.m]))) return true;
    return false;
  });
};
// 攻撃の候補(自分で負けにいく手は、どの強さでも選ばない。付けても何も変わらない札は付けない。外すと手が無くなるときは元のまま)
const cardAiAttackChoices = (db, st, policy) => {
  const opts0 = cardAttackOptions(db, st).filter((o) => !cardAiLosesBy(db, st, o, st.active, policy));
  const useful = opts0.filter((o) => !cardAttachUseless(db, st, o));
  return useful.length ? useful : opts0;
};
const cardAiAttackScored = (db, st, opts, policy) => opts.map((o) => ({ o, s: cardAiScoreAttack(db, st, o, policy) + (cardAiAceHit(policy, st.players[st.active].hand, o.hand) ? 2 : 0) })).sort((a, b) => b.s - a.s);
// ===== 先読み(MASTER を超える段。登録デッキの GRAND MASTER・HELL・LEGEND。2026-10-30 社長「マスター超えとかいったりできない?」) =====
// 攻める段で、点の高い手 K 個と「攻め終わり」を、それぞれ実際に当ててみて、その先を H 手番ぶん MASTER の打ち方で R 回進め、
// 場がいちばん良くなる手を選ぶ。先の山札の順は知らないことにする(試す前に両方の山札を混ぜ直す。ずるをしない)。
// policy.search … { k, r, h, eval } / 助手と対戦(cardAiPolicy)には付かない。付けるのは 82-card-share-core の cardSharePolicy だけ
// 1回の判断で試しに進める手の数に上限を持たせる(スマホで重くしない)。上限に届いたら、そこまでの結果で選ぶ
const CARD_AI_SEARCH_STEP_MAX = 1500;
// 先読みの見積もりに足す MASTER の点の重み(2026-11-02 社長 ウ「先読みの見積もりを MASTER の点の付け方にそろえる」)
const CARD_AI_SEARCH_PRIOR = 2;
const CARD_AI_SEARCH_MILL_W = 0.5;
// 先読みの候補で、当たった戦術カードの行の手に足す点(行は「強く勧める」。2026-11-03 社長 D)
const CARD_AI_SEARCH_HINT_ADD = 1;
const cardAiSearchLife = (st, p) => { let a = 0, b = 0; st.players[p].mons.forEach((m) => { if (!m.ko) a += Math.max(0, m.life); b += m.max; }); return b ? a / b : 0; };
// 場の良さ(大きいほど me に良い)。'alive' … 残っているモンスターの数とライフを重く見る(LEGEND)
const cardAiSearchEval = (st, me, kind, mill = 0) => {
  if (st.winner === me) return 100;
  if (st.winner !== null) return -100;
  const op = cardOther(me), P = st.players[me], O = st.players[op];
  // 持久型(山札切れで勝つくせ)は、山札の残りの差も見る(MASTER の点が山札を削る手を高く見るのとそろえる。2026-11-02 社長 ウ)
  const deck = mill ? CARD_AI_SEARCH_MILL_W * mill * (P.deck.length - O.deck.length) : 0;
  if (kind === 'alive') {
    const alive = (x) => x.mons.filter((m) => !m.ko).length;
    return deck + 12 * (alive(P) - alive(O)) + 8 * (cardAiSearchLife(st, me) - cardAiSearchLife(st, op)) + 0.4 * (P.hand.length - O.hand.length) + 0.4 * (P.guts.length - O.guts.length);
  }
  return deck + 10 * (cardKoCount(st, me) - cardKoCount(st, op)) + 4 * (cardAiSearchLife(st, me) - cardAiSearchLife(st, op)) + 0.3 * (P.hand.length - O.hand.length);
};
const cardAiSearchShuffle = (list, rand) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } };
const cardAiSearchRollout = (db, st0, act, me, pols, rand, cfg, budget) => {
  const s1 = cardClone({ ...st0, log: [], events: [] });
  s1.players.forEach((pl) => cardAiSearchShuffle(pl.deck, rand));
  let st = cardApplyAction(db, s1, act);
  if (!st) return -999;
  const t0 = st.turn;
  while (st.winner === null && st.turn < t0 + cfg.h && budget.left > 0) {
    budget.left -= 1;
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    let a = cardAiChooseAction(db, st, pols[who], rand);
    let n = a && cardApplyAction(db, st, a);
    if (!n) { a = st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : st.phase === 'guts' ? { type: 'guts', hand: [] } : null; n = a && cardApplyAction(db, st, a); if (!n) break; }
    st = n; st.log = [];
  }
  return cardAiSearchEval(st, me, cfg.eval, cfg.mill || 0);
};
let _cardAiSearchFoe = null; // 先読みの中で相手が打つ考え方(くせの無い MASTER)
const cardAiSearchPick = (db, st, scored, policy, rand) => {
  const cfg = policy.search;
  const me = st.active;
  const me0 = st.players[st.active];
  const skip = new Set(policy.searchSkip || []);
  const ok = (o) => !(o.type === 'attack' && skip.has(o.mon)) && !(policy.searchNoBreeder && (o.type === 'breeder' || o.hand.some((i) => (cardOf(db, me0.hand[i]) || {}).user === 'breeder')));
  scored = scored.filter((x) => ok(x.o));
  // 勝ちの一撃は先読みせずに打つ(2026-11-03 社長 C)
  const winNow = scored.find((x) => cardAiWinsBy(db, st, x.o));
  if (winNow) return cardAiFillBind(db, st, winNow.o, policy);
  const top = scored.slice(0, cfg.k).filter((x) => x.s > 0.3);
  // 当たった戦術カードの行の手(強く勧める手)も候補に入れ、MASTER の点に少し足して比べる
  const hint = policy.searchHint || null;
  const same = (a, o) => a && o && a.type === o.type && a.mon === o.mon && JSON.stringify(a.hand) === JSON.stringify(o.hand) && JSON.stringify(a.target || null) === JSON.stringify(o.target || null);
  const hintAt = hint && hint.type !== 'endAttacks' ? scored.find((x) => same(hint, x.o)) : null;
  if (hintAt && !top.includes(hintAt)) top.push(hintAt);
  const cands = top.map((x) => cardAiFillBind(db, st, x.o, policy));
  cands.push({ type: 'endAttacks' });
  const prior = top.map((x) => x.s + (x === hintAt ? CARD_AI_SEARCH_HINT_ADD : 0)).concat([0.3 + (hint && hint.type === 'endAttacks' ? CARD_AI_SEARCH_HINT_ADD : 0)]);
  if (!_cardAiSearchFoe) _cardAiSearchFoe = cardAiPolicy('kyuko', 'master', { noTactics: true });
  const self = { ...policy, search: null, gambit: null };
  const pols = [null, null]; pols[me] = self; pols[cardOther(me)] = _cardAiSearchFoe;
  const budget = { left: CARD_AI_SEARCH_STEP_MAX };
  const ecfg = { ...cfg, mill: (policy.habit && policy.habit.mill) || 0 };
  let best = cands[0], bestV = -Infinity;
  for (let i = 0; i < cands.length && budget.left > 0; i++) {
    let v = 0, n = 0;
    for (let r = 0; r < cfg.r && budget.left > 0; r++) { v += cardAiSearchRollout(db, st, cands[i], me, pols, rand, ecfg, budget); n += 1; }
    if (!n) break;
    // 先の場の良さに、MASTER の点(その手の点)も足して比べる。先読みで大きく良くなる手のときだけ、MASTER の手を変える(2026-11-02 社長 ウ)
    v = v / n + CARD_AI_SEARCH_PRIOR * prior[i] + (i === 0 ? 0.5 : 0); // 並んだときは、もとの点がいちばん高い手
    if (v > bestV) { bestV = v; best = cands[i]; }
  }
  // 選んだ手が行の手なら、その戦術カードを光らせる(記録にも残る)
  if (hintAt && best === cands[top.indexOf(hintAt)] && typeof cardTacticLastWhy !== 'undefined') cardTacticLastWhy = policy.searchHintWhy || null;
  return best;
};
const cardAiChooseAction = (db, st, policy, rand = Math.random) => {
  // おいのり: 相手が出した全体カードは、相手に都合のよいものとみて、持っていれば無くす(雑な手のときは出し忘れる)
  if (st.pendingPray) { const use = cardPrayOptions(db, st).find((o) => o.hand); return use && rand() >= (policy.level.sloppy || 0) ? use : { type: 'pray' }; }
  if (st.pendingReveal) return { type: 'reveal' };
  if (st.pendingChoice) {
    // 選ぶ段: 手に入れる・山札へ戻すなら強い札、手札から出すなら要らない札、相手に捨てさせるなら相手の強い札
    const ch = st.pendingChoice;
    const me = st.players[ch.p];
    const list = ch.then === 'oppDiscard' ? st.players[cardOther(ch.p)].hand : ch.src === 'hand' ? me.hand : me.discard;
    const worth = (no) => { const c = cardOf(db, no); if (!c) return -9; const usable = c.user === 'breeder' || c.user === 'any' || me.mons.some((m) => !m.ko && cardUsableBy(c, m)); return (usable ? 1 : -3) + (c.damage || 0) * 0.5 + (cardIsGuardKind(c.kind) ? 1.5 : 0) - Math.max(0, c.guts - me.guts.length) * 0.3; };
    const best = ch.cands.slice().sort((a, b) => (ch.then === 'toDeckShuffleDraw' || ch.then === 'discardDraw2' ? worth(list[a]) - worth(list[b]) : worth(list[b]) - worth(list[a])) || a - b)[0];
    return { type: 'choose', pick: best };
  }
  if (st.pendingDiscard) {
    const q = st.pendingDiscard.p;
    const hand = st.players[q].hand;
    // 捨てる側が選ぶ: いちばん要らない札から
    const order = hand.map((no, i) => ({ i, g: (cardOf(db, no) || {}).guts || 0 })).sort((a, b) => b.g - a.g).map((o) => o.i);
    return { type: 'discard', hand: order.slice(0, st.pendingDiscard.n) };
  }
  if (st.phase === 'setup') {
    const q = cardOther(st.first);
    const hand = st.players[q].hand;
    const order = hand.map((no, i) => ({ i, g: (cardOf(db, no) || {}).guts || 0 })).sort((a, b) => b.g - a.g).map((o) => o.i);
    return { type: 'setupGuts', hand: order.slice(0, CARD_BATTLE_SETUP_GUTS_MAX) };
  }
  const sloppy = rand() < (policy.level.sloppy || 0);
  // 勝ちの一撃(相手の最後の子まで倒せる攻撃)は、どの段でも、戦術カードの行より先に打つ(2026-11-03 社長 C)。
  //   相手の残りが2体以下のときだけ試す(重くしない)
  if (st.phase === 'main' && !st.pending && st.players[cardOther(st.active)].mons.filter((m) => !m.ko).length <= 2) {
    const win = cardAiAttackChoices(db, st, policy).find((o) => cardAiWinsBy(db, st, o));
    if (win) return cardAiFillBind(db, st, win, policy);
  }
  // 戦術カード(みんなのデッキ・82-card-tactics-core)。並びが無い・雑な手のときは今のまま
  if (!sloppy && policy.gambit && typeof cardTacticDecide === 'function') {
    const tac = cardTacticDecide(db, st, policy);
    if (tac && tac.act) return tac.act;
    if (tac && tac.policy) policy = tac.policy;
  }
  if (st.pending) return sloppy ? { type: 'pass' } : cardAiChooseGuard(db, st, policy, rand);
  if (st.phase === 'guts') {
    if (!sloppy) return cardAiChooseGuts(db, st, policy);
    const me = st.players[st.active], hand = me.hand;
    const gm = cardFieldEff(st, 'fieldGutsMax');
    // 雑な手でも、もう出せない札(倒れた子の札)は先にガッツへ。使える守りはでたらめに捨てない(2026-11-02 社長)
    const dead = (i) => { const c = cardOf(db, hand[i]); return !c || (c.user !== 'breeder' && !me.mons.some((m) => !m.ko && cardUsableBy(c, m))); };
    const isGuard = (i) => cardIsGuardKind((cardOf(db, hand[i]) || {}).kind);
    const idx = hand.map((_, i) => i);
    const pickS = [...idx.filter(dead), ...idx.filter((i) => !dead(i) && !isGuard(i) && rand() < 0.4)];
    return { type: 'guts', hand: pickS.slice(0, Math.min(gm ? gm.n : 99, policy.playerRole ? 99 : cardAiGutsCap(me))) };
  }
  const opts = cardAiAttackChoices(db, st, policy);
  if (!opts.length) return { type: 'endAttacks' };
  if (sloppy) {
    // 雑な手の番でも、当たれば勝ちの一撃があれば打つ(2026-11-02 社長「勝ちになる攻撃は打つ」)
    const win = opts.find((o) => cardAiWinsBy(db, st, o));
    if (win) return cardAiFillBind(db, st, win, policy);
    return rand() < 0.25 ? { type: 'endAttacks' } : cardAiFillBind(db, st, opts[Math.floor(rand() * opts.length)], policy);
  }
  const scored = cardAiAttackScored(db, st, opts, policy);
  if (policy.search) return cardAiSearchPick(db, st, scored, policy, rand);
  if (scored[0].s <= 0.3) return { type: 'endAttacks' };
  if (rand() < policy.level.whim) {
    const pool = scored.filter((x) => x.s > 0.3).slice(0, 3);
    return cardAiFillBind(db, st, pool[Math.floor(rand() * pool.length)].o, policy);
  }
  return cardAiFillBind(db, st, scored[0].o, policy);
};

// ---- 助手のデッキ(5-5) ----
// kit … 元のスターターをそのまま使う / build … 3体を決めて、くせに合わせてカードを選ぶ
// HARD より上は、同じ3体で組み直す(HARD は第1弾のカードだけ・EXPERT と MASTER は全部の弾)
// field … 助手ごとの全体カード(HARD から2枚ずつ入れる。第2弾より後の札は、弾の制限が外れる EXPERT から)。
//   入れたい度の点だけで組むと全体カードは入らなかった(2026-10-30 社長「助手ごとに入れる」)
// prefer … 助手らしさの札(HARD から3枚ずつ。その3体で使えるものだけ入る)
// ★3体はここでは決めない。好きな子(CARD_AI_FAVORITE)とその仲間から cardAiPickTrio が毎試合選ぶ
//   (前はきゅうこ・あつ・ソラシドに monsters を書いていたが、どこからも読まれていなかったので消した。2026-11-01 点検)
// 育つ助手の型(2026-11-08 社長「助手の相談の答えで、助手と対戦のデッキの中身が変わる。強さの段・ごほうびは同じ」・助手部キズナとすり合わせ)
//   'attack' 攻め / 'guard' 守り / 'normal' ふつう(今のデッキとまったく同じ)。8人とも同じ3つ
//   型はデッキを組むときのくせ(CARD_AI_HABITS)へ掛ける倍率。prefer・field は今のまま(えるびんだけは型が今の variants に当たる)
//   型を渡すのは 84 の助手と対戦だけ(82 の中から助手ライフの口は読まない。サーバの杯で同じ 82 が動くため)
const CARD_AI_STYLE_IDS = Object.freeze(['attack', 'guard', 'normal']);
//   mul … 掛ける倍率 / add … 足す数(もとのくせが小さい助手でも型の色が出るように。みゅあの守り 0.2 は掛け算ではほとんど動かなかった)
const CARD_AI_STYLE_TUNE = Object.freeze({
  attack: { mul: { attack: 1.3, keepGuard: 0.75, big: 1.1 } },   // 攻め: 攻撃の札を多めに、守りは少なめ
  guard: { add: { keepGuard: 0.3 }, mul: { attack: 0.95 } },      // 守り: 守りの札を多めに(強くしすぎると攻め手が足りず弱くなる。2026-11-08 測った)
});
// 助手のデッキの型の名前(2026-11-08 社長「この文で」)。AI が名前を付けられない・見張りに落ちたときの既定の名前でもある
//   画面への出し方(型ごとに添える言葉など)は社長の答え待ち。いまは cardAssistantDeckPreview の name で返すだけ
const CARD_AI_STYLE_NAMES = Object.freeze({
  mua: 'キラキラ速攻', kiki: 'ずっしり火力', momosuke: 'ステージ・オン', dra: 'のんびり長期戦',
  atsu: '真っ向勝負', kyuko: '夜の読み筋', sorashido: '計算ずく', erubin: 'みんなで守る',
});
// 型のデッキの既定の名前(2026-11-08 社長 Q4 A): 8つの名前に型を添える。攻め「◯◯・攻め」・守り「◯◯・守り」・ふつうは名前だけ。AI が名前を付けられないときもこれ
const CARD_AI_STYLE_SUFFIX = Object.freeze({ attack: '・攻め', guard: '・守り', normal: '' });
const cardAiStyleDefaultName = (who, styleId) => { const n = CARD_AI_STYLE_NAMES[who]; const s = cardAiStyleOf(styleId) || 'normal'; return n ? `${n}${CARD_AI_STYLE_SUFFIX[s]}` : null; };
// えるびんの型(variants の id)へのつなぎ。style が渡されないときは今どおり毎試合ランダム
const CARD_AI_STYLE_VARIANT = Object.freeze({ attack: 'blade', guard: 'shield', normal: 'mind' });
// 方針の上書き(2026-11-08 社長「助手のデッキを AI で組む」)。plan = { prefer: [カード番号], field: [場のカードの名前], habit: { big, saveGuts, keepGuard } }
//   AI(中継役)やゲーム側の揺らぎが決めた方針を、型とは別に受ける。動かせる幅は強さを測って決めた(docs/progress/card-grow-style/README.md)
//   幅の外の数は幅の中へ丸め、候補外のカード(無い・使えない・場のカードでない)は捨てる。全部捨てたら上書きしない
const CARD_AI_PLAN_RANGE = Object.freeze({
  // くせはその助手のもとの値(型のあと)に掛ける倍率の幅(もとの値が小さい助手で大きく動きすぎないように。2026-11-08 測った)。中継役へは cardAiPlanHabitRange の数で送る
  habitMul: Object.freeze({ big: [0.8, 1.25], saveGuts: [0.8, 1.25], keepGuard: [0.8, 1.1] }),
  prefer: [5, 8],   // 多めに入れたいカード(番号)の数。少なければそのまま使う(足りない分は今の組み方が埋める)
  preferTop: 24,    // 受け付けるのは、その3体で組んだときの入れたい度の上位この枚数の中だけ(でたらめな札で弱くならないように)
  field: [1, 2],    // 場のカード(名前)の数
});
// くせの幅(数): その助手のもとの値(型のあと)× habitMul。{ big: [下, 上], … }。中継役へ送る幅
const cardAiPlanHabitRangeOf = (base) => Object.fromEntries(Object.entries(CARD_AI_PLAN_RANGE.habitMul).map(([k, [lo, hi]]) => {
  const b = Number.isFinite(base && base[k]) ? base[k] : 1;
  return [k, [Math.round(b * lo * 100) / 100, Math.round(b * hi * 100) / 100]];
}));
const cardAiPlanHabitClamp = (base, habit) => {
  const r = cardAiPlanHabitRangeOf(base);
  return Object.fromEntries(Object.entries(habit || {}).filter(([k, v]) => r[k] && Number.isFinite(v)).map(([k, v]) => [k, Math.min(r[k][1], Math.max(r[k][0], v))]));
};
// 助手と強さと型から、くせの幅を出す(cardAiBuildDeck の型の倍率と同じ計算。えるびんは型の組み方のくせ)
const cardAiPlanHabitRange = (who, levelId = 'normal', styleId = null) => {
  const style = cardAiStyleOf(styleId);
  const recipeAll = CARD_AI_DECKS[who] || CARD_AI_DECKS.mua;
  const variant = style && Array.isArray(recipeAll.variants) ? recipeAll.variants.find((v) => v.id === CARD_AI_STYLE_VARIANT[style]) : null;
  const h0 = variant && variant.deckHabit ? { ...cardAiDeckHabit(who, levelId), ...variant.deckHabit } : cardAiDeckHabit(who, levelId);
  const tune = style && !variant && !Array.isArray(recipeAll.variants) ? CARD_AI_STYLE_TUNE[style] : null;
  const h = tune ? Object.fromEntries(Object.entries(h0).map(([k, v]) => [k, typeof v === 'number' ? v * ((tune.mul || {})[k] || 1) + ((tune.add || {})[k] || 0) : v])) : h0;
  return cardAiPlanHabitRangeOf(h);
};
const cardAiPlanClean = (db, plan) => {
  if (!plan || typeof plan !== 'object' || !db || !db.cards) return null;
  const R = CARD_AI_PLAN_RANGE;
  const seen = new Set();
  const prefer = (Array.isArray(plan.prefer) ? plan.prefer : []).map((no) => (typeof no === 'string' ? db.cards[no] : null))
    .filter((c) => c && c.ready && c.kind !== 'fld' && !seen.has(c.name) && seen.add(c.name)).slice(0, R.prefer[1]).map((c) => c.name);
  const fields = new Set(Object.values(db.cards).filter((c) => c.ready && c.kind === 'fld').map((c) => c.name));
  const field = [...new Set((Array.isArray(plan.field) ? plan.field : []).map((f) => (f && typeof f === 'object' ? f.name : f)).filter((n) => typeof n === 'string' && fields.has(n)))].slice(0, R.field[1]);
  const habit = {};
  const h = plan.habit && typeof plan.habit === 'object' ? plan.habit : {};
  for (const k of Object.keys(R.habitMul)) if (Number.isFinite(h[k])) habit[k] = Math.min(5, Math.max(0, h[k])); // 幅は組むときに助手ごとの数で丸める
  if (!prefer.length && !field.length && !Object.keys(habit).length) return null;
  return { prefer, field, habit };
};
// 知らない値・null は null(=型なし。今どおり)
const cardAiStyleOf = (s) => (typeof s === 'string' && CARD_AI_STYLE_IDS.includes(s) ? s : null);
const CARD_AI_DECKS = Object.freeze({
  mua:      { kit: 'speed', field: ['ホリィの声援', '飛び散る火花'] },     // 速攻。技を安く・特殊攻撃を強く
  momosuke: { kit: 'miracle', field: ['冷静な判断', 'がんじがらめ'] },     // 手札を整え、相手の特殊技を封じる
  kiki:     { kit: 'powerful', field: ['必殺技の応酬', '長期戦の予感'] },  // 小技を封じ、ガッツをためて大技
  dra:      { kit: 'powerful', field: ['興奮のるつぼ', '必殺技の封印'] },  // 守り。受けるダメージを減らす場
  kyuko:    { field: ['必殺技の応酬'] },  // 小技を封じる。2種入れると MASTER で7点下がったので1種(2026-10-30)
  atsu:     { prefer: ['竜巻アタック', '地震', '炎のカベ', 'ブリザード'], field: ['必殺技の応酬', '灼熱の地'] },  // 全体攻撃を集める。全体カードは大技で押す場と焼ける場
  sorashido: { prefer: ['大混乱', '時間稼ぎ', '大声', 'ハテナマーク', 'ニャーにゃー'] },
  // えるびん: デュラハン種が好きで、組み方をいくつも持つ(2026-11-05 社長「色んなバリエーションをもつ」)。毎試合 variants から1つ選ぶ(prefer と、デッキを組むときのくせの上書き deckHabit)
  erubin: { variants: [
    { id: 'blade', prefer: ['冥王剣', '最終奥義', 'Vの字斬り'], deckHabit: { big: 1.4 } },   // 剣技: デュラハンの重い剣で押す
    { id: 'mind', prefer: ['精神集中', '風神剣', '雷神剣'], deckHabit: { saveGuts: 1.4 } },  // 精神: ガッツをためて、かしこさの剣
    { id: 'shield', prefer: ['盾で受ける', '剣で受ける', '静の構え'], deckHabit: { keepGuard: 1.5 } },  // 守り: 受けて返す
  ] },  // 山札とガッツを削る札(その3体で使えるものだけ入る)。大鎌(ジョーカーの技・ソラシドの3体では使えず入らなかった)を、ハムの「大声」に入れかえ(2026-11-02 社長 案A)
});
// 助手の好きなモンスター(1体。2026-10-25 社長「1体だけ好きなモンスターを決めて、あとは好みのバランスでデッキ組む」)。
// 名前ではなく主血統(種族)で決める(「モッチーだけどジェントル使うとかはあり」)。その種族の通常・キラ・別絵キラと、
// その種族を主血統に持つ混血・派生がみな候補になり、カードが増えれば自動で候補に入る。どの強さでも必ず1体入れる
const CARD_AI_FAVORITE = Object.freeze({ mua: 'mocchi', momosuke: 'metalner', kiki: 'golem', kyuko: 'mew', dra: 'zilla', atsu: 'dragon', sorashido: 'hare', erubin: 'durahan' });   // ソラシドはハム(2026-10-27 社長の決め)・えるびんはデュラハン(2026-11-05 社長)
// 強さごとの組み方(社長の決め)。maxWave … 技などのカードの弾(好きな子の技は、その子の弾まで使える) / noise … カードの選び方の雑さ /
// temp … 残り2体の選び方のゆらぎ(大きいほど型に合わない子も入る) / stray … 気まぐれな子(型と関係なく)が1体混ざる割合 /
// best … いちばん強い組み合わせ(相手のデッキも見る)
// 同じ血統の2体・3体(2026-10-26 社長「3体編成も実際あるから組まれるようにして」)。
//   2体目・3体目をえらぶたびに、この割合で好きな子の血統の仲間(派生・混血を含む)からえらぶ。
//   割合は強さごとの値 × 仲間の多さ(仲間が5体以上で1、4体で0.75、3体で0.5、2体で0.25、1体だけなら0)。MASTER は入れない(下の cardAiPickTrio)
const CARD_AI_SAME_BLOOD = Object.freeze({ easy: 0.3, normal: 0.28 });
// HARD から上でも、1試合ごとにこの割合 × 仲間の多さで、同じ血統で組む試合にする(2026-10-26 社長「マスターでもたまに同じ血統や3体全部同じが出るでいい」)。
//   その試合では、2体目を仲間の中でいちばん強い子(数え直した点数 cardAiTeamValue)にし、3体目も半分は仲間から(3体とも同じ血統)
const CARD_AI_SAME_BLOOD_HI = Object.freeze({ hard: 0.2, expert: 0.12, master: 0.1 });
// HARD から上は割合でなく点数でえらぶ(2026-10-26 社長「同じメインのメリットは同じ攻撃カードを入れられること、同じサブのメリットは同じ防御カードを使えること。
//   だからといってその組み方が強いわけではないと思う」)。仲間(同じ血統の子)の点数は、チームとして数え直す(cardAiTeamValue)
//   ・ふつうの点数(cardAiMonScore)は子ごとに「使える良い技の上位10枚」を数えるので、同じ血統の子どうしでは同じ技を2回・3回数えてしまう。
//     デッキに入る同じ技は3枚までなので、同じ技を使える子が増えても技の種類は増えない(これが損)。仲間の点数は「チームにまだ無い技」だけで数える
//   ・得: すでにえらんだ子と同じ攻撃の技を使える枚数 × atk、同じ回避・防御を使える枚数 × guard(手札で使えずに残るカードが減る)
//   ・損: 3体の特徴(地上・空中・水中)がそろう … type、同じ血統の子がいる(同じ種族に効く技にまとめてやられやすい)… blood
const CARD_AI_TEAM = Object.freeze({ atk: 0.04, guard: 0.06, type: 0.8, blood: 0.5 });
const cardAiSameBloodScale = (familySize) => Math.max(0, Math.min(1, (familySize - 1) / 4));
const cardAiBloodOf = (m) => (String(m.wave) === 'hybrid' ? m.main : m.species);
// すでにえらんだ子(team)に仲間 m を足したときの、チームとして数え直した点数(cardAiMonScore と同じ目盛り)
const cardAiTeamValue = (db, who, team, m, maxWave, levelId = null) => {
  const habit = cardAiDeckHabit(who, levelId);
  const mine = Object.values(db.cards).filter((c) => c.ready && c.user !== 'any' && c.user !== 'breeder' && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)) && cardUsableBy(c, { ...m, ko: false }));
  const sharedBy = (c) => team.some((t) => cardUsableBy(c, { ...t, ko: false }));
  const fresh = mine.filter((c) => !sharedBy(c)).map((c) => cardAiCardValue(c, habit)).sort((x, y) => y - x).slice(0, 10).reduce((x, v) => x + v, 0);
  const atk = mine.filter((c) => !cardIsGuardKind(c.kind) && sharedBy(c)).length;
  const guard = mine.filter((c) => cardIsGuardKind(c.kind) && sharedBy(c)).length;
  const sameType = team.length >= 2 && team.every((t) => t.type === m.type) ? 1 : 0;
  const sameBlood = team.filter((t) => cardAiBloodOf(t) === cardAiBloodOf(m)).length;
  return fresh + (m.life || 0) * 0.3 + cardAiMillMonBonus(habit, m) + CARD_AI_TEAM.atk * atk + CARD_AI_TEAM.guard * guard - CARD_AI_TEAM.type * sameType - CARD_AI_TEAM.blood * sameBlood;
};
const CARD_AI_BUILD = Object.freeze({
  easy:   { maxWave: 1, noise: 1.6, temp: 3.0, stray: 0.3 },              // 好きな子優先の気分屋・組み方は雑
  normal: { maxWave: 1, noise: 0.8, temp: 1.5, stray: 0 },                // 型に合う子が中心・カードは適当に
  hard:   { maxWave: 1, noise: 0.3, temp: 0.8, stray: 0 },                // 好きな子と相性のいい子・癖どおりにしっかり
  expert: { maxWave: 99, noise: 0.15, temp: 0.5, stray: 0 },              // 全部の弾から・強いカードを優先
  // lastTop … 3体目を、点の高い上位◯体から毎試合えらぶ(2026-10-26 社長「MASTER も少しだけ揺らす」)。いちばんの子は2倍えらばれやすい。
  //   2体目はいちばん強い子のまま。上位4組からえらぶ形や3体目を上位3体からにすると、点は近くても勝率が9〜17点下がる助手が出た(card-ai-balance で測った)
  master: { maxWave: 99, noise: 0.05, temp: 0.2, stray: 0, best: true, lastTop: 2 },  // いちばん強い組み合わせで本気・相手のデッキを見て選び直す
});
// 助手ごとに、MASTER の2体目も上位◯体から毎試合えらぶ(いちばんの子は2倍えらばれやすい)。書いていない助手は2体目がいちばん強い子のまま。
//   2026-11-01 社長「きゅうこ MASTER の3体が毎回ほぼ同じ」(点検 L)→ きゅうこだけ2体目を上位2体から(勝率は tools で測ってそろえの中)
const CARD_AI_SECOND_TOP = Object.freeze({ kyuko: { master: 2 } });
// 助手ごとの強さのそろえ(カードの選び方の雑さに足す値。+ で弱く・- で強く。0 より下にはならない)。
// tools/card/card-ai-balance.js で、プレイヤー役(スターター)への勝率が強さごとにそろうように決めた(2026-10-25)
const CARD_AI_DECK_TUNE = Object.freeze({
  mua: { easy: -0.7, normal: -2.1, hard: -2.2 },
  momosuke: {  },
  kiki: { easy: -0.9 },
  kyuko: { easy: -1.5, normal: -1.5, hard: -1.5, expert: 0, master: -0.05 },   // MASTER は派生25枚(ママニャーなど)で好きな子の幅が広がり強くなったので 0.1 → 1(2026-10-25)
  dra: { easy: -1.5, normal: -1.5, expert: 0.5, master: 0.5 },   // EXPERT はカウンターの直し(半分返して残りを受ける・2026-10-27)で 38% を下回ったので揺らぎを足した(57%)。MASTER は混血のメイン・サブの直し(2026-10-27)のあと、card-rules-check の強さの範囲に入るように 0.5
  atsu: { easy: -1.5, normal: -3, hard: -2.1 },
  sorashido: { easy: -1.5, normal: -1.5, hard: -1.5, master: 0.5 },   // MASTER は雑な手を0にした(2026-11-03 社長 A)ぶん、強さはデッキの揺らぎで合わせる(-0.05 → 0.5・プレイヤー役への勝率 74→52%)。2026-10-27 ルールくん(プレイヤー役への勝率 EASY 42.7・NORMAL 48.7・HARD 50.2・EXPERT 47.6・MASTER 47.8%)
});
// 組み直すデッキで、順番の枠に入れてよい「入れたい度」の下限(cardAiCardValue の値)。助手ごとの違いは、
//   EXPERT・MASTER でプレイヤー役との勝率がそろうように tools/card/card-ai-balance.js で決めた
const CARD_AI_LANE_MIN_DEFAULT = 0.8;
const CARD_AI_LANE_MIN = Object.freeze({ momosuke: 2.0, dra: 0.8, kyuko: 2.0, atsu: 1.5, sorashido: 1.5 });   // きゅうこは混血のメイン・サブの直し(2026-10-27)で弱くなったぶん 1.5。ドラは不自然な手の直し(2026-10-27)で MASTER が 38% を割ったので 0.3 → 0.8(1 より上だと好きな子の技が入らないことがある)   // ももすけは手が詰まったときの入れ替え(2026-11-02 案A)で MASTER 39.8→36.7% に下がったので 1.5 → 2.0(450試合で 40.4%)
const CARD_DECK_COPY_MAX = 3; // 同じカード(同じ番号)の技・全体・ブリーダーカードは3枚まで。名前が同じでも番号がちがう(使うモンスターがちがう)カードは別に数える(2026-10-31 社長「ゴーレムのキックとヘンガーのキック」)
const CARD_AI_ATTACH_MAX = 6;
const CARD_AI_FIELD_LIKE = 1; // 得意な全体カードを出すときに足す点(cardAiScoreAttack)
const CARD_AI_FIELD_COPIES = 2; // 助手の全体カード(CARD_AI_DECKS の field)は1種2枚。場には1枚しか残らないので多く入れても腐る

// カード1枚の「入れたい度」(くせの重みを掛ける)
const cardAiCardValue = (card, habit) => {
  const eff = (t) => cardHasEff(card, t);
  // 技に付ける札(区切り2): 1枚では何もしないので控えめ。条件つきのものはさらに下げる
  if (eff('attach')) {
    let v = 0.3;
    (card.effects || []).forEach((e) => {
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
    let v = eff('evade') ? 2.2 : eff('reduceAll') ? 2.4 : eff('reflect') ? 2.3 : eff('cover') ? 1.4 : eff('endure') ? 1.1 : eff('redirect') ? 1.0 : eff('shield') ? 1.0
      : eff('evadeAll') ? 1.2 : eff('noGutsLoss') ? 0.8 : eff('takeMult') ? 0.5 : (eff('liftAllies') || eff('waterAll')) ? 0.6 : 1.6;
    const re = cardEff(card, 'reduce'); if (re) v = 1 + re.n * 0.4;
    if (eff('toGutsAfterUse')) v += 0.35; // 九重神眼: 使ったらガッツに戻る(払うガッツが1つ軽いのと同じ)
    if (eff('selfGutsAll')) v -= 1.4; // 緊急回避: 守れても、ためたガッツを全部なくす
    return (v - card.guts * 0.35) * habit.keepGuard;
  }
  if (card.kind === 'spe') {
    let v = 0.6;
    (card.effects || []).forEach((e) => {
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
      if (e.t === 'costUpAll') v += 0.6; // アクアドーム
      if (e.t === 'stunTarget') v += 0.8;
      if (e.t === 'skipTurn') v += 1.5;
      if (e.t === 'rage') v += 0.6;
      if (e.t === 'choose') v += e.then === 'toHand' ? 0.8 : 0.3;
      if (e.t === 'safe') v += 0.8;
      if (e.t === 'gutsFromDiscardNow') v += 0.4 * e.n; // 霊魂操作: 捨て札からガッツを作る
      if (e.t === 'revive') v += 0.3;
      if (e.t === 'possess') v += 0.2;
      if (e.t === 'cocoon') v -= 1;
      if (e.t === 'emerge') v += 0.3;
      if (e.t === 'fuse') v -= 0.3;
      if (e.t === 'form') v += 0.1;
      if (e.t === 'peekPick') v += 0.8 * habit.disrupt;
      if (e.t === 'rush' || e.t === 'gutsZeroBoth' || e.t === 'oppHandToDeckBottom' || e.t === 'oppGutsLoss' || e.t === 'millOpp' || e.t === 'discardBothHands' || e.t === 'refresh') v += 0.3;
      // 山札切れを狙う子(mill): 相手の山札を削る・引かせる・ガッツを削る・自分の山札を長持ちさせる札を高く見る(その札を使える子も3体に選ばれやすくなる)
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
  const pr = cardEff(card, 'pair'); if (pr) dmg = pr.dmg * 0.45; // 2枚そろったときだけ
  if (eff('requires')) dmg *= 0.3; // 決まった札がそろわないと出せない
  if (eff('bonusDiscard') || eff('bonusLost')) dmg += 3;
  if (eff('tossBonus')) dmg += 1.5; // カード投げ: ふつうは手札を1〜2枚捨てて使う
  if (eff('returnOnHit')) dmg += 0.8;
  if (eff('toGutsOnHit')) dmg += 0.6; // ひのこ・火炎車: 当たればガッツに戻る
  if (eff('safeOnHit')) dmg += 0.8;    // 陽炎: 当てたら次の自分のターンまでダメージ0
  const gfd = cardEff(card, 'gutsFromDiscard'); if (gfd) dmg += 0.4 * gfd.n; // なめろう: 捨て札からガッツ
  if (eff('nextOwnCost')) dmg += 0.6;  // 天河天翔: 次のかしこさ技が軽くなる
  if (eff('costUpOnHit')) dmg += 0.5;  // 水牢(アクアウェイブ・クリスタルレイン): 当てた子の次のターンの技が重くなる
  if (eff('halfOnEvade') || eff('noEvade')) dmg *= 1.3;
  if (eff('area')) dmg *= 1.6 * habit.area;
  const gl = cardEff(card, 'gutsLossOnHit'); if (gl) dmg += (gl.n === 'all' ? 2 : gl.n) * 0.7 * habit.disrupt * (1 + (habit.mill || 0));
  if (eff('stunOnHit')) dmg += 1;
  const sh = cardEff(card, 'selfDamageIfHit') || cardEff(card, 'selfDamage'); if (sh) dmg -= sh.n * 0.8;
  const cost = card.guts + 1.5;
  const big = card.guts >= 4 ? habit.big : 1;
  return (dmg / cost) * 2 * habit.attack * big;
};

// ★デッキを組む口(差し替えられる。形は (db, 助手id, 難易度id) → { monsters:[3], cards:[50] })
// 決まった並びの乱数(rand を渡さないとき。検査・試算で同じデッキを作れるように、助手と強さから決める)
const cardAiSeededRand = (key) => {
  let h = 2166136261;
  for (const ch of String(key)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  let t = h >>> 0;
  return () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
};
const cardAiPickIndex = (weights, rand) => {
  const total = weights.reduce((x, w) => x + Math.max(0, w), 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) { r -= Math.max(0, weights[i]); if (r < 0) return i; }
  return weights.length - 1;
};
// 好きなモンスターの候補(主血統がその種族のもの。通常・キラ・別絵キラ・混血/派生)
// 好きな子をもう1つの血統からも選ぶ助手(2026-11-04 社長: ソラシドはキュービ推しなので、キュービ・オリヒメも好きな子に入れる)
const CARD_AI_FAVORITE_EXTRA = Object.freeze({ sorashido: ['kyubi'] });
// lead … 主役の種を決めたいとき(助手の推し・好き・素顔のデッキ 83)。無ければ今と同じ(好きな種+おまけ)
const cardAiFavoriteCandidates = (db, who, lead = null) => {
  const favs = typeof lead === 'string' && lead ? [lead] : [CARD_AI_FAVORITE[who] || CARD_AI_FAVORITE.mua, ...(CARD_AI_FAVORITE_EXTRA[who] || [])];
  return Object.values(db.monsters).filter((m) => m.ready !== false && !m.dexOnly && favs.some((fav) => (String(m.wave) === 'hybrid' ? m.main === fav : m.species === fav))).map((m) => m.no).sort();
};
// モンスターの弾(混血・派生は主の種族の弾)。好きな子の技は、この弾まで使える
//   card を渡すと、そのカードを見る弾: 混血の防御・回避はサブの種族の弾(サブが？？？の子はメインのまま)
const cardAiMonWave = (db, m, card) => {
  if (String(m.wave) !== 'hybrid') return Number(m.wave) || 1;
  const sp = card && cardIsGuardKind(card.kind) && m.sub && m.sub !== 'unknown' ? m.sub : m.main;
  const t = cardAiBaseWaveTable(db);
  return t.has(sp) ? t.get(sp) : 4;
};
// 種族 → その種族の元の子(変種でない・ハイブリッドでない最初の1体)の世代。cardAiMonWave が呼ばれるたびに全モンスターを
//   探していた(助手えらびで AI のデッキを組むと 1回 約0.3秒・2026-11-11 カード部カルク 軽量化)ので、db.monsters ごとに1回だけ作る。
//   答えは前の find と同じ(Object.values の順で最初に当たった子)。db.monsters は書き換えない表なので、表そのものをかぎにする
const CARD_AI_BASE_WAVE = new WeakMap();
const cardAiBaseWaveTable = (db) => {
  const mons = db.monsters;
  const hit = CARD_AI_BASE_WAVE.get(mons);
  if (hit) return hit;
  const t = new Map();
  for (const x of Object.values(mons)) if (!x.variant && String(x.wave) !== 'hybrid' && !t.has(x.species)) t.set(x.species, Number(x.wave) || 1);
  CARD_AI_BASE_WAVE.set(mons, t);
  return t;
};
// そのモンスターが、癖に合う技をどれだけ持っているか(入れたい度の上位10の合計+ライフ)。2体を選ぶときの「型に合う」の目安
const cardAiMonScore = (db, who, m, maxWave, levelId = null) => {
  const habit = cardAiDeckHabit(who, levelId);
  const vals = Object.values(db.cards).filter((c) => c.ready && c.user !== 'any' && c.user !== 'breeder' && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)) && cardUsableBy(c, { ...m, ko: false })).map((c) => cardAiCardValue(c, habit));
  return vals.sort((x, y) => y - x).slice(0, 10).reduce((x, v) => x + v, 0) + (m.life || 0) * 0.3 + cardAiMillMonBonus(habit, m);
};
// 山札切れを狙う子(ソラシド)は、山札やガッツを削れる種族(ジョーカー・ゲル・ニャー)を3体に選びやすくする(2026-10-29 社長「ランダム性はあれど、選ばれやすい重み」)
const CARD_AI_MILL_BLOODS = Object.freeze(['joker', 'jell', 'mew']);
const CARD_AI_MILL_MON_BONUS = 6;
const cardAiMillMonBonus = (habit, m) => (habit && habit.mill && m && CARD_AI_MILL_BLOODS.includes(cardAiBloodOf(m)) ? CARD_AI_MILL_MON_BONUS * habit.mill : 0);
// 毎試合の3体: 好きな子1体(候補から少しずつ変える)+ 型に合うバランスで2体。強さごとの決めは CARD_AI_BUILD
//   MASTER は、相手(プレイヤー)のデッキに全体攻撃が多ければライフの多い子、回避が多ければ回避されない技を持つ子を選ぶ
// face … { lead: 主役の種, avoid: [使わない種], keep: [いつも使わない種], free: 数 }(助手の推し・好き・素顔のデッキ 83)。無ければ今と同じ。大会・サーバーは渡さない
//   仲間の 1体目〜free 体目は keep だけを避け、そのあとは avoid も避ける(3つのデッキで、主役3体が2体以上ちがうように)
const cardAiPickTrio = (db, who, levelId, rand, playerDeck, face = null) => {
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const lead = face && typeof face.lead === 'string' ? face.lead : null;
  const avoid = new Set(face && Array.isArray(face.avoid) ? face.avoid.filter((x) => typeof x === 'string' && x !== lead) : []);
  const keep = new Set(face && Array.isArray(face.keep) ? face.keep.filter((x) => typeof x === 'string' && x !== lead) : [...avoid]);
  const free = face && Number.isInteger(face.free) && face.free > 0 ? face.free : 0;
  const avoidAt = (k, m) => { const set = k < free ? keep : avoid; return set.has(m.species) || (String(m.wave) === 'hybrid' && set.has(m.main)); };
  const favs0 = cardAiFavoriteCandidates(db, who, lead).map((no) => cardMonsterOf(db, no));
  const favs = lead && !favs0.length ? cardAiFavoriteCandidates(db, who).map((no) => cardMonsterOf(db, no)) : favs0;
  if (!favs.length) return [];
  // 好きな子: 通常を多めに、キラ・別絵キラ・混血もときどき。MASTER はいちばん型に合う子
  // 混血は守りがサブの種族だけなので、いちばん強い子を選ぶとき(MASTER)は少し低く見る(2026-10-27 混血のメイン・サブの直し)
  const favScore = favs.map((m) => cardAiMonScore(db, who, m, cfg.maxWave, levelId) * (cardIsHybridMon(m) ? 0.9 : 1));
  const favW = favs.map((m) => (String(m.wave) === 'hybrid' ? 1.5 : !m.variant ? 3 : /別絵/.test(m.variant) ? 1 : 2));
  const fav = cfg.best ? favs[favScore.indexOf(Math.max(...favScore))] : favs[cardAiPickIndex(favW, rand)];
  // 残り2体の候補: 通常のモンスター(別々の種族・好きな子と違う種族)。弾は技などのカードと同じ決め(全部の弾の強さでは混血・派生も)
  const favSp = lead && favs0.length ? lead : CARD_AI_FAVORITE[who];
  const cands = Object.values(db.monsters).filter((m) => m.ready !== false && !m.dexOnly && !m.variant && m.species !== fav.species && m.species !== favSp
    && !keep.has(m.species) && !(String(m.wave) === 'hybrid' && keep.has(m.main))
    && (String(m.wave) === 'hybrid' ? cfg.maxWave >= 99 && m.main !== favSp : Number(m.wave) <= cfg.maxWave));
  let counter = () => 0;
  if (cfg.best && playerDeck && Array.isArray(playerDeck.cards) && playerDeck.cards.length) {
    const pc = playerDeck.cards.map((no) => cardOf(db, no)).filter(Boolean);
    const areaRate = pc.filter((c) => cardHasEff(c, 'area')).length / pc.length;
    const evadeRate = pc.filter((c) => cardHasEff(c, 'evade')).length / pc.length;
    counter = (m) => areaRate * (m.life || 0) * 1.5 + evadeRate * Object.values(db.cards).filter((c) => c.ready && cardHasEff(c, 'noEvade') && cardUsableBy(c, { ...m, ko: false })).length * 1.2;
  }
  // 好きな子の血統の仲間(好きな子とは別の子。キラ・別絵キラは同じ子として1つに数える)
  const family = favs.filter((m) => m.species !== fav.species && !keep.has(m.species));
  const familySize = new Set(favs.map((m) => m.species)).size;
  // EASY・NORMAL は割合(くせとしてときどき)。HARD から上は、仲間も候補に入れて、チームとして数え直した点数(cardAiTeamValue)でくらべる
  //   ★数え直すのは仲間だけ(ほかの子の点数は今のまま。強さのそろえを動かさないため)。
  //    数え直さずに仲間をくらべると、あつがドラゴンの仲間ばかりえらび、MASTER の勝率が 44%→19%・EXPERT の同じ血統の組みは 21% に下がった(2026-10-26 測定)
  const byScore = !CARD_AI_SAME_BLOOD[levelId];
  const sameRate = byScore ? 0 : (CARD_AI_SAME_BLOOD[levelId] || 0) * cardAiSameBloodScale(familySize);
  const isFamily = new Set(family.map((m) => m.no));
  const pool = byScore ? [...cands, ...family.filter((m) => !m.variant)] : cands;
  const scored = pool.map((m) => ({ m, v: cardAiMonScore(db, who, m, cfg.maxWave, levelId) + counter(m) }));
  const out = [fav.no];
  const usedSpecies = new Set([fav.species, String(fav.wave) === 'hybrid' ? fav.main : fav.species]);
  const usedNos = new Set([fav.species]);   // 同じ子(キラ・別絵キラ)を2体入れない
  const hiRate = byScore ? (CARD_AI_SAME_BLOOD_HI[levelId] || 0) * cardAiSameBloodScale(familySize) : 0;
  const sameGame = hiRate > 0 && family.length > 0 && rand() < hiRate;
  const sameThree = sameGame && rand() < 0.5;
  for (let k = 0; k < 2; k++) {
    // HARD から上の「同じ血統で組む試合」: 仲間の中でいちばん強い子(数え直した点数)
    if (sameGame && (k === 0 || sameThree)) {
      const team = out.map((no) => cardMonsterOf(db, no));
      const famLeft = family.filter((m) => !m.variant && !usedNos.has(m.species));
      if (famLeft.length) {
        const m = famLeft.map((x) => ({ x, v: cardAiTeamValue(db, who, team, x, cfg.maxWave, levelId) + counter(x) })).reduce((a2, b2) => (b2.v > a2.v ? b2 : a2)).x;
        out.push(m.no);
        usedNos.add(m.species);
        continue;
      }
    }
    // 同じ血統の仲間からえらぶ(割合は sameRate)
    const famLeft = family.filter((m) => !usedNos.has(m.species));
    if (sameRate > 0 && famLeft.length && rand() < sameRate) {
      const w = famLeft.map((m) => (String(m.wave) === 'hybrid' ? 1.5 : !m.variant ? 3 : /別絵/.test(m.variant) ? 1 : 2));
      const m = famLeft[cardAiPickIndex(w, rand)];
      out.push(m.no);
      usedNos.add(m.species);
      continue;
    }
    const team = out.map((no) => cardMonsterOf(db, no));
    const left = scored.filter((x) => !usedNos.has(x.m.species) && !avoidAt(k, x.m) && (isFamily.has(x.m.no) || (!usedSpecies.has(x.m.species) && !(String(x.m.wave) === 'hybrid' && usedSpecies.has(x.m.main)))))
      .map((x) => (isFamily.has(x.m.no) ? { ...x, v: cardAiTeamValue(db, who, team, x.m, cfg.maxWave, levelId) + counter(x.m) } : x));
    if (!left.length) break;
    let pick;
    if (cfg.stray > 0 && rand() < cfg.stray) pick = left[Math.floor(rand() * left.length) % left.length];   // 気まぐれ
    else if (cfg.best && k === 0 && (((CARD_AI_SECOND_TOP[who] || {})[levelId]) || 0) > 1) { const top = left.slice().sort((x, y) => y.v - x.v || (x.m.no < y.m.no ? -1 : 1)).slice(0, CARD_AI_SECOND_TOP[who][levelId]); pick = top[cardAiPickIndex(top.map((_, i) => (i === 0 ? 2 : 1)), rand)]; }
    else if (cfg.best && k === 1 && cfg.lastTop > 1) { const top = left.slice().sort((x, y) => y.v - x.v || (x.m.no < y.m.no ? -1 : 1)).slice(0, cfg.lastTop); pick = top[cardAiPickIndex(top.map((_, i) => (i === 0 ? 2 : 1)), rand)]; }
    else if (cfg.best) pick = left.reduce((x, y) => (y.v > x.v ? y : x));
    else { const top = Math.max(...left.map((x) => x.v)); pick = left[cardAiPickIndex(left.map((x) => Math.exp((x.v - top) / cfg.temp)), rand)]; }
    out.push(pick.m.no);
    usedSpecies.add(pick.m.species);
    usedNos.add(pick.m.species);
  }
  return out;
};
// 助手のデッキを組む。rand … 0〜1 を返す関数(渡さないと、助手と強さで決まった並び)/ opts.playerDeck … MASTER が見る相手のデッキ
//   スターターの id(speed など)を渡したときは、スターターのデッキをそのまま返す
const cardAiBuildDeck = (db, who, levelId = 'normal', rand = null, opts = {}) => {
  if (db.starters[who]) return { monsters: db.starters[who].monsters.slice(), cards: db.starters[who].cards.slice() }; // スターターの id をそのまま渡したとき
  const recipeAll = CARD_AI_DECKS[who] || CARD_AI_DECKS.mua;
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const rnd = typeof rand === 'function' ? rand : cardAiSeededRand(`${who}:${levelId}`);
  const monsters = cardAiPickTrio(db, who, levelId, rnd, opts && opts.playerDeck, opts && opts.face);
  // 型をいくつも持つ助手(えるびん)は、毎試合1つ選ぶ(3体を選んだあとに引くので、ほかの助手の組み方は変わらない)
  //   育つ助手の型(opts.style)が渡されたら、その型に当たる組み方に決める(引くのは今どおり1回。ほかの札の選び方の乱数をずらさない)
  const style = cardAiStyleOf(opts && opts.style);
  const drawn = Array.isArray(recipeAll.variants) && recipeAll.variants.length ? recipeAll.variants[Math.min(recipeAll.variants.length - 1, Math.floor(rnd() * recipeAll.variants.length))] : null;
  const variant = drawn && style ? (recipeAll.variants.find((v) => v.id === CARD_AI_STYLE_VARIANT[style]) || drawn) : drawn;
  // 方針の上書き(opts.plan)。prefer・field は丸ごと入れかえ、くせは書いてあるものだけ上書き(型の倍率のあと)
  const plan = cardAiPlanClean(db, opts && opts.plan);
  const recipe0 = variant ? { ...recipeAll, ...variant } : recipeAll;
  //   prefer は助手らしい札(recipe の prefer)のあとに足す(あつの全体攻撃などを外すと大きく弱くなった。2026-11-08 測った)。上位の札だけは下で見る
  const recipe = plan ? { ...recipe0, ...(plan.field.length ? { field: plan.field } : {}) } : recipe0;
  const maxWave = cfg.maxWave;
  const habit0 = variant && variant.deckHabit ? { ...cardAiDeckHabit(who, levelId), ...variant.deckHabit } : cardAiDeckHabit(who, levelId);
  // 型の倍率(えるびんは variants が型なので掛けない。'normal' は掛けない=今と同じ)
  const tune = style && !variant ? CARD_AI_STYLE_TUNE[style] : null;
  const habit1 = tune ? Object.fromEntries(Object.entries(habit0).map(([k, v]) => [k, typeof v === 'number' ? v * ((tune.mul || {})[k] || 1) + ((tune.add || {})[k] || 0) : v])) : habit0;
  const habit = plan ? { ...habit1, ...cardAiPlanHabitClamp(habit1, plan.habit) } : habit1;
  const mons = monsters.map((no) => cardMonsterOf(db, no));
  // 弾の制限は技などのカードにかける。ただし、その子が使う技は、その子の弾まで使える(後の弾の好きな子も EASY から戦えるように)
  const pool = Object.values(db.cards).filter((c) => c.ready && ((c.user === 'any' || c.user === 'breeder') ? c.wave <= maxWave
    : mons.some((m) => cardUsableBy(c, { ...m, ko: false }) && c.wave <= Math.max(maxWave, cardAiMonWave(db, m, c)))));
  // 名前ごとに1つ(同じ名前の別番号は、入れたい度の高いほう)。強さごとの雑さ(noise)で、毎回少しずつ違うカードが入る
  const byName = {};
  // face.noise … 助手の推し・好き・素顔のデッキの強さのそろえ(83 の CARD_AI_FACE_NOISE。社長の案B・2026-11-08)。渡さなければ今と同じ
  const faceNoise = opts && opts.face && Number.isFinite(opts.face.noise) ? Math.max(-0.3, Math.min(0.6, opts.face.noise)) : 0;
  const noise = Math.max(0, cfg.noise + (((CARD_AI_DECK_TUNE[who] || {})[levelId]) || 0) + faceNoise);
  // 倒れた決まった種族を戻す札(ヒノトリの復活)は、その種族のモンスターが3体の中にいるときだけ(2026-12-26 社長)。乱数は同じだけ引く(ほかの札の選び方を変えない)
  const useless = (c) => { const rv = cardEff(c, 'revive'); return !!rv && !!rv.species && !mons.some((m) => m && m.species === rv.species); };
  pool.forEach((c) => { const v = cardAiCardValue(c, habit) + noise * (rnd() * 2 - 1); if (useless(c)) return; if (!byName[c.name] || byName[c.name].v < v) byName[c.name] = { c, v }; });
  const ranked = Object.values(byName).sort((a, b) => b.v - a.v || (a.c.no < b.c.no ? -1 : 1));
  const preferOn = levelId === 'hard' || levelId === 'expert' || levelId === 'master';
  // 方針の札は、入れたい度の上位(CARD_AI_PLAN_RANGE.preferTop)にある物だけ(この3体で使えない札・弱い札は捨てる)
  const planTop = new Set(ranked.slice(0, CARD_AI_PLAN_RANGE.preferTop).map((x) => x.c.name));
  const preferNames = [...(recipe.prefer || []), ...(plan ? plan.prefer.filter((n) => planTop.has(n) && !(recipe.prefer || []).includes(n)) : [])];   // 助手らしさの札(あつの全体攻撃など)は、しっかり組む強さ(HARD から)だけ
  // 守りの枚数の目安(くせ「守りを残す」で増える)。3体それぞれの攻撃が入るよう、攻撃は子ごとに順番に足す
  const guardTarget = Math.round(12 + 6 * Math.min(1.5, habit.keepGuard));
  const cards = [];
  // 重い技(ガッツ5以上)は、くせ「大技」に合わせて枚数を絞る(重い技ばかりだと、ガッツが足りず手札が腐る)
  const heavyMax = Math.round(8 * habit.big);
  let heavy = 0;
  // 技に付ける札は、1枚では何もしないので6枚まで(多いと手札が腐る。区切り2で足した)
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
  const guards = ranked.filter((x) => cardIsGuardKind(x.c.kind));
  // 守りは3体に順番に配る(その子が使える札から入れたい度の高い順)。混血はサブの種族の守りしか使えないので、
  //   点の高い順に選ぶだけだと1体の札に偏り、守れない子が出ていた(2026-10-27 混血のメイン・サブの直し)
  const guardLanes = mons.map((m) => guards.filter((x) => x.c.user === 'any' || cardUsableBy(x.c, { ...m, ko: false })));
  const guardUsed = new Set();
  let g = 0;
  for (let gi = 0, miss = 0; g < guardTarget && miss < guardLanes.length; gi = (gi + 1) % guardLanes.length) {
    const x = guardLanes[gi].find((y) => !guardUsed.has(y.c.name));
    if (!x) { miss += 1; continue; }
    miss = 0;
    guardUsed.add(x.c.name);
    const n = Math.min(CARD_DECK_COPY_MAX, guardTarget - g); add(x.c, n); g += n;
  }
  const attacks = ranked.filter((x) => !cardIsGuardKind(x.c.kind));
  const lanes = mons.map((m) => attacks.filter((x) => x.c.user !== 'any' && x.c.user !== 'breeder' && cardUsableBy(x.c, { ...m, ko: false })));
  const shared = attacks.filter((x) => x.c.user === 'any' || x.c.user === 'breeder');
  const used = new Set();
  // 助手らしさの札(あつの全体攻撃など)を先に入れる
  //   守りの札を型の札にしたとき(えるびんの守りの型)は、守りの段で入ったぶんを引く(3枚を超えない。2026-11-05)
  (preferOn ? preferNames : []).forEach((name) => { const x = byName[name]; if (x && !used.has(name)) { used.add(name); add(x.c, CARD_DECK_COPY_MAX - cards.filter((n) => n === x.c.no).length); } });
  (preferOn ? recipe.field || [] : []).forEach((name) => { const x = byName[name]; if (x && !used.has(name)) { used.add(name); add(x.c, CARD_AI_FIELD_COPIES); } });
  let li = 0, guard = 0;
  while (cards.length < CARD_BATTLE_DECK_SIZE && guard++ < 400) {
    const lane = li < lanes.length ? lanes[li] : shared;
    li = (li + 1) % (lanes.length + 1);
    // ★入れたい度が低い札は、順番の枠では入れない(足りないときだけ最後に入れる)。
    //   第3弾のブリーダー「意味不明」(ダメージの無い特殊技)が全モンスター・ブリーダーの枠で3枚入り、
    //   みゅあの EXPERT の勝率を17点下げていた。しきい値は助手ごとに試算で決めた(CARD_AI_LANE_MIN)
    const x = lane.find((y) => !used.has(y.c.name) && y.v >= (CARD_AI_LANE_MIN[who] ?? CARD_AI_LANE_MIN_DEFAULT));
    if (!x) continue;
    used.add(x.c.name);
    add(x.c, CARD_DECK_COPY_MAX);
  }
  // 足りなければ、残りの候補から入れる(どの子も使える札が少ないとき)
  // 3枚までは番号で数える(ranked は名前ごとに1つの番号だけなので、名前で数えていたころと組み上がるデッキは同じ)
  for (const x of ranked) { if (cards.length >= CARD_BATTLE_DECK_SIZE) break; const have = cards.filter((n) => n === x.c.no).length; add(x.c, CARD_DECK_COPY_MAX - have); }
  heavy = -99; // それでも50枚に届かなければ、重い技の上限を外して埋める
  for (const x of ranked) { if (cards.length >= CARD_BATTLE_DECK_SIZE) break; const have = cards.filter((n) => n === x.c.no).length; add(x.c, CARD_DECK_COPY_MAX - have); }
  // sameBlood … 好きな子と同じ血統の子が2体以上(相手の考え方 cardAiPolicy の opts.sameBlood に渡す)
  const sameBlood = mons.filter((m) => cardAiBloodOf(m) === cardAiBloodOf(mons[0])).length >= 2;
  return { monsters: monsters.slice(), cards, sameBlood };
};
// 方針(plan)の prefer の候補: その3体で使える札を、入れたい度(雑さなし)の高い順に CARD_AI_PLAN_RANGE.preferTop 枚(場のカードは除く)。
//   AI(中継役)へ送る候補の一覧と、ゲーム側の揺らぎで使う。cardAiBuildDeck の受け付けとほぼ同じ物(組むときは雑さで少し入れかわる)
const cardAiPlanCandidates = (db, who, levelId = 'normal', monsters = []) => {
  const cfg = CARD_AI_BUILD[levelId] || CARD_AI_BUILD.normal;
  const mons = (Array.isArray(monsters) ? monsters : []).map((no) => cardMonsterOf(db, no)).filter(Boolean);
  if (!mons.length) return [];
  const habit = cardAiDeckHabit(who, levelId);
  const byName = {};
  Object.values(db.cards).filter((c) => c.ready && c.kind !== 'fld' && ((c.user === 'any' || c.user === 'breeder') ? c.wave <= cfg.maxWave
    : mons.some((m) => cardUsableBy(c, { ...m, ko: false }) && c.wave <= Math.max(cfg.maxWave, cardAiMonWave(db, m, c)))))
    .forEach((c) => { const v = cardAiCardValue(c, habit); if (!byName[c.name] || byName[c.name].v < v) byName[c.name] = { c, v }; });
  return Object.values(byName).sort((a, b) => b.v - a.v || (a.c.no < b.c.no ? -1 : 1)).slice(0, CARD_AI_PLAN_RANGE.preferTop).map((x) => x.c);
};
// 助手のデッキのいつもの組み方(育つ助手・助手部が部屋で見せる。2026-11-08)。読むだけ
//   助手と型と強さで決まった種で組む(毎回同じ並び)。知らない型は 'normal'。返り値 { monsters, cards, styleId, name, line, at }。助手でない id は null
const cardAssistantDeckPreview = (who, styleId = 'normal', level = 'normal') => {
  if (typeof CARD_BATTLE_DATA === 'undefined' || !CARD_AI_DECKS[who]) return null;
  const sid = cardAiStyleOf(styleId) || 'normal';
  const lv = CARD_AI_BUILD[level] ? level : 'normal';
  const db = CARD_BATTLE_DATA;
  // 保存した3つのデッキ(83-card-ai-deck.jsx の cardAiRecipeOf。ブラウザで印が真のときだけ返る。サーバ・検査では無いので型だけ)
  let saved = null;
  try { saved = typeof cardAiRecipeOf === 'function' ? cardAiRecipeOf(who, sid) : null; } catch (_) { saved = null; }
  const deck = cardAiBuildDeck(db, who, lv, cardAiSeededRand(`preview:${who}:${sid}:${lv}`), { style: sid, ...(saved && saved.plan ? { plan: saved.plan } : {}) });
  // name … 型の名前(保存した名前、無ければ cardAiStyleDefaultName: 「◯◯・攻め」など)。line … 助手のひとこと(AI が付けるまで null)。at … 組んだ時刻(まだなら 0)
  return { monsters: deck.monsters.slice(), cards: deck.cards.slice(), styleId: sid, name: (saved && saved.name) || cardAiStyleDefaultName(who, sid), line: (saved && saved.line) || null, at: (saved && saved.at) || 0 };
};

// デッキが決まりどおりか(3体・別々のモンスター・50枚・同じカード(番号)は3枚まで・使えないカードが無い)。だめなら理由の文の配列
const cardDeckProblems = (db, deck) => {
  const out = [];
  if (!deck || !Array.isArray(deck.monsters) || !Array.isArray(deck.cards)) return ['デッキがありません'];
  if (deck.monsters.length !== 3) out.push(`モンスターが${deck.monsters.length}体です(3体にしてください)`);
  const ms = deck.monsters.map((no) => cardMonsterOf(db, no));
  if (ms.some((m) => !m)) out.push('知らないモンスターカードが入っています');
  const species = ms.filter(Boolean).map((m) => m.species);
  if (new Set(species).size !== species.length) out.push('同じモンスターが2体入っています');
  if (deck.cards.length !== CARD_BATTLE_DECK_SIZE) out.push(`カードが${deck.cards.length}枚です(あと${CARD_BATTLE_DECK_SIZE - deck.cards.length}枚)`);
  // 3枚までは番号で数える(名前で数えていたため、ゴーレムのキックとヘンガーのキックが合わせて3枚までになっていた。2026-10-31 社長)
  const nos = {};
  deck.cards.forEach((no) => { const c = cardOf(db, no); if (!c) { out.push(`知らないカード(${no})が入っています`); return; } nos[no] = (nos[no] || 0) + 1; });
  Object.entries(nos).forEach(([no, k]) => { if (k > CARD_DECK_COPY_MAX) out.push(`「${cardOf(db, no).name}」が${k}枚です(3枚まで)`); });
  return [...new Set(out)];
};

// ===== デッキ編成(区切り2) =====
// 持っている枚数を超えていないか・準備中のカードが入っていないか(デッキの決まり cardDeckProblems とは別に、編成の画面で出す)
const cardDeckOwnProblems = (db, deck, collection) => {
  const out = [];
  if (!deck) return out;
  const col = collection || {};
  const n = {};
  [...(deck.monsters || []), ...(deck.cards || [])].forEach((no) => { n[no] = (n[no] || 0) + 1; });
  Object.entries(n).forEach(([no, k]) => {
    const c = cardOf(db, no); const m = cardMonsterOf(db, no);
    const name = c ? c.name : m ? m.name : no;
    if ((col[no] || 0) < k) out.push(`「${name}」が足りません(持っているのは${col[no] || 0}枚)`);
    if (c && !c.ready) out.push(`「${name}」は準備中です`);
  });
  return out;
};
// デッキの対戦に使えるか(決まり・持っている枚数・準備中)
const cardDeckReady = (db, deck, collection) => cardDeckProblems(db, deck).length === 0 && cardDeckOwnProblems(db, deck, collection).length === 0;
// そのカードを1枚足せるか。足せないときはその理由(画面に出す)。足せるときは ''
const cardDeckAddReason = (db, deck, no, collection) => {
  const col = collection || {};
  const m = cardMonsterOf(db, no);
  if (m) {
    if (deck.monsters.includes(no)) return 'もう入っています';
    if (deck.monsters.length >= 3) return 'モンスターは3体までです';
    if (deck.monsters.some((x) => (cardMonsterOf(db, x) || {}).species === m.species)) return '同じモンスターは1体までです(キラも同じモンスター)';
    if ((col[no] || 0) < 1) return '持っていません';
    return '';
  }
  const c = cardOf(db, no);
  if (!c) return '知らないカードです';
  if (!c.ready) return '準備中のカードです';
  if (deck.cards.length >= CARD_BATTLE_DECK_SIZE) return `カードは${CARD_BATTLE_DECK_SIZE}枚までです`;
  const same = deck.cards.filter((x) => x === no).length; // 番号で数える(名前が同じでも、使うモンスターがちがうカードは別)
  if (same >= CARD_DECK_COPY_MAX) return `同じカードは${CARD_DECK_COPY_MAX}枚までです`;
  const mine = deck.cards.filter((x) => x === no).length;
  if (mine >= (col[no] || 0)) return `持っているのは${col[no] || 0}枚です`;
  return '';
};
// 新しいデッキの id(いまのデッキと重ならないもの)
const cardNewDeckId = (decks, now) => {
  let id = `deck_${Math.floor(Number(now) || 0).toString(36)}`;
  let k = 1;
  while (decks.some((d) => d.id === id)) { id = `deck_${Math.floor(Number(now) || 0).toString(36)}_${k}`; k += 1; }
  return id;
};
// デッキを1つ入れかえ(無ければ足す・5つまで)。active はそのまま(無いときは最初のデッキ)
const cardDecksPut = (decks, deck) => {
  const list = decks.decks.some((d) => d.id === deck.id) ? decks.decks.map((d) => (d.id === deck.id ? deck : d)) : [...decks.decks, deck].slice(0, CARD_DECK_MAX);
  return { active: list.some((d) => d.id === decks.active) ? decks.active : (list[0] ? list[0].id : null), decks: list };
};
const cardDecksRemove = (decks, id) => {
  const list = decks.decks.filter((d) => d.id !== id);
  return { active: list.some((d) => d.id === decks.active) ? decks.active : (list[0] ? list[0].id : null), decks: list };
};
// 並べる順(モンスター → 種類 → 番号)
const CARD_KIND_ORDER = Object.freeze({ pow: 0, int: 1, spe: 2, dge: 3, blk: 4, fld: 5 });
const cardSortKey = (db, no) => {
  const c = cardOf(db, no);
  if (!c) return `0-${no}`;
  return `1-${c.user === 'any' ? 'y' : c.user === 'breeder' ? 'z' : 'a'}-${CARD_KIND_ORDER[c.kind] ?? 9}-${no}`;
};

// ===== 保存の形(6-1)。読むときは必ずここを通す(無い・壊れているときは既定値) =====
const CARD_SAVE_KEYS = Object.freeze({
  // point(mh_card_point_v1)は、ビートPをやめてビートPにした(2026-10-26 社長)ので、もう読まない。消さずに残す(⑦)
  collection: 'mh_card_collection_v1', decks: 'mh_card_decks_v1', point: 'mh_card_point_v1', starter: 'mh_card_starter_v1',
  daily: 'mh_card_daily_v1', record: 'mh_card_record_v1', cpuUnlocked: 'mh_card_cpu_unlocked_v1',
  tutorial: 'mh_card_tutorial_v1', // 練習試合(チュートリアル)を終えた・飛ばした・100 を渡した印(86-card-tutorial.jsx)
  pity: 'mh_card_pack_pity_v1', // パックの天井(弾ごとに、キラなしで開けた数。89-card-pack.jsx)
  pitySplit: 'mh_card_pack_pity_split_v1', // 以前の4弾の天井の数を新しい8弾へ写した印(1回だけ。89 の cardSplitPity)
  shop: 'mh_card_shop_v1',       // マーケットで買ったスターターキットの印(89-card-pack.jsx)
  topAssist: 'mh_card_top_assist_v1', // トップの助手の「立ち絵/コメント」の出し入れ(84。無ければ両方ON)
  rankSync: 'mh_card_rank_sync_v1',   // ランキングへ最後に送った行の中身(同じなら送り直さない。90-card-rank.jsx)
  bgm: 'mh_card_bgm_v1',              // 対戦の BGM { cpu: 'auto' か 曲id, pvp: 曲id }(設計書 5-3。いまの mh_bgm_arrangement は触らない)
  cpuPlaylist: 'mh_card_cpu_playlist_v1', // 助手と対戦の曲の並び { v:1, assistants:{ 助手id: [曲id 1〜5] } }(2026-10-26。cardNormalizeCpuPlaylist)
  settings: 'mh_card_settings_v1',    // 演出の速さ・守れないときの自動パス(normalizeCardSettings)
  gacha: 'mh_card_gacha_points_v1',   // ガチャポイント(ブースターパック1つで +10・上限なし。89 の cardNormalizeGacha。2026-10-27 社長)
  catalogs: 'mh_card_catalogs_v1',    // 持っているバトルカードカタログの冊数(ガチャポイント500で1冊。89 の cardExchangeCatalog / cardUseCatalog)
  weeklyReward: 'mh_card_weekly_reward_v1', // 受け取った週間報酬の週の一覧 ['card_weekly_2026-11-02', …](90 の cardWeeksAwaitingReward。壊れているときは何も配らない)
  aiTalk: 'mh_card_ai_talk_v1',       // 助手のおしゃべり(AI)の入/切 { on }(無ければ入。83-card-battle-talk-ai.jsx の cardNormalizeAiTalk)
  aiRecipe: 'mh_card_ai_recipe_v1',   // 助手の3つのデッキ(型ごとの方針・名前・ひとこと・組んだ時刻)と組み直しの数(83-card-ai-deck.jsx の cardNormalizeAiRecipe。2026-11-08)
  aiDeckHistory: 'mh_card_ai_deck_history_v1', // 助手の「これまでのデッキ」(組み直す前のデッキ。助手ごとに新しい順で10個まで。83-card-ai-deck.jsx の cardNormalizeAiHistory。2026-11-08)
  aiRecipe2: 'mh_card_ai_recipe_v2',  // 助手の推し・好き・素顔のデッキ(顔ごとの方針・名前・ひとこと・組んだ時刻)と組み直しの数(83-card-ai-deck.jsx。2026-11-08。v1 は読むだけで残す)
  aiDeck: 'mh_card_ai_deck_v1',       // 助手のデッキを AI で組むかの入/切 { on }(無ければ入。83-card-ai-deck.jsx の cardNormalizeAiDeck)
});
// カードで使う・もらうポイントはビートP(2026-10-26 社長「ビートPを廃止してビートポイントにして」)。
//   保存先はビートPのもの(25-storage.jsx の RHYTHM_EVENT_POINTS_KEY・mh_rhythm_event_points_v1)。数はビートPのときのまま
//   ★CARD_SAVE_KEYS には入れない。デバッグの「カードバトルの記録を消す」が CARD_SAVE_KEYS を全部消すので、入れるとビートPまで消える
//   ★検査(node で 82 だけ読む)では 25-storage が無いので、同じ名前を書いておく
const CARD_POINT_STORE_KEY = typeof RHYTHM_EVENT_POINTS_KEY !== 'undefined' ? RHYTHM_EVENT_POINTS_KEY : 'mh_rhythm_event_points_v1';
// 前のカードポイントの残りを、ビートPへ1回だけ移す(2026-10-26 社長「ビートPに1回だけ移す」。未公開なので社長とデバッグ端末の分だけ)
//   ・前のキー(mh_card_point_v1)は読むだけ。消さない・書き換えない(⑦)
//   ・印(mh_card_points_to_beatp_migrated_v1)とビートPを1つの取引で書く。途中で失敗したら両方戻るので、二重に足されることも、印だけ立つこともない
//   ・壊れた値・0以下は足さない(印は立てる)
const CARD_POINT_MIGRATED_KEY = 'mh_card_points_to_beatp_migrated_v1';
const cardPointMigrationAmount = (legacyRaw, migrated) => {
  if (migrated === true) return 0;
  if (typeof legacyRaw !== 'number' && typeof legacyRaw !== 'string') return 0;
  const n = Number(legacyRaw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
// getValue / setValue / saveAll は storeGet / storeSet / saveStoredValuesOrRollback(検査から差し替えて呼べるように引数で受け取る)
const cardMigratePointsOnce = async (getValue, setValue, saveAll) => {
  const migrated = await getValue(CARD_POINT_MIGRATED_KEY, null, false);
  if (migrated === true) return { added: 0, saved: false };
  const legacy = await getValue(CARD_SAVE_KEYS.point, null, false);
  const add = cardPointMigrationAmount(legacy, migrated);
  const entries = [{ key: CARD_POINT_MIGRATED_KEY, before: migrated, next: true }];
  if (add > 0) {
    const beatBefore = await getValue(CARD_POINT_STORE_KEY, null, false);
    entries.push({ key: CARD_POINT_STORE_KEY, before: beatBefore, next: Math.min(Number.MAX_SAFE_INTEGER, cardNormalizePoint(beatBefore) + add) });
  }
  const saved = await saveAll(entries, getValue, setValue);
  return { added: saved ? add : 0, saved };
};
const cardIsPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const cardNormalizeCollection = (v) => {
  const out = {};
  if (!cardIsPlainObject(v)) return out;
  // 知らない番号も残す(あとから届くカード・弾のため。消さない)
  Object.entries(v).forEach(([k, n]) => { const x = Number(n); if (Number.isFinite(x) && x > 0) out[k] = Math.min(99, Math.floor(x)); });
  return out;
};
const cardNormalizePoint = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0; };
const cardNormalizeStarter = (v) => (cardIsPlainObject(v) && typeof v.kit === 'string' && v.kit ? { kit: v.kit, at: Number.isFinite(Number(v.at)) ? Number(v.at) : 0 } : null);
// 組めるデッキの数(2026-10-30 社長「5セットまでしか組めないけど20ぐらいまで増やせない?」→ 20。上げるだけなので今の保存はそのまま読める)
const CARD_DECK_MAX = 20;
const cardNormalizeDecks = (v) => {
  const decks = (cardIsPlainObject(v) && Array.isArray(v.decks) ? v.decks : []).filter(cardIsPlainObject).slice(0, CARD_DECK_MAX).map((d, i) => ({
    id: typeof d.id === 'string' && d.id ? d.id : `deck${i + 1}`,
    name: typeof d.name === 'string' && d.name ? d.name.slice(0, 20) : `デッキ${i + 1}`,
    monsters: Array.isArray(d.monsters) ? d.monsters.filter((x) => typeof x === 'string').slice(0, 3) : [],
    cards: Array.isArray(d.cards) ? d.cards.filter((x) => typeof x === 'string').slice(0, CARD_BATTLE_DECK_SIZE) : [],
  }));
  const active = cardIsPlainObject(v) && decks.some((d) => d.id === v.active) ? v.active : (decks[0] ? decks[0].id : null);
  return { active, decks };
};
// quickLoops … その日にバトルカードの対戦でクイック周回へ足した周の数(2026-10-26 で足した項目。トップの周回の札の詳細に出す。無い人は0)
// 切り替えの夜の持ち越し(17 の jstDayCarry と同じ。82 は単独でも読まれるのでここに持つ)。
//   前は0時区切りで、0:00〜4:00 に「次の日」の日付で保存されている。それがちょうど today の次の日なら、その日を今日として扱う
const cardDayCarry = (saved, today) => {
  if (typeof saved !== 'string' || typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved)) return today;
  const t = Date.parse(`${today}T00:00:00Z`);
  return Number.isFinite(t) && saved === new Date(t + 86400000).toISOString().slice(0, 10) ? saved : today;
};
const cardNormalizeDaily = (v, today0) => {
  const today = cardDayCarry(cardIsPlainObject(v) ? v.day : null, today0);
  const base = { day: today, cpuPoint: 0, pvpPoint: 0, firstWin: false, foes: {}, quickLoops: 0 };
  if (!cardIsPlainObject(v) || v.day !== today) return base;
  return { day: today, cpuPoint: cardNormalizePoint(v.cpuPoint), pvpPoint: cardNormalizePoint(v.pvpPoint), firstWin: v.firstWin === true, foes: cardIsPlainObject(v.foes) ? { ...v.foes } : {}, quickLoops: cardNormalizePoint(v.quickLoops) };
};
const CARD_LEVEL_ORDER = Object.freeze(['easy', 'normal', 'hard', 'expert', 'master']);
// MFバトルカードの BGM。top … トップ画面(練習試合の外)/ cpu … 'auto'(相手の助手に合わせる)か曲id / pvp … 曲id。無い・知らない曲idは既定へ戻す(isTrack: 曲idか確かめる関数)
// 既定: トップ画面は「MF × ICHIKA MIX」(atsu_cup_theme。2026-10-26 社長「入ったときのBGMをMFいちかみっくすに」)。対戦は前のとおり
//   助手と対戦は 'auto'(助手ごとの曲)・マルチは ichika_battle(#3634 で一度対戦まで ICHIKA にしたのを戻した)
//   ★mh_card_bgm_v1 は、オプションで曲を選んだときにだけ書く。選んだ人の値はそのまま読む(書き換えない)。top は足した項目なので、前からの人も既定で補う
const CARD_BGM_DEFAULT = Object.freeze({ top: 'atsu_cup_theme', cpu: 'auto', pvp: 'ichika_battle' });
// 'random' … 選べる曲の中から毎回ちがう曲(2026-10-30 社長「曲の設定にランダムもほしい」)。top・pvp と、助手と対戦の並び([CARD_BGM_RANDOM] の1つだけ)で使える
//   ★前の版は 'random' を知らない曲として既定へ戻して読む(書き換えはしない)。選んでいない人は今のまま
const CARD_BGM_RANDOM = 'random';
const normalizeCardBgm = (v, isTrack = () => true) => {
  const r = cardIsPlainObject(v) ? v : {};
  const pick = (x, def) => (x === CARD_BGM_RANDOM || (typeof x === 'string' && isTrack(x)) ? x : def);
  return {
    top: pick(r.top, CARD_BGM_DEFAULT.top),
    cpu: r.cpu === 'auto' || (typeof r.cpu === 'string' && isTrack(r.cpu)) ? r.cpu : CARD_BGM_DEFAULT.cpu,
    pvp: pick(r.pvp, CARD_BGM_DEFAULT.pvp),
    // watch … 観戦中の曲(2026-10-30 社長「観戦中の音楽も変えられるようにして」)。足した項目なので、無い人はマルチ対戦の曲で補う
    watch: pick(r.watch, pick(r.pvp, CARD_BGM_DEFAULT.pvp)),
  };
};
// 助手と対戦の曲の並び(2026-10-26 社長の依頼)。助手ごとに1〜5曲を選び、対戦中は全部を1回ずつシャッフルで流す
//   既定は助手ごとの曲1つ(台帳 #3438 の助手の曲。84 の CARD_AI_BGM はここから作る)。この並びがあれば、助手と対戦では
//   mh_card_bgm_v1 の cpu(前の1曲えらび)は使わない。前の値は消さない・書き換えない(⑦)
//   ★知らない助手・知らない曲id・同じ曲の2つ目・6曲目からは落とす。0曲になった助手は既定の1曲に戻す。読むだけでは保存しない
const CARD_PLAYLIST_MAX = 5;
const CARD_CPU_PLAYLIST_DEFAULT = Object.freeze({
  mua: Object.freeze(['melo_toriko']), kiki: Object.freeze(['eiki_boss']), momosuke: Object.freeze(['melo_crossing_field']),
  kyuko: Object.freeze(['melo_toward_the_stars_short']), dra: Object.freeze(['melo_mou_hitotsu_no_sekai_e']), atsu: Object.freeze(['melo_against_my_own_shadow']),
  sorashido: Object.freeze(['monster_hero_theme']),   // Monster Hero(2026-10-27 社長の答え)
  erubin: Object.freeze(['melo_wrath_of_the_thorn_king']),   // 茨の王の怒り(2026-11-06 社長の答え。えるびん登場のお話の最初の曲)
});
const cardNormalizePlaylistList = (v, isTrack = () => true) => {
  if (Array.isArray(v) && v.includes(CARD_BGM_RANDOM)) return [CARD_BGM_RANDOM];   // ランダム(選べる曲ぜんぶ)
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
    // 公開前の助手は既定を足さない(保存の形を変えない)。前に保存した並びがあれば消さずに残す(⑦)
    if (!cardFoeReleased(who)) { if (list.length) assistants[who] = list; continue; }
    assistants[who] = list.length ? list : [...CARD_CPU_PLAYLIST_DEFAULT[who]];
  }
  return { v: 1, assistants };
};
// 1周ぶんの順を作る(全部を1回ずつ)。avoid … 直前に流れた曲。2曲以上なら、その曲を1曲目にしない(周の境目で同じ曲が続かない)
const cardShufflePlaylist = (list, avoid = null, rnd = Math.random) => {
  const order = [...list];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (order.length >= 2 && avoid != null && order[0] === avoid) { const j = 1 + Math.floor(rnd() * (order.length - 1)); [order[0], order[j]] = [order[j], order[0]]; }
  return order;
};
// 並びを流す係(60-app が使う)。音の出し方は io で受け取る(検査が node で動かせるように)
//   io … { setOnce(曲id か null, { onEnd, onFail }) 1回だけ流す曲を決める / play(曲id) 鳴らす / preload(曲id) 先に読む / silence() BGMを止める }
//   start(並び, いま鳴っている曲) … 2曲以上なら、全部を1回ずつシャッフルで流す(対戦を始めるたびに呼ぶ=順を作り直す)。1曲以下はふつうに鳴らす
//   ・流れ終わった(onEnd)ときだけ次へ。1周が終わったら、直前の曲が1曲目にならないよう並べ直す
//   ・読み込めない曲(onFail)は飛ばす。並びの曲が続けて全部だめなら、並びをやめて止める(何度も読み直さない)
//   ・stop() のあと、または新しい start() のあとは、前の並びの onEnd・onFail が遅れて来ても何もしない
const cardPlaylistPlayer = (io, rnd = Math.random) => {
  let run = null;
  const stop = () => { if (run) { run = null; io.setOnce(null); } };
  const start = (list, playing = null) => {
    const ids = (Array.isArray(list) ? list : []).filter((id, i, a) => typeof id === 'string' && id && a.indexOf(id) === i);
    stop();
    if (ids.length < 2) { if (ids[0]) io.play(ids[0]); return; }
    const me = { list: ids, order: cardShufflePlaylist(ids, playing, rnd), at: 0, fails: 0 };
    run = me;
    const next = () => {
      const last = me.order[me.at];
      me.at += 1;
      if (me.at >= me.order.length) { me.order = cardShufflePlaylist(me.list, last, rnd); me.at = 0; }
      playAt();
    };
    const playAt = () => {
      if (run !== me) return;
      const key = me.order[me.at];
      io.setOnce(key, {
        onEnd: () => { if (run !== me) return; me.fails = 0; next(); },
        onFail: () => {
          if (run !== me) return;
          me.fails += 1;
          if (me.fails >= me.list.length) { stop(); io.silence(); return; }
          next();
        },
      });
      io.play(key);
      // 次の1曲だけ先に読んでおく(並びの曲を全部いっぺんには読まない)
      const after = me.order[me.at + 1];
      if (after && io.preload) io.preload(after);
    };
    playAt();
  };
  return { start, stop, active: () => !!run };
};
// 演出の設定。speed … 'normal' / 'fast'(相手の考える間と、決着から結果までを短くする)
//   autoPass … 守れるカードが1枚も無いとき、自動で「守らない」にする(既定は ON。理由の一言は少し見せてから進む)
const CARD_SETTINGS_DEFAULT = Object.freeze({ speed: 'normal', autoPass: true });
const normalizeCardSettings = (v) => {
  const r = cardIsPlainObject(v) ? v : {};
  const pick = (val, list, def) => (list.includes(val) ? val : def);
  const onOff = (val, def) => (val === 'ON' || val === 'OFF' ? val : def);
  // 前の「対戦の進む速さ」(speed: 'fast')は、相手が考える時間「はやい」と結果までの間「短め」の2つに分けた。前の値はここで引き継ぐ
  const oldFast = r.speed === 'fast';
  const think = pick(r.think, CARD_THINK_IDS, oldFast ? 'FAST' : 'NORMAL');
  return {
    speed: think === 'FAST' || think === 'FAST2' ? 'fast' : 'normal', // 前の作りが読む名前(残しておく)
    autoPass: r.autoPass !== false,
    // quickAutoStart … MFバトルカードを開いたら裏のクイック∞周回を自動で始める・負けたら数秒おいて始め直す(社長 2026-10-25。モンヒロビートの「開いたら自動で始める」と同じ中身。最初は OFF)
    quickAutoStart: r.quickAutoStart === true,
    // ここから下は、対戦中の設定(社長 2026-10-25「オプションでバトル中の設定関係を各種作って」)。既定はどれも、足す前の動きと同じ
    think,
    resultWait: pick(r.resultWait, ['NORMAL', 'SHORT', 'QUICK'], oldFast ? 'SHORT' : 'NORMAL'),
    motion: pick(r.motion, ['FULL', 'SHORT', 'OFF'], 'FULL'),
    shake: onOff(r.shake, 'ON'),
    damageNum: onOff(r.damageNum, 'ON'),
    // 大技のカットイン(2026-10-31 社長「この形と文で入れて」)。前からの人は「出す」
    cutin: onOff(r.cutin, 'ON'),
    bubble: pick(r.bubble, ['MANY', 'NORMAL', 'FEW', 'OFF'], 'NORMAL'),
    confirmUse: onOff(r.confirmUse, 'OFF'),
    confirmEnd: onOff(r.confirmEnd, 'OFF'),
    press: pick(r.press, ['SHORT', 'NORMAL', 'LONG'], 'NORMAL'),
    drag: onOff(r.drag, 'ON'),
    gutsPick: onOff(r.gutsPick, 'OFF'),
    handText: pick(r.handText, ['NORMAL', 'LARGE'], 'NORMAL'),
    handSort: pick(r.handSort, ['DRAW', 'KIND'], 'DRAW'),
  };
};
// 相手が考える時間の倍率(1 が足す前の「ふつう」、0.5 が前の「はやい」)
const CARD_THINK_IDS = ['SLOW2', 'SLOW', 'NORMAL', 'FAST', 'FAST2'];
const CARD_THINK_PACE = Object.freeze({ SLOW2: 2, SLOW: 1.5, NORMAL: 1, FAST: 0.5, FAST2: 0.25 });
// 勝ち負けが決まってから結果の画面までの間(ms)。NORMAL・SHORT は足す前の「ふつう」「はやい」と同じ
const CARD_RESULT_WAIT_MS = Object.freeze({ NORMAL: 2200, SHORT: 1200, QUICK: 500 });
// 長押しで詳しい画面が出るまで(ms)。NORMAL は足す前と同じ
const CARD_PRESS_MS = Object.freeze({ SHORT: 300, NORMAL: 450, LONG: 700 });
// 助手のひとこと: 1ターンにしゃべる数(NORMAL は足す前の CARD_LINE_PER_TURN と同じ 2)。OFF は勝ち負けも含めて出さない
const CARD_BUBBLE_PER_TURN = Object.freeze({ MANY: 3, NORMAL: 2, FEW: 1, OFF: 0 });
// オプションに並べる対戦中の設定(モンヒロバトルの BATTLE_FX_SETTING_ITEMS と同じ形: 題・説明・選択肢の名前と一言)。
// bool … 保存は true/false(自動パス)。only … 'cpu' は助手と対戦だけに効く(マルチ対戦では相手が人なので効かない)
const CARD_SETTING_GROUPS = Object.freeze([
  { title: '演出', items: [
    { key: 'motion', title: '技の動き', desc: '技を出したときに、モンスターが相手へ向かって動く演出です。「短め」は攻める側の動きを省き、受けた・よけた・防いだ動きだけ出します。',
      options: [{ id: 'FULL', label: 'ふつう', note: '全部の動き' }, { id: 'SHORT', label: '短め', note: '受ける側だけ' }, { id: 'OFF', label: '出さない', note: 'すぐ次へ' }] },
    { key: 'cutin', title: '大技のカットイン', desc: 'ダメージ6以上の大技を出したときに、カードの絵と技の名前が大きく横切る演出です。技の動きが「ふつう」のときだけ出ます。',
      options: [{ id: 'ON', label: '出す', note: '大きく横切る' }, { id: 'OFF', label: '出さない', note: 'すぐ動く' }] },
    { key: 'shake', title: '画面の揺れ', desc: '攻撃を受けたモンスターが揺れる演出です。止めても光や数字は出ます。',
      options: [{ id: 'ON', label: '揺らす', note: 'いつもの見た目' }, { id: 'OFF', label: '揺らさない', note: '酔いやすい人向け' }] },
    { key: 'damageNum', title: 'ダメージの数字', desc: '攻撃を受けたモンスターの上に出る「−3」などの大きな数字です。出さなくても、ライフの数字とバーは減ります。',
      options: [{ id: 'ON', label: '出す', note: '大きな数字' }, { id: 'OFF', label: '出さない', note: 'ライフだけ' }] },
  ] },
  { title: '速さ', items: [
    { key: 'think', title: '相手が考える時間', only: 'cpu', desc: 'フリー対戦で、相手の助手が技や守りを決めるまでの間です。マルチ対戦では相手が人なので変わりません。',
      options: [{ id: 'SLOW2', label: 'とても\nゆっくり', note: '×2' }, { id: 'SLOW', label: 'ゆっくり', note: '×1.5' }, { id: 'NORMAL', label: 'ふつう', note: '×1' }, { id: 'FAST', label: 'はやい', note: '×0.5' }, { id: 'FAST2', label: 'とても\nはやい', note: '×0.25' }] },
    { key: 'resultWait', title: '結果までの間', only: 'cpu', desc: 'フリー対戦で、勝ち負けが決まってから結果の画面に移るまでの間です。',
      options: [{ id: 'NORMAL', label: 'ふつう', note: '約2秒' }, { id: 'SHORT', label: '短め', note: '約1秒' }, { id: 'QUICK', label: 'すぐ', note: '約0.5秒' }] },
  ] },
  { title: '助手', items: [
    { key: 'bubble', title: '対戦中のひとこと', only: 'cpu', desc: 'フリー対戦で、相手の助手がしゃべる吹き出しの多さです。「出さない」は、勝ち負けのときも出しません。',
      options: [{ id: 'MANY', label: '多め', note: '1ターン3回まで' }, { id: 'NORMAL', label: 'ふつう', note: '1ターン2回まで' }, { id: 'FEW', label: '少なめ', note: '1ターン1回まで' }, { id: 'OFF', label: '出さない', note: 'しゃべらない' }] },
  ] },
  { title: '操作', items: [
    { key: 'confirmUse', title: '技を使う前の確認', desc: '技を選んで相手をタップ(か運んで置く)したときに、「使いますか？」と1回確かめます。押しまちがいを防げます。',
      options: [{ id: 'OFF', label: '確かめない', note: 'すぐ使う' }, { id: 'ON', label: '確かめる', note: '「使う」で決める' }] },
    { key: 'confirmEnd', title: 'ターン終了の確認', desc: 'ガッツを置いて「ターン終了」を押したときに、1回確かめます。',
      options: [{ id: 'OFF', label: '確かめない', note: 'すぐ終わる' }, { id: 'ON', label: '確かめる', note: '「終わる」で決める' }] },
    { key: 'press', title: '長押しで詳しく出るまで', desc: 'カードを長押ししたときに、大きな絵と文の画面が出るまでの時間です。',
      options: [{ id: 'SHORT', label: '短め', note: '約0.3秒' }, { id: 'NORMAL', label: 'ふつう', note: '約0.45秒' }, { id: 'LONG', label: '長め', note: '約0.7秒' }] },
    { key: 'drag', title: '手札を運ぶ操作', desc: '手札を指で持って、狙うモンスターやガッツの置き場へ運ぶ操作です。使わないときは、タップだけで遊びます。',
      options: [{ id: 'ON', label: '使う', note: '運んでもタップでも' }, { id: 'OFF', label: '使わない', note: 'タップだけ' }] },
  ] },
  { title: '自動', items: [
    { key: 'autoPass', bool: true, title: '守れないときは自動で「守らない」', desc: '攻撃されたときに、使える回避・防御のカードが1枚も無ければ、理由を少し見せてから自動で「守らない」にします。',
      options: [{ id: 'ON', label: 'する', note: '自動で進む' }, { id: 'OFF', label: 'しない', note: '自分で押す' }] },
    { key: 'gutsPick', title: 'ガッツにするカードのおすすめ', desc: 'ガッツを置く場面になったら、おすすめのカードを先に選んでおきます。選び直してから「ターン終了」を押せます。',
      options: [{ id: 'OFF', label: '選ばない', note: '自分で選ぶ' }, { id: 'ON', label: '選んでおく', note: '直してもOK' }] },
  ] },
  { title: '表示', items: [
    { key: 'handText', title: '手札の下の字', desc: '手札の下に出す名前・ガッツ・ダメージの字の大きさです。狭い画面では、ふつうのままになります。',
      options: [{ id: 'NORMAL', label: 'ふつう', note: 'いつもの大きさ' }, { id: 'LARGE', label: '大きめ', note: '読みやすく' }] },
    { key: 'handSort', title: '手札の並べ方', desc: '手札を並べる順番です。並べ方を変えても、出すカードは変わりません。',
      options: [{ id: 'DRAW', label: '引いた順', note: 'いつもの並び' }, { id: 'KIND', label: '種類順', note: 'ちから→かしこさ→特殊→回避→防御' }] },
  ] },
]);
// 難易度ごとの数 { easy: n, … }。知らない難易度は捨てる
const cardNormalizeLevelCounts = (v) => {
  const r = cardIsPlainObject(v) ? v : {};
  return Object.fromEntries(CARD_LEVEL_ORDER.map((lv) => [lv, cardNormalizePoint(r[lv])]));
};
// 週の区切り: モンヒロビートの週間ランキングと同じ、日本時間の月曜 4:00 から(カゲあつくん)。週の鍵はその月曜の日付(YYYY-MM-DD)
//   2026-11-09 04:00 JST(CARD_WEEK_SWITCH_MS)から4:00区切り。それより前は月曜 5:00 区切り(2026-11-07 社長「ぜんぶ4時に統一」→ 週は次の週から)。
//   切り替えの週(2026-11-02 の週)だけ1時間短い。週の鍵の形・値は前も後も変わらない
const CARD_WEEK_START_HOUR_JST = 4;
const CARD_WEEK_START_HOUR_JST_OLD = 5;
const CARD_WEEK_SWITCH_MS = Date.UTC(2026, 10, 8, 19, 0, 0); // 2026-11-09 04:00 JST
const cardWeekStartHourAt = (now) => (Number(now) >= CARD_WEEK_SWITCH_MS ? CARD_WEEK_START_HOUR_JST : CARD_WEEK_START_HOUR_JST_OLD);
const cardWeekKeyJst = (now) => {
  const d = new Date(Number(now) + (9 - cardWeekStartHourAt(now)) * 3600 * 1000);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
// ランキングの元にする数(台帳 #3513)。本当に対戦した勝ちだけを数える(デバッグから・公開前は数えない)。
//   total … 難易度ごとの勝ち数(通算) / week … その週の難易度ごとの勝ち数 / streak … いまの連勝と、いちばん長い連勝
const cardNormalizeRank = (v) => {
  const r = cardIsPlainObject(v) ? v : {};
  const week = cardIsPlainObject(r.week) ? r.week : {};
  const streak = cardIsPlainObject(r.streak) ? r.streak : {};
  const now = cardNormalizePoint(streak.now);
  return {
    total: cardNormalizeLevelCounts(r.total),
    week: { key: typeof week.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week.key) ? week.key : '', wins: cardNormalizeLevelCounts(week.wins) },
    streak: { now, best: Math.max(now, cardNormalizePoint(streak.best)) },
  };
};
const cardNormalizeRecord = (v) => {
  const r = cardIsPlainObject(v) ? v : {};
  const cpu = cardIsPlainObject(r.cpu) ? r.cpu : {};
  const pvp = cardIsPlainObject(r.pvp) ? r.pvp : {};
  const beaten = cardIsPlainObject(r.beaten) ? r.beaten : {};
  const byLevel = cardIsPlainObject(r.byLevel) ? r.byLevel : {};
  return {
    cpu: { win: cardNormalizePoint(cpu.win), lose: cardNormalizePoint(cpu.lose), surrender: cardNormalizePoint(cpu.surrender) },
    pvp: { win: cardNormalizePoint(pvp.win), lose: cardNormalizePoint(pvp.lose) },
    beaten: Object.fromEntries(Object.entries(beaten).filter(([, x]) => x === true)), // 1回でも勝った助手(印だけ)
    recent: Array.isArray(r.recent) ? r.recent.filter(cardIsPlainObject).slice(0, 30) : [],
    // 2026-10-24 足した項目(前からの人は 0 で補う)。難易度ごとの勝ち・負け(投了も負け)。記録の画面に出す
    byLevel: { win: cardNormalizeLevelCounts(byLevel.win), lose: cardNormalizeLevelCounts(byLevel.lose) },
    rank: cardNormalizeRank(r.rank),
  };
};
// 1戦の結果を記録へ足す。rankable … ランキングに数えてよい対戦か(公開後・デバッグでない人・デバッグの入口でない)
const cardRecordAfter = (record, { who, level, outcome, at, rankable }) => {
  const rec = cardNormalizeRecord(record);
  const win = outcome === 'win';
  const lv = CARD_LEVEL_ORDER.includes(level) ? level : null;
  const side = win ? 'win' : 'lose';
  const next = {
    ...rec,
    cpu: { ...rec.cpu, [outcome]: (rec.cpu[outcome] || 0) + 1 },
    beaten: win ? { ...rec.beaten, [who]: true } : rec.beaten,
    recent: [{ at, who, level, outcome }, ...rec.recent].slice(0, 30),
    byLevel: lv ? { ...rec.byLevel, [side]: { ...rec.byLevel[side], [lv]: rec.byLevel[side][lv] + 1 } } : rec.byLevel,
  };
  if (!rankable || !lv) return next;
  const key = cardWeekKeyJst(at);
  const weekWins = rec.rank.week.key === key ? rec.rank.week.wins : cardNormalizeLevelCounts(null);
  const streakNow = win ? rec.rank.streak.now + 1 : 0;
  next.rank = {
    total: win ? { ...rec.rank.total, [lv]: rec.rank.total[lv] + 1 } : rec.rank.total,
    week: { key, wins: win ? { ...weekWins, [lv]: weekWins[lv] + 1 } : weekWins },
    streak: { now: streakNow, best: Math.max(rec.rank.streak.best, streakNow) },
  };
  return next;
};
// ランキングの表 card_battle_ranks へ送る1行(1人1行・上書き)。週が変わっていたら、その週の数は 0 にして送る
const cardRankRow = (record, { dexCount, dexTotal, userName, icon, profileFrame, breederId, now }) => {
  const rank = cardNormalizeRecord(record).rank;
  const key = cardWeekKeyJst(now);
  const weekWins = rank.week.key === key ? rank.week.wins : cardNormalizeLevelCounts(null);
  const row = {
    user_name: String(userName || '名無しのブリーダー').slice(0, 40),
    ...(typeof breederId === 'string' && breederId ? { breeder_id: breederId } : {}),
    icon: icon ?? null,
    ...(profileFrame ? { profile_frame: profileFrame } : {}),
    week_key: key,
    best_streak: rank.streak.best,
    current_streak: rank.streak.now,
    dex_count: cardNormalizePoint(dexCount),
    dex_total: cardNormalizePoint(dexTotal),
  };
  CARD_LEVEL_ORDER.forEach((lv) => { row[`wins_${lv}`] = rank.total[lv]; row[`week_wins_${lv}`] = weekWins[lv]; });
  return row;
};
const cardNormalizeCpuUnlocked = (v) => {
  const r = cardIsPlainObject(v) ? v : {};
  return { hard: r.hard === true, expert: r.expert === true, master: r.master === true };
};
// 記録から、開いているはずの強さを足す(2026-10-26 社長「ハード解放したのにできてない」)。
//   1つ下の強さで勝ったことがあれば開いている扱い(NORMAL→HARD・HARD→EXPERT・EXPERT→MASTER)。勝ち数(byLevel)と最近の対戦(recent)の両方を見る。
//   読み込みのときに足すだけで、保存へは書き戻さない(次に勝ったとき、ふだんどおり一緒に保存される)。数を配る処理ではないので、何度通っても増えない
const cardUnlockedWithRecord = (unlocked, record) => {
  const u = cardNormalizeCpuUnlocked(unlocked);
  const rec = cardNormalizeRecord(record);
  const wonAt = (lv) => rec.byLevel.win[lv] > 0 || rec.recent.some((x) => x.level === lv && x.outcome === 'win');
  const out = { ...u };
  for (let i = 1; i < CARD_LEVEL_ORDER.length - 1; i++) {
    const next = CARD_LEVEL_ORDER[i + 1];
    if (!out[next] && wonAt(CARD_LEVEL_ORDER[i])) out[next] = true;
  }
  return out;
};
const cardLevelOpen = (unlocked, levelId) => levelId === 'easy' || levelId === 'normal' || (unlocked && unlocked[levelId] === true);

// スターターを配る(一度きり。印がある人には二度と配らない)。300 ビートPもいっしょに
const CARD_STARTER_POINT = 300;
const cardGrantStarter = (db, { collection, decks, point, starter }, kitId, now) => {
  if (starter) return null;
  const kit = db.starters[kitId];
  if (!kit) return null;
  const nextCol = { ...collection };
  [...kit.monsters, ...kit.cards].forEach((no) => { nextCol[no] = Math.min(99, (nextCol[no] || 0) + 1); });
  const deck = { id: `starter_${kitId}`, name: kit.name, monsters: kit.monsters.slice(), cards: kit.cards.slice() };
  const nextDecks = { active: deck.id, decks: [deck, ...decks.decks.filter((d) => d.id !== deck.id)].slice(0, CARD_DECK_MAX) };
  return { collection: nextCol, decks: nextDecks, point: point + CARD_STARTER_POINT, starter: { kit: kitId, at: now } };
};

// コンピューター戦の結果(4-1・社長が案Aに決めた 台帳 #3484)
//   ビートP: 勝ち … 難易度の点 / 負け(最後まで)… 勝ちの 3/4(切り捨て)× (自分の番の数 ÷ 10。10回で満額)/ 降参 … 倒した相手のモンスター × 10(減ったあとの負けの数まで。0体なら0)
//   ★負けのビートPも自分の番の数で減らす(2026-10-26 社長。すぐ負けて回しても得にならないように)
//   クイック周回: 勝ち … 難易度の周 / 負け … 勝ちの 3/4 × (自分の番の数 ÷ 10。10回で満額)/ 降参 … 倒した数 × 負けの3分の1(0体なら0)
//   ★負けを勝ちの 3/4 にしたのは 2026-10-26 社長「助手とのバトルも負けても報酬もっとあげよう」(前はビートP 25・周回は勝ちの半分)
//   ★かかった時間は見ない(止めて放っておいても増えない)。自分の番を3回やる前に終わった試合は、どちらも0(すぐ降参・すぐ負けで回せないように)
//   1日の上限は設けない(社長 2026-10-24。#3531 で取り消し)。その日はじめての勝ちの +50 だけは1日1回
// 負けでもらえる割合(勝ちの 3/4)。ビートPもクイック周回も、勝ちの数にこれを掛けて切り捨てる
const CARD_LOSE_SHARE = 3 / 4;
const cardLosePoint = (level) => Math.floor(level.point * CARD_LOSE_SHARE);
const cardLoseLoops = (level) => Math.floor(level.loops * CARD_LOSE_SHARE);
// 負けの数を、自分の番の数で減らす(10回で満額。切り捨て)。助手と対戦・マルチ対戦の負けと投了で使う
const cardLoseScaled = (n, ownTurns) => Math.floor(n * Math.min(1, Math.max(0, Number(ownTurns) || 0) / CARD_LOSE_FULL_TURNS));
const CARD_SURRENDER_POINT_PER_KO = 10;
const CARD_FIRST_WIN_BONUS = 50;
const CARD_MIN_OWN_TURNS = 3;
const CARD_LOSE_FULL_TURNS = 10;
// マルチ対戦: 勝ち・負け(最後まで)・途中で抜けた で分かれる。
//   2026-10-26 社長: 勝ちは MASTER の2倍(ビートP 400・44周)、負けは MASTER と同じ(150・自分の番10回で16周。投了も MASTER と同じ)、抜けたら0。
//   1日の上限(dailyMax)も、同じ相手と1日3戦まで(sameFoePerDay)もなくした(社長「同じ相手の縛りもいらないよ」)
//   2026-10-27 社長「バトルカードのマルチの報酬はさらに2倍していい」: x … 勝ち・負け・投了の数を、下の数で出したあと x 倍する(端数の出方も今の比率のまま)
const CARD_PVP_REWARD = Object.freeze({ x: 2, win: { point: CARD_AI_LEVELS.master.point * 2, loops: CARD_AI_LEVELS.master.loops * 2 }, lose: { point: cardLosePoint(CARD_AI_LEVELS.master), loops: cardLoseLoops(CARD_AI_LEVELS.master) }, left: { point: 0, loops: 0 } });
// その人が自分の番を何回やったか(1ターン目は先攻の番)
const cardOwnTurns = (st, p) => {
  const t = Math.max(0, Number(st && st.turn) || 0);
  return st && st.first === p ? Math.ceil(t / 2) : Math.floor(t / 2);
};
// 倒した相手のモンスターの数
const cardKoCount = (st, p) => ((st && st.players && st.players[cardOther(p)]) ? st.players[cardOther(p)].mons.filter((m) => m.ko).length : 0);
// 1戦の結果のもと(自分の番の数・倒した数)。st が無いとき(古い呼び方)は満額あつかい
const cardResultFacts = (st, p = CARD_ME) => (st ? { ownTurns: cardOwnTurns(st, p), kos: cardKoCount(st, p) } : { ownTurns: CARD_LOSE_FULL_TURNS, kos: 0 });
const cardCpuBasePoint = (levelId, outcome, facts) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  if (facts.ownTurns < CARD_MIN_OWN_TURNS) return 0;
  if (outcome === 'win') return level.point;
  if (outcome === 'lose') return cardLoseScaled(cardLosePoint(level), facts.ownTurns);
  if (outcome === 'surrender') return Math.min(cardLoseScaled(cardLosePoint(level), facts.ownTurns), facts.kos * CARD_SURRENDER_POINT_PER_KO);
  return 0;
};
// コンピューター戦のクイック周回(◯周ぶん)。周回クリア扱いにするかどうか(クイックで通したことがあるか)は、配る側(60-app)が決める
const cardCpuLoops = (levelId, outcome, facts = cardResultFacts(null), mult = 1) => {
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  if (facts.ownTurns < CARD_MIN_OWN_TURNS) return 0;
  const loseFull = cardLoseLoops(level);
  let n = 0;
  if (outcome === 'win') n = level.loops;
  else if (outcome === 'lose') n = Math.floor(loseFull * Math.min(1, facts.ownTurns / CARD_LOSE_FULL_TURNS));
  else if (outcome === 'surrender') n = Math.min(loseFull, Math.round((facts.kos * loseFull) / 3));
  return cardLifeUpApply(n, mult);
};
// 助手ライフ: カード部屋にいる助手と対戦すると、ごほうび(ビートP・カードランクの経験値・クイック周回)が 1.5倍(2026-11-07 社長・案A)
//   手で遊んだ助手と対戦だけ。その日はじめての勝ちの +50・+30 は倍にしない。0 は 0 のまま
//   2026-11-11 移動が1日12回になったので、上乗せを +0.5 → +0.375(×1.375。1日に取れる量はいまの約1.5倍。台帳 #5304・#5328)
const CARD_LIFE_UP_MULT = 1.375;
const CARD_LIFE_UP_LABEL = '1.375倍'; // 画面に出す倍率の字(帯・結果・ヘルプと同じ)
const cardLifeUpApply = (n, mult = 1) => {
  const v = Number.isFinite(n) ? n : 0;
  return Number.isFinite(mult) && mult > 1 && v > 0 ? Math.round(v * mult) : v;
};
const cardCpuReward = (daily, levelId, outcome, facts = cardResultFacts(null), mult = 1) => {
  const base = cardCpuBasePoint(levelId, outcome, facts);
  // 上限なし(何戦してももらえる)。daily.cpuPoint は前のまま数えるだけで、もらえる数には使わない(保存の形は変えない・決まり⑦)
  // mult … カード部屋にいる助手と対戦したとき 1.5(cardLifeUpApply)。base は倍にする前の数(結果の画面で「ふだん」に出す)
  const got = cardLifeUpApply(base, mult);
  const bonus = outcome === 'win' && base > 0 && !daily.firstWin ? CARD_FIRST_WIN_BONUS : 0;
  // full・ownTurns・kos は結果の画面で「減った理由」を出すためだけ(2026-10-26 カゲあつくんの通しの点検「負けの 42 に理由が無い」)
  const level = CARD_AI_LEVELS[levelId] || CARD_AI_LEVELS.normal;
  const full = outcome === 'win' ? level.point : cardLosePoint(level);
  return { base, got, lifeUp: got > base, capped: false, bonus, total: got + bonus, short: facts.ownTurns < CARD_MIN_OWN_TURNS, full, ownTurns: facts.ownTurns, kos: facts.kos, daily: { ...daily, cpuPoint: daily.cpuPoint + got, firstWin: daily.firstWin || bonus > 0 } };
};
// 勝ったら次の難易度を開く(NORMAL→HARD→EXPERT→MASTER)
const cardUnlockAfterWin = (unlocked, levelId) => {
  const i = CARD_LEVEL_ORDER.indexOf(levelId);
  const next = CARD_LEVEL_ORDER[i + 1];
  if (i < 1 || !next || unlocked[next]) return unlocked;
  return { ...unlocked, [next]: true };
};

// コンピューターどうしを最後まで戦わせる(検査と勝率の試算用)
const cardSimulate = (db, { decks, policies, seed = 1, first = 0, maxSteps = 4000 }) => {
  let st = cardCreateGame(db, { decks, seed, first });
  let s = (seed * 7919) >>> 0;
  const rand = () => { const n = cardRngNext(s); s = n.s; return n.v; };
  for (let i = 0; i < maxSteps && st.winner === null; i++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    const act = cardAiChooseAction(db, st, policies[who], rand);
    const next = cardApplyAction(db, st, act);
    if (!next) { const fb = st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : st.phase === 'guts' ? { type: 'guts', hand: [] } : null; st = cardApplyAction(db, st, fb) || st; if (!fb) break; }
    else st = next;
  }
  return st;
};
