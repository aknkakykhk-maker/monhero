// ===== MFバトルカード: マルチ対戦(人どうしの対戦) =====
// 2026-10-24 社長「この案で作る」(台帳 #126)。担当はバトル部。案: docs/spec/card-battle/MULTI_PLAN.md
// ★公開まではデバッグ設定からだけ入れる。ルールの本体(82-card-battle-core.jsx)には手を入れない
//
// 作り
//   ・通信はモンヒロビートの「みんなで対戦」と同じ Supabase Realtime の Broadcast だけ(部品 rhythmMultiOpenSocket・77)。部屋は realtime:mhc-room-<合言葉>
//   ・2台はそれぞれ「自分 = 0・相手 = 1」の見え方で場を持つ。届いた手は、狙う先の人の番号(target.p)を入れ替えてから当てる
//   ・相手の手札と山札は、番号の無い「仮の札」(CARD_PVP_HIDDEN)。使われた瞬間に、その札の番号だけが届く(reveal)。
//     捨て札は表なので、手を送るたびに自分の捨て札の並びも送り、相手の場の「仮の札」を本物に置き換える
//   ・山札の順は、試合の前に「封」(指紋)だけを見せ合い、終わってから中身を見せ合う。相手の端末で試合を最初からなぞり直し、
//     引いた・使ったカードと勝ち負けが合っていなければ、その試合は無効(cardPvpVerify)
//
// 区切り1(いま): 合言葉の部屋で、2人が1戦を最後まで遊べる。時間切れ・切断・報酬・だれとでも・強さの点数は、このあとの区切り

// 公開の印: MFバトルカードの公開(RELEASE_FLAGS.cardBattle)と同じ日に開ける(2026-10-25 社長 案A)。見るたびに引く(読み込み時に後ろの部品の const を触らない)。
// 印が偽のあいだは、デバッグ設定から入ったときだけ入れる
const cardPvpOpen = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardBattle === true;
// 送るアイコンの値の長さ(前は8文字で切っていて、id が読めなくなった。2026-10-26)
const CARD_PVP_ICON_MAX = 64;
const CARD_PVP_HIDDEN = -1;               // 相手の見えない札
const CARD_PVP_ROOM_TOPIC = 'realtime:mhc-room-';
const CARD_PVP_HEARTBEAT_MS = 2000;
const CARD_PVP_RESEND_MS = 1500;          // 「受け取った」が来ない手を送り直す間
const CARD_PVP_ALIVE_MS = 120000;         // これだけ何も届かなければ抜けた扱い(社長: iPhone でアプリを切り替えて戻る分。2026-10-27 社長が60秒→120秒。
//   相手の電波が途切れている間は、相手の持ち時間の時計を止め、この120秒だけで決める。帯の「あと◯秒で相手の負け」と本当に終わる時間をそろえるため)
const CARD_PVP_NAME_MAX = 16;
// 区切り2: 持ち時間(ルールの本文 CARD_BATTLE.md 1-3)。自分の番60秒・守り15秒。3回続けて使い切ったら負け
const CARD_PVP_TURN_MS = 60000;
const CARD_PVP_GUARD_MS = 15000;
const CARD_PVP_TIMEOUT_LOSE = 3;
const CARD_PVP_STALL_GRACE_MS = 20000;    // 相手の持ち時間が過ぎても手が来ないとき、これだけ待ってから相手の負けにする(電波の遅れの分)
const CARD_PVP_QUIET_MS = 6000;           // これだけ相手から何も届かなければ「電波が途切れています」を出す
const CARD_PVP_ECHO_MISS = 4;             // 自分の送った知らせ(2秒おき)が、これだけ続けて自分に返らなければ、こちらの電波が切れたとみる(切れたと知らされない切れ方。2026-12-22 総点検169番)
const CARD_PVP_CONNECT_WAIT_MS = 10000;   // つなぎ直しの返事がこれだけ来なければ、もう1度つなぎ直す
const CARD_PVP_RECONNECT_MS = 3000;       // こちらの電波が切れたら、これおきにつなぎ直す
const CARD_PVP_VERIFY_WAIT_MS = 15000;
// 見回り(2秒おき)の間がこれだけあいたら、自分の端末が止まっていた(重い・アプリを裏にした)とみる。
//   止まっていた側が戻った瞬間に「相手から60秒届いていない」と見て相手を負けにし、2台とも勝ちになっていた(2026-10-27 テンケンくんの通し遊び・部長)
const CARD_PVP_SLEEP_MS = 10000;    // 相手の封がこれだけ届かなければ、確かめずに終える(相手が抜けたなど)
// 抜けた人は、少しのあいだ部屋に入れない(新しい保存キー。モンヒロビートの mh_rhythm_multi_penalty_v1 と同じ考え方)
const CARD_PVP_PENALTY_KEY = 'mh_card_pvp_penalty_v1';
const CARD_PVP_PENALTY_MS = 3 * 60 * 1000;
const cardPvpNormalizePenalty = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
// 定型のチャット(打たない。1.5秒に1回まで)
const CARD_PVP_STAMPS = Object.freeze(['よろしく！', 'ナイス！', 'うまい！', '考え中…', 'ありがとう！', 'もう1回やろ！']);
const CARD_PVP_CHAT_GAP_MS = 1500;
// 区切り3: だれとでも(受付)。待っている人どうしが自分の部屋の合言葉を知らせ合い、あとから来た人が、先に待っている人の部屋へ入る
const CARD_PVP_LOBBY_TOPIC = 'realtime:mhc-lobby-free';
const CARD_PVP_LOBBY_FRESH_MS = 6000;     // これより古い知らせの人は、もう待っていない
const CARD_PVP_LOBBY_JOIN_MS = 8000;      // 入った部屋で、これだけ始まらなければ、自分の部屋へ戻ってさがし直す
// 強さの点数(勝つと上がる・はじめ1500)。表と関数は docs/sql/card-battle-pvp/CARD_BATTLE_PVP_APPLY.sql(窓口が流す)
const CARD_PVP_RATING_TABLE = 'card_battle_pvp_ratings';
const CARD_PVP_RATING_START = 1500;
// 強さの点数を付け直した時刻(ms・2026-10-28 社長: 1500+48×(勝ち−負け)・k=96)。0 … まだ付け直していない。
//   付け直しより前の試合は、記録の「強さの移り」のグラフに入れない(点数の物差しが変わり、段差に見えるため。92 の cardPvpRatingChart)
const CARD_PVP_RERATE_AT = Date.parse('2026-10-28T11:06:19+09:00'); // 統括部長が付け直しを流したと知らせた時刻

// ---- 純粋な計算(ここから下の UI と通信を使わない。tools/card/card-pvp-check.js が node で確かめる) ----

// 相手から見た手を、自分から見た手にする(狙う先の人の番号だけが入れ替わる)
const cardPvpFlip = (act) => {
  if (!act || typeof act !== 'object') return act;
  const out = JSON.parse(JSON.stringify(act));
  if (out.target && (out.target.p === 0 || out.target.p === 1)) out.target.p = 1 - out.target.p;
  return out;
};
// その手で表になる自分の手札(手札の番号 → カードの番号)。ガッツへ伏せる手は見せない
const cardPvpRevealOf = (st, act, p = 0) => {
  if (!st || !act) return {};
  const hand = st.players[p].hand;
  // 見せる段(死神の力)は、手札を全部見せる
  const idxs = act.type === 'reveal' ? hand.map((_, i) => i) : act.type === 'guard' ? [act.hand] : (act.type === 'attack' || act.type === 'breeder' || act.type === 'discard' || act.type === 'pray') ? (act.hand || []) : [];
  const out = {};
  idxs.forEach((i) => { if (Number.isInteger(i) && i >= 0 && i < hand.length) out[i] = hand[i]; });
  return out;
};
// 試合の始まり(自分の見え方)。相手のデッキはモンスターだけが表で、技カードは全部「仮の札」
// first … 先攻の人(自分から見た番号)
const cardPvpNewGame = (db, { myDeck, mySeed, foeMonsters, foeCount = CARD_BATTLE_DECK_SIZE, first, names }) => cardCreateGame(db, {
  decks: [{ monsters: myDeck.monsters, cards: myDeck.cards }, { monsters: foeMonsters, cards: Array.from({ length: foeCount }, () => CARD_PVP_HIDDEN) }],
  names, seed: mySeed >>> 0, first,
});
// いま決める人(自分から見た番号)。始める前のガッツは後攻、捨てさせられたときは捨てる人(84 の cardDeciderOf と同じ)
const cardPvpDecider = (st) => (st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? 1 - st.first : cardDecider(st));
// 届いた相手の手を、自分の場に当てる。★ルールの本体は「だれの番か」を見ないので、相手の番でない手はここではねる。だめな手(持っていない札・ガッツが足りない・捨て札の数が合わない)は null
// msg … { act(相手の見え方), reveal:{ 手札の番号: カードの番号 }, discard:[相手の捨て札の並び] }
const cardPvpApplyRemote = (db, st, msg) => {
  if (!st || !msg || !msg.act || st.winner !== null || cardPvpDecider(st) !== 1) return null;
  const s = cardClone(st);
  const foe = s.players[1];
  // 相手の手札は、いつも仮の札に戻してから当てる(死神の力で見せてもらった札・捨て札から戻した札が、本物の番号のまま残らないように)
  if (!(s.pendingChoice && s.pendingChoice.src === 'oppHand')) foe.hand = foe.hand.map(() => CARD_PVP_HIDDEN);
  // 捨て札の仮の札は、届いた並びで先に本物へ(魔神ファイナルのように、捨て札の中身で効き目が変わる札があるため)。
  //   届くのは手を当てたあとの並びだが、手の前からあった札は同じ場所にある
  if (Array.isArray(msg.discard)) foe.discard.forEach((no, i) => { if (no === CARD_PVP_HIDDEN && cardOf(db, msg.discard[i])) foe.discard[i] = msg.discard[i]; });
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
    // 表の捨て札は本物に置き換える(こちらで分かっている札と食い違ったらだめ)
    for (let i = 0; i < msg.discard.length; i++) {
      const have = next.players[1].discard[i];
      if (!cardOf(db, msg.discard[i]) || (have !== CARD_PVP_HIDDEN && have !== msg.discard[i])) return null;
    }
    next.players[1].discard = msg.discard.slice();
    // 捨て札から選ぶ段(回避プログラム・悪夢など)の候補は、本物の捨て札で作り直す。払ったガッツはこちらでは仮の札のまま捨て札に入るので、
    //   絞り込みのある札だと候補が相手の端末より少なくなり、相手が選んだ手をはねて試合が止まった(2026-10-27 総点検D)。いま使った札は選べない
    const ch = next.pendingChoice;
    if (ch && ch.p === 1 && ch.src === 'discard' && !(st.pendingChoice)) {
      const fa = cardPvpFlip(msg.act);
      const e = cardEff(cardOf(db, ch.card), 'choose');
      const used = Array.isArray(fa.hand) ? fa.hand.length : 0;
      if (e) ch.cands = cardChoiceCands(db, next, 1, fa.mon !== undefined ? fa.mon : -1, e, next.players[1].discard.length - used);
    }
  }
  next.players[1].deck = next.players[1].deck.map(() => CARD_PVP_HIDDEN); // 山札へ戻した札(伝説のちから・時間稼ぎなど)も仮の札に
  return next;
};
// 相手の捨て札の並びだけが届いたとき(こちらの手で相手のガッツが捨て札へ行ったあとなど)。数が合わなければそのまま
const cardPvpPatchDiscard = (db, st, list) => {
  if (!st || !Array.isArray(list) || list.length !== st.players[1].discard.length) return st;
  if (list.some((no, i) => !cardOf(db, no) || (st.players[1].discard[i] !== CARD_PVP_HIDDEN && st.players[1].discard[i] !== no))) return st;
  const s = cardClone(st);
  s.players[1].discard = list.slice();
  return s;
};

// 同じ所(まだ次の手を打っていない場)か。届いた並びで直る「相手の捨て札の中身」だけは、ちがっても同じ所とみる(cardPvpPatchDiscard)
const cardPvpSpotOf = (st) => JSON.stringify({ ...st, players: st.players.map((p, i) => (i === 1 ? { ...p, discard: p.discard.length } : p)) });
const cardPvpSameSpot = (a, b) => a === b || (!!a && !!b && cardPvpSpotOf(a) === cardPvpSpotOf(b));

// 持ち時間の区切り。決める人・番・守りの回が変わったら、時計をはじめから(攻撃と、そのあとのガッツは同じ60秒)
// 見せる段(死神の力)は守りと同じ短い時間。選ぶ段は攻撃の番のうちなので、ふつうの時間
const cardPvpLimitMs = (st) => (st.pending || st.pendingDiscard || st.pendingReveal || st.pendingPray ? CARD_PVP_GUARD_MS : CARD_PVP_TURN_MS); // おいのりの窓も守りと同じ短い時間
const cardPvpClockKey = (st) => `${cardPvpDecider(st)}-${st.turn}-${st.pendingPray ? `p${st.log.length}` : st.pending ? `g${st.log.length}` : st.pendingDiscard ? `d${st.log.length}` : st.pendingReveal ? `r${st.log.length}` : st.pendingChoice ? `c${st.log.length}` : st.phase === 'setup' ? 's' : 'm'}`;
// 持ち時間を使い切ったときの手(その番を終える・守らない)。攻撃の番は「攻撃おわり」のあと、ガッツへ回さずにターン終了
// 選ぶ段は、いちばん前の候補を選ぶ
const cardPvpTimeoutAct = (st) => (st.pendingPray ? { type: 'pray' } : st.pendingReveal ? { type: 'reveal' } : st.pendingChoice ? { type: 'choose', pick: st.pendingChoice.cands[0] }
  : st.pendingDiscard ? { type: 'discard', hand: Array.from({ length: st.pendingDiscard.n }, (_, i) => i) }
  : st.phase === 'setup' ? { type: 'setupGuts', hand: [] } : st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : { type: 'guts', hand: [] });
// 1戦でもらえる数(台帳 #119 の対人戦: 勝ち24周・200/負け12周・50/抜けた0。1日の上限は無し・同じ相手の制限も無し(社長の決め直し))
// 負けの周回は、自分の番の数が10回で満額(助手と対戦と同じ)。投了は倒した数で決める。自分の番が3回より前に終わった試合は0
// 2026-10-27 社長: マルチの報酬は、下の数で出したあと CARD_PVP_REWARD.x 倍(2倍)。助手と対戦は変えない
const cardPvpReward = (outcome, facts) => {
  const r = cardPvpRewardBase(outcome, facts);
  const x = Number.isInteger(CARD_PVP_REWARD.x) && CARD_PVP_REWARD.x > 0 ? CARD_PVP_REWARD.x : 1;
  return { ...r, point: r.point * x, loops: r.loops * x };
};
const cardPvpRewardBase = (outcome, facts) => {
  const f = facts || { ownTurns: 0, kos: 0 };
  if (f.ownTurns < CARD_MIN_OWN_TURNS || outcome === 'left') return { point: 0, loops: 0, short: f.ownTurns < CARD_MIN_OWN_TURNS };
  const W = CARD_PVP_REWARD.win, L = CARD_PVP_REWARD.lose;
  if (outcome === 'win') return { point: W.point, loops: W.loops, short: false };
  // 負けのビートPも自分の番の数で減らす(82 の cardLoseScaled。2026-10-26 社長)。投了の最大は減ったあとの負けの数
  if (outcome === 'surrender') return { point: Math.min(cardLoseScaled(L.point, f.ownTurns), f.kos * CARD_SURRENDER_POINT_PER_KO), loops: Math.min(L.loops, Math.round((f.kos * L.loops) / 3)), short: false };
  return { point: cardLoseScaled(L.point, f.ownTurns), loops: Math.floor(L.loops * Math.min(1, f.ownTurns / CARD_LOSE_FULL_TURNS)), short: false };
};

// 封(山札の切り方とデッキ)。終わるまで中身は見せず、指紋だけを先に渡す
const cardPvpSealText = ({ seed, salt, deck }) => JSON.stringify({ s: seed >>> 0, k: String(salt), m: deck.monsters, c: deck.cards });
const cardPvpSha256 = async (text) => {
  const c = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : null;
  if (!c) return '';
  const buf = await c.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
};
// 両方の封を開けた本当の始まり(自分の見え方)。相手の山札は、相手が自分の端末で切ったのと同じ順になる
const cardPvpTruthGame = (db, { myDeck, mySeed, foeDeck, foeSeed, first, names }) => {
  const st = cardCreateGame(db, { decks: [myDeck, foeDeck], names, seed: mySeed >>> 0, first });
  const theirs = cardCreateGame(db, { decks: [foeDeck, myDeck], seed: foeSeed >>> 0, first: 1 - first });
  st.players[1] = { ...theirs.players[0], name: st.players[1].name };
  return st;
};
// 試合をなぞり直す。history … [{ by: 0|1, act(自分の見え方), reveal }] を、起きた順に
// 返り値 { ok, why, winner } … ok が false なら無効。winner はなぞり直した結果(投了・抜けたで終わったときは null のまま)
const cardPvpVerify = (db, { myDeck, mySeed, foeDeck, foeSeed, first, names, history, winner }) => {
  if (!foeDeck || !Array.isArray(foeDeck.cards) || !Array.isArray(foeDeck.monsters)) return { ok: false, why: '相手のデッキが読めない' };
  const problems = cardDeckProblems(db, foeDeck);
  if (problems.length) return { ok: false, why: `相手のデッキが決まりに合わない(${problems[0]})` };
  let st = cardPvpTruthGame(db, { myDeck, mySeed, foeDeck, foeSeed, first, names });
  for (let n = 0; n < history.length; n++) {
    const e = history[n];
    if (cardPvpDecider(st) !== e.by) return { ok: false, why: `${n + 1}手目: ターンでない人の手` };
    if (e.by === 1) {
      for (const [k, no] of Object.entries(e.reveal || {})) {
        if (st.players[1].hand[Number(k)] !== no) return { ok: false, why: `${n + 1}手目: 相手の手札に無いカードを使った` };
      }
    }
    const next = cardApplyAction(db, st, e.act);
    if (!next) return { ok: false, why: `${n + 1}手目: ルールに合わない手` };
    st = next;
  }
  if (winner !== undefined && winner !== null && st.winner !== winner) return { ok: false, why: '勝ち負けが合わない' };
  return { ok: true, why: '', winner: st.winner };
};

// 受け取った知らせを作り直す(知らない形は捨てる・数は上限で切る)。モンヒロビートの rhythmMultiCleanMessage と同じ考え方
const cardPvpInt = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);
const cardPvpCleanAct = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  // backToAttack … ガッツの段から攻撃の段へ戻る(項目なし。2026-10-27 社長。マルチ・観戦・見返しがこの掃除を通る)
  const types = ['setupGuts', 'guts', 'attack', 'breeder', 'guard', 'pass', 'endAttacks', 'discard', 'reveal', 'choose', 'pray', 'backToAttack'];
  if (!types.includes(raw.type)) return null;
  const act = { type: raw.type };
  if (raw.type === 'guard') {
    act.hand = cardPvpInt(raw.hand, 20); act.mon = cardPvpInt(raw.mon, 2); if (act.hand === null || act.mon === null) return null;
    if (raw.to !== undefined) { act.to = cardPvpInt(raw.to, 2); if (act.to === null) return null; } // 隠れるの移す先
    return act;
  }
  if (raw.type === 'reveal' || raw.type === 'backToAttack') return act; // 項目なしの手(余計な項目は捨てる)
  // 選ぶ段: 手札か捨て札の番号(捨て札は50枚を超えない)
  if (raw.type === 'choose') { act.pick = cardPvpInt(raw.pick, 60); return act.pick === null ? null : act; }
  if (Array.isArray(raw.hand)) { act.hand = raw.hand.slice(0, 20).map((i) => cardPvpInt(i, 20)); if (act.hand.some((i) => i === null)) return null; }
  if (raw.mon !== undefined) { act.mon = cardPvpInt(raw.mon, 2); if (act.mon === null) return null; }
  if (raw.target !== undefined) {
    if (raw.target === null) act.target = null;
    else { const p = cardPvpInt(raw.target && raw.target.p, 1); const m = cardPvpInt(raw.target && raw.target.m, 2); if (p === null || m === null) return null; act.target = { p, m }; }
  }
  // 影縛りの名指し(守りの札の名前)。本当に名前かどうかは、当てるとき(cardApplyAction)にカードの表で確かめる
  // ショットガンの割り振り(相手の3体ぶんの点)
  if (raw.split !== undefined) { if (!Array.isArray(raw.split) || raw.split.length !== 3) return null; act.split = raw.split.map((x) => cardPvpInt(x, 30)); if (act.split.some((x) => x === null)) return null; }
  // 合体の組(メインを出す子・サブを出す子・出る混血)
  if (raw.fuse !== undefined) { const f = raw.fuse || {}; const a = cardPvpInt(f.a, 2), b = cardPvpInt(f.b, 2); if (a === null || b === null || typeof f.no !== 'string' || !/^C-[0-9A-Z-]{1,8}$/.test(f.no)) return null; act.fuse = { a, b, no: f.no }; }
  // 羽化の取りかえ先(2026-10-31)。本当に候補かどうかは、当てるとき(cardApplyAction)に出し方の表で確かめる
  if (raw.emerge !== undefined) { if (typeof raw.emerge !== 'string' || !/^C-[0-9A-Z-]{1,8}$/.test(raw.emerge)) return null; act.emerge = raw.emerge; }
  // カード投げ(169): 捨てる手札の番号。落とすと、受ける側で手が合わずにはねて試合が止まった(2026-10-27 総点検D)。0枚([])も手の一部
  if (raw.toss !== undefined) { if (!Array.isArray(raw.toss)) return null; act.toss = raw.toss.slice(0, 20).map((i) => cardPvpInt(i, 20)); if (act.toss.some((i) => i === null)) return null; }
  if (raw.form !== undefined) { if (raw.form !== 'air' && raw.form !== 'ground') return null; act.form = raw.form; } // 変形・トランスフォーム
  if (raw.bind !== undefined && raw.bind !== null) { if (typeof raw.bind !== 'string' || !raw.bind || raw.bind.length > 16) return null; act.bind = raw.bind; }
  return act;
};
// カードの番号は「061」「C-001」のような短い文字(data/card-battle-cards.js)
const cardPvpCardId = (v) => (typeof v === 'string' && /^[0-9A-Z-]{1,10}$/.test(v) ? v : null);
const cardPvpCleanCards = (list, max) => (Array.isArray(list) ? list.slice(0, max).map(cardPvpCardId) : null);
const cardPvpCleanMessage = (raw) => {
  if (!raw || typeof raw !== 'object' || typeof raw.t !== 'string' || typeof raw.from !== 'string') return null;
  const from = raw.from.slice(0, 40);
  if (raw.t === 'hb') {
    const mons = cardPvpCleanCards(raw.mons, 3);
    return { t: 'hb', from, name: rhythmMultiText(raw.name, CARD_PVP_NAME_MAX), icon: rhythmMultiText(raw.icon, CARD_PVP_ICON_MAX), fr: typeof raw.fr === 'string' ? raw.fr.slice(0, 40) : null, at: Number.isFinite(raw.at) ? raw.at : 0,
      mons: mons && mons.length === 3 && !mons.includes(null) ? mons : null, count: cardPvpInt(raw.count, 60),
      seal: typeof raw.seal === 'string' && /^[0-9a-f]{64}$/.test(raw.seal) ? raw.seal : null, match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : null,
      bid: typeof raw.bid === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.bid) ? raw.bid : null,
      // デッキ名(対戦開始の画面に出すだけ。2026-10-26 で足した項目。古い版は送らないので null)
      dn: typeof raw.dn === 'string' ? (rhythmMultiText(raw.dn, 30) || null) : null,
      // 何回目の試合か(「もう1戦」。2026-10-26 で足した項目。古い版は送らないので 0)
      rd: cardPvpInt(raw.rd, 1000) || 0,
      // 観戦している人の数(ホストが数えて相手へ渡す。2026-10-27 で足した項目。古い版は送らないので 0)
      w: cardPvpInt(raw.w, 999) || 0,
      // この試合は終わった、の印(終わった試合の番号。2026-10-27 で足した項目。古い版は送らないので null)
      ov: typeof raw.ov === 'string' ? raw.ov.slice(0, 40) : null,
      // ルールの版(2026-10-27 で足した項目。古い版は送らないので null)
      rv: cardPvpRv(raw.rv),
      // 招待の部屋を開いたまま、ほかの画面へ出ている(2026-10-30 で足した項目。古い版は送らないので 0)。出ているあいだは試合を始めない
      aw: raw.aw === 1 ? 1 : 0 };
  }
  if (raw.t === 'start') return { t: 'start', from, match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : '', hostFirst: raw.hostFirst === true, guest: typeof raw.guest === 'string' ? raw.guest.slice(0, 40) : '' };
  if (raw.t === 'act') {
    const act = cardPvpCleanAct(raw.act);
    const seq = cardPvpInt(raw.seq, 100000);
    const discard = cardPvpCleanCards(raw.discard, 60);
    if (!act || !seq || (discard && discard.includes(null))) return null;
    const reveal = {};
    if (raw.reveal && typeof raw.reveal === 'object') for (const [k, v] of Object.entries(raw.reveal).slice(0, 5)) { const i = Number(k); if (Number.isInteger(i) && i >= 0 && i < 20 && cardPvpCardId(v)) reveal[i] = v; }
    return { t: 'act', from, match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : '', seq, act, reveal, discard };
  }
  if (raw.t === 'ack') {
    const discard = cardPvpCleanCards(raw.discard, 60);
    return { t: 'ack', from, seq: cardPvpInt(raw.seq, 100000) || 0, discard: discard && !discard.includes(null) ? discard : null };
  }
  if (raw.t === 'open') {
    const cards = cardPvpCleanCards(raw.cards, 60);
    const mons = cardPvpCleanCards(raw.mons, 3);
    if (!cards || cards.includes(null) || !mons || mons.includes(null)) return null;
    return { t: 'open', from, seed: Number.isInteger(raw.seed) ? raw.seed >>> 0 : 0, salt: typeof raw.salt === 'string' ? raw.salt.slice(0, 40) : '', deck: { monsters: mons, cards },
      match: typeof raw.match === 'string' ? raw.match.slice(0, 40) : '' };
  }
  if (raw.t === 'seek') {
    const code = rhythmMultiNormalizeCode(raw.code);
    if (!code || !Number.isFinite(raw.at)) return null;
    // 待っている人の名前・アイコン・フレーム・強さ(入口の「いま相手を待っている人」の一覧に出す。2026-10-27 で足した項目。古い版は送らないので null)
    //   名前はランキングと同じプロフィールの名前。合言葉の部屋・フレンドの部屋はこの通り道に流れないので、一覧に出ない
    return { t: 'seek', from, code, at: raw.at,
      name: typeof raw.name === 'string' ? (rhythmMultiText(raw.name, CARD_PVP_NAME_MAX) || null) : null,
      icon: typeof raw.icon === 'string' ? (rhythmMultiText(raw.icon, CARD_PVP_ICON_MAX) || null) : null,
      fr: typeof raw.fr === 'string' && raw.fr ? raw.fr.slice(0, 40) : null,
      rt: Number.isInteger(raw.rt) && raw.rt >= 0 && raw.rt <= 10000 ? raw.rt : null, rv: cardPvpRv(raw.rv) };
  }
  // ひとこと: 定型(i … 番号)か、自由文(x … 30字まで。2026-10-30 で足した項目。古い版は x を知らないので捨てる)
  // スタンプ(2026-11-11 で足した項目): 顔 sf・言葉 sw の番号を添える。古い版はこれを知らないので、i か x の言葉だけを出す
  if (raw.t === 'chat') {
    const sf = typeof multiStampCleanFace === 'function' ? multiStampCleanFace(raw.sf) : null;
    const sw = typeof multiStampCleanWord === 'function' ? multiStampCleanWord(raw.sw) : null;
    const st = sf && sw ? { sf, sw } : {};
    if (typeof raw.x === 'string') { const x0 = cardChatClean(raw.x); const x = st.sw === 'x' && typeof multiStampCleanText === 'function' ? multiStampCleanText(x0) : x0; return x ? { t: 'chat', from, x, ...st } : null; }
    const i = cardPvpInt(raw.i, CARD_PVP_STAMPS.length - 1); return i === null ? null : { t: 'chat', from, i, ...st };
  }
  // 観戦の人のコメント(ホストが観戦の通り道で受け取り、相手へ渡す。v … 観戦の人の印・n … 名前)
  if (raw.t === 'wsay') { const x = cardChatClean(raw.x); return x ? { t: 'wsay', from, v: typeof raw.v === 'string' ? raw.v.slice(0, 40) : '', n: rhythmMultiText(raw.n, CARD_PVP_NAME_MAX) || 'ブリーダー', x, sp: raw.sp === true } : null; }
  // もう1戦(同じ相手と同じ部屋で。rd … 次の試合の回の番号・seal … 次の試合の山札の封)
  if (raw.t === 'again') { const rd = cardPvpInt(raw.rd, 1000); const seal = typeof raw.seal === 'string' && /^[0-9a-f]{64}$/.test(raw.seal) ? raw.seal : null; return rd && seal ? { t: 'again', from, rd, seal } : null; }
  if (raw.t === 'surrender' || raw.t === 'bye' || raw.t === 'timeout') return { t: raw.t, from };
  // この試合は続けられない(届いた手がルールに合わず、場が食い違った。2026-11-08 で足した項目。古い版は知らないので捨てる)
  if (raw.t === 'void') return typeof raw.match === 'string' && raw.match ? { t: 'void', from, match: raw.match.slice(0, 40) } : null;
  return null;
};

// マルチ対戦の結果で、立ち絵の自分の助手が言う台詞(2026-10-24 社長「このまま入れる」・控え docs/progress/card-battle/multi/result-lines.md)。
// 場面ごとに3本から1本。[台詞, 表情]。ほかの助手の名前は出さない(まだ会っていない子がいるため)。left … 相手が抜けた
const CARD_PVP_RESULT_LINES = Object.freeze({
  mua: {
    win: [['やったー！ 勝っちゃったね♪ あたしまでﾄﾞｷﾄﾞｷしたｗ', 'happy'], ['まぢすごいぢゃん！ 最後の一手、かっこよすぎたよ！', 'excited'], ['勝ち！ この調子で、どんどん強くなっちゃお٩(`･ω･´)و', 'wink']],
    lose: [['くやしー！ でも、いい勝負だったよ！ 次いこ！', 'troubled'], ['ドンマイ！ あたし、ちゃんと見てたよ(｡ ˘-˘)ｳﾝｳﾝ', 'happy'], ['負けちゃったかー…でも、もう1回やったら勝てるって！', 'crying']],
    left: [['えっ、相手いなくなっちゃった？ 勝ちは勝ちだね♪', 'surprise'], ['また会えたら、ちゃんと決着つけよ！', 'normal'], ['あれれ、行っちゃった…次の相手、さがしにいこ！', 'wink']],
  },
  kiki: {
    win: [['お見事でつ。最後まで押し切りましたね( ˘ω˘)9グッ!', 'happy'], ['勝ちましたね♪♪ ためたガッツの使いどころ、ばっちりでした', 'excited'], ['いい勝負でした。火力で押し切るの、気持ちいいでつね', 'wink']],
    lose: [['あれま…惜しかったでつ。次はもっとためて挑みましょう', 'troubled'], ['負けちゃいましたね。でも、ちゃんと食らいついてましたよ(´ー`*)ウンウン', 'normal'], ['そなのか…お相手も強かったでつね。また挑戦しまつか？', 'crying']],
    left: [['あれま、お相手が抜けちゃいましたね。ためたガッツ、使いそびれちゃいました', 'surprise'], ['電波の調子が悪かったのかもしれませんね。次の方をさがしまつか？', 'normal'], ['お相手、行ってしまいました…。またどこかで会えるといいでつね', 'troubled']],
  },
  momosuke: {
    win: [['え、勝った！！ やるじゃん♡ ちょっとだけ見直したw', 'excited'], ['すご！！ 今の、ももでもマネできないかも♡', 'happy'], ['勝ち〜♡ ほらね、やればできるじゃん！！', 'wink']],
    lose: [['あー負けた！！ でもいい勝負だったよ、えらいえらい♡', 'happy'], ['むかつく〜！！ 次はリベンジしよ、もも応援するから！！', 'angry'], ['ドンマイ！ 相手が強すぎただけだよ♡ たぶんw', 'wink']],
    left: [['え、逃げた！？ もも、ちゃんと見てたからね〜♡', 'surprise'], ['まって、相手いなくなったんだけど！！ 勝ち逃げならぬ負け逃げ？w', 'excited'], ['行っちゃった〜。ももの応援が強すぎたかな♡', 'wink']],
  },
  dra: {
    win: [['ふむ、勝ったな。守りの使いどころが良かったぞ', 'happy'], ['おめでとさん。いい勝ち方だったよ、えへへ', 'wink'], ['やるな。カードの組み合わせ、ちゃんと分かってきたな', 'excited']],
    lose: [['わぁ、負けたか。でも惜しかったぞ。山札の残りを見てれば、もう少しいけたな', 'troubled'], ['ドンマイだ。負けた試合のほうが、学ぶことは多いからな', 'normal'], ['ふむ、今日は相手が一枚上だったな。次は守りを厚くしてみるか', 'surprise']],
    left: [['おや、相手が抜けちまったか。最後までやりたかったんだがなぁ', 'surprise'], ['ふむ、急な用事でもできたのかもな。気にせず次いこうな', 'normal'], ['たしかに、決着はつけたかったな。次の相手に期待だ', 'troubled']],
  },
  atsu: {
    win: [['いいね、勝ち！ 最後の詰め、完璧だった笑', 'happy'], ['まじで強くなってるじゃん！ 次は連勝いこ笑', 'excited'], ['ナイス！ その勝ち方、見てて気持ちよかった！', 'wink']],
    lose: [['しゃあない！ デッキいじったら次いけるよ！', 'normal'], ['惜しかったー笑 てか、相手もガチだったな！', 'troubled'], ['負けても胸張っていいよ！ ちゃんと戦えてた笑', 'happy']],
    left: [['あれ、相手抜けた？ 勝ちは勝ちだけど、決着つけたかったな笑', 'surprise'], ['電波かな？ 次の相手さがそ！', 'normal'], ['途中で抜けるのはナシだよな笑 まぁ〜気にせずいこ！', 'wink']],
  },
  kyuko: {
    win: [['ほい、勝ち！ 組み方がはまってたねぇ笑', 'happy'], ['おけ〜、計算どおりって顔してるよぉw', 'wink'], ['いい勝ち方だったねぇ。ガッツの使い方、上手くなってる🫂', 'excited']],
    lose: [['ぐぬぬぬ…惜しかったねぇ。組み方、いっしょに見直そっかぁ', 'angry'], ['まあ、なんとかなるっしょ笑 次は勝てるよぉ', 'normal'], ['負けたけど、見立ては悪くなかったよ。あと一手だったねぇw', 'troubled']],
    left: [['あら、相手いなくなっちゃったぁ。不戦勝はノーカンにしとこ笑', 'surprise'], ['まあ、こういう日もあるっしょ。次いこw', 'normal'], ['ほい、ちょっと物足りないかぁ。次はちゃんと最後までやりたいねぇ', 'wink']],
  },
  sorashido: {   // 2026-10-27 社長「この形で入れる」(フキダシくんの案 v3)。公開の印が立つまで、自分の助手に選べないので出ない
    win: [['勝ちましたね！ 今の組み方、最高でした笑', 'happy'], ['ナイスです！ 読み合い、完全に勝ってました！', 'excited'], ['いい勝ち方ですね！ 攻略まとめに残したいくらいです笑', 'wink']],
    lose: [['惜しい・・・！ 次はどう組むか考えてみませんか', 'troubled'], ['なんくるないさ〜。今の対戦、すごく参考になりました笑', 'normal'], ['相手も強かったですね！ もう1戦いっておきますか？笑', 'happy']],
    left: [['あれ、相手がいなくなりましたね？ 決着つけたかったです笑', 'surprise'], ['電波ですかね？ 次の相手をさがしてみますか！', 'normal'], ['勝ちは勝ちですけど・・・ちょっと物足りないですね', 'troubled']],
  },
  erubin: {   // 2026-11-05 案(ルールくん)。公開の印が立つまで、自分の助手に選べないので出ない
    win: [['勝ったね！ さすが、最後の一手がきれいだったよ☺️', 'happy'], ['いいね！ 見ててこっちまで楽しかったー！', 'excited'], ['おめでとう！ その組み方、俺も参考にしたいな笑', 'wink']],
    lose: [['惜しかったね。でも、いい勝負だったよ', 'troubled'], ['大丈夫、大丈夫。次はきっと勝てるよ😊', 'normal'], ['相手も強かったね。デッキ、いっしょに見直してみよっか？', 'happy']],
    left: [['あれ、相手がいなくなっちゃったね。何かあったのかな？', 'surprise'], ['最後までやりたかったね。次の相手をさがそっか', 'normal'], ['途中で終わっちゃったか…ちょっと物足りないね笑', 'troubled']],
  },
});
const cardPvpResultLine = (who, scene, seed = 0) => {
  const list = ((CARD_PVP_RESULT_LINES[who] || CARD_PVP_RESULT_LINES.mua)[scene]) || [];
  if (!list.length) return null;
  const [text, face] = list[Math.abs(seed) % list.length];
  return { text, face };
};
const cardPvpSeedOf = (text) => String(text || '').split('').reduce((a, ch) => ((a * 31) + ch.charCodeAt(0)) >>> 0, 7);
// いま「だれとでも」で待っている人の一覧(入口に出す)。新しく届いた知らせだけ・先に待っている人が上。合言葉(code)は画面に出さない(入るときにだけ使う)
//   古い版の人(18:08 の公開より前)は名前もアイコンも送らず、だれか分からないので、一覧に出さない(2026-10-27 社長 案ア)。
//   新しい版は、プロフィールが無い人でも名前とアイコンを必ず送る。古い版の人とも、「だれとでも(自分も待つ)」なら、これまでどおり自動で組む(s.seekers には残す)
// ルールの版(見返しの CARD_REPLAY_RULES と同じ値・93)。ルールを変えたら、そちらを1つ上げる。版がちがう人どうしは組まない
//   (同じ手でも結果が変わり、封のなぞり直しが合わなくなる。2026-10-27 社長: 文は「ゲームを更新してください」)。古い版は送らないので null
const cardPvpRulesVersion = () => (typeof CARD_REPLAY_RULES === 'number' ? CARD_REPLAY_RULES : 0);
const CARD_PVP_UPDATE_TEXT = 'ゲームを更新してください';
const cardPvpRv = (v) => (Number.isInteger(v) && v >= 0 && v <= 100000 ? v : null);
const cardPvpSeekerList = (seekers, now, freshMs = CARD_PVP_LOBBY_FRESH_MS) => Object.entries(seekers && typeof seekers === 'object' ? seekers : {})
  .filter(([, x]) => x && Number.isFinite(x.seen) && now - x.seen <= freshMs && typeof x.code === 'string' && (x.name || x.icon) && x.rv === cardPvpRulesVersion())
  .sort((a, b) => a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1))
  .map(([id, x]) => ({ id, code: x.code, name: x.name || 'ブリーダー', icon: x.icon || null, fr: x.fr || null, rt: Number.isInteger(x.rt) ? x.rt : null, waitSec: Math.max(0, Math.min(999, Math.floor((now - x.at) / 1000))) })); // 待っている秒数は相手の端末の時計なので、ずれても0〜999に収める

// ---- 自由文コメントの純粋な計算(言葉の掃除・置き換え・連絡先。決めごとは下の CARD_CHAT の上) ----
const CARD_CHAT_MAX = 30;
const CARD_CHAT_GAP_MS = 3000;
const CARD_CHAT_LIMIT = Object.freeze({ pvp: 30, watch: 20 });
const CARD_CHAT_LOG_MAX = 50;
const CARD_CHAT_PREFS_KEY = 'mh_card_chat_prefs_v1';
const cardChatNormalizePrefs = (v) => ({ free: !(v && typeof v === 'object' && v.free === false), flow: !(v && typeof v === 'object' && v.flow === false) });
// 置き換える言葉(ひらがな・小文字で持つ。カタカナ・全角は、ひらがな・半角にそろえた写しで探す)
const CARD_CHAT_NG = Object.freeze([
  'しね', 'ころす', 'ころせ', 'きえろ', 'ばか', 'あほ', 'まぬけ', 'ざこ', 'きもい', 'きもち悪', 'うざい', 'ぶす', 'でぶ',
  'がいじ', 'ちしょう', 'ちんこ', 'ちんぽ', 'まんこ', 'せっくす', 'えっち', 'おっぱい', 'れいぷ', 'ふぁっく',
  '死ね', '殺す', '殺せ', '馬鹿', '阿呆', '屑', '池沼', '障害者', '雑魚', '気持ち悪',
  'fuck', 'shit', 'bitch', 'sex', 'porn', 'dick', 'pussy', 'asshole', 'idiot', 'stupid',
]);
// 上の言葉を中に含むが、ふつうの言葉(ここに重なる所は置き換えない)。「かす」「はげ」など、ふつうの言葉と重なりやすいものは表に入れていない
const CARD_CHAT_OK = Object.freeze(['ばかり', 'ばかで', 'ばかず', 'しねま', 'あほうどり']);
// カタカナ → ひらがな(1文字ずつ。長さは変えない)
const cardChatHira = (t) => t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
// 探すための写し: 1文字ずつ、全角英数字を半角へ(NFKC)・カタカナをひらがなへ・小文字へ(長さを変えない。変わる字はそのまま)
const cardChatFold = (t) => String(t || '').split('').map((c) => {
  let n = c;
  try { n = c.normalize('NFKC'); } catch (_) { /* 古い端末はそのまま */ }
  if (n.length !== 1) n = c;
  n = cardChatHira(n);
  const l = n.toLowerCase();
  return l.length === 1 ? l : n;
}).join('');
// 見えない文字・改行を消して空白をつめ、30字に切る(見た目の字は変えない。全角の「！」もそのまま)
const cardChatClean = (raw, max = CARD_CHAT_MAX) => {
  let t = String(raw == null ? '' : raw);
  t = t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, max).join('');
};
// 悪い言葉を「●」に(長さはそのまま)
const cardChatMask = (text) => {
  const t = String(text || '');
  if (!t) return t;
  const low = cardChatFold(t);
  const hit = new Array(t.length).fill(false);
  const ok = new Array(t.length).fill(false);
  CARD_CHAT_OK.forEach((w) => { let i = low.indexOf(w); while (i >= 0) { for (let k = i; k < i + w.length; k++) ok[k] = true; i = low.indexOf(w, i + 1); } });
  CARD_CHAT_NG.forEach((w) => { let i = low.indexOf(w); while (i >= 0) { if (!ok[i]) for (let k = i; k < i + w.length; k++) hit[k] = true; i = low.indexOf(w, i + 1); } });
  return hit.some(Boolean) ? t.split('').map((c, i) => (hit[i] ? '●' : c)).join('') : t;
};
// 連絡先らしいもの(URL・メール・電話番号・SNSのID)。空白・記号をはさんだものも見る
const cardChatContact = (text) => {
  let t = String(text || '');
  try { t = t.normalize('NFKC'); } catch (_) { /* 古い端末はそのまま */ }
  t = cardChatHira(t).toLowerCase();
  const flat = t.replace(/[\s\-ー_.。・,、:：/／]/g, '');
  if (/https?|www\.[a-z0-9]|\.(com|net|org|jp|io|me|ly|co|app|gg|tv)\b|どっとこむ|どっとじぇーぴー/.test(t) || /(com|net|org)$/.test(flat) && /\./.test(t)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9-]+/.test(t) || /あっとまーく/.test(t)) return true;
  if (/\d{7,}/.test(flat) || /[0-9０-９〇一二三四五六七八九零]{7,}/.test(flat)) return true;
  if (/(line|らいん|いんすた|insta|twitter|ついったー|tiktok|てぃっくとっく|discord|でぃすこ|youtube|ゆーちゅーぶ|id|あいでぃー)[:：=＝\s]*@?[a-z0-9_.]{3,}/.test(t)) return true;
  return false;
};

// ---- 部屋と通信(ここから下は画面と通信。区切り1)
// ---- 相手のアイコン(2026-10-26 社長といちかさんの対戦で「sneguroc」と字が出た) ----
// アイコンの値は、プロフィールのアイコンの id(モンスターの顔・マーケットのアイコン)・絵の道・絵文字のどれか。
// 前は送るときに8文字で切っていた(「snegurochka」→「sneguroc」)ので id として読めず、字のまま出ていた。いまは CARD_PVP_ICON_MAX(ファイルの頭)まで送る
const cardPvpIconIds = () => {
  const out = [];
  try { Object.keys(ALL_PLAYER_MONSTERS).forEach((k) => { if (ALL_PLAYER_MONSTERS[k] && ALL_PLAYER_MONSTERS[k].iconUrl) out.push(k); }); } catch (_) { /* 無い環境 */ }
  try { BREEDER_MARKET_ITEMS.forEach((m) => { if (m && m.type === 'icon' && typeof m.id === 'string') out.push(m.id); }); } catch (_) { /* 無い環境 */ }
  return out;
};
// 値をアイコンの id にそろえる。古い版が8文字で切って送った値は、先頭が同じ id と見なす(本番の表に残っている値も同じ)
const cardPvpIconId = (v) => {
  if (typeof v !== 'string' || !v) return '';
  if (isImageIconValue(v)) return v;
  const ids = cardPvpIconIds();
  if (ids.includes(v)) return v;
  // 先頭が同じ id がいくつかあるとき(「sneguroc」→ snegurochka_icon・snegurochka_halloween など)は、いちばん短いもの(同じキャラクターのもとの絵)
  if ([...v].length === 8 && /^[A-Za-z0-9_-]+$/.test(v)) { const hit = ids.filter((k) => k.startsWith(v)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)); if (hit.length) return hit[0]; }
  return v;
};
// 絵の道(本編の resolveIconUrl と同じ: モンスターの顔 → マーケットのアイコン)。絵にならなければ null
const cardPvpIconSrc = (v) => {
  const id = cardPvpIconId(v);
  if (!id) return null;
  if (isImageIconValue(id)) return typeof assistantArtFile === 'function' ? assistantArtFile(id) : id; // 前の記録の .PNG の道筋も今の絵へ(2026-12-22)
  try { const m = ALL_PLAYER_MONSTERS[id]; if (m && m.iconUrl) return m.faceIconUrl || m.iconUrl; } catch (_) { /* 無い環境 */ }
  try { const it = BREEDER_MARKET_ITEMS.find((x) => x.id === id && x.type === 'icon'); if (it) return it.icon; } catch (_) { /* 無い環境 */ }
  return null;
};
// 絵文字のアイコン(英数字だけの値は、読めない id なので絵文字とは見なさない)
const cardPvpIconEmoji = (v) => (typeof v === 'string' && v && !/^[\x20-\x7e]+$/.test(v) && [...v].length <= 4 ? v : '');
// 相手(とマルチの自分)のアイコン。プロフィールと同じ部品(ProfileAvatar・フレーム付き)。分からない値は字を出さず、人型のアイコン
const CardPvpAvatar = ({ icon, frame = null, className = 'h-8 w-8' }) => {
  const src = cardPvpIconSrc(icon);
  const emoji = src ? '' : cardPvpIconEmoji(icon);
  return (
    <ProfileAvatar src={src || undefined} id={cardPvpIconId(icon) || undefined} frameId={frame || null} fit small className={`${className} shrink-0`}
      fallback={<span data-card-pvp-avatar-fallback className="flex h-full w-full items-center justify-center rounded-full bg-slate-800 text-[18px] leading-none">{emoji || '👤'}</span>}/>
  );
};

// ---- 強さの点数(表 card_battle_pvp_ratings・関数 card_battle_pvp_report)。表がまだ無い環境でも壊れない(無いと分かったら以後アクセスしない) ----
let _cardPvpRatingsUnavailable = false;
const sbCardPvpReport = async ({ match, me, foe, winner, reason, turns, name, icon, frame }) => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/card_battle_pvp_report`, {
      method: 'POST', headers: SB_HEADERS, signal: controller.signal,
      body: JSON.stringify({ p_match_id: match, p_me: me, p_foe: foe, p_winner: winner, p_reason: String(reason || '').slice(0, 20), p_turns: Number.isFinite(turns) ? turns : 0, p_name: String(name || '').slice(0, 40), p_icon: icon || null, p_frame: frame || null }),
    });
    const body = await res.text();
    if (!res.ok) { if (_isMissingTableError(res.status, body) || res.status === 404) _cardPvpRatingsUnavailable = true; return null; }
    try { return JSON.parse(body); } catch (_) { return body; }
  } catch (_) { return null; } finally { clearTimeout(timer); }
};
const cardPvpRatingFromRow = (row) => {
  if (!row || typeof row !== 'object' || typeof row.breeder_id !== 'string') return null;
  const n = (v) => (Number.isFinite(v) ? v : 0);
  return { breederId: row.breeder_id, userName: typeof row.user_name === 'string' ? row.user_name : '', icon: typeof row.icon === 'string' ? row.icon : '', profileFrame: typeof row.profile_frame === 'string' ? row.profile_frame : '',
    rating: Number.isFinite(row.rating) ? row.rating : CARD_PVP_RATING_START, wins: n(row.wins), loses: n(row.loses) };
};
// 自分の行だけ読む(上位50に入っていないときの「あなたの強さ」)。無ければ null
const sbFetchCardPvpOwnRating = async (breederId) => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined' || typeof breederId !== 'string' || !breederId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id,user_name,icon,profile_frame,rating,wins,loses&breeder_id=eq.${encodeURIComponent(breederId)}&limit=1`, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    const e = Array.isArray(rows) ? cardPvpRatingFromRow(rows[0]) : null;
    return e && e.wins + e.loses > 0 ? e : null;
  } finally { clearTimeout(timer); }
};
// 自分より点数の高い人の数(上位50の外のときの順位)。数だけ読む
const sbCountCardPvpAbove = async (rating) => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined' || !Number.isFinite(rating)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id&rating=gt.${Math.floor(rating)}&wins=gte.0&limit=1000`, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    return Array.isArray(rows) ? { above: rows.length, capped: rows.length >= 1000 } : null;
  } finally { clearTimeout(timer); }
};
const sbFetchCardPvpRatings = async () => {
  if (_cardPvpRatingsUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=breeder_id,user_name,icon,profile_frame,rating,wins,loses&wins=gte.0&order=rating.desc,updated_at.asc&limit=50`, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    if (!res.ok) { if (_isMissingTableError(res.status, body)) { _cardPvpRatingsUnavailable = true; return null; } throw new Error(`${CARD_PVP_RATING_TABLE} ${res.status}`); }
    const rows = JSON.parse(body || '[]');
    return (Array.isArray(rows) ? rows : []).map(cardPvpRatingFromRow).filter((e) => e && e.wins + e.loses > 0);
  } finally { clearTimeout(timer); }
};

// ---- フレンドから招待(区切り4・表 card_battle_invites)。モンヒロビートの friend_invites と同じ形の、カード用の新しい表 ----
// ★表が無い環境でも、フレンドの機能は止めない(friendsRequest を使わず、ここで別に数える)
const CARD_PVP_INVITE_TTL_MS = 3 * 60 * 1000;   // これより古い招待は出さない
const CARD_PVP_INVITE_POLL_MS = 8000;           // 部屋に入っていないあいだ、これおきに読む
const CARD_PVP_INVITE_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
let _cardPvpInvitesUnavailable = false;
const cardPvpInviteRequest = async (path, { method = 'GET', body = null, prefer = null } = {}) => {
  if (_cardPvpInvitesUnavailable || typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { method, headers: prefer ? { ...SB_HEADERS, Prefer: prefer } : SB_HEADERS, cache: 'no-store', signal: controller.signal, body: body === null ? undefined : JSON.stringify(body) });
    const text = await res.text();
    if (!res.ok) { if (_isMissingTableError(res.status, text)) _cardPvpInvitesUnavailable = true; return null; }
    return text ? JSON.parse(text) : [];
  } catch (_) { return null; } finally { clearTimeout(timer); }
};
const sbSendCardInvite = async (selfId, targetId, code) => {
  const room = rhythmMultiNormalizeCode(code);
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(targetId)) || selfId === targetId || !room) return false;
  // 時刻も書く(表には書き換えで時刻を新しくする仕掛けが無いので、同じ相手への2回目の招待が古いまま届かなかった)
  const r = await cardPvpInviteRequest('card_battle_invites?on_conflict=sender_id,target_id', { method: 'POST', body: [{ sender_id: selfId, target_id: targetId, room_code: room, created_at: new Date().toISOString() }], prefer: 'resolution=merge-duplicates,return=minimal' });
  return r !== null;
};
// 自分に届いている3分以内の招待 [{ senderId, roomCode, createdAt }](新しい順)
const sbFetchCardInvites = async (selfId, nowMs) => {
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId))) return [];
  const since = new Date(nowMs - CARD_PVP_INVITE_TTL_MS).toISOString();
  const rows = await cardPvpInviteRequest(`card_battle_invites?select=sender_id,room_code,created_at&target_id=eq.${selfId}&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=20`);
  return (Array.isArray(rows) ? rows : []).map((row) => ({ senderId: typeof row.sender_id === 'string' ? row.sender_id : '', roomCode: rhythmMultiNormalizeCode(row.room_code), createdAt: Date.parse(row.created_at) || 0 }))
    .filter((x) => CARD_PVP_INVITE_ID_RE.test(x.senderId) && x.roomCode && nowMs - x.createdAt <= CARD_PVP_INVITE_TTL_MS);
};
// 招待の残りの秒数(0〜180)。端末の時計がずれていても、3分より長くは出さない
const cardPvpInviteLeftSec = (at, nowMs) => Math.max(0, Math.min(CARD_PVP_INVITE_TTL_MS / 1000, Math.ceil((CARD_PVP_INVITE_TTL_MS - (nowMs - at)) / 1000)));
// 断る: 受け手が、その招待の時刻をいちばん古い値へ書き換える(表は消せない。古い招待はどの版でも出ない)。送り手はこれを読んで「断られました」と出す
const CARD_PVP_INVITE_DECLINED_AT = '1970-01-01T00:00:00.000Z';
const sbDeclineCardInvite = async (selfId, senderId) => {
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(senderId))) return false;
  const r = await cardPvpInviteRequest(`card_battle_invites?sender_id=eq.${senderId}&target_id=eq.${selfId}`, { method: 'PATCH', body: { created_at: CARD_PVP_INVITE_DECLINED_AT }, prefer: 'return=minimal' });
  return r !== null;
};
// 取り消す: 送り手が「部屋を出る」を押したとき、その部屋への招待の時刻を、断るのと同じ古い値へ書き換える(相手の知らせ・一覧から消える。2026-10-30 ソランド)
const sbCancelCardInvite = async (selfId, targetId, code) => {
  const room = rhythmMultiNormalizeCode(code);
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !CARD_PVP_INVITE_ID_RE.test(String(targetId)) || !room) return false;
  const r = await cardPvpInviteRequest(`card_battle_invites?sender_id=eq.${selfId}&target_id=eq.${targetId}&room_code=eq.${room}`, { method: 'PATCH', body: { created_at: CARD_PVP_INVITE_DECLINED_AT }, prefer: 'return=minimal' });
  return r !== null;
};
// 送った招待のようす(送り手が部屋で待つあいだに読む)。{ [相手のid]: { code, at } }。読めなければ null
const sbFetchCardInvitesSent = async (selfId, targetIds) => {
  const ids = (targetIds || []).filter((x) => CARD_PVP_INVITE_ID_RE.test(String(x)));
  if (!CARD_PVP_INVITE_ID_RE.test(String(selfId)) || !ids.length) return {};
  const rows = await cardPvpInviteRequest(`card_battle_invites?select=target_id,room_code,created_at&sender_id=eq.${selfId}&target_id=in.(${ids.join(',')})`);
  if (!Array.isArray(rows)) return null;
  const out = {};
  rows.forEach((row) => { const at = Date.parse(row.created_at); if (typeof row.target_id === 'string') out[row.target_id] = { code: rhythmMultiNormalizeCode(row.room_code), at: Number.isFinite(at) ? at : null }; });
  return out;
};
// 送った招待の、いまのようす: 'live'(届いている)・'declined'(断られた)・'expired'(3分たった)
const cardPvpInviteState = (sent, row, nowMs) => {
  // 時刻が読めない行(at が null)は、断られたと見なさない
  if (row && row.code === sent.code && Number.isFinite(row.at) && row.at < sent.at - 60 * 1000) return 'declined';
  if (nowMs - sent.at > CARD_PVP_INVITE_TTL_MS) return 'expired';
  return 'live';
};
// どの画面からでも「参加する」を押したら、マルチの入口が開いたときにその部屋へ入る(60-app の知らせ → 84 の入口 → 91 の CardPvpLobby)
const CARD_PVP_JOIN = (() => {
  let code = '';
  const listeners = new Set();
  return {
    request(c) { code = rhythmMultiNormalizeCode(c) || ''; listeners.forEach((f) => f(code)); },
    peek() { return code; },
    take() { const c = code; code = ''; return c; },
    on(f) { listeners.add(f); return () => listeners.delete(f); },
  };
})();
// 招待の部屋を開いたままほかの画面にいるとき、上の帯の「戻る」で、MFバトルカードのマルチの入口(部屋)を開く(60-app の帯 → 84)
const CARD_PVP_BACK = (() => {
  let asked = false;
  const listeners = new Set();
  return {
    request() { asked = true; listeners.forEach((f) => f()); },
    take() { const a = asked; asked = false; return a; },
    on(f) { listeners.add(f); return () => listeners.delete(f); },
  };
})();
// マルチの入口で相手を決めたあと、デッキ選びを挟むあいだ預けておく「次にすること」(2026-10-30 社長「相手を選んだあとにデッキ選択」)。
//   { kind: 'free' | 'pick' | 'create' | 'invite' | 'join', code?, to?, via? }。デッキを選んで入口へ戻ったら、入口がその場で続きをする
const CARD_PVP_NEXT = (() => {
  let next = null;
  return { set(x) { next = x && typeof x === 'object' ? x : null; }, peek() { return next; }, take() { const x = next; next = null; return x; } };
})();
// この端末で、断った・閉じた招待(同じ招待を何度も出さない。保存はしない)
const cardPvpInviteDismissed = new Set();
const cardPvpInviteKey = (x) => `${x.senderId}:${x.roomCode}:${x.createdAt}`;
// 招待の相手(承認済みのフレンドだけ)。フレンドの表が無い環境では空。検査のときは window.__mhCardPvpRosterTest を使う
const cardPvpRoster = async (selfId) => {
  if (typeof window !== 'undefined' && Array.isArray(window.__mhCardPvpRosterTest)) return window.__mhCardPvpRosterTest;
  if (typeof sbFetchFriendRoster !== 'function') return [];
  try { return await sbFetchFriendRoster(selfId); } catch (_) { return []; }
};

// ---- どの画面にいても、フレンドからの招待に気づける知らせ(2026-10-26 社長「マルチ対戦でフレンド招待もいれて」) ----
// 60-app が画面のいちばん上に置く。マルチの入口(CardPvpLobby)を開いているあいだ・部屋に入っているあいだ・busy(対戦中・演奏中など)は出さない。
// 「参加する」で CARD_PVP_JOIN に合言葉を預けて onAccept(60-app がMFバトルカードのマルチへ移す)。「断る」で表の時刻を古くする。3分たったら消える
let cardPvpLobbyOpen = 0;
// 知らせを出さない画面(対戦・演奏・レイド・パック開封・モンヒロビートのマルチの部屋。押しまちがいと、遊びの途中で抜けるのを防ぐ)
const CARD_PVP_NOTICE_BUSY = Object.freeze(['CARD_BATTLE', 'CARD_PACK_OPEN', 'BATTLE', 'BATTLE_TUTORIAL', 'RHYTHM_PLAY', 'RHYTHM_MASU_BEAT', 'RHYTHM_MULTI', 'RAID_JACK', 'RAID_JACK_DEBUG', 'RPG_DEBUG_BATTLE', 'DEBUG_BATTLE_SETUP']);
const CARD_PVP_NOTICE_POLL_MS = 10000;
const CardPvpInviteNotice = ({ enabled = false, busy = false, onAccept }) => {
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
    const t = setInterval(loadRoster, 5 * 60 * 1000); // 新しく承認したフレンドも、少しあとで拾う
    return () => { alive = false; clearInterval(t); };
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !selfId || !roster || !roster.length) { setList([]); return undefined; }
    let alive = true;
    const names = new Map(roster.map((f) => [f.otherId, f.userName]));
    const load = async () => {
      if (cardPvpLobbyOpen > 0 || CARD_PVP.get().phase !== 'idle') return; // 入口の画面・部屋の中では、入口の一覧が受け持つ
      const got = await sbFetchCardInvites(selfId, Date.now());
      if (alive) setList(got.filter((x) => names.has(x.senderId) && !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).map((x) => ({ ...x, name: names.get(x.senderId) })));
    };
    void load();
    const t = setInterval(load, CARD_PVP_NOTICE_POLL_MS);
    return () => { alive = false; clearInterval(t); };
  }, [enabled, selfId, roster]);
  useEffect(() => { if (!list.length) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [list.length]);
  const x = list.find((y) => now - y.createdAt <= CARD_PVP_INVITE_TTL_MS && !cardPvpInviteDismissed.has(cardPvpInviteKey(y)));
  if (!enabled || busy || !x || cardPvpLobbyOpen > 0 || CARD_PVP.get().phase !== 'idle') return null;
  const close = () => { cardPvpInviteDismissed.add(cardPvpInviteKey(x)); force((n) => n + 1); };
  return (
    <div data-card-pvp-notice={x.roomCode} role="alert" className="pointer-events-none fixed inset-x-0 top-0 z-[41000] flex justify-center px-3" style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}>
      <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-emerald-300/80 bg-slate-950/95 p-3 text-white shadow-2xl">
        <p className="text-[13px] font-black text-emerald-100" style={JA_WRAP_STYLE}>{jaWrap(`${x.name || 'フレンド'}さんから、MFバトルカードのマルチ対戦の招待が届いています`)}</p>
        <p className="mt-0.5 text-[11px] font-bold text-slate-300 tabular-nums">あと{cardPvpInviteLeftSec(x.createdAt, now)}秒</p>
        <div className="mt-2 flex gap-2">
          <button type="button" data-card-pvp-notice-decline className="mh-button min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[13px] font-black text-slate-200"
            onClick={() => { Audio_.fgSe.tap(); close(); void sbDeclineCardInvite(selfId, x.senderId); }}>断る</button>
          <button type="button" data-card-pvp-notice-accept className="mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[13px] font-black"
            onClick={() => { Audio_.fgSe.tap(); close(); CARD_PVP_JOIN.request(x.roomCode); if (onAccept) onAccept(x.roomCode); }}>参加する</button>
        </div>
      </div>
    </div>
  );
};

// 観戦の受け持ち(94-card-spectate.jsx の CARD_WATCH_HOST)。無い環境では何もしない物
const CARD_PVP_WATCH_NONE = Object.freeze({ start: () => {}, push: () => {}, say: () => {}, discard: () => {}, tick: () => {}, end: () => {}, stop: () => {}, eyes: () => 0 });
const cardPvpWatchHost = () => (typeof CARD_WATCH_HOST !== 'undefined' ? CARD_WATCH_HOST : CARD_PVP_WATCH_NONE);
// 部屋の状態は React の外に置く(対戦の画面へ行って戻っても、部屋は切れない。モンヒロビートの RHYTHM_MULTI と同じ)
const CARD_PVP = (() => {
  const listeners = new Set();
  let s = null;
  let socket = null;
  let alive = false;                // いまつながっているか
  let lastTickAt = 0;
  let lobbyWatch = false;            // 入口で、待っている人を聞いているか               // 見回りを最後に回した時刻(間があいたら、こちらの端末が止まっていた)
  let tick = null;
  let retry = null;                 // つなぎ直しの予約
  let lobby = null;                 // だれとでもの受付(部屋とは別のつながり)
  let lobbyAlive = false;
  let board = null;                 // 対戦の画面の受け口 { onAct(msg) → 次の場|null, onDiscard(list), onForceEnd(outcome), onChat(text) }
  const blank = () => ({ phase: 'idle', code: '', me: null, foe: null, deck: null, seed: 0, salt: '', seal: '', match: '', hostFirst: false, first: 0, lostAt: 0, // lostAt … この試合で、自分が止まっていた・電波が切れていた時刻
    game: null, startMsg: null, foeInMatch: false, mySeq: 0, outbox: [], theirSeq: 0, inbox: {}, history: [], result: null, foeOpen: null, error: '', broken: '',
    offline: false, timeouts: 0, autoActing: false, chatAt: 0, mode: 'private', seekAt: 0, seekers: {}, lobbyCount: 0, joining: '', joinAt: 0, ownCode: '', reported: '', pick: false, notice: '', // pick … 入口の一覧から選んで入った / notice … 入口に出す一言
    round: 0, again: null, foeAgain: null, foeGone: false,
    invited: {}, guest: false, guestAt: 0, via: '',
    cup: null, cupSent: false, cupResult: null }); // cup … 個人杯のリアルタイム杯の試合(④)。{ matchId, cupId, side, selfId }。報酬・強さの点数・もう1戦は通らず、結果を杯へ送る // invited … 送った招待 { [相手のid]: { code, at, ok } } / guest … 人の部屋へ入った(来なければ「部屋がもうありません」) / via … 入るときに押した招待
 // もう1戦: round … いまの試合の回 / again … 自分が押した次の回 { rd, seed, salt, seal } / foeAgain … 相手が押した次の回 { rd, seal }
  let roomWaitSet = false; // カードの部屋が「部屋で待ち中」の印を立てているか
  const emit = () => {
    // 部屋で相手を待っているあいだは、フレンドに「部屋で待ち中」と知らせる(34 の friendsSetRoomWaiting。2026-10-29 社長)
    //   ビートの部屋も同じ印を使うので、下ろすのはカードが立てたときだけ(2026-10-29 リバースくんと合わせた)
    const waitingNow = !!s && (s.phase === 'connecting' || s.phase === 'waiting');
    if (typeof friendsSetRoomWaiting === 'function' && waitingNow !== roomWaitSet) { friendsSetRoomWaiting(waitingNow); roomWaitSet = waitingNow; }
    listeners.forEach((fn) => { try { fn(s); } catch (_) { /* 画面の都合で落ちても部屋は続ける */ } });
  };
  const set = (patch) => { s = { ...s, ...patch }; emit(); };
  const send = (payload) => { if (socket && alive) socket.send({ ...payload, from: s.me.id }); };
  const isHost = () => !!(s.foe && (s.me.at < s.foe.at || (s.me.at === s.foe.at && s.me.id < s.foe.id)));
  const hb = () => send({ t: 'hb', name: s.me.name, icon: s.me.icon, fr: s.me.fr || null, at: s.me.at, mons: s.deck.monsters, count: s.deck.cards.length, seal: s.seal, match: s.match || null, bid: s.me.bid || null, dn: s.me.dn || null, rd: s.round || 0, w: isHost() ? cardPvpWatchHost().eyes() : 0, ov: s.phase === 'over' && s.match ? s.match : null, rv: cardPvpRulesVersion(), aw: cardPvpLobbyOpen > 0 ? 0 : 1 });
  // 観戦(94-card-spectate.jsx)。ホストだけが観戦の通り道へ流す。部品が無い環境では何もしない
  const watchPush = (by, act, reveal, st) => { if (isHost()) cardPvpWatchHost().push({ by, act, reveal, turn: st.turn, d: [st.players[0].discard, st.players[1].discard] }); };
  const closeLobby = () => { lobbyAlive = false; if (lobby) { try { lobby.close(); } catch (_) { /* 閉じている */ } } lobby = null; };
  const sendOpen = () => send({ t: 'open', seed: s.seed, salt: s.salt, mons: s.deck.monsters, cards: s.deck.cards, match: s.match || '' });
  // ホストが、2人そろったら先攻・後攻のくじを引く(hb が届いたとき・もう1戦で回を進めたとき)
  // ★くじの知らせは、相手がまだこちらを知らない間に届くと捨てられる。相手の hb にその試合の印が載るまで、毎回送り直す(tick)
  const maybeStart = () => {
    // 招待の部屋を開いたまま、どちらかがほかの画面へ出ているあいだは始めない(戻って入口を開いたら始まる。2026-10-30)
    if (s.phase === 'waiting' && !s.match && !s.startMsg && s.foe && isHost() && s.foe.mons && s.foe.seal && cardPvpLobbyOpen > 0 && !s.foe.aw) {
      s = { ...s, startMsg: { t: 'start', match: rhythmMultiMakeId('m'), hostFirst: Math.random() < 0.5, guest: s.foe.id } };
      send(s.startMsg);
    }
  };
  // もう1戦: 2人とも同じ回を押したら、同じ部屋で次の試合を待つ形へ戻す(山札の封は押したときに作り直したもの)
  const tryAgain = () => {
    if (!s || s.phase !== 'over' || !s.again || !s.foeAgain || s.foeAgain.rd !== s.again.rd || s.foeGone) return;
    if (cardPvpSettling(s.result)) return; // ごほうびを渡し終えるまで、次の試合へ移らない(結果を消すと入らなくなる)。渡し終えたら markRewarded と見回りがもう1度ここを通す
    const a = s.again;
    s = { ...s, phase: 'waiting', round: a.rd, seed: a.seed, salt: a.salt, seal: a.seal, again: null, foeAgain: null,
      match: '', startMsg: null, game: null, foeInMatch: false, mySeq: 0, outbox: [], theirSeq: 0, inbox: {}, history: [], result: null, foeOpen: null,
      timeouts: 0, broken: '', first: 0, hostFirst: false, foe: { ...s.foe, seal: s.foeAgain.seal } };
    hb();
    maybeStart();
    emit();
  };
  const inGame = () => !!s && (s.phase === 'playing' || s.phase === 'over');
  const stop = () => {
    if (tick) clearInterval(tick); tick = null;
    if (retry) clearTimeout(retry); retry = null;
    alive = false;
    if (socket) { try { socket.close(); } catch (_) { /* 閉じている */ } } socket = null;
    closeLobby();
    cardPvpWatchHost().stop();
  };
  // 抜けた人は、少しのあいだ部屋に入れない(試合の途中で部屋を出た・アプリを閉じたとき)
  const penalize = () => { try { void storeSet(CARD_PVP_PENALTY_KEY, Date.now() + CARD_PVP_PENALTY_MS, false); } catch (_) { /* 保存できなくても続ける */ } };
  // 始まり(ホストのくじが届いたとき)
  const begin = (msg) => {
    if (s.match || !s.foe) return;
    const iHost = isHost();
    const first = (iHost === msg.hostFirst) ? 0 : 1;
    const st = cardPvpNewGame(CARD_BATTLE_DATA, { myDeck: s.deck, mySeed: s.seed, foeMonsters: s.foe.mons, foeCount: s.foe.count || CARD_BATTLE_DECK_SIZE, first, names: ['あなた', s.foe.name || 'あいて'] });
    closeLobby();
    CARD_CHAT.reset(`pvp:${msg.match}`); // 試合ごとにコメントを空にする
    // 観戦の通り道を開く(ホストだけ)。観戦の見え方 = ホストの見え方(ホスト=0)
    if (iHost) {
      const person = (x, mons, count) => ({ name: x.name, icon: x.icon, fr: x.fr || null, bid: x.bid || null, dn: x.dn || null, mons, count });
      cardPvpWatchHost().start({ p: [person(s.me, s.deck.monsters, s.deck.cards.length), person(s.foe, s.foe.mons, s.foe.count || CARD_BATTLE_DECK_SIZE)], first, mode: s.mode === 'free' ? 'free' : 'private' }, msg.match);
    }
    set({ phase: 'playing', lostAt: 0, match: msg.match, hostFirst: msg.hostFirst, first, game: { key: `pvp-${msg.match}`, st, who: 'pvp', level: 'normal', pvp: { name: s.foe.name || 'あいて', icon: s.foe.icon || '🙂', frame: s.foe.fr || null, deckName: s.foe.dn || null } } });
  };
  const deliver = () => {
    // 届いた順にそろえて、つぎの番号のものから当てる(抜けがあれば待つ)
    while (board && s.phase === 'playing' && s.inbox[s.theirSeq + 1]) {
      const msg = s.inbox[s.theirSeq + 1];
      const inbox = { ...s.inbox }; delete inbox[s.theirSeq + 1];
      // 検査だけ: 場が食い違ったことにする(window.__mhCardPvpDesyncTest)。ふだんは何もしない
      const next = typeof window !== 'undefined' && window.__mhCardPvpDesyncTest === true ? null : board.onAct(msg);
      if (!next) { s = { ...s, inbox }; goVoid(); return; }
      s = { ...s, inbox, theirSeq: msg.seq, history: [...s.history, { by: 1, act: cardPvpFlip(msg.act), reveal: msg.reveal }] };
      watchPush(1, cardPvpFlip(msg.act), msg.reveal, next);
      send({ t: 'ack', seq: msg.seq, discard: next.players[0].discard });
      emit();
    }
  };
  // 自分の端末が止まっていた(見回りの間があいた)・電波が切れていたら、この試合に印(lostAt)を付ける。止まっていたなら、相手から届いた時刻を「いま」に戻して待ち直す。
  //   見回り(2秒おき)からも、画面の時計(相手の持ち時間切れ・0.5秒おき)からも呼ぶ(止まったあと、先に動いたほうで気づくため)。tick … 見回りから呼んだ
  let echoMiss = 0, echoOn = false, connectAt = 0; // 返ってこない知らせの続いた数・この接続で1度でも返ってきたか・つなぎ始めた時刻
  // 見回り(2秒おき): こちらの電波が、切れたと知らされないまま届かなくなっていないか。切れていたら offline にしてつなぎ直す(そのあいだは「相手が抜けた」を数えない)
  const watchEcho = () => {
    if (alive) {
      if (!echoOn || ++echoMiss < CARD_PVP_ECHO_MISS) return;
      set({ offline: true });
      connect();
    } else if (s.offline && Date.now() - connectAt > CARD_PVP_CONNECT_WAIT_MS) connect();
  };
  const noteLost = (tick) => {
    const nowT = Date.now();
    const slept = lastTickAt > 0 && nowT - lastTickAt > CARD_PVP_SLEEP_MS;
    if (tick || slept) lastTickAt = nowT;
    if (s && s.phase === 'playing' && (slept || (tick && !alive))) s = { ...s, lostAt: nowT, ...(slept && s.foe ? { foe: { ...s.foe, seen: nowT } } : {}) };
    return slept;
  };
  const forceEnd = (outcome) => { if (s && s.phase === 'playing' && board) board.onForceEnd(outcome); };
  // 無効試合(2026-11-08 ソランド): 届いた手がルールに合わず、2台の場が食い違った。勝ち負け・ビートP・強さの点数・履歴・見返し・ミッション・杯の結果は、どれも付けない・送らない。
  //   はねた側は { t: 'void', match } を相手へ送る(見回りで送り直す。古い版の相手は捨てるので、前と同じく、やがて「相手が抜けた」になる)。受けた側も同じ形になる。
  //   結果を出したあと(over)でも、ごほうびを渡す前なら無効にする(相手の最後の手をこちらがはねたとき)
  const goVoid = () => {
    if (!s || !s.match || !(s.phase === 'playing' || (s.phase === 'over' && s.result && !s.result.rewarded && !s.cupSent))) return;
    if (isHost()) cardPvpWatchHost().stop();
    const cup = s.cup && !s.cupSent ? s.cup : null;
    set({ phase: 'void', result: null, outbox: [], again: null, foeAgain: null, ...(cup ? { cupSent: true } : {}) });
    send({ t: 'void', match: s.match });
    // 個人杯の試合: どちらの負けにもせず、杯へ「食い違い」の印を付ける(card_cup_live_void)。登録デッキどうしの自動の試合で決まる(2026-11-08 社長)
    if (cup) void (async () => {
      const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false).catch(() => null) : null;
      if (key && typeof cardTourRpc === 'function') await cardTourRpc('card_cup_live_void', { p_match: cup.matchId, p_owner: cup.selfId, p_key: key }).catch(() => null);
    })();
  };
  // 個人杯の試合(④): 確かめが決まったら(ok / ng / skip)、杯へ結果を1回だけ送る(card_cup_live_report・how=pvp)。
  //   手の並びは、確かめが通った試合だけ { kind: 'pvp', order, seeds: [自分, 相手], first, acts }(自分が0番の向き。93 の cardReplayFromTour が並びを戻す)
  const cupSend = async () => {
    if (!s || !s.cup || s.cupSent || !s.result || s.result.verify === 'wait') return;
    const cup = s.cup, r = s.result, o = s.foeOpen;
    s = { ...s, cupSent: true };
    const acts = r.verify === 'ok' && o ? { kind: 'pvp', order: cup.side === 0 ? 'ab' : 'ba', seeds: [s.seed >>> 0, o.seed >>> 0], first: s.first, acts: s.history.map((e) => [e.by, e.act]) } : null;
    const kos = Array.isArray(r.kos) ? (cup.side === 0 ? r.kos : [r.kos[1], r.kos[0]]) : null;
    const key = typeof cardShareOwnerKey === 'function' ? await cardShareOwnerKey(false).catch(() => null) : null;
    const res = key && typeof cardTourRpc === 'function' ? await cardTourRpc('card_cup_live_report', { p_match: cup.matchId, p_owner: cup.selfId, p_key: key,
      p_winner: r.outcome === 'win' ? cup.side : 1 - cup.side, p_how: 'pvp', p_verified: r.verify === 'ok', p_kos: kos, p_acts: acts,
      p_rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null }) : null;
    if (s && s.cup === cup) set({ cupResult: res === 'ok' || res === 'wait' || res === 'done' ? res : 'error' });
  };
  // 終わったあと: 両方の封がそろったら、なぞり直す
  const tryVerify = async () => {
    if (!s.result || !s.foeOpen || s.result.verify !== 'wait') return;
    const o = s.foeOpen;
    const seal = await cardPvpSha256(cardPvpSealText({ seed: o.seed, salt: o.salt, deck: o.deck }));
    if (!s.result || s.result.verify !== 'wait') return;
    if (!seal || seal !== (s.foe && s.foe.seal)) { set({ result: { ...s.result, verify: 'ng', why: '相手の山札の封が合いませんでした' } }); return; }
    const winner = s.result.reward === 'win' && !s.result.forced ? 0 : s.result.reward === 'lose' && !s.result.forced ? 1 : null;
    const v = cardPvpVerify(CARD_BATTLE_DATA, { myDeck: s.deck, mySeed: s.seed, foeDeck: o.deck, foeSeed: o.seed, first: s.first, names: ['あなた', 'あいて'], history: s.history, winner });
    set({ result: { ...s.result, verify: v.ok ? 'ok' : 'ng', why: v.why } });
    void cupSend();
    // 過去の対戦を見る(93-card-replay.jsx): 確かめが通った試合だけ、端末に取っておく(mh_card_replays_v1)。保存できたら結果の画面に「この対戦を見る」
    if (v.ok && typeof cardReplayFromPvp === 'function') {
      const match = s.match;
      const rec = cardReplayFromPvp(CARD_BATTLE_DATA, { match, at: Date.now(), myDeck: s.deck, mySeed: s.seed, foeDeck: o.deck, foeSeed: o.seed, first: s.first, history: s.history,
        foe: { name: s.foe && s.foe.name, icon: s.foe && s.foe.icon, frame: s.foe && s.foe.fr, deckName: s.foe && s.foe.dn }, outcome: s.result.outcome, reason: s.result.reason });
      if (rec && await cardReplaySave(rec) && s.result && s.match === match) set({ result: { ...s.result, replay: match } });
    }
  };
  const onMessage = (raw) => {
    const msg = cardPvpCleanMessage(raw);
    if (!s || !msg) return;
    echoMiss = 0;
    if (msg.from === s.me.id) echoOn = true;
    if (msg.from === s.me.id) { if (msg.t === 'start' && isHost()) begin(msg); return; } // 自分の送ったもの(Broadcast は自分にも返る)
    if (s.foe && s.foe.id !== msg.from) return; // 3人目は相手にしない(1対1)
    const now = Date.now();
    if (msg.t === 'hb') {
      if (!s.foe && s.phase !== 'waiting') return;
      // 相手が決まる前に、ルールの版を比べる。だれとでもは知らん顔で待ち続け(相手は自分の部屋へ戻ってさがし直す)、合言葉・フレンドの部屋は案内を出して閉じる
      if (!s.foe && msg.rv !== cardPvpRulesVersion()) {
        if (s.mode === 'free') return;
        stop(); set({ phase: 'error', error: CARD_PVP_UPDATE_TEXT }); return;
      }
      // もう1戦: 相手がもう次の回へ進んでいる(こちらの「もう1戦」が届いて、相手が先に切りかえた)なら、その hb を相手の同意として追いつく
      if (s.phase === 'over' && s.again && msg.rd === s.again.rd && msg.seal) { s = { ...s, foeAgain: { rd: msg.rd, seal: msg.seal } }; tryAgain(); return; }
      const sameRound = (msg.rd || 0) === (s.round || 0); // 前の回の hb(届くのが遅れた分)の封は使わない
      const foe = { id: msg.from, name: msg.name || 'あいて', icon: msg.icon || '🙂', fr: msg.fr || null, at: msg.at, mons: msg.mons, count: msg.count, seal: sameRound ? msg.seal : (s.foe && s.foe.seal) || null, bid: msg.bid, dn: msg.dn || null, w: msg.w || 0, seen: now };
      if (sameRound && s.foe && s.foe.seal && msg.seal && s.foe.seal !== msg.seal && s.phase !== 'waiting') return; // 始まったあとに封を変えさせない
      s = { ...s, foe: { ...(s.foe || {}), ...foe } };
      // 相手はもうこの試合を終えている(こちらが止まっていた・電波が切れていたあいだに、こちらが抜けた扱いになった)。古い版の相手は印を送らないので、前と同じ動き。
      //   ふつうの決着でも、こちらの画面が最後の手を見せ終わる前に印が届くことがあるので、止まっていた・切れていた試合のときだけ負けにする
      if (s.phase === 'playing' && msg.ov && msg.ov === s.match && s.lostAt) { forceEnd('dropped'); return; }
      maybeStart();
      if (s.match && msg.match === s.match) s = { ...s, foeInMatch: true };
      emit();
      return;
    }
    if (s.foe) s = { ...s, foe: { ...s.foe, seen: now } };
    if (msg.t === 'start') { if (!isHost() && msg.guest === s.me.id) begin(msg); return; }
    // 検査だけ: 古い版の相手(void を知らない)のふりをする(window.__mhCardPvpOldTest)
    if (msg.t === 'void') { if (msg.match === s.match && !(typeof window !== 'undefined' && window.__mhCardPvpOldTest === true)) goVoid(); return; }
    if (msg.t === 'act') {
      if (msg.match !== s.match) return;
      if (msg.seq <= s.theirSeq) { send({ t: 'ack', seq: s.theirSeq }); return; }
      s = { ...s, inbox: { ...s.inbox, [msg.seq]: msg } };
      deliver();
      return;
    }
    if (msg.t === 'ack') {
      s = { ...s, outbox: s.outbox.filter((m) => m.seq > msg.seq) };
      if (msg.discard && board) board.onDiscard(msg.discard);
      if (msg.discard && isHost()) cardPvpWatchHost().discard(1, msg.discard);
      emit();
      return;
    }
    if (msg.t === 'open') { if (msg.match && msg.match !== s.match) return; if (!s.foeOpen) { set({ foeOpen: msg }); void tryVerify(); } return; } // 前の試合の封は使わない
    if (msg.t === 'again') { if (s.phase === 'over' && !s.foeGone) { s = { ...s, foeAgain: { rd: msg.rd, seal: msg.seal } }; tryAgain(); emit(); } return; }
    if (msg.t === 'chat') {
      if (!inGame()) return;
      // 絵のスタンプは定型と同じ扱い(自由文を出さない設定でも出す)。1人2秒に1個まで
      if (msg.sf && !MULTI_STAMP.accept('foe')) return;
      const stamp = msg.x === undefined || !!msg.sf;
      const text = msg.x === undefined ? CARD_PVP_STAMPS[msg.i] : msg.x;
      if (isHost()) cardPvpWatchHost().say({ p: 1, x: text, sp: stamp }); // 観戦の人にも見せる(全員に見える。2026-10-30 社長)。観戦の人には言葉で届く
      if (CARD_CHAT.add({ key: 'foe', name: (s.foe && s.foe.name) || 'あいて', text, stamp, kind: 'foe', ...(msg.sf ? { sf: msg.sf, sw: msg.sw } : {}) }) && s.phase === 'playing' && board && board.onChat) board.onChat(cardChatMask(cardChatClean(text)));
      return;
    }
    if (msg.t === 'wsay') { if (inGame()) CARD_CHAT.add({ key: `v:${msg.v}`, name: msg.n, text: msg.x, stamp: msg.sp, kind: 'watch' }); return; }
    if (msg.t === 'surrender' || msg.t === 'bye' || msg.t === 'timeout') {
      if (s.phase === 'playing') forceEnd(msg.t === 'surrender' ? 'foeSurrender' : msg.t === 'timeout' ? 'foeTimeout' : 'foeLeft');
      else if (s.phase === 'waiting') set({ foe: null });
      else if (s.phase === 'over' && msg.t === 'bye') set({ foeGone: true, foeAgain: null }); // 結果のあとに相手が部屋を出た(もう1戦はできない)
    }
  };
  // つなぐ(電波が切れたら、同じ部屋へつなぎ直す。届いていない手は送り直しで追いつく)
  const connect = () => {
    if (retry) clearTimeout(retry); retry = null;
    if (socket) { try { socket.close(); } catch (_) { /* 閉じている */ } }
    alive = false; echoMiss = 0; echoOn = false; connectAt = Date.now();
    const me = socket = rhythmMultiOpenSocket({
      topic: `${CARD_PVP_ROOM_TOPIC}${s.code}`,
      onOpen: () => { if (socket !== me) return; alive = true; set({ offline: false, phase: s.phase === 'connecting' ? 'waiting' : s.phase, ...(s.phase === 'connecting' && s.guest ? { guestAt: Date.now() } : {}), ...(s.phase === 'playing' && s.foe ? { foe: { ...s.foe, seen: Date.now() } } : {}) }); hb(); }, // つなぎ直した直後に、相手を「抜けた」と見ない(切れていたのはこちら)
      onMessage: (raw) => { if (socket === me) onMessage(raw); },
      onClose: () => {
        if (socket !== me || !s) return;
        alive = false;
        if (s.phase === 'connecting') { set({ phase: 'error', error: 'つながりませんでした。電波のよい所で、もう1度お試しください' }); return; }
        if (s.phase === 'idle' || s.phase === 'error') return;
        set({ offline: true });
        retry = setTimeout(connect, CARD_PVP_RECONNECT_MS);
      },
    });
  };
  // ---- だれとでも(受付) ----
  const lobbySend = (payload) => { if (lobby && lobbyAlive) lobby.send({ ...payload, from: s.me.id }); };
  const onLobby = (raw) => {
    const msg = cardPvpCleanMessage(raw);
    if (!s || !msg || msg.t !== 'seek' || (s.me && msg.from === s.me.id)) return;
    s = { ...s, seekers: { ...s.seekers, [msg.from]: { code: msg.code, at: msg.at, seen: Date.now(), name: msg.name, icon: msg.icon, fr: msg.fr, rt: msg.rt, rv: msg.rv } } };
    if (s.phase === 'idle') emit(); // 入口の「いま相手を待っている人」の一覧(聞くだけ)
  };
  const openLobby = () => {
    closeLobby();
    const me = lobby = rhythmMultiOpenSocket({
      topic: CARD_PVP_LOBBY_TOPIC,
      onOpen: () => { if (lobby === me) lobbyAlive = true; },
      onMessage: (raw) => { if (lobby === me) onLobby(raw); },
      onClose: () => { if (lobby !== me) return; lobbyAlive = false; if ((s && s.mode === 'free' && s.phase === 'waiting') || lobbyWatch) setTimeout(() => { if (lobby === me && ((s && s.phase === 'waiting') || lobbyWatch)) openLobby(); }, CARD_PVP_RECONNECT_MS); },
    });
  };
  // 2秒ごと: 自分の部屋を知らせ、先に待っている人がいれば、その部屋へ移る(同じ時刻なら id の小さい人が待つ側)
  const seekTick = () => {
    const now = Date.now();
    const fresh = Object.entries(s.seekers).filter(([, x]) => now - x.seen <= CARD_PVP_LOBBY_FRESH_MS);
    s = { ...s, seekers: Object.fromEntries(fresh), lobbyCount: fresh.length + 1 };
    if (s.foe) { emit(); return; }
    if (s.joining) {
      // 入った部屋で始まらない(もう相手が決まっていた など)ときは、自分の部屋へ戻ってさがし直す
      if (now - s.joinAt > CARD_PVP_LOBBY_JOIN_MS) {
        // 一覧から選んで入ったのに始まらない(同じ人をほかの人が先に選んだ など): 入口へ戻して知らせる(自分では待たない。社長の案A・2026-10-27)
        if (s.pick) { stop(); s = { ...blank(), notice: 'ほかの人と始まりました。ほかの人をえらぶか、自分も待ってください' }; emit(); return; }
        const code = rhythmMultiMakeCode(); s = { ...s, joining: '', code, ownCode: code, seekAt: now }; connect();
      }
      emit();
      return;
    }
    const older = fresh.filter(([, x]) => x.rv === cardPvpRulesVersion()).filter(([id, x]) => x.at < s.seekAt || (x.at === s.seekAt && id < s.me.id)).sort((a, b) => a[1].at - b[1].at)[0];
    if (older) { s = { ...s, joining: older[1].code, joinAt: now, code: older[1].code }; connect(); emit(); return; }
    lobbySend({ t: 'seek', code: s.code, at: s.seekAt, name: s.me.name, icon: s.me.icon, fr: s.me.fr || null, rt: Number.isInteger(s.me.rt) ? s.me.rt : null, rv: cardPvpRulesVersion() });
    emit();
  };
  // guestVia … 人の部屋へ入るとき(合言葉・招待)。招待から入るときは、その招待の印(部屋が無かったら、一覧から消す)
  const open = async (code, profile, deck, mode = 'private', pick = false, guestVia = null, cup = null) => {
    stop();
    const bid = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
    const seed = (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0;
    const salt = rhythmMultiMakeId('k');
    const seal = await cardPvpSha256(cardPvpSealText({ seed, salt, deck }));
    s = { ...blank(), phase: 'connecting', code, ownCode: code, mode, cup, seekAt: Date.now(), pick, guest: guestVia !== null, via: guestVia || '', joining: pick ? code : '', joinAt: pick ? Date.now() : 0, deck: { monsters: deck.monsters.slice(), cards: deck.cards.slice() }, seed, salt, seal,
      me: { id: rhythmMultiMakeId('c'), name: rhythmMultiText(profile.name || 'ブリーダー', CARD_PVP_NAME_MAX), icon: rhythmMultiText(profile.icon || '🙂', CARD_PVP_ICON_MAX), fr: typeof profile.frame === 'string' && profile.frame ? profile.frame.slice(0, 40) : null, at: Date.now(), bid: typeof bid === 'string' ? bid : null,
        rt: Number.isFinite(profile.rt) ? Math.max(0, Math.min(10000, Math.round(profile.rt))) : null, // 強さの点数(待っています の知らせに入れる。読めないときは出さない)
        // 相手の対戦開始の画面に出す、こちらのデッキ名(デッキ編成で付けた名前。試合の中身には入れない)
        dn: rhythmMultiText(typeof deck.name === 'string' ? deck.name : '', 30) || null } };
    emit();
    if (!seal) { set({ phase: 'error', error: 'この端末では、マルチ対戦の封を作れませんでした' }); return; }
    connect();
    if (mode === 'free' && !pick) openLobby(); else if (pick) closeLobby();
    tick = setInterval(() => {
      if (!s) return;
      // 自分の端末が止まっていた(見回りの間があいた)・電波が切れていたら、この試合に印を付ける。止まっていたなら、相手から届いた時刻を「いま」に戻して待ち直す
      //   (止まっていたのはこちらなので、相手を「抜けた」と見ない。相手がもう決着していれば、相手の hb の「終わった」の印で、こちらの負けで終える)
      noteLost(true);
      if (!socket) return;
      hb();
      if (s.phase === 'waiting' || inGame()) watchEcho();
      if (s.phase === 'over' && s.again && s.foeAgain) { tryAgain(); if (!s) return; } // ごほうびの保存を待っていた「もう1戦」
      if (s.mode === 'free' && s.phase === 'waiting') seekTick();
      // 合言葉・招待で人の部屋へ入ったのに、だれもいない(送った人がもう部屋を出た)。入口へ戻して知らせ、その招待は一覧から消す(2026-10-30 ソランド)
      if (s.guest && s.phase === 'waiting' && !s.foe && alive && s.guestAt && Date.now() - s.guestAt > CARD_PVP_LOBBY_JOIN_MS) {
        const via = s.via;
        stop();
        if (via) cardPvpInviteDismissed.add(via);
        s = { ...blank(), notice: '部屋がもうありません' };
        emit();
        return;
      }
      if (s.startMsg && !s.foeInMatch && isHost()) send(s.startMsg);
      s.outbox.forEach((m) => send(m)); // 「受け取った」が来ていない手は送り直す
      if (s.phase === 'over') sendOpen();
      if (inGame() && isHost()) cardPvpWatchHost().tick();
      if (s.phase === 'over' && s.again) send({ t: 'again', rd: s.again.rd, seal: s.again.seal });
      if (s.phase === 'void' && s.match) send({ t: 'void', match: s.match }); // 相手が受け取るまで(相手が部屋を出るまで)送り直す
      // 相手から何も届かないまま CARD_PVP_ALIVE_MS が過ぎたら、抜けた扱い(こちらの電波が切れているあいだは数えない)
      if (s.phase === 'playing' && s.foe && alive && Date.now() - s.foe.seen > CARD_PVP_ALIVE_MS) forceEnd('foeLeft');
      // 結果のあとも同じ: bye が届かないまま相手が消えたら、部屋を出たとみる(「もう1戦」を待ち続けない。2026-10-27 部長)
      if (s.phase === 'over' && s.foe && alive && !s.foeGone && Date.now() - s.foe.seen > CARD_PVP_ALIVE_MS) set({ foeGone: true, foeAgain: null });
    }, CARD_PVP_HEARTBEAT_MS);
  };
  // iPhone でアプリを切り替えて戻ってきたら、すぐにつなぎ直す / タブを閉じるときは「抜けます」を送る
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (inGame() || (s && s.phase === 'void')) && !alive) connect(); });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => { if (s && s.phase === 'playing') { send({ t: 'bye' }); penalize(); } });
  }
  return {
    get: () => s || blank(),
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    create: (profile, deck) => open(rhythmMultiMakeCode(), profile, deck),
    // だれとでも: 自分の部屋を作って受付で待つ。先に待っている人がいれば、その部屋へ入る
    free: (profile, deck) => open(rhythmMultiMakeCode(), profile, deck, 'free'),
    // 入口の一覧から、待っている人を選んで入る(その人の部屋へ。始まらなければ入口へ戻る)
    pick: (code, profile, deck) => { const c = rhythmMultiNormalizeCode(code); if (!c) return false; void open(c, profile, deck, 'free', true); return true; },
    // 入口で、いま待っている人を聞くだけ(自分は知らせを出さない)。入口を開いているあいだだけ
    watch: (on) => {
      lobbyWatch = !!on;
      if (on) { if (!s) s = blank(); if (s.phase === 'idle' && !lobby) openLobby(); }
      else if (!s || s.phase === 'idle') closeLobby();
    },
    clearNotice: () => { if (s && s.notice) { s = { ...s, notice: '' }; emit(); } },
    // さがし直す(90秒だれも来なかったあと)
    // 合言葉・招待で人の部屋へ入る。via … 招待から入るときの印(cardPvpInviteKey)
    // 個人杯のリアルタイム杯の試合(④): サーバが試合ごとに作った8文字の合言葉の部屋へ入る。ふつうの合言葉の部屋と同じ動き(だれでも先に来たほうが待つ)。
    //   info … { matchId, cupId, side, selfId }。報酬・強さの点数・マルチの履歴・もう1戦は通らない
    cup: (code, profile, deck, info) => {
      const c = String(code || '').toUpperCase();
      if (!/^[A-Z2-9]{8}$/.test(c) || !info || !Number.isFinite(info.matchId) || (info.side !== 0 && info.side !== 1)) return false;
      void open(c, profile, deck, 'cup', false, null, { matchId: info.matchId, cupId: String(info.cupId || ''), side: info.side, selfId: String(info.selfId || ''), readyAt: Number.isFinite(info.readyAt) ? info.readyAt : 0 });
      return true;
    },
    join: (code, profile, deck, via = '') => { const c = rhythmMultiNormalizeCode(code); if (!c) return false; void open(c, profile, deck, 'private', false, via); return true; },
    // 部屋を出る。送った招待は取り消す(相手に「招待が届いています」が残って、押しても入れないのを防ぐ。2026-10-30 ソランド)
    leave: () => {
      if (s && s.me && s.me.bid && s.code) {
        const nowT = Date.now();
        Object.entries(s.invited || {}).filter(([, x]) => x && x.ok && x.code === s.code && nowT - x.at <= CARD_PVP_INVITE_TTL_MS).forEach(([to, x]) => { void sbCancelCardInvite(s.me.bid, to, x.code); });
      }
      // 無効試合から出るときは罰を付けず、bye も送らない(古い版の相手に「相手が抜けた」の勝ちを渡さない)
      if (s && s.phase === 'playing') penalize(); if (s && socket && s.phase !== 'void') send({ t: 'bye' }); stop(); board = null; s = blank(); emit();
    },
    // 送った招待を覚えておく(入口の画面を閉じても、上の帯と「部屋を出る」で使う)
    noteInvite: (to, rec) => { if (s && rec && s.code === rec.code) set({ invited: { ...s.invited, [to]: rec } }); },
    // 入口の画面を開いた・閉じたことを、上の帯と相手へ知らせ直す
    ping: () => { if (s) { s = { ...s }; emit(); if (socket && alive && s.me && s.deck) hb(); } },
    // 対戦の画面がつなぐ。届いていた手があれば、ここで当てる
    attach: (h) => { board = h; deliver(); return () => { if (board === h) board = null; }; },
    // 自分の手を進めたとき(対戦の画面から)。自分で打った手なら、時間切れの続きの数を0に戻す
    local: (prev, act, next) => {
      if (!s || s.phase !== 'playing') return;
      const msg = { t: 'act', match: s.match, seq: s.mySeq + 1, act, reveal: cardPvpRevealOf(prev, act), discard: next.players[0].discard };
      s = { ...s, mySeq: msg.seq, outbox: [...s.outbox, msg], history: [...s.history, { by: 0, act, reveal: {} }], timeouts: s.autoActing ? s.timeouts : 0 };
      watchPush(0, act, msg.reveal, next);
      send(msg);
      emit();
    },
    // 持ち時間(useCardPvpClock から)。使い切った回を数え、3回続けたら負け
    timedOut: () => { if (!s || s.phase !== 'playing') return 0; s = { ...s, timeouts: s.timeouts + 1 }; emit(); return s.timeouts; },
    timeoutLose: () => { if (!s || s.phase !== 'playing') return; send({ t: 'timeout' }); forceEnd('timeout'); },
    // 相手の持ち時間が過ぎても手が来ない。相手からしばらく何も届いていなければ、画面を閉じて抜けたとみる(閉じたときの bye が届かないことがある。
    //   2026-10-27 部長: 遊ぶ人から見ると「相手が抜けた」なのに「相手の時間切れ」と出ていた。報酬は同じ)
    foeStalled: () => {
      noteLost(false);
      if (s && s.lostAt && Date.now() - s.lostAt < CARD_PVP_ALIVE_MS) return; // こちらが止まっていたあと: 相手の持ち時間の遅れはこちらのせい。相手が本当にいなければ120秒の見回りで決まる
      forceEnd(s && s.foe && Date.now() - s.foe.seen > CARD_PVP_QUIET_MS ? 'foeLeft' : 'foeTimeout');
    },
    auto: (fn) => { if (!s) return fn(); s.autoActing = true; try { return fn(); } finally { s.autoActing = false; } },
    chat: (i) => {
      if (!s || s.phase !== 'playing' || !CARD_PVP_STAMPS[i] || Date.now() - s.chatAt < CARD_PVP_CHAT_GAP_MS) return false;
      s = { ...s, chatAt: Date.now() }; send({ t: 'chat', i });
      if (isHost()) cardPvpWatchHost().say({ p: 0, x: CARD_PVP_STAMPS[i], sp: true });
      return true;
    },
    // 絵のスタンプ(2026-11-11)。言葉が定型と同じなら番号 i で、ちがえば言葉 x で送り、顔と言葉の番号を添える(古い版には言葉だけが出る)
    stamp: (x) => {
      if (!s || s.phase !== 'playing' || !x || !multiStampCleanFace(x.f) || !multiStampCleanWord(x.w) || Date.now() - s.chatAt < CARD_PVP_CHAT_GAP_MS) return false;
      const text = cardChatClean(x.w === 'x' ? multiStampCleanText(x.text) : (multiStampWord(x.w) || {}).text || '');
      if (!text) return false;
      const i = CARD_PVP_STAMPS.indexOf(text);
      s = { ...s, chatAt: Date.now() };
      send({ t: 'chat', ...(i >= 0 ? { i } : { x: text }), sf: x.f, sw: x.w });
      if (isHost()) cardPvpWatchHost().say({ p: 0, x: text, sp: true });
      return true;
    },
    // 自由文のコメント(CardChatPanel が CARD_CHAT.check を通してから呼ぶ)。観戦の人にも見せる
    say: (text) => {
      if (!s || !inGame() || !text) return false;
      send({ t: 'chat', x: text });
      if (isHost()) cardPvpWatchHost().say({ p: 0, x: text, sp: false });
      return true;
    },
    // 観戦の人のコメント(ホストだけ。94 の CARD_WATCH_HOST から)。自分の画面に出して、相手へも渡す。1秒に2つまで
    watchSay: (v, name, text, stamp = false) => {
      if (!s || !inGame() || !text || !isHost()) return;
      const nowT = Date.now();
      s.relayAt = (s.relayAt || []).filter((x) => nowT - x < 1000);
      if (s.relayAt.length >= 2) return;
      s.relayAt.push(nowT);
      CARD_CHAT.add({ key: `v:${v}`, name, text, stamp, kind: 'watch' });
      send({ t: 'wsay', v, n: name, x: text, sp: stamp });
    },
    alive: () => alive,
    // 観戦している人の数(ホストは自分で数え、相手はホストの hb の w を読む)
    eyes: () => (!s || !inGame() ? 0 : isHost() ? cardPvpWatchHost().eyes() : (s.foe && s.foe.w) || 0),
    surrender: () => { if (s && s.phase === 'playing') send({ t: 'surrender' }); },
    // 決着したとき(対戦の画面から)。封を開けて、相手の封を待つ。相手が抜けたときは確かめない(相手の封は届かない)
    finish: (outcome, st) => {
      if (!s || s.phase !== 'playing') return;
      // dropped … こちらが止まっていた・電波が切れていたあいだに、相手の端末でこちらが抜けた扱いになった(負け・ビートPなし。2026-10-27)
      const label = { win: '勝ち', lose: '負け', surrender: '投了', foeSurrender: '相手の投了', foeLeft: '相手が抜けた', timeout: '時間切れ', foeTimeout: '相手の時間切れ', dropped: '通信が切れた' }[outcome] || '';
      const reward = ['win', 'foeSurrender', 'foeLeft', 'foeTimeout'].includes(outcome) ? 'win' : outcome === 'surrender' ? 'surrender' : outcome === 'dropped' ? 'left' : 'lose';
      const forced = !['win', 'lose'].includes(outcome); // 投了・抜けた・時間切れで終わった(なぞり直しで勝ち負けまでは比べない)
      if (isHost()) cardPvpWatchHost().end(reward === 'win' ? 0 : 1, label);
      set({ phase: 'over', result: { outcome: reward === 'win' ? 'win' : 'lose', reward, forced, reason: label, facts: cardResultFacts(st, CARD_ME), verify: outcome === 'foeLeft' ? 'skip' : 'wait', why: '', rewarded: false,
        kos: [cardKoCount(st, CARD_ME), cardKoCount(st, CARD_CPU)] } });
      void cupSend();
      sendOpen();
      void tryVerify();
      setTimeout(() => { if (s && s.result && s.result.verify === 'wait') { set({ result: { ...s.result, verify: 'skip' } }); void cupSend(); } }, CARD_PVP_VERIFY_WAIT_MS);
    },
    // もう1戦(結果の画面から)。次の回の山札の封を作って知らせる。相手も押したら、同じ部屋で次の試合へ
    again: async () => {
      if (!s || s.phase !== 'over' || s.again || s.foeGone) return false;
      const rd = (s.round || 0) + 1;
      const seed = (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0;
      const salt = rhythmMultiMakeId('k');
      const seal = await cardPvpSha256(cardPvpSealText({ seed, salt, deck: s.deck }));
      if (!seal || !s || s.phase !== 'over' || s.again) return false;
      s = { ...s, again: { rd, seed, salt, seal } };
      send({ t: 'again', rd, seal });
      tryAgain();
      emit();
      return true;
    },
    // match … どの試合のごほうびか。保存がとても遅れて、もう次の試合に移ったあとに返ってきた分は捨てる(次の試合が「渡し終えた」になって、ごほうびが入らなくなる)
    markRewarded: (got, match = null) => { if (!s || !s.result || (match && match !== s.match)) return; set({ result: { ...s.result, rewarded: true, got, rewardAt: s.result.rewardAt || Date.now() } }); tryAgain(); },
    // 強さの点数へ届ける(確かめが済んだ試合だけ・1試合1回)。2人の届けが合ったときだけ、データベースの関数が点数を動かす
    report: async ({ frame = null } = {}) => {
      if (!frame && s && s.me && s.me.fr) frame = s.me.fr;
      if (!s || !s.result || s.reported === s.match || !s.match || !s.me.bid || !s.foe || !s.foe.bid) return null;
      if (s.result.verify !== 'ok' && s.result.verify !== 'skip') return null;
      s = { ...s, reported: s.match };
      const winner = s.result.outcome === 'win' ? s.me.bid : s.foe.bid;
      return sbCardPvpReport({ match: s.match, me: s.me.bid, foe: s.foe.bid, winner, reason: s.result.reason, turns: (s.result.facts && s.result.facts.ownTurns) || 0, name: s.me.name, icon: s.me.icon, frame });
    },
  };
})();

// マルチの入口(CardPvpLobby)を開いた・閉じた。上の帯の出し入れと、相手へ「ほかの画面へ出ている」を知らせ直す
const cardPvpLobbyMark = (d) => { cardPvpLobbyOpen = Math.max(0, cardPvpLobbyOpen + d); CARD_PVP.ping(); };
// 送った招待の、表のいまのようす(断られたかを見る)。自分の部屋で相手を待つあいだだけ、5秒おきに読む。入口と上の帯で使う
const useCardPvpSentRows = (room) => {
  const [rows, setRows] = useState({});
  const invited = room.invited || {};
  const sentIds = Object.keys(invited).filter((k) => invited[k] && invited[k].ok).join(',');
  const bid = room.me && room.me.bid;
  useEffect(() => {
    if (room.phase !== 'waiting' || room.foe || !bid || !sentIds) { setRows({}); return undefined; }
    let alive = true;
    const load = async () => { const got = await sbFetchCardInvitesSent(bid, sentIds.split(',')); if (alive && got) setRows(got); };
    void load();
    const t = setInterval(load, 5000);
    return () => { alive = false; clearInterval(t); };
  }, [room.phase, !!room.foe, bid, sentIds]);
  return rows;
};
// 招待の部屋を開いたまま、ほかの画面へ出ているあいだ、画面の上に出す帯(2026-10-30 ソランド・台帳 2026-10-29 の案A。ビートの RhythmMultiAwayBar と同じ形)。
// 見た目は 77 の MultiAwayBar を共通で使う。入口(部屋)を開いているあいだ・自分の部屋でないとき・だれとでもで探しているときは出さない
//   busy: 対戦の最中など、ここから画面を移ると途中のものが宙に浮く所。人が来たときだけ知らせ、「対戦へ」は出さない
const CardMultiAwayBar = ({ busy = false, onReturn = null }) => {
  const [room, setRoom] = useState(() => CARD_PVP.get());
  useEffect(() => CARD_PVP.subscribe(setRoom), []);
  const [now, setNow] = useState(() => Date.now());
  const sentRows = useCardPvpSentRows(room);
  const shown = cardPvpLobbyOpen === 0 && room.mode !== 'free' && !room.guest && (room.phase === 'connecting' || room.phase === 'waiting');
  useEffect(() => { if (!shown) return undefined; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [shown]);
  if (!shown || typeof MultiAwayBar !== 'function') return null;
  const hot = !!room.foe;
  if (busy && !hot) return null;
  // いちばん長く残っている招待の秒数(断られた・時間切れのものは数えない)
  const sec = Object.entries(room.invited || {}).reduce((m, [to, x]) => (x && x.ok && cardPvpInviteState(x, sentRows[to], now) === 'live' ? Math.max(m, cardPvpInviteLeftSec(x.at, now)) : m), 0);
  const text = hot ? `${room.foe.name || 'フレンド'}さんが来ました` : sec > 0 ? `フレンドを招待中・あと${sec}秒` : `部屋で待っています(合言葉 ${room.code})`;
  return <MultiAwayBar text={text} hot={hot} busy={busy} onReturn={onReturn} onLeave={() => CARD_PVP.leave()} icon="🃏" game="card"/>;
};

// 台詞を、句読点・「！」「？」・「…」・空白の区切りごとの折れないかたまりにする(「かっこよ／すぎたよ」のような言葉の途中の折れを防ぐ。窓口・カゲあつくん)。
// 顔文字と、うしろに続くカナ・数字・「!」(「(｡ ˘-˘)ｳﾝｳﾝ」「( ˘ω˘)9グッ!」)も1つのかたまり。かたまりが吹き出しの幅より長いときだけ、中で折れる
const CARD_PVP_FACE_RE = /(\([^()\s]*(?:\s[^()\s]*)*\)[0-9\u30A0-\u30FF\uFF65-\uFF9F!！]*|[\u0660-\u06FF٩][^\s、。！？]*[و])/;
// 長いかたまり(吹き出しの1行 = およそ11字より長い)は、言葉の区切り(Intl.Segmenter)で、次の所でだけ、さらに区切る
//   ① 助詞のうしろ(助詞が2つ続くときと、ききの「〜でつ・〜です」の「で」は除く)
//   ② ひらがなの言葉 → 漢字で始まる言葉 / ③ 2字以上の漢字の言葉 → 助詞でないひらがなの言葉 / ④「だけど」「けど」「かも」「だから」の手前
//   区切ったかたまりが2字より短くなるときは区切らない
// ★文末の「よ」「な」「ね」と「って」は入れない(「かっこよすぎ」「強くなってる」の途中で折れた)
const CARD_PVP_PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'も', 'と', 'の', 'へ', 'まで', 'から', 'けど', 'ので', '、']);
const cardPvpSplitWords = (piece) => {
  if (piece.length <= 11 || typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') return [piece];
  const words = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(piece)].map((x) => x.segment);
  const P = CARD_PVP_PARTICLES;
  const out = [''];
  words.forEach((w, i) => {
    out[out.length - 1] += w;
    const next = words[i + 1];
    if (!next || /^[ぁぃぅぇぉっゃゅょゎー〜…！？!?wｗ笑。、]/.test(next)) return;
    if (out[out.length - 1].length < 2 || (P.has(w) && P.has(words[i - 1])) || (w === 'で' && /^[つす]/.test(next))) return;
    if ((P.has(w) && !P.has(next)) || (/^[ぁ-ん]+$/.test(w) && /^[\u4E00-\u9FFF]/.test(next)) || (/^[\u4E00-\u9FFF]{2,}$/.test(w) && /^[ぁ-ん]/.test(next) && !P.has(next)) || ['だけど', 'けど', 'かも', 'だから'].includes(next)) out.push('');
  });
  return out.filter((x) => x !== '');
};
const cardPvpLinePieces = (text) => {
  const out = [];
  String(text).split(CARD_PVP_FACE_RE).filter((x) => x !== '').forEach((part) => {
    if (CARD_PVP_FACE_RE.test(part) && /^[(٩]/.test(part)) { out.push(part); return; }
    // 「、」「。」「！」「？」「…」「ｗ」のあと、空白のところで区切る(区切りの字はまえのかたまりに付ける)
    part.split(/(?<=[、。！？!?…ｗw♪♡])(?![、。！？!?…ｗw♪♡])|(?<=\s)/).filter((x) => x !== '').forEach((x) => cardPvpSplitWords(x).forEach((y) => out.push(y)));
  });
  return out;
};
// 吹き出しより長いかたまりの中だけは、言葉の区切り(jaWrap)で折れる
const cardPvpLineNode = (text) => cardPvpLinePieces(text).map((x, i) => <span key={i} data-pvp-phrase className="inline-block">{/^[(٩]/.test(x) ? x : jaWrap(x)}</span>);
// 文を読点で区切り、区切りごとに折れないようにする(「見せ／合って」のような言葉の途中の折れを防ぐ。カゲあつくん)
const cardPvpPhrases = (text) => String(text).split(/(?<=、)/).map((x, i) => <span key={i} className="inline-block">{x}</span>);

// ---- 画面: マルチ対戦の部屋(合言葉) ----
// onStart(game) … 試合が始まったら対戦の画面へ。onBack … 対戦の選び方へ戻る(部屋も出る)
// onReward(result) … 確かめが済んだら1回だけ呼ぶ(84 が保存して { point, loops, quick, saved } を返す)。確かめで無効になった試合は呼ばない
// assistant … 結果の画面に立ち絵を出す自分の助手(84 の topAssistant)/ point … いまのビートP
// onAssistant … いまは使わない(だれとでもは待ち続ける。呼ぶ側との形を変えないために受けておく)/ rankSend … 強さの点数へ届けてよいか(公開後のふつうの入口だけ。84→60-app の rank.send)
// 結果の確かめと、ごほうびの保存がまだ終わっていないか(このあいだに部屋を出たり次の試合へ移ると、ごほうびが入らない。2026-12-22 総点検170番)。
//   確かめは15秒で切り上がる。保存が CARD_PVP_REWARD_WAIT_MS を超えて終わらないときは、待つのをやめる(出られなくならないように)
const CARD_PVP_REWARD_WAIT_MS = 10000;
const CARD_PVP_LEAVE_WAIT_MS = 30000; // 「部屋を出る」を押してから、これだけたてば、まだでも出る(何が起きても部屋に閉じ込めない)
const cardPvpSettling = (r) => !!r && (!r.rewarded || (!!(r.got && r.got.pending) && Date.now() - (r.rewardAt || 0) < CARD_PVP_REWARD_WAIT_MS));
// 無効試合の窓(2026-11-08 ソランド)。対戦の画面(84)と、結果を出したあとの部屋の画面の両方で同じものを出す。onExit … 「試合を終える」(入口へ・罰なし)
const CardPvpVoidDialog = ({ onExit }) => (
  <div data-card-pvp-void role="dialog" aria-modal="true" aria-labelledby="mh-card-pvp-void-title" className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4"
    style={{ ...(typeof cardSafePad === 'function' ? cardSafePad('1rem') : {}), zIndex: MODAL_Z.dialog + 200, backgroundColor: 'rgba(2,6,23,0.88)' }}>
    <div className="w-full max-w-sm rounded-2xl border border-rose-300/40 bg-slate-900 p-5 text-center shadow-2xl">
      <p id="mh-card-pvp-void-title" className="text-[17px] font-black text-rose-100">この試合は続けられません</p>
      <p className="mt-3 text-left text-[13px] font-bold leading-relaxed text-slate-200 [word-break:keep-all]">通信のずれで、<wbr/>相手と場が<wbr/>合わなく<wbr/>なりました。<wbr/>この試合は<wbr/>記録に<wbr/>残さずに<wbr/>終わります。<wbr/>ビートPと<wbr/>強さの点数は、<wbr/>増えも<wbr/>減りも<wbr/>しません。</p>
      <button type="button" data-card-pvp-void-exit onClick={() => { Audio_.fgSe.tap(); onExit(); }}
        className="mh-button mt-4 min-h-[52px] w-full rounded-2xl bg-amber-400 font-black text-slate-950 active:scale-[.98]">試合を終える</button>
    </div>
  </div>
);
// 個人杯のリアルタイム杯の試合で、相手を待つ画面(2026-12-22 総点検171番)。合言葉と招待は出さない(サーバが作った部屋なので、人に伝える物ではない)。
//   戦えるようになって CARD_PVP_CUP_WAIT_MS たっても来なければ、相手の登録デッキとの試合へ進むボタンを出す(onFallback … 84 の playCupLive をもう1度通す。相手が来ていれば、この部屋へ戻る)
const CARD_PVP_CUP_WAIT_MS = 2 * 60000;
const CardPvpCupWait = ({ room, onFallback }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const readyAt = (room.cup && room.cup.readyAt) || 0;
  const left = readyAt > 0 ? Math.max(0, Math.ceil((readyAt + CARD_PVP_CUP_WAIT_MS - now) / 1000)) : null;
  const late = left === 0 && !room.foe && !!onFallback;
  return (
    <div data-card-pvp-cup-wait={late ? 'late' : 'waiting'} className={`${SCREEN_PANEL_CLASS} text-center`}>
      <p className="text-[16px] font-black text-white" style={JA_LABEL_STYLE}>{room.phase === 'connecting' ? 'つないでいます…' : room.foe ? `${room.foe.name}さんが来ました。始めます…` : '杯の相手を待っています'}</p>
      {!room.foe && <p className="mt-2 text-[13px] font-bold text-slate-200" style={JA_WRAP_STYLE}>{jaWrap(late ? '相手が来ませんでした。相手の登録デッキと戦えます' : left ? `あと${left >= 60 ? `${Math.floor(left / 60)}分${left % 60 ? `${left % 60}秒` : ''}` : `${left}秒`}で来なければ、相手の登録デッキと戦えます` : '相手が来たら、すぐに始まります')}</p>}
      {late && <div className="mt-3"><PlateButton wide data-card-pvp-cup-fallback onClick={() => { Audio_.fgSe.tap(); onFallback(); }}>相手の登録デッキと戦う</PlateButton></div>}
    </div>
  );
};
// 使うデッキのカード3枚(2026-12-06 束5: 入口・部屋の下が大きく空いていたので、カードの絵を主役にして埋める。見た目だけ)
const CardPvpDeckStrip = ({ deck, label, rating = null, className = '' }) => {
  if (!deck) return null;
  return (
    <div data-card-pvp-deck-strip className={`${SCREEN_PANEL_CLASS} ${className}`}>
      <div className="flex items-baseline gap-2">
        <p className="shrink-0 text-[11px] font-bold text-slate-400">{label}</p>
        <p className="min-w-0 flex-1 truncate text-[13px] font-black text-white">{deck.name || 'デッキ'}</p>
        {rating && <p className="shrink-0 text-[13px] font-black text-sky-200 tabular-nums">強さ {rating.rating}</p>}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {(deck.monsters || []).map((no, i) => { const m = cardMonsterOf(CARD_BATTLE_DATA, no); return <img key={`${no}-${i}`} src={CARD_IMG(m ? m.img : no)} alt={m ? m.name : no} className="aspect-[5/7] w-full rounded-lg object-cover"/>; })}
      </div>
    </div>
  );
};
const CardPvpLobby = ({ onCupFallback = null, meIcon = null, meFrame = null, deck, deckIssues = [], onStart, onBack, onStepAway = null, onPickDeck = null, onReward, assistant = null, point = null, onAssistant = null, rankSend = false, onOpenReplay = null, replayHas = null }) => {
  const [room, setRoom] = useState(() => CARD_PVP.get());
  const [code, setCode] = useState('');
  const [profile, setProfile] = useState({ name: 'ブリーダー', icon: '🙂' });
  const [profileReady, setProfileReady] = useState(false);
  useEffect(() => CARD_PVP.subscribe(setRoom), []);
  useEffect(() => { cardPvpLobbyMark(1); return () => cardPvpLobbyMark(-1); }, []);
  // 試合の途中で抜けた人は、少しのあいだ入れない(mh_card_pvp_penalty_v1。無い・壊れた値は 0 = 入れる)
  const [penaltyUntil, setPenaltyUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { storeGet(CARD_PVP_PENALTY_KEY, 0, false).then((v) => setPenaltyUntil(cardPvpNormalizePenalty(v))).catch(() => {}); }, [room.phase]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const penaltyMin = penaltyUntil > now ? Math.ceil((penaltyUntil - now) / 60000) : 0;
  const seekerList = room.phase === 'idle' ? cardPvpSeekerList(room.seekers, now) : []; // いま「だれとでも」で待っている人(入口の一覧)
  // フレンドから招待: 自分のブリーダーid・名簿(承認済みのフレンド)・届いている招待
  const [selfBid, setSelfBid] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false); // マルチの履歴(92-card-pvp-history.jsx)
  // 入口を開いているあいだ、いま「だれとでも」で待っている人を聞く(自分は知らせを出さない)
  useEffect(() => { if (room.phase !== 'idle') return undefined; CARD_PVP.watch(true); return () => CARD_PVP.watch(false); }, [room.phase]);
  // 自分の強さの点数(横画面の左の列に出す。表が無い・読めないときは出さない)
  const [myRating, setMyRating] = useState(null);
  useEffect(() => {
    if (!selfBid || typeof sbFetchMyCardPvpRating !== 'function') return undefined;
    let alive = true;
    void sbFetchMyCardPvpRating(selfBid).then((x) => { if (alive && x) setMyRating(x); });
    return () => { alive = false; };
  }, [selfBid]);
  const [roster, setRoster] = useState(null);
  const [invites, setInvites] = useState([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [presence, setPresence] = useState({}); // 招待の行に出すフレンドの今(34 の friendsPresenceFor。2026-10-29 社長)
  // 招待の名簿を開いているあいだだけ読む(1分ごとに読み直す。フレンドの知らせは2分ごとに来る)
  useEffect(() => {
    if (!inviteOpen || !roster || !roster.length || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    const load = () => { void friendsPresenceFor(roster.map((f) => f.otherId)).then((p) => { if (alive) setPresence(p || {}); }); };
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [inviteOpen, roster]);
  const invited = room.invited || {}; // 送った招待(部屋の側に覚えておく。入口を閉じても、上の帯と「部屋を出る」で使う)
  const [linkShared, setLinkShared] = useState(false);   // 招待リンクを送った直後の「コピーした!」
  const shareRoomLink = async () => {
    const url = mhRoomLinkUrl('card', room.code);
    const text = `MFバトルカードで対戦しよう! 部屋の合言葉: ${room.code}${url ? `\n下のリンクを押すと、この部屋に入れるよ\n${url}` : ''}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else if (navigator.clipboard) await navigator.clipboard.writeText(text);
      setLinkShared(true);
      setTimeout(() => setLinkShared(false), 2000);
    } catch (_) { /* 共有をやめたときは何もしない */ }
  };
  const [inviteNext, setInviteNext] = useState('');   // 入口で選んだ相手。部屋ができて合言葉が出たら送る
  const sentRows = useCardPvpSentRows(room);           // 送った招待の、表の今のようす(断られたかを見る)
  // 観戦(94-card-spectate.jsx): 「観戦する」で対戦中のフレンドの一覧を開き、「見る」で観戦の画面へ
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
    return () => { alive = false; };
  }, []);
  // 部屋に入っていないあいだだけ、8秒おきに招待を読む(承認済みのフレンドからの3分以内だけ)
  useEffect(() => {
    if (room.phase !== 'idle' || !selfBid || !roster || !roster.length) { setInvites([]); return undefined; }
    let alive = true;
    const ids = new Map(roster.map((f) => [f.otherId, f.userName]));
    const load = async () => { const list = await sbFetchCardInvites(selfBid, Date.now()); if (alive) setInvites(list.filter((x) => ids.has(x.senderId) && !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).map((x) => ({ ...x, name: ids.get(x.senderId) }))); };
    void load();
    const t = setInterval(load, CARD_PVP_INVITE_POLL_MS);
    return () => { alive = false; clearInterval(t); };
  }, [room.phase, selfBid, roster]);
  // 入口で選んだ相手へ、部屋ができたら招待を送る
  const sendInvite = async (to, roomCode) => {
    const at = Date.now();
    const ok = await sbSendCardInvite(selfBid, to, roomCode);
    CARD_PVP.noteInvite(to, { code: rhythmMultiNormalizeCode(roomCode), at, ok });
  };
  useEffect(() => {
    if (!inviteNext || room.phase !== 'waiting' || !room.code) return;
    const to = inviteNext;
    setInviteNext('');
    setInviteOpen(true);
    void sendInvite(to, room.code);
  }, [inviteNext, room.phase, room.code]);
  // ほかの画面の知らせで「参加する」を押してきたら、名前を読み終えたところで、その部屋へ入る
  const [joinAsk, setJoinAsk] = useState(() => CARD_PVP_JOIN.peek());
  useEffect(() => CARD_PVP_JOIN.on(setJoinAsk), []);
  useEffect(() => {
    if (!joinAsk || !profileReady || room.phase !== 'idle') return;
    if (!deck || deckIssues.length || penaltyMin > 0) return; // デッキが使えない・入れない間は、入口の招待の一覧から入ってもらう(招待は3分のあいだ出ている)
    const c = CARD_PVP_JOIN.take();
    setJoinAsk('');
    if (c) CARD_PVP.join(c, profile, deck);
  }, [joinAsk, profileReady, room.phase, !!deck, deckIssues.length, penaltyMin]);
  // 相手を決めた: デッキ選びを挟む(onPickDeck)。選んで戻ってきたら、下の続きで run する
  const run = (act, d = deck) => {
    if (!act || !d) return;
    const prof = { ...profile, rt: myRating ? myRating.rating : null };
    if (act.kind === 'free') { CARD_PVP.clearNotice(); void CARD_PVP.free(prof, d); }
    else if (act.kind === 'pick') { CARD_PVP.clearNotice(); CARD_PVP.pick(act.code, prof, d); }
    else if (act.kind === 'create') void CARD_PVP.create(profile, d);
    else if (act.kind === 'invite') { setInviteNext(act.to); void CARD_PVP.create(profile, d); }
    else if (act.kind === 'join') CARD_PVP.join(act.code, profile, d, act.via || '');
  };
  const go = (act) => { if (onPickDeck) { CARD_PVP_NEXT.set(act); onPickDeck(); } else run(act); };
  // デッキを選んで入口へ戻ってきたら、預けておいた続きをする(名前を読み終えてから。入れない間・デッキが使えないときは捨てる)
  useEffect(() => {
    if (!CARD_PVP_NEXT.peek() || !profileReady || room.phase !== 'idle') return;
    const act = CARD_PVP_NEXT.take();
    if (!deckOk || penaltyMin > 0) return;
    run(act);
  }, [profileReady, room.phase]);
  const declineInvite = (x) => { cardPvpInviteDismissed.add(cardPvpInviteKey(x)); setInvites((cur) => cur.filter((y) => y !== x)); void sbDeclineCardInvite(selfBid, x.senderId); };
  // 報酬: 確かめが「合っている」か「確かめられない(相手が抜けた・封が届かない)」になったら、1回だけ渡す
  const rewardRef = useRef(onReward);
  rewardRef.current = onReward;
  useEffect(() => {
    const r = room.result;
    if (room.phase !== 'over' || !r || r.rewarded) return;
    // 個人杯の試合: 報酬・強さの点数・マルチの履歴には入れない(結果は杯へ送る・cupSend)
    if (room.cup) { if (r.verify !== 'wait') CARD_PVP.markRewarded(null); return; }
    // マルチの履歴へ1行(92。確かめが決まったら1回だけ・無効の試合も残す)
    if (r.verify !== 'wait' && typeof cardPvpHistoryRecord === 'function') void cardPvpHistoryRecord(CARD_PVP.get(), { rankable: r.verify !== 'ng' && (rankSend || (typeof window !== 'undefined' && window.__mhCardPvpRankTest === true)) });
    if (r.verify === 'ng') { CARD_PVP.markRewarded(null); return; }
    if (r.verify !== 'ok' && r.verify !== 'skip') return;
    const match = room.match;
    CARD_PVP.markRewarded({ pending: true });
    Promise.resolve(rewardRef.current ? rewardRef.current(r) : null).then((got) => CARD_PVP.markRewarded(got, match)).catch(() => CARD_PVP.markRewarded(null, match));
    // 強さの点数へ届ける(公開後のふつうの入口から遊んだときだけ。検査は window.__mhCardPvpRankTest で通す)
    if (rankSend || (typeof window !== 'undefined' && window.__mhCardPvpRankTest === true)) void CARD_PVP.report();
  }, [room.phase, room.result && room.result.verify]);
  useEffect(() => {
    let alive = true;
    Promise.all([storeGet('mh_breeder_name', 'ブリーダー', false), storeGet('mh_breeder_icon', '🙂', false)])
      .then(([name, icon]) => { if (alive) { setProfile({ name: typeof name === 'string' && name ? name : 'ブリーダー', icon: typeof icon === 'string' && icon ? icon : '🙂', frame: typeof meFrame === 'string' && meFrame ? meFrame : null }); setProfileReady(true); } }).catch(() => { if (alive) setProfileReady(true); });
    return () => { alive = false; };
  }, []);
  // 始まったら対戦の画面へ(1回だけ)
  const started = useRef('');
  useEffect(() => { if (room.phase === 'playing' && room.game && started.current !== room.match) { started.current = room.match; onStart(room.game); if (typeof cardPvpHistoryBegin === 'function' && (rankSend || (typeof window !== 'undefined' && window.__mhCardPvpRankTest === true))) cardPvpHistoryBegin(room.match, room.me && room.me.bid); } }, [room.phase, room.match]);
  const btn = 'mh-button min-h-[52px] w-full rounded-2xl font-black active:scale-[.98] disabled:opacity-40';
  // 横に並べるボタン(ふつうの高さで、文字は1行。並びの幅を分け合う)
  const rowBtn = 'mh-button min-h-[48px] min-w-0 flex-1 whitespace-nowrap rounded-2xl px-2 text-[14px] font-black active:scale-[.98] disabled:opacity-40';
  // デッキは相手を決めたあとに選ぶ(onPickDeck があるとき)。そのときは、いまのデッキが使えなくても押せる(選ぶ画面で使えるデッキを選ぶ)
  const deckOk = !!deck && deckIssues.length === 0;
  const ready = (onPickDeck ? true : deckOk) && penaltyMin === 0; // 部屋に入るボタンは、プロフィール(名前・アイコン)を読み終えてから押せる(読む前だと「ブリーダー」と人型のアイコンで相手に届く。2026-10-27)
  // 個人杯の試合(④)だったかは、部屋を出る前に見て渡す(84 が杯の画面へ戻す)
  const back = () => { const wasCup = !!CARD_PVP.get().cup; CARD_PVP.leave(); CARD_WATCH.leave(); onBack(wasCup); };
  const r = room.result;
  // 結果の画面から出るとき、ごほうびがまだなら、渡し終えてから出る(2026-12-22 総点検170番)。'back' … 入口へもどる / 'leave' … 部屋を出る
  const [leaveWait, setLeaveWait] = useState(null);
  const settling = room.phase === 'over' && cardPvpSettling(r);
  const leaveNow = (how) => { if (how === 'back' || room.cup) back(); else CARD_PVP.leave(); };
  const leaveResult = (how) => { if (settling) setLeaveWait(how); else leaveNow(how); };
  useEffect(() => {
    if (!leaveWait) return undefined;
    if (room.phase !== 'over') { setLeaveWait(null); return undefined; }
    const since = Date.now();
    const go = () => { if (cardPvpSettling(CARD_PVP.get().result) && Date.now() - since < CARD_PVP_LEAVE_WAIT_MS) return; setLeaveWait(null); leaveNow(leaveWait); };
    go();
    const t = setInterval(go, 500);
    return () => clearInterval(t);
  }, [leaveWait, room.phase]);
  if (watch.phase !== 'idle' && room.phase === 'idle') return <CardPvpWatchScreen/>;
  // ---- 結果(助手と対戦の結果の画面と同じ形: 立ち絵・もらったビートP・クイック周回・いまのビートP) ----
  // ★立ち絵の横は、助手の台詞ではなく結果の文(マルチ対戦の結果の台詞は、まだ作っていない。台詞は社長が先に読む決まり)
  if (historyOpen && room.phase === 'idle' && typeof CardPvpHistory === 'function') return <CardPvpHistory onBack={() => setHistoryOpen(false)} onOpenReplay={onOpenReplay} replayHas={replayHas} meIcon={meIcon} meName={profile.name}/>;
  // 無効試合(結果を出したあとに、相手から「続けられない」が届いた)。「試合を終える」で入口へ(杯の試合なら杯の画面へ)
  if (room.phase === 'void') {
    const exitVoid = () => { const wasCup = !!CARD_PVP.get().cup; CARD_PVP.leave(); if (wasCup) onBack(true); };
    return <div data-mh-screen data-card-pvp="void" className={SCREEN_SHELL_CLASS}><CardPvpVoidDialog onExit={exitVoid}/></div>;
  }
  if (room.phase === 'over' && r) {
    // 「もう1戦」を出さない試合: 相手が部屋を出た・抜けた・時間切れ(相手がもういない・離れているので、待ち続けてしまう)
    const noAgain = !!room.cup || room.foeGone || r.reason === '相手が抜けた' || r.reason === '相手の時間切れ' || r.reason === '通信が切れた';
    const win = r.outcome === 'win';
    const a = assistant && typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find((x) => x.id === assistant.id && cardFoeReleased(x.id)) || null : null;
    const got = r.got && !r.got.pending ? r.got : null;
    const foeName = room.foe ? room.foe.name : 'あいて';
    const scene = r.reason === '相手が抜けた' ? 'left' : win ? 'win' : 'lose';
    // 検査のときだけ、写真に出す台詞を選べる(window.__mhCardPvpLineSeed)
    const lineSeed = typeof window !== 'undefined' && Number.isInteger(window.__mhCardPvpLineSeed) ? window.__mhCardPvpLineSeed : cardPvpSeedOf(room.match);
    const line = a ? cardPvpResultLine(a.id, scene, lineSeed) : null;
    const verifyText = r.verify === 'ok' ? 'おたがいの山札を見せ合って、正しく終わったことを確かめました' : r.verify === 'ng' ? `この試合は無効です(${r.why})`
      : r.verify === 'skip' ? '相手の山札は届きませんでした(相手が抜けたため)' : 'おたがいの山札を見せ合って、確かめています…';
    return (
      <div data-mh-screen data-card-pvp="over" data-card-pvp-result={r.outcome} className={SCREEN_SHELL_CLASS}>
        <ScreenHead title={win ? '勝ち！' : r.reward === 'surrender' ? '投了' : '負け…'} accent={win ? 'text-amber-200' : 'text-slate-300'} onBack={() => leaveResult('back')}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
          {/* カードランクの経験値の棒は、結果を開いてすぐ目に入るよう、いちばん上に置く(2026-10-30 社長「終わったあとに経験値ゲージのバーの動きが見れない」)。
              ごほうびが届いてから出る(got)。見えたところで棒が動き出す */}
          {got && got.rankGain && typeof CardRankResult === 'function' && <CardRankResult gain={got.rankGain}/>}
          {/* 立ち絵と吹き出し(助手と対戦の結果と同じ形)。台詞は CARD_PVP_RESULT_LINES(相手が抜けたときは left) */}
          {a && line && (
            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-2">
              <CardAssistantArt src={assistantFullImage(a, line.face)} alt={a.name} className="h-[min(200px,26svh)] w-[42%]"/>
              <div data-card-pvp-line={scene} className="mb-2 min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1 text-[13px] font-extrabold leading-snug text-[#1f1333]" style={{ borderColor: a.accent, ...JA_WRAP_STYLE }}>{cardPvpLineNode(line.text)}</div>
            </div>
          )}
          {/* 自分と相手のアイコン(2026-10-26 社長: 結果の画面にも自分のアイコンを。助手と対戦の結果と同じ1行) */}
          <CardResultVsRow meIcon={meIcon} meName={profile.name} foeNode={<CardPvpAvatar icon={room.foe && room.foe.icon} frame={room.foe && room.foe.fr}/>}
            foeName={foeName} outcome={win ? '勝ち' : r.reward === 'surrender' ? '投了' : '負け'}/>
          <div className={SCREEN_PANEL_CLASS}>
            <div className="text-[14px] font-black text-white" style={JA_WRAP_STYLE}>{jaWrap(`${foeName}さんとのマルチ対戦`)}</div>
            <div className="text-[12px] font-bold text-slate-300">{win ? '勝ち' : r.reward === 'surrender' ? '投了' : '負け'}{r.reason && !['勝ち', '負け', '投了'].includes(r.reason) ? `(${r.reason})` : ''}</div>
            {/* こちらが止まっていた・電波が切れていたあいだに、相手の端末でこちらが抜けた扱いになった(2026-10-27。文は窓口に通す案) */}
            {r.reason === '通信が切れた' && <p data-card-pvp-dropped className="mt-1 text-[12px] font-bold text-amber-100" style={JA_WRAP_STYLE}>{jaWrap('通信が切れていたため、この試合は負けになりました')}</p>}
            <p data-card-pvp-verify={r.verify} className={`mt-1 rounded-xl px-2 py-1.5 text-[12px] font-bold ${r.verify === 'ok' ? 'bg-emerald-500/15 text-emerald-100' : r.verify === 'ng' ? 'bg-rose-500/15 text-rose-100' : 'bg-white/5 text-slate-200'}`} style={JA_WRAP_STYLE}>{cardPvpPhrases(verifyText)}</p>
          </div>
          <div className={SCREEN_PANEL_CLASS}>
            {!got && r.verify !== 'ng' && <div className="text-[12px] font-bold text-slate-300">ごほうびを確かめています…</div>}
            {r.verify === 'ng' && <div className="text-[12px] font-bold text-slate-300">{jaWrap(expeditionOn() ? '無効の試合なので、ビートPは入らず、遠征にもたまりません' : '無効の試合なので、ビートPとクイック周回は入りません')}</div>}
            {got && (<>
              <div data-card-pvp-reward className="text-[13px] font-black text-amber-200">もらったビートP: {got.point}</div>
              {got.eventMult > 1 && typeof CARD_EVENT_BONUS !== 'undefined' && <div data-card-pvp-event-bonus className="mt-1 text-[12px] font-black text-emerald-200" style={JA_LABEL_STYLE}>{jaWrap(`🎄 ${CARD_EVENT_BONUS.name}のあいだは ${CARD_EVENT_BONUS.label}`)}</div>}
              {got.short && <div className="mt-1 text-[12px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(expeditionOn() ? '自分のターンを3回やる前に終わったので、ビートPは入らず、遠征にもたまりません' : '自分のターンを3回やる前に終わったので、ビートPとクイック周回は入りません')}</div>}
              {!got.short && got.loops > 0 && (
                <div data-card-quick-loops={got.quick ? got.loops : 0} className="mt-2 rounded-xl border border-sky-300/40 bg-sky-500/10 px-2 py-1.5">
                  {got.quick
                    ? <>
                      <div className="text-[13px] font-black text-sky-200">{got.quick.expedition ? '遠征' : 'クイック周回'} {got.loops}周ぶん</div>
                      {!got.quick.expedition && <div className="mt-0.5 text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>裏のクイック周回({(got.quick.quickDifficulty && quickDifficultySetting(got.quick.quickDifficulty)?.label) || 'AUTO設定'})が{got.loops}周ぶん進みました</div>}
                    </>
                    : <div className="text-[12px] font-bold text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(expeditionOn() ? 'クイックを1度もクリアしていないので、遠征にはたまりません' : 'クイック周回をしていないときは入りません')}</div>}
                </div>
              )}
              {point !== null && <div className="mt-1 text-[12px] font-bold text-slate-300">いまのビートP: {point}</div>}
              {got.saved === false && <div className="mt-1 text-[12px] font-bold text-rose-300" style={JA_LABEL_STYLE}>{jaWrap('保存できませんでした(ビートPは増えていません)')}</div>}
            </>)}
          </div>
        </div>
        {/* 個人杯の試合(④): 杯へ送った結果。報酬はない */}
        {room.cup && <p data-card-pvp-cup-sent={room.cupResult || 'sending'} className="mx-3 rounded-xl bg-slate-900 p-2 text-center text-[13px] font-black text-amber-100" style={JA_WRAP_STYLE}>
          {jaWrap(!room.cupResult ? '結果を杯に送っています…' : room.cupResult === 'error' ? '結果を送れませんでした。杯の画面を開き直してください' : room.cupResult === 'wait' ? '結果を杯に送りました(相手の結果を待っています)' : '結果を杯に送りました')}
        </p>}
        {/* もう1戦(同じ相手と同じ部屋で。2026-10-26 社長「全部入れる」)。2人とも押したら始まる。相手が部屋を出た・抜けた・時間切れのときは出さない(2026-10-27 部長) */}
        {/* 上の段に「もう1戦」、下の段に「この対戦を見る」「部屋を出る」を並べる(320px でも3つが詰まらないように) */}
        <div className={`${SCREEN_FOOTER_CLASS} flex flex-col gap-2`}>
          {!noAgain && (
            <button type="button" data-card-pvp-again={room.again ? 'waiting' : room.foeAgain ? 'foe' : 'ready'} disabled={!!room.again || !!leaveWait} className={`${btn} mh-button-primary`}
              onClick={() => { Audio_.fgSe.tap(); void CARD_PVP.again(); }}>
              {room.again ? '相手を待っています…' : room.foeAgain ? 'もう1戦(相手が待っています)' : 'もう1戦'}
            </button>
          )}
          {/* 「相手は部屋を出ました」はボタンの上の1行に横書きで(2026-10-30 社長「サイズ感わるい」。前はボタンのあいだに挟まって1文字ずつ縦に詰まり、ボタンが縦に伸びていた) */}
          {room.foeGone && <p data-card-pvp-foe-gone className="text-center text-[12px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('相手は部屋を出ました')}</p>}
          <div className="flex gap-2">
          {r.replay && onOpenReplay && <button type="button" data-card-pvp-replay className={`${rowBtn} mh-button-secondary`} onClick={() => { Audio_.fgSe.tap(); onOpenReplay(r.replay); }}>この対戦を見る</button>}
          <button type="button" data-card-pvp-leave={leaveWait ? 'waiting' : 'ready'} disabled={!!leaveWait} className={`${rowBtn} ${noAgain ? 'mh-button-primary' : 'border border-white/15 bg-slate-900 text-slate-100'}`} onClick={() => { Audio_.fgSe.tap(); leaveResult('leave'); }}>{leaveWait ? '確かめたら出ます…' : '部屋を出る'}</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div data-mh-screen data-card-pvp={room.phase} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="マルチ対戦" accent="text-sky-200" onBack={back} note={cardPvpOpen() ? 'ほかのブリーダーと1対1で戦えます' : 'ほかのブリーダーと1対1で戦えます(デバッグ専用・つくっている途中)'}/>
      {/* 横画面だけ: 自分のデッキと強さの点数(一覧の外に置くと左の列に積まれる。縦画面では入口のボタンが下がらないよう出さない。2026-10-27 部長) */}
      {room.phase === 'idle' && deck && (
        <div data-card-pvp-me-summary className="hidden landscape:block rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-white">
          <p className="text-[12px] font-bold text-slate-300">使うデッキ</p>
          <p className="truncate text-[14px] font-black">{deck.name || 'デッキ'}</p>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {(deck.monsters || []).map((no, i) => { const m = cardMonsterOf(CARD_BATTLE_DATA, no); return <img key={`${no}-${i}`} src={CARD_IMG(m ? m.img : no)} alt={m ? m.name : no} className="aspect-[5/7] w-full rounded-[5px] object-cover"/>; })}
          </div>
          {myRating && <p data-card-pvp-me-rating className="mt-2 text-[13px] font-black text-sky-200 tabular-nums">強さ {myRating.rating}{myRating.games > 0 ? `(${myRating.games}試合)` : ''}</p>}
        </div>
      )}
      <div className={`${SCREEN_LIST_CLASS} space-y-3 pb-4`}>
        {room.phase === 'idle' && (<>
          {penaltyMin > 0 && <p data-card-pvp-penalty className="rounded-xl border border-rose-300/40 bg-rose-500/10 p-2 text-[13px] font-bold text-rose-100">試合の途中で抜けたので、あと{penaltyMin}分は部屋に入れません</p>}
          {penaltyMin === 0 && !ready && !onPickDeck && <p className="rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[13px] font-bold text-amber-100">{deckIssues.join('・') || 'デッキがありません'}</p>}
          {room.notice && <p data-card-pvp-notice-text className="rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[13px] font-bold text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(room.notice)}</p>}
          {/* いま「だれとでも」で相手を待っている人(2026-10-27 社長「マルチで誰かが募集してたりしたらここで見れるようにして」案A)。
              合言葉の部屋・フレンドの部屋はこの一覧に流れない。押すと、その人の部屋に入って始まる(始まらなければ入口へ戻る) */}
          <div data-card-pvp-seekers={seekerList.length} className={SCREEN_PANEL_CLASS}>
            <p className="text-[13px] font-black text-white">{seekerList.length ? `いま相手を待っている人 ${seekerList.length}人` : 'いまは、待っている人はいません'}</p>
            {seekerList.length === 0 && <p className="mt-0.5 text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('「だれとでも」で待つと、ここに名前が出ます')}</p>}
            {seekerList.length > 0 && (<>
              <ul className="space-y-1">
                {seekerList.slice(0, 8).map((x) => (
                  <li key={x.id} data-card-pvp-seeker={x.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5">
                    <CardPvpAvatar icon={x.icon} frame={x.fr} className="h-9 w-9"/>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[14px] font-black text-white">{x.name}</b>
                      <small className="block text-[11px] font-bold text-slate-400 tabular-nums">{x.rt !== null ? `強さ ${x.rt}・` : ''}待って {x.waitSec}秒</small>
                    </span>
                    <PlateButton thin data-card-pvp-seeker-pick={x.id} disabled={!ready || !profileReady} className="shrink-0"
                      onClick={() => { Audio_.fgSe.tap(); go({ kind: 'pick', code: x.code }); }}>対戦する</PlateButton>
                  </li>
                ))}
              </ul>
              <p className="mt-1 px-1 text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('押すと、その人の部屋に入って対戦が始まります')}</p>
            </>)}
          </div>
          {/* 主はだれとでもの1つ(厚い金の板)。ほかの4つは薄い板を2列に(2026-12-06 束5: 同じ形の全幅の帯が6本並んでいた)。開いている物は板がへこんだまま */}
          <PlateButton wide data-card-pvp-free disabled={!ready || !profileReady} gain="自分も待つ" onClick={() => { Audio_.fgSe.tap(); go({ kind: 'free' }); }}>だれとでも</PlateButton>
          <div className="grid grid-cols-2 gap-2">
            <PlateButton thin data-card-pvp-create disabled={!ready || !profileReady} onClick={() => { Audio_.fgSe.tap(); go({ kind: 'create' }); }}>合言葉の部屋</PlateButton>
            {/* フレンドを招待(2026-10-26 社長「マルチ対戦でフレンド招待もいれて」): 相手を選ぶと部屋を作り、合言葉が出たところで招待を送る。相手が来たら始まる */}
            <PlateButton thin data-card-pvp-invite-open disabled={!ready || !profileReady || !roster} aria-pressed={inviteOpen} className={inviteOpen ? 'is-down' : ''}
              onClick={() => { Audio_.fgSe.tap(); setInviteOpen((v) => !v); setWatchOpen(false); if (selfBid) void cardPvpRoster(selfBid).then((list) => setRoster(Array.isArray(list) ? list : [])); }}>フレンド招待</PlateButton>
            {/* 観戦(2026-10-27 社長「マルチの観戦機能」→「だれの対戦でも見られる」)。フレンドの対戦を先に並べる。デッキが無くても見られる */}
            <PlateButton thin data-card-watch-open aria-pressed={watchOpen} className={watchOpen ? 'is-down' : ''}
              onClick={() => { Audio_.fgSe.tap(); setWatchOpen((v) => !v); setInviteOpen(false); if (selfBid) void cardPvpRoster(selfBid).then((list) => setRoster(Array.isArray(list) ? list : [])); }}>観戦する</PlateButton>
            {/* マルチの履歴と相手のデッキ(92-card-pvp-history.jsx・2026-10-27 社長) */}
            {typeof CardPvpHistory === 'function' && <PlateButton thin data-card-pvp-history-open onClick={() => { Audio_.fgSe.tap(); setHistoryOpen(true); }}>マルチの履歴</PlateButton>}
          </div>
          {inviteOpen && roster && (
            <div data-card-pvp-invite-pick className={SCREEN_PANEL_CLASS}>
              {roster.length === 0
                ? <p className="p-2 text-[13px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('まだフレンドがいません。HOME左上のプロフィールの「フレンド」から、フレンドコードで申請できます')}</p>
                : <ul data-card-pvp-roster className="max-h-[40vh] space-y-1 overflow-y-auto">
                  {(typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster.slice(0, 30), presence) : roster.slice(0, 30)).map((f) => (
                    <li key={f.otherId} data-card-pvp-roster-row className="flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5">
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold text-white">{f.userName}</span>
                        {typeof FriendPresenceTag === 'function' && <FriendPresenceTag info={presence[f.otherId]}/>}</span>
                      <PlateButton thin data-card-pvp-invite-to={f.otherId} disabled={!ready || !profileReady} className="shrink-0"
                        onClick={() => { Audio_.fgSe.tap(); go({ kind: 'invite', to: f.otherId }); }}>招待する</PlateButton>
                    </li>
                  ))}
                </ul>}
              <p className="mt-1 px-1 text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('選ぶと部屋を作り、招待を3分届けます')}</p>
            </div>
          )}
          {invites.some((x) => !cardPvpInviteDismissed.has(cardPvpInviteKey(x))) && (
            <div data-card-pvp-invites className="space-y-2 rounded-2xl border border-emerald-300/40 bg-emerald-500/10 p-3">
              {invites.filter((x) => !cardPvpInviteDismissed.has(cardPvpInviteKey(x))).slice(0, 3).map((x) => (
                <div key={`${x.senderId}-${x.roomCode}`} className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 text-[13px] font-bold text-emerald-50" style={JA_WRAP_STYLE}>{jaWrap(`${x.name || 'フレンド'}さんから、マルチ対戦の招待が届いています`)}
                    <small className="block text-[11px] text-emerald-200/80 tabular-nums">あと{cardPvpInviteLeftSec(x.createdAt, now)}秒</small></p>
                  <button type="button" data-card-pvp-decline={x.roomCode} className="mh-button min-h-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-900 px-3 text-[13px] font-black text-slate-200"
                    onClick={() => { Audio_.fgSe.tap(); declineInvite(x); }}>断る</button>
                  <button type="button" data-card-pvp-accept={x.roomCode} disabled={!ready || !profileReady} className="mh-button mh-button-primary min-h-[44px] shrink-0 rounded-xl px-3 text-[13px] font-black disabled:opacity-40"
                    onClick={() => { Audio_.fgSe.tap(); go({ kind: 'join', code: x.roomCode, via: cardPvpInviteKey(x) }); }}>参加する</button>
                </div>
              ))}
            </div>
          )}
          {watchOpen && <CardPvpWatchList roster={roster || []}/>}
          <div className={SCREEN_PANEL_CLASS}>
            <p className="mb-2 text-[13px] font-bold text-slate-300">フレンドの合言葉で入る</p>
            <div className="flex gap-2">
              <input data-card-pvp-code value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))} maxLength={4} inputMode="text" autoCapitalize="characters" placeholder="K7Q3"
                className="min-h-[48px] w-0 flex-1 rounded-xl border border-white/20 bg-black/40 px-3 text-center text-[22px] font-black tracking-[.3em] text-white"/>
              <PlateButton thin data-card-pvp-join disabled={!ready || !profileReady || !rhythmMultiNormalizeCode(code)} className="shrink-0" style={{ minHeight: 48 }}
                onClick={() => { Audio_.fgSe.tap(); go({ kind: 'join', code }); }}>入る</PlateButton>
            </div>
          </div>
          {/* 縦画面だけ: 前に使ったデッキ(横画面は左の列に出している) */}
          <CardPvpDeckStrip deck={deck} label="前に使ったデッキ" rating={myRating} className="landscape:hidden"/>
        </>)}
        {(room.phase === 'connecting' || room.phase === 'waiting') && room.mode === 'free' && (
          <div data-card-pvp-seek className="rounded-2xl border border-sky-300/40 bg-sky-500/10 p-4 text-center">
            <p className="text-[15px] font-black text-white">{room.foe ? `${room.foe.name}さんが見つかりました。始めます…` : '相手を探しています…'}</p>
            {/* 自分は数えない(「1人」が自分のことか分からない。カゲあつくん) */}
            <p data-card-pvp-waiting={Math.max(0, room.lobbyCount - 1)} className="mt-1 text-[13px] font-bold text-sky-100">{room.lobbyCount > 1 ? `あなたのほかに ${room.lobbyCount - 1}人が待っています` : 'いまは、ほかに待っている人はいません'}</p>
            {/* だれかが来るか、自分でやめるまで待ち続ける(残り秒数・「だれも来ませんでした」は出さない。2026-10-27 社長) */}
          </div>
        )}
        {(room.phase === 'connecting' || room.phase === 'waiting') && room.cup && <><CardPvpCupWait room={room} onFallback={onCupFallback}/>{room.deck && <CardPvpDeckStrip deck={room.deck} label="使うデッキ"/>}</>}
        {(room.phase === 'connecting' || room.phase === 'waiting') && room.mode !== 'free' && !room.cup && (
          <>
          <div className={`${SCREEN_PANEL_CLASS} text-center`}>
            <p className="text-[11px] font-bold text-slate-400">合言葉</p>
            <p data-card-pvp-room className="my-1 text-[40px] font-black tracking-[.3em] text-white">{room.code}</p>
            <p className="mb-2 text-[13px] font-bold text-slate-200" style={JA_LABEL_STYLE}>{room.phase === 'connecting' ? 'つないでいます…' : room.foe ? (room.foe.aw ? `${room.foe.name}さんが部屋に戻るのを待っています…` : `${room.foe.name}さんが来ました。始めます…`) : room.guest ? '部屋に入っています…' : 'この合言葉をフレンドに伝えて、待っています…'}</p>
            {room.phase === 'waiting' && !room.foe && !room.guest && (
              <PlateButton wide data-card-pvp-share onClick={() => { Audio_.fgSe.tap(); void shareRoomLink(); }}>{linkShared ? 'コピーした!' : 'リンクをフレンドに送る'}</PlateButton>
            )}
            {/* 自分の部屋は、開いたままほかの画面へ出られる(2026-10-30 ソランド・ビートの #4204 と同じ案A)。相手が来たら上の帯(CardMultiAwayBar)で知らせる */}
            {room.phase === 'waiting' && !room.foe && !room.guest && onStepAway && (<>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <PlateButton thin data-card-pvp-step-away onClick={() => { Audio_.fgSe.tap(); CARD_WATCH.leave(); onStepAway(); }}>ほかの画面へ</PlateButton>
                {roster && roster.length > 0 && <PlateButton thin data-card-pvp-invite aria-pressed={inviteOpen} className={inviteOpen ? 'is-down' : ''} onClick={() => { Audio_.fgSe.tap(); setInviteOpen((v) => !v); }}>フレンド招待</PlateButton>}
              </div>
              <p data-card-pvp-away-note className="mt-1 text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('ほかの画面へ行っても、部屋は開いたままです')}</p>
            </>)}
            {/* フレンドから招待(区切り4): 承認済みのフレンドの名簿から選ぶ。フレンドがいない・表が無いときは出さない */}
            {room.phase === 'waiting' && !room.foe && roster && roster.length > 0 && (
              <div className="mt-2 text-left">
                {!(!room.guest && onStepAway) && <PlateButton thin wide data-card-pvp-invite aria-pressed={inviteOpen} className={inviteOpen ? 'is-down' : ''} onClick={() => { Audio_.fgSe.tap(); setInviteOpen((v) => !v); }}>フレンド招待</PlateButton>}
                {inviteOpen && (
                  <ul data-card-pvp-roster className="mt-2 max-h-[40vh] space-y-1 overflow-y-auto">
                    {/* 入口の名簿と同じく、相手の様子(ログイン中・いまの場所・最後に来た時刻)を出し、ログイン中の人を上に並べる(2026-10-30 ソランド) */}
                    {(typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster.slice(0, 30), presence) : roster.slice(0, 30)).map((f) => (
                      <li key={f.otherId} data-card-pvp-roster-row className="flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5">
                        <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold text-white">{f.userName}</span>
                          {typeof FriendPresenceTag === 'function' && <FriendPresenceTag info={presence[f.otherId]}/>}</span>
                        {(() => {
                          // 招待のようす: 届いている(あと何秒)・断られた・時間切れ・送れなかった。断られた・時間切れ・送れなかったら、もう一度送れる
                          const sent = invited[f.otherId];
                          const state = sent && sent.ok ? cardPvpInviteState(sent, sentRows[f.otherId], now) : sent ? 'ng' : '';
                          const label = state === 'live' ? `招待しました(あと${cardPvpInviteLeftSec(sent.at, now)}秒)` : state === 'declined' ? '断られました' : state === 'expired' ? '時間切れ' : state === 'ng' ? '送れませんでした' : '';
                          return (<>
                            {label && <span data-card-pvp-invite-state={state} className={`shrink-0 text-[11px] font-bold tabular-nums ${state === 'live' ? 'text-emerald-200' : 'text-amber-200'}`}>{label}</span>}
                            {state !== 'live' && (
                              <PlateButton thin data-card-pvp-invite-to={f.otherId} className="shrink-0"
                                onClick={() => { Audio_.fgSe.tap(); void sendInvite(f.otherId, room.code); }}>{state ? 'もう1度' : '招待する'}</PlateButton>
                            )}
                          </>);
                        })()}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          {/* 下が大きく空いていたので、使うデッキのカードを出す(2026-12-06 束5) */}
          <CardPvpDeckStrip deck={deck} label="使うデッキ"/>
          </>
        )}
        {room.phase === 'error' && <p className="rounded-xl border border-rose-300/40 bg-rose-500/10 p-3 text-[13px] font-bold text-rose-100">{room.error}</p>}
        {room.broken && <p className="rounded-xl border border-rose-300/40 bg-rose-500/10 p-3 text-[13px] font-bold text-rose-100">{room.broken}</p>}
      </div>
      {room.phase !== 'idle' && (
        <div className={SCREEN_FOOTER_CLASS}>
          <PlateButton thin wide data-card-pvp-leave onClick={() => { Audio_.fgSe.tap(); if (room.cup) { back(); return; } CARD_PVP.leave(); }}>部屋を出る</PlateButton>
        </div>
      )}
    </div>
  );
};

// 検査のときだけ: 自分の番を、コンピューターの考え方で自動で打つ(window.__mhCardPvpAuto が真のときだけ。ふだんは何もしない)。
// 2台のブラウザを最後まで戦わせる検査 tools/card/card-pvp-browser-check.js が使う。対戦の画面(84)の CardBattleBoard から呼ぶ
const useCardPvpAuto = (db, pvp, st, step, paused) => useEffect(() => {
  if (!pvp || paused || typeof window === 'undefined' || !window.__mhCardPvpAuto || st.winner !== null || cardPvpDecider(st) !== 0 || CARD_PVP.get().phase !== 'playing') return undefined; // 無効試合(void)の窓のあいだは打たない
  const t = setTimeout(() => {
    // 検査のときだけ: ガッツの段で、window.__mhCardPvpAutoBack の回数だけ「攻撃に戻る」を打つ(打てた回数を __mhCardPvpBackDone に数える)
    if (st.phase === 'guts' && !st.pending && Number(window.__mhCardPvpAutoBack) > 0 && step({ type: 'backToAttack' })) {
      window.__mhCardPvpAutoBack = Number(window.__mhCardPvpAutoBack) - 1; window.__mhCardPvpBackDone = (Number(window.__mhCardPvpBackDone) || 0) + 1; return;
    }
    const act = cardAiChooseAction(db, st, cardAiPolicy('kyuko', 'easy'));
    if (act && step(act)) return;
    step(cardPvpTimeoutAct(st));
  }, Number(window.__mhCardPvpAutoMs) || 150);
  return () => clearTimeout(t);
}, [st, paused]);

// ---- 持ち時間(区切り2) ----
// 自分の番60秒・守り15秒。使い切ったら、その番を終える(攻撃の番は、ガッツへ回さずにターン終了)・守らない。3回続けて使い切ったら負け。
// 相手の持ち時間が過ぎても手が来ない(電波はつながっている)ときは、CARD_PVP_STALL_GRACE_MS 待って相手の負け。
// 相手の電波が途切れている間は相手の時計を止めるので、そのときは CARD_PVP_ALIVE_MS(120秒)の見回りだけで決まる。
// 時計は、決める人・番・守りの回が変わったところから、それぞれの端末で数える。
// 次の間は時計を止める(2026-10-27 社長: 相手が落ちたら120秒だけで決める・戻れば続きから): 相手の番で、相手の電波が途切れている間 /
//   自分の番で、自分の電波が切れている間 / 端末が止まっていた間(画面の時計の間が CARD_PVP_SLEEP_MS よりあいた)
const useCardPvpClock = (pvp, st, step) => {
  const [now, setNow] = useState(() => Date.now());
  const keyRef = useRef('');
  const startRef = useRef(Date.now());
  const pauseRef = useRef({ ms: 0, at: Date.now() }); // ms … この区切りで止めていた長さ / at … 最後に数えた時刻
  const firedRef = useRef('');
  const gutsRef = useRef(-1);
  const key = pvp ? cardPvpClockKey(st) : '';
  if (key !== keyRef.current) { keyRef.current = key; startRef.current = Date.now(); pauseRef.current = { ms: 0, at: Date.now() }; }
  useEffect(() => { if (!pvp) return undefined; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const decider = pvp ? cardPvpDecider(st) : -1;
  const room = CARD_PVP.get();
  const quiet = pvp && room.foe ? now - room.foe.seen : 0;
  if (pvp && now > pauseRef.current.at) {
    const gap = now - pauseRef.current.at;
    if (gap > CARD_PVP_SLEEP_MS || (decider === 1 && quiet > CARD_PVP_QUIET_MS) || (decider === 0 && room.offline)) pauseRef.current.ms += gap;
    pauseRef.current.at = now;
  }
  const left = pvp ? cardPvpLimitMs(st) - (now - startRef.current - pauseRef.current.ms) : 0;
  useEffect(() => {
    if (!pvp || st.winner !== null || CARD_PVP.get().phase !== 'playing') return; // 無効試合(void)・終わったあとは、時計で手を進めない
    if (decider === 0 && st.phase === 'guts' && !st.pending && gutsRef.current === st.turn) { gutsRef.current = -1; CARD_PVP.auto(() => step({ type: 'guts', hand: [] })); return; }
    if (decider === 0 && left <= 0 && firedRef.current !== key) {
      firedRef.current = key;
      if (CARD_PVP.timedOut() >= CARD_PVP_TIMEOUT_LOSE) { CARD_PVP.timeoutLose(); return; }
      if (st.phase === 'main' && !st.pending) gutsRef.current = st.turn;
      // 断られた(もう先へ進んだ場だった)ときは、ガッツを0枚で終える控えも消す。残すと、自分で選んでいる途中のガッツの段が、すぐ0枚で終わる(2026-12-22 #10508 の確認の続き)
      if (CARD_PVP.auto(() => step(cardPvpTimeoutAct(st))) === false) gutsRef.current = -1;
      return;
    }
    if (decider === 1 && left <= -CARD_PVP_STALL_GRACE_MS && CARD_PVP.alive() && firedRef.current !== key) { firedRef.current = key; CARD_PVP.foeStalled(); }
  }, [now, key]);
  // 時計を数え直した瞬間は now が少し古く、61秒と出ていた。持ち時間を超えて出さない
  return { left: Math.max(0, Math.min(Math.ceil(left / 1000), pvp ? cardPvpLimitMs(st) / 1000 : 0)), mine: decider === 0, timeouts: room.timeouts, offline: room.offline,
    foeQuietSec: quiet > CARD_PVP_QUIET_MS ? Math.max(0, Math.ceil((CARD_PVP_ALIVE_MS - quiet) / 1000)) : 0, eyes: pvp ? CARD_PVP.eyes() : 0 };
};
// 上の帯のまんなか: 持ち時間
const CardPvpStatus = ({ clock }) => (
  <>
    <span data-card-pvp-clock={clock.mine ? 'mine' : 'foe'} className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[13px] font-black tabular-nums ${clock.mine ? (clock.left <= 10 ? 'bg-rose-500/30 text-rose-100' : 'bg-amber-400/20 text-amber-100') : 'bg-white/10 text-slate-200'}`}>
      {clock.mine ? `残り ${clock.left}秒` : `相手 ${clock.left}秒`}{clock.mine && clock.timeouts > 0 ? `(時間切れ ${clock.timeouts}/${CARD_PVP_TIMEOUT_LOSE})` : ''}
    </span>
    {/* 観戦している人の数(94-card-spectate.jsx)。いないときは出さない */}
    {clock.eyes > 0 && <span data-card-pvp-eyes={clock.eyes} className="ml-1 shrink-0 whitespace-nowrap rounded-full bg-violet-500/25 px-1.5 py-0.5 text-[11px] font-black text-violet-100 tabular-nums" aria-label={`${clock.eyes}人が観戦しています`}>👀 {clock.eyes}</span>}
  </>
);
// 電波が途切れたときの知らせ。上の帯のすぐ下に1行で出し、場を少し下げる(重ねると、相手の帯や記録の文字を隠す。カゲあつくん)
const CardPvpSignal = ({ clock }) => ((clock.offline || clock.foeQuietSec > 0) ? (
  <div data-card-pvp-signal className="shrink-0 border-y border-amber-300/40 bg-amber-500/15 px-2 py-1 text-center text-[12px] font-bold text-amber-100">
    {clock.offline ? '電波切れ・つなぎ直し中' : `相手が電波切れ(あと${clock.foeQuietSec}秒)`}
  </div>
) : null);
// 定型のチャット(上の帯の「投了」の横の 💬)。相手の言葉は、助手と対戦のひとことと同じ吹き出しに出る
// ---- ランキングの「マルチ」の札(90-card-rank.jsx の CardRankingBoard から出す) ----
// 勝つと上がる強さの点数(はじめ1500)の順。表がまだ無いときは「準備中」のまま
// reloadKey … ランキングの「更新」で読み直す。ほかのタブ(勝ち数など)と同じ見た目にそろえる(メダル・同じ点数は同じ順位・あなたの強さの欄。2026-10-26 社長「全部入れる」)
const CardPvpRankingList = ({ renderBreederIcon = null, selfId = '', reloadKey = 0 }) => {
  const [state, setState] = useState({ status: 'loading', entries: [] });
  const [mine, setMine] = useState(null); // { entry, place, capped } か null(まだマルチで対戦していない)
  useEffect(() => {
    let alive = true;
    setState((cur) => (cur.status === 'ready' ? cur : { status: 'loading', entries: [] }));
    sbFetchCardPvpRatings().then((entries) => { if (alive) setState(entries == null ? { status: 'missing', entries: [] } : { status: 'ready', entries }); })
      .catch(() => { if (alive) setState({ status: 'error', entries: [] }); });
    return () => { alive = false; };
  }, [reloadKey]);
  // 同じ点数は同じ順位(1516・1516・1484 → 1位・1位・3位)
  const places = [];
  state.entries.forEach((e, i) => { places.push(i > 0 && state.entries[i - 1].rating === e.rating ? places[i - 1] : i + 1); });
  const inListAt = state.entries.findIndex((e) => selfId && e.breederId === selfId);
  useEffect(() => {
    if (state.status !== 'ready' || !selfId) { setMine(null); return undefined; }
    if (inListAt >= 0) { setMine({ entry: state.entries[inListAt], place: places[inListAt], capped: false }); return undefined; }
    let alive = true;
    (async () => {
      const e = await sbFetchCardPvpOwnRating(selfId).catch(() => null);
      if (!alive) return;
      if (!e) { setMine(null); return; }
      const r = await sbCountCardPvpAbove(e.rating).catch(() => null);
      if (alive) setMine({ entry: e, place: r ? r.above + 1 : null, capped: !!(r && r.capped) });
    })();
    return () => { alive = false; };
  }, [state, selfId]);
  const medal = (place) => (place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : String(place));
  const mineBox = state.status === 'ready' && (
    <div data-card-pvp-rank-mine className={`${SCREEN_PANEL_FLAT_CLASS} mb-1.5 flex items-center gap-2 text-[12px] font-bold`}>
      <span className="text-slate-300">あなたの強さ</span>
      {mine && mine.place && <b className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[12px] font-black text-sky-100">{mine.place.toLocaleString()}位{mine.capped ? '以下' : ''}</b>}
      {mine ? <>
        <span className="ml-auto text-[11px] font-bold text-slate-300">{mine.entry.wins}勝{mine.entry.loses}敗</span>
        <b className="text-base font-black text-sky-200">{mine.entry.rating}</b>
      </> : <span className="ml-auto text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('マルチで対戦すると、ここに出ます')}</span>}
    </div>
  );
  if (state.status === 'loading') return <p className="py-8 text-center text-sm font-bold text-slate-400">読み込み中…</p>;
  if (state.status === 'missing') return <p data-card-pvp-rank="missing" className="py-8 text-center text-sm font-bold text-slate-400">強さの点数の表は、まだ準備中です</p>;
  if (state.status === 'error') return <p className="py-8 text-center text-sm font-bold text-rose-200">読み込めませんでした</p>;
  if (!state.entries.length) return <>{mineBox}<p data-card-pvp-rank="empty" className="py-8 text-center text-sm font-bold text-slate-400">まだ記録がありません</p></>;
  return (
    <>
      {mineBox}
      <ol data-card-pvp-rank="ready" className="space-y-1.5 text-left">
        {state.entries.map((e, i) => {
          const me = !!selfId && e.breederId === selfId;
          return (
            <li key={e.breederId} data-card-pvp-rank-place={places[i]} className={`grid grid-cols-[28px_32px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 ${me ? 'border-sky-300/70 bg-sky-500/10' : places[i] === 1 ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`}>
              <b className="text-center text-sm font-black text-slate-200">{medal(places[i])}</b>
              {/* アイコンは id にそろえてから渡す(古い版は8文字で切って送っていた。cardPvpIconId・#3691) */}
              {renderBreederIcon ? renderBreederIcon({ userName: e.userName, icon: cardPvpIconId(e.icon), profileFrame: e.profileFrame, breederId: e.breederId }) : <CardPvpAvatar icon={e.icon} frame={e.profileFrame}/>}
              <span className="min-w-0 leading-tight">
                <b className="block truncate text-[13px] font-black text-white">{e.userName || 'ブリーダー'}{me ? '(あなた)' : ''}</b>
                <small className="block text-[10px] font-bold text-slate-400">{e.wins}勝{e.loses}敗</small>
              </span>
              <b className="text-right text-base font-black leading-tight text-sky-200">{e.rating}</b>
            </li>
          );
        })}
      </ol>
    </>
  );
};

// ==================== マルチと観戦の自由文コメント(2026-10-30 社長「マルチと観戦で自由文のコメントも打てるようにして」) ====================
// 決めごと: docs/progress/card-battle/multi/free-comment/README.md(card-tactics-mock の見本・社長の答え)
//   ・対戦の2人も観戦の人も、全員のコメントが全員に見える(だれとでもの対戦でも)。30字・改行なし・3秒あけて・1試合に対戦30回/観戦20回まで
//   ・悪い言葉は「●」に置き換える(送る側と受ける側の両方)。URL・メール・電話番号・SNSのIDは送る前に弾く
//   ・通報はしない。ログの行を押して、その試合(観戦ならその観戦)のあいだ消せる(ミュート・保存しない)
//   ・マルチ・観戦の通信にのせるだけ。サーバに残さない。本文はマルチの履歴・過去の対戦の記録に書かない
//   ・設定だけ新しいキー mh_card_chat_prefs_v1 { free: 自由文を出すか, flow: 観戦のコメントを流すか }
// いまの試合(観戦)のコメント。React の外に置く(対戦の画面・観戦の画面・コメントの板で同じものを見る)
// 1行: { id, key(だれか・ミュートの印), name, text, stamp, kind: 'me' | 'foe' | 'player' | 'watch', at }
const CARD_CHAT = (() => {
  const listeners = new Set();
  let s = { scope: '', list: [], muted: new Set(), sent: 0, lastAt: 0, seq: 0 };
  let prefs = cardChatNormalizePrefs(null);
  let prefsLoaded = false;
  const emit = () => listeners.forEach((fn) => { try { fn(s); } catch (_) { /* 画面の都合で落ちても続ける */ } });
  const loadPrefs = () => {
    if (prefsLoaded || typeof storeGet !== 'function') return;
    prefsLoaded = true;
    storeGet(CARD_CHAT_PREFS_KEY, null, false).then((v) => { prefs = cardChatNormalizePrefs(v); s = { ...s }; emit(); }).catch(() => {});
  };
  return {
    get: () => s,
    prefs: () => { loadPrefs(); return prefs; },
    setPrefs: (patch) => { prefs = cardChatNormalizePrefs({ ...prefs, ...patch }); try { void storeSet(CARD_CHAT_PREFS_KEY, prefs, false); } catch (_) { /* 保存できなくても続ける */ } s = { ...s }; emit(); },
    subscribe: (fn) => { loadPrefs(); listeners.add(fn); return () => listeners.delete(fn); },
    // 試合・観戦が変わったら、コメント・ミュート・送った数を空にする
    reset: (scope) => { if (s.scope === scope) return; s = { scope, list: [], muted: new Set(), sent: 0, lastAt: 0, seq: s.seq }; emit(); },
    // コメントを足す。出したら true(ミュート中・自由文を出さない設定のときは false)
    add: (e) => {
      if (!e || !s.scope) return false;
      const text = cardChatMask(cardChatClean(e.text));
      if (!text || s.muted.has(e.key)) return false;
      if (!e.stamp && e.kind !== 'me' && !prefs.free) return false;
      const row = { id: s.seq + 1, key: String(e.key || ''), name: cardChatMask(cardChatClean(e.name, CARD_PVP_NAME_MAX)) || 'ブリーダー', text, stamp: !!e.stamp, kind: e.kind || 'watch', at: Date.now(), ...(e.sf && e.sw ? { sf: e.sf, sw: e.sw } : {}) };
      s = { ...s, seq: row.id, list: [...s.list, row].slice(-CARD_CHAT_LOG_MAX) };
      emit();
      return true;
    },
    // 送れるかを見る(送る前)。{ ok, text, why }
    check: (raw, kind, stamp = false) => {
      const text = cardChatClean(raw);
      if (!text) return { ok: false, why: '' };
      if (!stamp && cardChatContact(text)) return { ok: false, why: 'URL・メール・電話番号・SNSのIDは送れません' };
      if (s.sent >= (CARD_CHAT_LIMIT[kind] || 20)) return { ok: false, why: 'この試合では、もう送れません' };
      if (Date.now() - s.lastAt < (stamp ? CARD_PVP_CHAT_GAP_MS : CARD_CHAT_GAP_MS)) return { ok: false, why: '少しあけてから送ってください' };
      return { ok: true, text: cardChatMask(text), why: '' };
    },
    sent: () => { s = { ...s, sent: s.sent + 1, lastAt: Date.now() }; emit(); },
    mute: (key) => { if (!key) return; const muted = new Set(s.muted); muted.add(key); s = { ...s, muted, list: s.list.filter((x) => x.key !== key) }; emit(); },
  };
})();

// 流れるコメント(観戦はみんなのコメント・対戦中は観戦の人のコメントだけを小さく)。画面のまん中の空きを右から左へ5秒
//   mode: 'watch' | 'pvp'。設定の「観戦のコメントを流す」を切ると流さない(ログには残る)
const CardChatFlow = ({ mode = 'watch' }) => {
  const [rows, setRows] = useState([]);
  const lastId = useRef(CARD_CHAT.get().seq);
  const queue = useRef([]);
  const lanes = mode === 'watch' ? 4 : 2;
  useEffect(() => CARD_CHAT.subscribe((s) => {
    const fresh = s.list.filter((x) => x.id > lastId.current);
    if (s.list.length) lastId.current = Math.max(lastId.current, s.list[s.list.length - 1].id);
    if (!CARD_CHAT.prefs().flow) return;
    fresh.filter((x) => mode === 'watch' || x.kind === 'watch').forEach((x) => { if (queue.current.length < 6) queue.current.push(x); });
  }), [mode]);
  // 1秒に2つ(対戦中は1つ)まで流す。あふれた分は流さない(ログには残る)
  useEffect(() => {
    const t = setInterval(() => {
      const x = queue.current.shift();
      if (!x) return;
      setRows((cur) => {
        const now = Date.now();
        const live = cur.filter((r) => now - r.at < 5200);
        const used = new Set(live.filter((r) => now - r.at < 1800).map((r) => r.lane));
        let lane = 0; while (used.has(lane) && lane < lanes - 1) lane++;
        return [...live, { ...x, lane, at: now }].slice(-8);
      });
    }, mode === 'watch' ? 500 : 1000);
    return () => clearInterval(t);
  }, [mode]);
  useEffect(() => { if (!rows.length) return undefined; const t = setTimeout(() => setRows((cur) => cur.filter((r) => Date.now() - r.at < 5200)), 5300); return () => clearTimeout(t); }, [rows]);
  if (!rows.length) return null;
  const h = mode === 'watch' ? 26 : 22;
  return (
    <div data-card-chat-flow={mode} aria-hidden="true" className="pointer-events-none fixed inset-x-0 z-[35] overflow-hidden" style={{ top: mode === 'watch' ? '29%' : '33%', height: `${h * lanes}px` }}>
      <style>{'@keyframes mhCardChatFlow{from{transform:translateX(100vw)}to{transform:translateX(-100%)}}'}</style>
      {rows.map((r) => (
        <span key={r.id} data-card-chat-flow-row={r.kind} className={`absolute left-0 whitespace-nowrap font-black ${mode === 'watch' ? 'text-[16px]' : 'text-[13px]'} ${r.kind === 'watch' ? 'text-violet-100' : 'text-white'}`}
          style={{ top: `${r.lane * h}px`, animation: 'mhCardChatFlow 5s linear forwards', textShadow: '0 0 3px #000,0 0 3px #000,0 2px 4px #000' }}>
          <small className={`mr-1 text-[11px] ${r.kind === 'watch' ? 'text-violet-300' : 'text-amber-200'}`}>{r.name}</small>{r.text}
        </span>
      ))}
    </div>
  );
};

// コメントの板(下から出る): ログ(新しいのが下・行を押すとその人を消せる)・定型6つ・打つ欄・設定。
//   mode: 'pvp'(対戦中。定型は今の CARD_PVP.chat)| 'watch'(観戦中。CARD_WATCH.say)
const CardChatPanel = ({ mode = 'pvp', onClose }) => {
  const [c, setC] = useState(() => CARD_CHAT.get());
  useEffect(() => CARD_CHAT.subscribe(setC), []);
  const prefs = CARD_CHAT.prefs();
  const [text, setText] = useState('');
  const [why, setWhy] = useState('');
  const [pick, setPick] = useState(null); // 押したログの行(消すかを出す)
  const [myName, setMyName] = useState('ブリーダー');
  useEffect(() => { if (mode !== 'watch' || typeof storeGet !== 'function') return; storeGet('mh_breeder_name', 'ブリーダー', false).then((v) => { if (typeof v === 'string' && v) setMyName(v); }).catch(() => {}); }, [mode]);
  const logRef = useRef(null);
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight; }, [c.list.length]);
  const send = (raw, stampIndex = null) => {
    const stamp = stampIndex !== null;
    const r = CARD_CHAT.check(raw, mode, stamp);
    if (!r.ok) { setWhy(r.why); return; }
    const ok = mode === 'pvp' ? (stamp ? CARD_PVP.chat(stampIndex) : CARD_PVP.say(r.text)) : CARD_WATCH.say(r.text, myName, stamp);
    if (!ok) { setWhy('いまは送れません'); return; }
    if (mode !== 'pvp' || !stamp) CARD_CHAT.sent();
    CARD_CHAT.add({ key: 'me', name: mode === 'pvp' ? 'あなた' : myName, text: r.text, stamp, kind: 'me' });
    setWhy('');
    if (!stamp) setText('');
  };
  // 絵のスタンプ(2026-11-11)。対戦中だけ送れる(観戦の人は言葉の定型だけ)。1試合の回数には数えない(定型と同じ)
  const [stampEdit, setStampEdit] = useState(false);
  const sendStamp = (x) => {
    if (!CARD_PVP.stamp(x)) { setWhy('いまは送れません'); return false; }
    CARD_CHAT.add({ key: 'me', name: 'あなた', text: x.text, stamp: true, kind: 'me', sf: x.f, sw: x.w });
    setWhy('');
    return true;
  };
  const left = Math.max(0, (CARD_CHAT_LIMIT[mode] || 20) - c.sent);
  const tone = (k) => (k === 'me' ? 'text-sky-200' : k === 'watch' ? 'text-violet-300' : 'text-amber-200');
  const toggle = (k, on) => (
    <button type="button" data-card-chat-pref={k} aria-pressed={on} onClick={() => CARD_CHAT.setPrefs({ [k]: !on })}
      className={`min-h-[34px] flex-1 rounded-lg px-2 text-[11px] font-black ${on ? 'bg-emerald-600 text-white' : 'border border-white/15 bg-slate-800 text-slate-300'}`}>
      {k === 'free' ? '自由文を出す' : '観戦のコメントを流す'} {on ? 'ON' : 'OFF'}
    </button>
  );
  return (
    <div data-card-chat-panel={mode} className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/40" style={cardSafePad('0px')} onClick={onClose}>
      <div className="mx-auto w-full max-w-[520px] rounded-t-2xl border-t-2 border-sky-400 bg-slate-950 px-3 pt-2 text-white" style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-1 flex items-center">
          <b className="flex-1 text-[13px] text-sky-100">💬 コメント{mode === 'watch' ? '(観戦)' : ''}</b>
          <button type="button" data-card-chat-close onClick={onClose} className="min-h-[32px] rounded-lg px-2 text-[12px] font-black text-slate-300">✕ 閉じる</button>
        </div>
        <div ref={logRef} data-card-chat-log={c.list.length} className="mb-2 max-h-[26vh] min-h-[56px] overflow-y-auto rounded-xl border border-violet-300/40 bg-black/40 px-2 py-1">
          {c.list.length === 0 ? <p className="py-3 text-center text-[12px] font-bold text-slate-400">まだコメントはありません</p>
            : c.list.map((x) => (
              <div key={x.id}>
                <button type="button" data-card-chat-line={x.kind} onClick={() => setPick(x.kind === 'me' ? null : (pick === x.id ? null : x.id))}
                  className="block w-full border-b border-white/5 py-1 text-left text-[13px] leading-snug" style={JA_WRAP_STYLE}>
                  <b className={`mr-1.5 text-[11px] ${tone(x.kind)}`}>{x.name}{x.kind === 'watch' ? '(観戦)' : ''}</b>{x.sf ? <MultiStampView f={x.sf} w={x.sw} text={x.text} size={56} className="align-middle" /> : x.text}
                </button>
                {pick === x.id && <button type="button" data-card-chat-mute={x.key} onClick={() => { CARD_CHAT.mute(x.key); setPick(null); }}
                  className="my-1 min-h-[34px] w-full rounded-lg border border-rose-300/50 bg-rose-500/15 text-[12px] font-black text-rose-100">🔇 {x.name}さんのコメントを消す(この{mode === 'watch' ? '観戦' : '試合'}のあいだ)</button>}
              </div>
            ))}
        </div>
        {mode === 'pvp' && <MultiStampPalette onSend={sendStamp} onEdit={() => setStampEdit(true)} cols={6} className="mb-2 max-h-[24vh] overflow-y-auto" />}
        {stampEdit && <MultiStampEditor stone="" onClose={() => setStampEdit(false)} />}
        <div className="mb-2 grid grid-cols-3 gap-1">
          {CARD_PVP_STAMPS.map((t, i) => <button key={t} type="button" data-card-chat-stamp={i} onClick={() => send(t, i)} className="min-h-[36px] rounded-lg bg-white/10 px-1 text-[12px] font-bold active:scale-[.97]">{t}</button>)}
        </div>
        {prefs.free ? (<>
          <div className="flex gap-1.5">
            <input data-card-chat-input value={text} maxLength={CARD_CHAT_MAX * 2} autoComplete="off" enterKeyHint="send" placeholder={`自分で打つ(${CARD_CHAT_MAX}字まで)`}
              onChange={(e) => { setText([...e.target.value.replace(/[\r\n]/g, '')].slice(0, CARD_CHAT_MAX).join('')); setWhy(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(text); } }}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border-2 border-sky-400/70 bg-black/50 px-3 text-[15px] text-white"/>
            <button type="button" data-card-chat-send disabled={!text.trim()} onClick={() => send(text)} className="min-h-[44px] shrink-0 rounded-xl bg-amber-300 px-4 text-[14px] font-black text-slate-950 disabled:opacity-40">送る</button>
          </div>
          <p className="mt-1 flex text-[11px] font-bold text-slate-400"><span className="flex-1">URL・連絡先は送れません・あと{left}回</span><span className="tabular-nums">{[...text].length}/{CARD_CHAT_MAX}</span></p>
        </>) : <p className="text-[11px] font-bold text-slate-400">自由文はOFF(定型のひとことだけ出します)</p>}
        {why && <p data-card-chat-why className="mt-1 text-[12px] font-black text-rose-300">{why}</p>}
        <div className="mt-2 flex gap-1.5">{toggle('free', prefs.free)}{toggle('flow', prefs.flow)}</div>
      </div>
    </div>
  );
};

// 上の帯の 💬(押すとコメントの板)。板を閉じているあいだに来たコメントの数を出す
const CardChatButton = ({ mode = 'pvp' }) => {
  const [open, setOpen] = useState(false);
  const [c, setC] = useState(() => CARD_CHAT.get());
  useEffect(() => CARD_CHAT.subscribe(setC), []);
  const seen = useRef(c.seq);
  if (open) seen.current = c.seq;
  const fresh = c.list.filter((x) => x.id > seen.current && x.kind !== 'me').length;
  return (
    <>
      <button type="button" data-card-pvp-chat data-card-chat-open={mode} aria-label="コメントを見る・送る" onClick={() => { Audio_.fgSe.tap(); setOpen(true); }}
        className="relative grid h-[28px] w-[30px] place-items-center rounded-lg border border-white/20 bg-white/10 text-[14px]">💬
        {fresh > 0 && <span data-card-chat-new={fresh} className="absolute -right-1.5 -top-1.5 min-w-[16px] rounded-full bg-rose-500 px-1 text-[10px] font-black leading-[16px] text-white">{Math.min(fresh, 99)}</span>}
      </button>
      {open && <CardChatPanel mode={mode} onClose={() => setOpen(false)}/>}
    </>
  );
};
