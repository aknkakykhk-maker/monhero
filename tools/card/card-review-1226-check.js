// MFバトルカード: 2026-12-26 の点検で直した所(台帳 r1226-053・055)
//   ① 急襲(347)は、ダメージを2体以上に割り振ったショットガン(054・340)にも付く。1体に全部・1体だけの技には付かない
//   ② 補足の説明(急襲・太古の記憶・挟み撃ち・歌う)が、実際の動きと合っている
//   ③ MASTER の助手は、最後の1体で、守りを重ねれば助かる攻撃を見送らない(助からない攻撃には守りを使わない)
//   ④ ヒノトリの復活は、ヒノトリのいないデッキに入らない(どの強さでも)
//
//   node tools/card/card-review-1226-check.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GAME = path.resolve(__dirname, '..', '..', 'monster-hero');
const read = (f) => fs.readFileSync(path.join(GAME, f), 'utf8');
const ctx = vm.createContext({ console });
vm.runInContext(`${read('data/card-battle-cards.js')}\n;\n${read('src/parts/82-card-battle-core.jsx')}\n;\n${read('src/parts/82-card-tactics-core.jsx')}\n;\n`
  + 'this.E = { db: CARD_BATTLE_DATA, CARD_AI_HABITS, CARD_AI_LEVELS, cardCreateGame, cardApplyAction, cardAttackOptions, cardGuardOptions, cardActionCost, cardAiChooseAction, cardAiPolicy, cardAiBuildDeck, cardAiSeededRand };', ctx);
const E = ctx.E, { db } = E, C = db.cards;
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` — ${detail}`}`); if (!ok) ng += 1; };
const act = (st, a) => { const n = E.cardApplyAction(db, st, a); if (!n) throw new Error(`出せない手: ${JSON.stringify(a)}`); return n; };
const monOf = (sp) => Object.values(db.monsters).find((m) => m.species === sp && !m.main && !m.variant).no;
const scene = (mons, hands, guts = [10, 10]) => {
  const st = E.cardCreateGame(db, { decks: mons.map((m) => ({ monsters: m, cards: Array(50).fill('100') })), seed: 5, first: 0 });
  Object.assign(st, { phase: 'main', active: 0, turn: 9 });
  st.players.forEach((p, i) => { p.hand = hands[i].slice(); p.guts = Array(guts[i]).fill('100'); });
  return st;
};
const foes = [monOf('mocchi'), monOf('golem'), monOf('dino')];
const many = (o) => o.split.filter((x) => x > 0).length >= 2;

// ① 急襲
['054', '340'].forEach((no) => {
  const st = scene([[monOf(C[no].user), monOf('golem'), monOf('dino')], foes], [[no, '347'], []]);
  const all = E.cardAttackOptions(db, st).filter((o) => o.split);
  const alone = all.filter((o) => o.hand.length === 1), rush = all.filter((o) => o.hand.length === 2);
  check(`① ${no}: 急襲は、2体以上への割り振りの全部に付く`, rush.length > 0 && rush.every(many) && rush.length === alone.filter(many).length, `${rush.length}通り`);
  check(`① ${no}: 急襲なしなら、1体に全部も出せる`, alone.some((o) => !many(o)));
  check(`① ${no}: 払うガッツは半分(切り上げ)+急襲1`, E.cardActionCost(db, st, 0, st.players[0].hand, rush[0].hand) === Math.ceil(C[no].guts / 2) + 1);
  const s = act(st, rush[0]);
  check(`① ${no}: 実際に出せて、ガッツを払う`, !!s.pending && s.pending.targets.length >= 2 && st.players[0].guts.length - s.players[0].guts.length === Math.ceil(C[no].guts / 2) + 1);
  check(`① ${no}: 急襲を付けて1体に全部の手は、送られてきても通らない`, E.cardApplyAction(db, st, { ...rush[0], split: [C[no].damage, 0, 0] }) === null);
  st.players[1].mons[1].ko = st.players[1].mons[2].ko = true;
  check(`① ${no}: 相手が1体だけなら急襲は付かない`, !E.cardAttackOptions(db, st).some((o) => o.hand.length === 2));
});
{
  const st = scene([[monOf('mocchi'), monOf('golem'), monOf('dino')], foes], [['100', '104', '347'], []]);
  const names = E.cardAttackOptions(db, st).filter((o) => o.hand.includes(2)).map((o) => st.players[0].hand[o.hand[0]]);
  check('① 1体だけの技には付かず、全員に当たる技には今までどおり付く', names.length > 0 && names.every((n) => n === '104'));
}

// ② 補足と動き
check('② 4枚の補足に、点検で決めた説明がある', /2体以上/.test(C['347'].note || '') && /ほかの技に付けて使う特殊技は対象外/.test(C['348'].note || '') && /みんな下がれ/.test(C['349'].note || '') && /消費ガッツの増加は、飛ばしたターンで終わります/.test(C['047'].note || ''));
{ // 太古の記憶: 単独の特殊技(吠え)には付く・技に付ける特殊技(電光石火)と3枚では出せない
  const hy = Object.values(db.monsters).find((m) => m.main === 'naga' && m.sub === 'tiger').no;
  const st = scene([[hy, monOf('golem'), monOf('dino')], foes], [['010', '074', '009', '348'], []]);
  const sets = E.cardAttackOptions(db, st).map((o) => o.hand.map((i) => st.players[0].hand[i]));
  check('② 太古の記憶: サブの種族の単独の特殊技に付く', sets.some((s) => s.includes('010') && s.includes('348')));
  check('② 太古の記憶: ほかの技に付ける特殊技には使えない', !sets.some((s) => s.includes('009')));
}
{ // 挟み撃ち: 守った本人は出せない・味方のみんな下がれなら回避できる
  const st = scene([[monOf('mocchi'), monOf('golem'), monOf('dino')], foes], [['104', '349'], ['123', '106']]);
  st.players[1].mons[1].guardTurn = st.turn;
  const o = E.cardAttackOptions(db, st).find((x) => x.hand.length === 2);
  let s = act(st, o);
  const life = s.players[1].mons.map((m) => m.life);
  const direct = act(s, { type: 'pass' });
  check('② 挟み撃ち: 守りを使ったモンスターは、自分では守れない', direct.pending.targets[direct.pending.ti].m === 1 && !E.cardGuardOptions(db, direct).some((g) => g.mon === 1));
  s = act(s, E.cardGuardOptions(db, s).find((g) => s.players[1].hand[g.hand] === '123'));
  while (s.pending) s = act(s, { type: 'pass' });
  check('② 挟み撃ち: 味方のみんな下がれなら、守りを使ったモンスターも回避する', s.players[1].mons[1].life === life[1]);
}
{ // 歌う: 飛ばした番で、消費ガッツの増加は終わる
  const cost = (skip) => {
    let st = scene([[monOf('undine'), monOf('suezo'), monOf('dino')], foes], [['931', '047'], ['100']]);
    st = act(st, E.cardAttackOptions(db, st).find((o) => st.players[0].hand[o.hand[0]] === '931'));
    if (skip) st = act(st, E.cardAttackOptions(db, st).find((o) => st.players[0].hand[o.hand[0]] === '047'));
    for (let i = 0; i < 30 && st.active === 0; i++) st = act(st, st.phase === 'main' ? { type: 'endAttacks' } : { type: 'guts', hand: [] });
    if (skip) return { turn: st.turn, up: E.cardActionCost(db, st, 1, ['100'], [0], 0) };
    return { turn: st.turn, up: E.cardActionCost(db, st, 1, ['100'], [0], 0) };
  };
  const [plain, skipped] = [cost(false), cost(true)];
  if (skipped.turn === plain.turn) check('② 歌うで番が飛んでいる', false);
  check('② 歌う: 次の番は+2のまま・飛ばしたあとの番では戻る', plain.up === 4 && skipped.up === 2, JSON.stringify([plain, skipped]));
}

// ③ 守りを重ねる
const stackScene = (no, life, hand) => {
  const st = scene([[monOf('golem'), monOf('dino'), monOf('naga')], [monOf('golem'), monOf('dino'), monOf('mocchi')]], [[no], hand], [10, 0]);
  st.players[1].mons.forEach((m, i) => { m.ko = i !== 2; m.life = i === 2 ? life : 0; });
  return act(st, E.cardAttackOptions(db, st)[0]);
};
const play = (st, policy) => { let s = st, n = 0; while (s.pending && s.winner === null) { const a = E.cardAiChooseAction(db, s, policy, () => 0.6); if (a.type === 'guard') n += 1; s = act(s, a); } return { s, n }; };
const HABITS = Object.keys(E.CARD_AI_HABITS);
HABITS.forEach((who) => {
  const p = E.cardAiPolicy(who, 'master');
  const two = play(stackScene('026', 2, ['106', '106']), p);
  check(`③ ${who}: まるまる2枚で助かるなら、2枚とも出して残る(5点・残り2)`, two.s.winner === null && two.n === 2);
  const three = play(stackScene('029', 1, ['106', '106', '106']), p);
  check(`③ ${who}: 3枚で助かるなら、3枚とも出して残る(8点・残り1)`, three.s.winner === null && three.n === 3);
  const lost = play(stackScene('029', 1, ['106', '106']), p);
  check(`③ ${who}: 重ねても助からないなら、守りを使わない(8点・残り1・2枚)`, lost.s.winner === 0 && lost.n === 0);
});
check('③ 守りの重ね合わせを見るのは MASTER だけ(ほかの強さは今のまま)', Object.entries(E.CARD_AI_LEVELS).every(([id, l]) => !!l.stackGuard === (id === 'master')));

{ // 期間中のレイドのボスは、同じ MASTER でも前の守り方のまま
  vm.runInContext(`${read('src/parts/82-card-raid-core.jsx')}\n;this.RAID = CARD_RAID_TIERS.map((_, i) => cardRaidBossPolicy(i).level);`, ctx);
  check('③ レイドのボスは、守りの重ね合わせをしない(強さを変えない)', ctx.RAID.length === 5 && ctx.RAID.every((l) => !l.stackGuard));
}

// ④ ヒノトリの復活
{
  let bad = 0, withPh = 0, decks = 0;
  Object.keys(E.CARD_AI_LEVELS).forEach((lv) => HABITS.forEach((who) => { for (let i = 0; i < 60; i++) {
    const d = E.cardAiBuildDeck(db, who, lv, E.cardAiSeededRand(`r1226:${lv}:${who}:${i}`));
    decks += 1;
    const ph = d.monsters.some((n) => db.monsters[n].species === 'phoenix');
    if (d.cards.length !== 50) bad += 1;
    if (ph) withPh += 1; else if (d.cards.includes('128')) bad += 1;
  } }));
  check(`④ 助手のデッキ${decks}個に、ヒノトリのいないヒノトリの復活が無く、全部50枚`, bad === 0, `${bad}個`);
}
console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
process.exit(ng ? 1 : 0);
